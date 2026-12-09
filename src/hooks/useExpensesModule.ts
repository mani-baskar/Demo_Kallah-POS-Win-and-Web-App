import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActorRole, ToastNotice } from '../types/customers';
import {
  ExpenseApprovalsBudgetsSection,
  ExpenseAuditEntry,
  ExpenseCategoryBudget,
  ExpenseEntryClaimsSection,
  ExpenseOwnershipKind,
  ExpenseRecord,
  ExpenseRecurringBillsSection,
  ExpensesSubModuleId,
  RecurringExpenseSchedule,
  StaffReimbursementClaim,
  UtilityVendorBill,
} from '../types/expenses';
import {
  INITIAL_EXPENSES,
  INITIAL_EXPENSE_AUDITS,
  INITIAL_EXPENSE_BUDGETS,
  INITIAL_RECURRING_SCHEDULES,
  INITIAL_REIMBURSEMENTS,
  INITIAL_UTILITY_BILLS,
} from '../data/mockExpenses';
import { formatRupeesFromPaise } from '../utils/formatters';

const EXPENSES_STORAGE_KEY = 'kallah_pos_expenses_desktop_v1';

interface PersistedExpensesState {
  expenses: ExpenseRecord[];
  schedules: RecurringExpenseSchedule[];
  bills: UtilityVendorBill[];
  claims: StaffReimbursementClaim[];
  budgets: ExpenseCategoryBudget[];
  audits: ExpenseAuditEntry[];
}

function loadInitialExpenses(): PersistedExpensesState {
  try {
    const raw = localStorage.getItem(EXPENSES_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedExpensesState>;
      if (Array.isArray(parsed.expenses) && parsed.expenses.length > 0) {
        return {
          expenses: parsed.expenses,
          schedules: parsed.schedules || INITIAL_RECURRING_SCHEDULES,
          bills: parsed.bills || INITIAL_UTILITY_BILLS,
          claims: parsed.claims || INITIAL_REIMBURSEMENTS,
          budgets: parsed.budgets || INITIAL_EXPENSE_BUDGETS,
          audits: parsed.audits || INITIAL_EXPENSE_AUDITS,
        };
      }
    }
  } catch {
    // ignore
  }
  return {
    expenses: INITIAL_EXPENSES,
    schedules: INITIAL_RECURRING_SCHEDULES,
    bills: INITIAL_UTILITY_BILLS,
    claims: INITIAL_REIMBURSEMENTS,
    budgets: INITIAL_EXPENSE_BUDGETS,
    audits: INITIAL_EXPENSE_AUDITS,
  };
}

export interface ExpenseCashPayoutCallback {
  (payload: {
    type: 'EXPENSE_PAYMENT';
    amountPaise: number;
    counterparty: string;
    sourceModule: 'expenses';
    sourceRef: string;
    note: string;
  }): boolean;
}

export function useExpensesModule(
  actorName: string,
  role: ActorRole,
  onPostCashExpensePayout: ExpenseCashPayoutCallback,
  pushToast: (msg: string, tone?: ToastNotice['tone']) => void,
) {
  const [state, setState] = useState<PersistedExpensesState>(loadInitialExpenses);
  const [activeTab, setActiveTab] = useState<ExpensesSubModuleId>('overview');
  const [entrySection, setEntrySection] = useState<ExpenseEntryClaimsSection>('expenses');
  const [recurringSection, setRecurringSection] =
    useState<ExpenseRecurringBillsSection>('recurring');
  const [approvalsSection, setApprovalsSection] =
    useState<ExpenseApprovalsBudgetsSection>('approvals');

  useEffect(() => {
    try {
      localStorage.setItem(EXPENSES_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore
    }
  }, [state]);

  const appendAudit = useCallback(
    (action: string, refCode: string, detail: string): ExpenseAuditEntry => ({
      uid: `ea-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      action,
      refCode,
      detail,
      actorName,
      eventMs: Date.now(),
    }),
    [actorName],
  );

  // ── 1. Create Expense (Ownership Classification, Receipt, Source Cost Link) ──
  const saveExpense = useCallback(
    (payload: {
      category: string;
      title: string;
      vendorName: string;
      ownership: ExpenseOwnershipKind;
      amountRupees: number;
      taxRupees: number;
      paymentMode: ExpenseRecord['paymentMode'];
      receiptFileName: string;
      sourceCostLink: string;
      note: string;
      autoRecognize?: boolean;
    }): string => {
      const amountPaise = Math.max(0, Math.round(payload.amountRupees * 100));
      const taxPaise = Math.max(0, Math.round(payload.taxRupees * 100));
      const voucherNo = `EXP-2026-${313 + state.expenses.length}`;
      const needsApproval = role !== 'SUPERVISOR' || amountPaise >= 200000;
      const initialState: ExpenseRecord['state'] = payload.autoRecognize
        ? 'RECOGNIZED'
        : needsApproval
          ? 'PENDING_APPROVAL'
          : 'APPROVED';

      const rec: ExpenseRecord = {
        uid: `exp-${Date.now()}-${Math.random().toString(36).slice(2, 4)}`,
        voucherNo,
        category: payload.category,
        title: payload.title.trim(),
        vendorName: payload.vendorName.trim() || 'Local Vendor',
        ownership: payload.ownership,
        amountPaise,
        taxPaise,
        paymentMode: payload.paymentMode,
        state: initialState,
        receiptFileName: payload.receiptFileName.trim() || undefined,
        sourceCostLink: payload.sourceCostLink.trim() || undefined,
        note: payload.note.trim(),
        incurredAtMs: Date.now(),
        createdBy: actorName,
        reviewedBy: initialState !== 'PENDING_APPROVAL' ? actorName : undefined,
        recognizedAtMs: initialState === 'RECOGNIZED' ? Date.now() : undefined,
      };

      setState((prev) => ({
        ...prev,
        expenses: [rec, ...prev.expenses],
        audits: [
          appendAudit(
            initialState === 'RECOGNIZED' ? 'EXPENSE_RECOGNIZED' : 'EXPENSE_CREATED',
            voucherNo,
            `${rec.category} · ${rec.title} (${formatRupeesFromPaise(amountPaise)}) [${rec.ownership}]`,
          ),
          ...prev.audits,
        ],
      }));
      pushToast(
        `${voucherNo} logged (${formatRupeesFromPaise(amountPaise)}) — ${initialState.replace(/_/g, ' ')}.`,
      );
      return voucherNo;
    },
    [actorName, appendAudit, pushToast, role, state.expenses.length],
  );

  // ── 2. Attach Receipt to Existing Expense ──────────────────────────────
  const attachReceipt = useCallback(
    (expenseUid: string, fileName: string) => {
      const target = state.expenses.find((e) => e.uid === expenseUid);
      if (!target || !fileName.trim()) return;
      setState((prev) => ({
        ...prev,
        expenses: prev.expenses.map((e) =>
          e.uid === expenseUid ? { ...e, receiptFileName: fileName.trim() } : e,
        ),
        audits: [
          appendAudit('RECEIPT_ATTACHED', target.voucherNo, `Attached evidence file ${fileName.trim()}`),
          ...prev.audits,
        ],
      }));
      pushToast(`Receipt "${fileName.trim()}" attached to ${target.voucherNo}.`);
    },
    [appendAudit, pushToast, state.expenses],
  );

  // ── 3. Approve / Reject Expense (Supervisor Gate) ──────────────────────
  const reviewExpense = useCallback(
    (expenseUid: string, decision: 'APPROVED' | 'REJECTED', remark: string) => {
      if (role !== 'SUPERVISOR') {
        pushToast('Supervisor role required to approve or reject expenses.', 'warning');
        return;
      }
      const target = state.expenses.find((e) => e.uid === expenseUid);
      if (!target) return;
      setState((prev) => ({
        ...prev,
        expenses: prev.expenses.map((e) =>
          e.uid === expenseUid
            ? { ...e, state: decision, reviewedBy: actorName, reviewNote: remark.trim() || decision }
            : e,
        ),
        audits: [
          appendAudit(
            decision === 'APPROVED' ? 'EXPENSE_APPROVED' : 'EXPENSE_REJECTED',
            target.voucherNo,
            `${target.title}: ${remark.trim() || decision}`,
          ),
          ...prev.audits,
        ],
      }));
      pushToast(`${target.voucherNo} marked ${decision}.`, decision === 'APPROVED' ? 'success' : 'info');
    },
    [actorName, appendAudit, pushToast, role, state.expenses],
  );

  // ── 4. Recognize Cost (Idempotent Expense Recognition + Optional Cash Payout) ──
  const recognizeExpense = useCallback(
    (expenseUid: string, disburseFromCashDrawer = false) => {
      if (role !== 'SUPERVISOR') {
        pushToast('Supervisor authority required to recognize operating cost.', 'warning');
        return;
      }
      const target = state.expenses.find((e) => e.uid === expenseUid);
      if (!target || target.state === 'RECOGNIZED' || target.state === 'REJECTED') return;

      let cashRef: string | undefined;
      if (disburseFromCashDrawer) {
        const ok = onPostCashExpensePayout({
          type: 'EXPENSE_PAYMENT',
          amountPaise: target.amountPaise,
          counterparty: target.vendorName,
          sourceModule: 'expenses',
          sourceRef: target.voucherNo,
          note: `Cash payout for ${target.title}`,
        });
        if (!ok) return;
        cashRef = `CASH-${target.voucherNo}`;
      }

      setState((prev) => ({
        ...prev,
        expenses: prev.expenses.map((e) =>
          e.uid === expenseUid
            ? {
                ...e,
                state: 'RECOGNIZED',
                recognizedAtMs: Date.now(),
                reviewedBy: e.reviewedBy || actorName,
                cashPaidRef: cashRef || e.cashPaidRef,
              }
            : e,
        ),
        audits: [
          appendAudit(
            'COST_RECOGNIZED',
            target.voucherNo,
            `Recognized ${formatRupeesFromPaise(target.amountPaise)} in ${target.category}${cashRef ? ' + disbursed from Cash Drawer' : ''}`,
          ),
          ...prev.audits,
        ],
      }));
      pushToast(`Cost recognized for ${target.voucherNo} (${formatRupeesFromPaise(target.amountPaise)}).`);
    },
    [actorName, appendAudit, onPostCashExpensePayout, pushToast, role, state.expenses],
  );

  // ── 5. Bulk CSV Import Expenses ────────────────────────────────────────
  const bulkImportExpensesCsv = useCallback(
    (csvText: string): number => {
      const lines = csvText
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter((l) => l && !l.toLowerCase().startsWith('category,'));
      if (lines.length === 0) {
        pushToast('No valid expense CSV rows found to import.', 'warning');
        return 0;
      }
      const created: ExpenseRecord[] = [];
      lines.forEach((line, idx) => {
        const cols = line.split(',').map((c) => c.trim());
        const category = cols[0] || 'Packaging & Consumables';
        const title = cols[1] || `Imported Expense #${idx + 1}`;
        const vendorName = cols[2] || 'Imported Vendor';
        const amountRupees = Number(cols[3]) || 0;
        if (amountRupees <= 0) return;
        const voucherNo = `EXP-IMP-${313 + state.expenses.length + idx}`;
        created.push({
          uid: `exp-imp-${Date.now()}-${idx}`,
          voucherNo,
          category,
          title,
          vendorName,
          ownership: 'BRANCH_OPERATING',
          amountPaise: Math.round(amountRupees * 100),
          taxPaise: 0,
          paymentMode: 'UPI',
          state: 'PENDING_APPROVAL',
          note: 'Imported via Bulk CSV Expense Loader',
          incurredAtMs: Date.now(),
          createdBy: actorName,
        });
      });
      if (created.length === 0) {
        pushToast('Check CSV format: Category,Title,Vendor,AmountRupees', 'warning');
        return 0;
      }
      setState((prev) => ({
        ...prev,
        expenses: [...created, ...prev.expenses],
        audits: [
          appendAudit('BULK_CSV_IMPORT', `IMP-${created.length}`, `Imported ${created.length} operating expense drafts`),
          ...prev.audits,
        ],
      }));
      pushToast(`Imported ${created.length} expense drafts into approval queue.`);
      return created.length;
    },
    [actorName, appendAudit, pushToast, state.expenses.length],
  );

  // ── 6. Recurring Schedules & Generate Cycle Draft ──────────────────────
  const createRecurringSchedule = useCallback(
    (payload: {
      title: string;
      category: string;
      vendorName: string;
      ownership: ExpenseOwnershipKind;
      amountRupees: number;
      cadence: RecurringExpenseSchedule['cadence'];
      dueDayOfMonth: number;
    }) => {
      const code = `SCH-EXP-${String(state.schedules.length + 1).padStart(2, '0')}`;
      const sched: RecurringExpenseSchedule = {
        uid: `rec-exp-${Date.now()}`,
        scheduleCode: code,
        title: payload.title.trim(),
        category: payload.category,
        vendorName: payload.vendorName.trim() || 'Recurring Vendor',
        ownership: payload.ownership,
        amountPaise: Math.max(100, Math.round(payload.amountRupees * 100)),
        cadence: payload.cadence,
        dueDayOfMonth: Math.min(28, Math.max(1, payload.dueDayOfMonth)),
        nextDueLabel: `${String(payload.dueDayOfMonth).padStart(2, '0')} Dec 2026`,
        isActive: true,
      };
      setState((prev) => ({
        ...prev,
        schedules: [sched, ...prev.schedules],
        audits: [
          appendAudit('SCHEDULE_CREATED', code, `${sched.title} (${sched.cadence} · ${formatRupeesFromPaise(sched.amountPaise)})`),
          ...prev.audits,
        ],
      }));
      pushToast(`Created recurring schedule ${code} (${sched.title}).`);
    },
    [appendAudit, pushToast, state.schedules.length],
  );

  const generateCycleDraft = useCallback(
    (scheduleUid: string) => {
      const sched = state.schedules.find((s) => s.uid === scheduleUid);
      if (!sched) return;
      const cycleKey = '2026-12';
      if (sched.lastGeneratedCycle === cycleKey) {
        pushToast(`Cycle ${cycleKey} draft already generated for ${sched.scheduleCode}.`, 'info');
        return;
      }
      const voucherNo = `EXP-CYC-${313 + state.expenses.length}`;
      const draft: ExpenseRecord = {
        uid: `exp-cyc-${Date.now()}`,
        voucherNo,
        category: sched.category,
        title: `${sched.title} (${cycleKey} Cycle)`,
        vendorName: sched.vendorName,
        ownership: sched.ownership,
        amountPaise: sched.amountPaise,
        taxPaise: 0,
        paymentMode: 'BANK_TRANSFER',
        state: 'PENDING_APPROVAL',
        sourceCostLink: sched.scheduleCode,
        note: `Auto-generated from recurring schedule ${sched.scheduleCode}`,
        incurredAtMs: Date.now(),
        createdBy: actorName,
      };
      setState((prev) => ({
        ...prev,
        expenses: [draft, ...prev.expenses],
        schedules: prev.schedules.map((s) =>
          s.uid === scheduleUid ? { ...s, lastGeneratedCycle: cycleKey } : s,
        ),
        audits: [
          appendAudit('CYCLE_DRAFT_GENERATED', voucherNo, `Generated ${cycleKey} draft from ${sched.scheduleCode}`),
          ...prev.audits,
        ],
      }));
      pushToast(`Generated cycle draft ${voucherNo} for ${sched.title}.`);
    },
    [actorName, appendAudit, pushToast, state.expenses.length, state.schedules],
  );

  // ── 7. Bills Due Tracking (Register, Payment Request, Settle) ──────────
  const registerBill = useCallback(
    (payload: {
      billNo: string;
      category: string;
      vendorName: string;
      dueDateLabel: string;
      chargeRupees: number;
      note: string;
    }) => {
      const bill: UtilityVendorBill = {
        uid: `bill-${Date.now()}`,
        billNo: payload.billNo.trim() || `BILL-2026-${1210 + state.bills.length}`,
        category: payload.category,
        vendorName: payload.vendorName.trim(),
        dueDateLabel: payload.dueDateLabel.trim() || '25 Dec 2026',
        chargePaise: Math.max(100, Math.round(payload.chargeRupees * 100)),
        state: 'UNPAID',
        note: payload.note.trim(),
        createdAtMs: Date.now(),
      };
      setState((prev) => ({
        ...prev,
        bills: [bill, ...prev.bills],
        audits: [
          appendAudit('BILL_REGISTERED', bill.billNo, `${bill.vendorName} · ${formatRupeesFromPaise(bill.chargePaise)} due ${bill.dueDateLabel}`),
          ...prev.audits,
        ],
      }));
      pushToast(`Registered bill ${bill.billNo} (${formatRupeesFromPaise(bill.chargePaise)}).`);
    },
    [appendAudit, pushToast, state.bills.length],
  );

  const requestBillPayment = useCallback(
    (billUid: string) => {
      const bill = state.bills.find((b) => b.uid === billUid);
      if (!bill || bill.state === 'PAID') return;
      setState((prev) => ({
        ...prev,
        bills: prev.bills.map((b) =>
          b.uid === billUid ? { ...b, state: 'PAYMENT_REQUESTED' } : b,
        ),
        audits: [
          appendAudit('BILL_PAYMENT_REQUESTED', bill.billNo, `Queued payment request for ${bill.vendorName}`),
          ...prev.audits,
        ],
      }));
      pushToast(`Payment requested for ${bill.billNo}.`, 'info');
    },
    [appendAudit, pushToast, state.bills],
  );

  const markBillSettled = useCallback(
    (billUid: string, paymentMode: 'CASH' | 'UPI' | 'BANK_TRANSFER', refNo: string) => {
      const bill = state.bills.find((b) => b.uid === billUid);
      if (!bill || bill.state === 'PAID') return;

      if (paymentMode === 'CASH') {
        const ok = onPostCashExpensePayout({
          type: 'EXPENSE_PAYMENT',
          amountPaise: bill.chargePaise,
          counterparty: bill.vendorName,
          sourceModule: 'expenses',
          sourceRef: bill.billNo,
          note: `Settled vendor/utility bill ${bill.billNo}`,
        });
        if (!ok) return;
      }

      const expVoucher = `EXP-BILL-${313 + state.expenses.length}`;
      const expRec: ExpenseRecord = {
        uid: `exp-bill-${Date.now()}`,
        voucherNo: expVoucher,
        category: bill.category,
        title: `Settled Bill ${bill.billNo} · ${bill.vendorName}`,
        vendorName: bill.vendorName,
        ownership: 'BRANCH_OPERATING',
        amountPaise: bill.chargePaise,
        taxPaise: 0,
        paymentMode,
        state: 'RECOGNIZED',
        sourceCostLink: bill.billNo,
        note: `Ref: ${refNo.trim() || 'Settled'} · ${bill.note}`,
        incurredAtMs: Date.now(),
        createdBy: actorName,
        reviewedBy: actorName,
        recognizedAtMs: Date.now(),
      };

      setState((prev) => ({
        ...prev,
        bills: prev.bills.map((b) =>
          b.uid === billUid
            ? {
                ...b,
                state: 'PAID',
                paymentMode,
                settlementRef: refNo.trim() || `${paymentMode}-SETTLED`,
                settledAtMs: Date.now(),
              }
            : b,
        ),
        expenses: [expRec, ...prev.expenses],
        audits: [
          appendAudit(
            'BILL_SETTLED',
            bill.billNo,
            `Settled ${formatRupeesFromPaise(bill.chargePaise)} via ${paymentMode} (${refNo.trim() || 'OK'}) → recognized ${expVoucher}`,
          ),
          ...prev.audits,
        ],
      }));
      pushToast(`Bill ${bill.billNo} settled via ${paymentMode} & cost recognized as ${expVoucher}.`);
    },
    [actorName, appendAudit, onPostCashExpensePayout, pushToast, state.bills, state.expenses.length],
  );

  // ── 8. Staff Reimbursements (Submit, Approve, Recognize Claim Cost) ────
  const submitReimbursementClaim = useCallback(
    (payload: {
      staffUid: string;
      staffName: string;
      category: string;
      purpose: string;
      amountRupees: number;
      receiptRef: string;
    }) => {
      const claimNo = `CLM-2026-${45 + state.claims.length}`;
      const claim: StaffReimbursementClaim = {
        uid: `clm-${Date.now()}`,
        claimNo,
        staffUid: payload.staffUid,
        staffName: payload.staffName,
        category: payload.category,
        purpose: payload.purpose.trim(),
        amountPaise: Math.max(100, Math.round(payload.amountRupees * 100)),
        receiptRef: payload.receiptRef.trim() || 'receipt_attached.jpg',
        state: 'SUBMITTED',
        submittedAtMs: Date.now(),
      };
      setState((prev) => ({
        ...prev,
        claims: [claim, ...prev.claims],
        audits: [
          appendAudit('CLAIM_SUBMITTED', claimNo, `${claim.staffName} claimed ${formatRupeesFromPaise(claim.amountPaise)}`),
          ...prev.audits,
        ],
      }));
      pushToast(`Submitted staff reimbursement ${claimNo} for Supervisor review.`);
    },
    [appendAudit, pushToast, state.claims.length],
  );

  const reviewReimbursementClaim = useCallback(
    (claimUid: string, decision: 'APPROVED' | 'REJECTED') => {
      if (role !== 'SUPERVISOR') {
        pushToast('Supervisor role required to approve staff reimbursements.', 'warning');
        return;
      }
      const clm = state.claims.find((c) => c.uid === claimUid);
      if (!clm) return;
      setState((prev) => ({
        ...prev,
        claims: prev.claims.map((c) =>
          c.uid === claimUid ? { ...c, state: decision, reviewedBy: actorName } : c,
        ),
        audits: [
          appendAudit(`CLAIM_${decision}`, clm.claimNo, `${clm.staffName} (${formatRupeesFromPaise(clm.amountPaise)})`),
          ...prev.audits,
        ],
      }));
      pushToast(`Reimbursement ${clm.claimNo} ${decision.toLowerCase()}.`);
    },
    [actorName, appendAudit, pushToast, role, state.claims],
  );

  const recognizeReimbursementClaim = useCallback(
    (claimUid: string, payCashNow = false) => {
      if (role !== 'SUPERVISOR') {
        pushToast('Supervisor authority required to recognize reimbursement cost.', 'warning');
        return;
      }
      const clm = state.claims.find((c) => c.uid === claimUid);
      if (!clm || clm.state !== 'APPROVED') return;

      if (payCashNow) {
        const ok = onPostCashExpensePayout({
          type: 'EXPENSE_PAYMENT',
          amountPaise: clm.amountPaise,
          counterparty: clm.staffName,
          sourceModule: 'expenses',
          sourceRef: clm.claimNo,
          note: `Staff reimbursement payout: ${clm.purpose}`,
        });
        if (!ok) return;
      }

      const voucherNo = `EXP-CLM-${313 + state.expenses.length}`;
      const expRec: ExpenseRecord = {
        uid: `exp-clm-${Date.now()}`,
        voucherNo,
        category: clm.category,
        title: `Staff Reimbursement · ${clm.staffName}`,
        vendorName: clm.staffName,
        ownership: 'BRANCH_OPERATING',
        amountPaise: clm.amountPaise,
        taxPaise: 0,
        paymentMode: payCashNow ? 'CASH' : 'UPI',
        state: 'RECOGNIZED',
        receiptFileName: clm.receiptRef,
        sourceCostLink: clm.claimNo,
        note: clm.purpose,
        incurredAtMs: Date.now(),
        createdBy: actorName,
        reviewedBy: actorName,
        recognizedAtMs: Date.now(),
      };

      setState((prev) => ({
        ...prev,
        claims: prev.claims.map((c) =>
          c.uid === claimUid
            ? { ...c, state: 'RECOGNIZED', recognizedExpenseVoucher: voucherNo }
            : c,
        ),
        expenses: [expRec, ...prev.expenses],
        audits: [
          appendAudit(
            'CLAIM_COST_RECOGNIZED',
            voucherNo,
            `Recognized ${clm.claimNo} (${formatRupeesFromPaise(clm.amountPaise)}) once into operating expenses`,
          ),
          ...prev.audits,
        ],
      }));
      pushToast(`Recognized ${clm.claimNo} into operating ledger as ${voucherNo}.`);
    },
    [actorName, appendAudit, onPostCashExpensePayout, pushToast, role, state.claims, state.expenses.length],
  );

  // ── 9. Category Budget Save ────────────────────────────────────────────
  const saveBudget = useCallback(
    (category: string, monthlyLimitRupees: number, alertThresholdPct: number) => {
      if (role !== 'SUPERVISOR') {
        pushToast('Supervisor role required to set category monthly budgets.', 'warning');
        return;
      }
      const limitPaise = Math.max(1000, Math.round(monthlyLimitRupees * 100));
      setState((prev) => {
        const exists = prev.budgets.some((b) => b.category === category);
        const nextBudgets = exists
          ? prev.budgets.map((b) =>
              b.category === category
                ? { ...b, monthlyLimitPaise: limitPaise, alertThresholdPct, updatedBy: actorName, updatedAtMs: Date.now() }
                : b,
            )
          : [
              ...prev.budgets,
              {
                uid: `bdg-${Date.now()}`,
                category,
                monthlyLimitPaise: limitPaise,
                alertThresholdPct,
                updatedBy: actorName,
                updatedAtMs: Date.now(),
              },
            ];
        return {
          ...prev,
          budgets: nextBudgets,
          audits: [
            appendAudit('BUDGET_UPDATED', category, `Monthly cap set to ${formatRupeesFromPaise(limitPaise)} (alert @ ${alertThresholdPct}%)`),
            ...prev.audits,
          ],
        };
      });
      pushToast(`Budget for "${category}" saved (${formatRupeesFromPaise(limitPaise)}/mo).`);
    },
    [actorName, appendAudit, pushToast, role],
  );

  // ── 10. Recognize Payroll Obligation from Employees Module (Live Handoff) ──
  const recognizePayrollObligation = useCallback(
    (payload: { payrollCode: string; staffName: string; netPayPaise: number; periodLabel: string }) => {
      const alreadyExists = state.expenses.some((e) => e.sourceCostLink === payload.payrollCode);
      if (alreadyExists) return;
      const voucherNo = `EXP-PAY-${313 + state.expenses.length}`;
      const rec: ExpenseRecord = {
        uid: `exp-pay-${Date.now()}`,
        voucherNo,
        category: 'Salary & Payroll Obligation',
        title: `Finalized Salary · ${payload.staffName} (${payload.periodLabel})`,
        vendorName: payload.staffName,
        ownership: 'PAYROLL_OBLIGATION',
        amountPaise: payload.netPayPaise,
        taxPaise: 0,
        paymentMode: 'BANK_TRANSFER',
        state: 'RECOGNIZED',
        sourceCostLink: payload.payrollCode,
        note: `Auto-recognized once from locked Employees payroll ${payload.payrollCode}`,
        incurredAtMs: Date.now(),
        createdBy: actorName,
        reviewedBy: actorName,
        recognizedAtMs: Date.now(),
      };
      setState((prev) => ({
        ...prev,
        expenses: [rec, ...prev.expenses],
        audits: [
          appendAudit('PAYROLL_OBLIGATION_RECOGNIZED', voucherNo, `Consumed locked payroll ${payload.payrollCode} (${formatRupeesFromPaise(payload.netPayPaise)})`),
          ...prev.audits,
        ],
      }));
    },
    [actorName, appendAudit, state.expenses],
  );

  const resetExpensesDemo = useCallback(() => {
    try {
      localStorage.removeItem(EXPENSES_STORAGE_KEY);
    } catch {
      // ignore
    }
    setState({
      expenses: INITIAL_EXPENSES,
      schedules: INITIAL_RECURRING_SCHEDULES,
      bills: INITIAL_UTILITY_BILLS,
      claims: INITIAL_REIMBURSEMENTS,
      budgets: INITIAL_EXPENSE_BUDGETS,
      audits: INITIAL_EXPENSE_AUDITS,
    });
  }, []);

  // ── Derived Metrics ────────────────────────────────────────────────────
  const todayStart = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  }, []);

  const metrics = useMemo(() => {
    const recognizedExpenses = state.expenses.filter((e) => e.state === 'RECOGNIZED');
    const totalRecognizedPaise = recognizedExpenses.reduce((s, e) => s + e.amountPaise, 0);
    const todayRecognizedPaise = recognizedExpenses
      .filter((e) => e.incurredAtMs >= todayStart)
      .reduce((s, e) => s + e.amountPaise, 0);
    const pendingExpenses = state.expenses.filter((e) => e.state === 'PENDING_APPROVAL');
    const approvedAwaitingRecognize = state.expenses.filter((e) => e.state === 'APPROVED');
    const pendingClaims = state.claims.filter((c) => c.state === 'SUBMITTED');
    const approvedClaimsAwaitingRecognize = state.claims.filter((c) => c.state === 'APPROVED');
    const unpaidBills = state.bills.filter((b) => b.state !== 'PAID');
    const outstandingBillsPaise = unpaidBills.reduce((s, b) => s + b.chargePaise, 0);
    const overdueBillsCount = state.bills.filter((b) => b.state === 'OVERDUE').length;

    const categoryTotalsPaise: Record<string, number> = {};
    recognizedExpenses.forEach((e) => {
      categoryTotalsPaise[e.category] = (categoryTotalsPaise[e.category] || 0) + e.amountPaise;
    });

    const overBudgetCount = state.budgets.filter((b) => {
      const spent = categoryTotalsPaise[b.category] || 0;
      return spent > b.monthlyLimitPaise;
    }).length;

    return {
      totalRecognizedPaise,
      todayRecognizedPaise,
      pendingExpenses,
      approvedAwaitingRecognize,
      pendingClaims,
      approvedClaimsAwaitingRecognize,
      totalPendingApprovals: pendingExpenses.length + pendingClaims.length,
      unpaidBillsCount: unpaidBills.length,
      outstandingBillsPaise,
      overdueBillsCount,
      categoryTotalsPaise,
      overBudgetCount,
    };
  }, [state.bills, state.budgets, state.claims, state.expenses, todayStart]);

  return {
    state,
    activeTab,
    setActiveTab,
    entrySection,
    setEntrySection,
    recurringSection,
    setRecurringSection,
    approvalsSection,
    setApprovalsSection,
    metrics,
    handlers: {
      saveExpense,
      attachReceipt,
      reviewExpense,
      recognizeExpense,
      bulkImportExpensesCsv,
      createRecurringSchedule,
      generateCycleDraft,
      registerBill,
      requestBillPayment,
      markBillSettled,
      submitReimbursementClaim,
      reviewReimbursementClaim,
      recognizeReimbursementClaim,
      saveBudget,
      recognizePayrollObligation,
      resetExpensesDemo,
    },
  };
}
