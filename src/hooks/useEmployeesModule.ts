import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActorRole, ToastNotice } from '../types/customers';
import {
  AttendancePunch,
  CommissionRecord,
  DirectoryAttendanceSection,
  DocumentsOffboardingSection,
  EmployeesSubModuleId,
  EmploymentTimelineEvent,
  FullFinalSettlement,
  LeaveAccrual,
  LeaveRequest,
  OffboardingTask,
  PayrollIncentivesSection,
  PayrollLine,
  SalaryAdvance,
  SalesTargetRecord,
  StaffDocument,
  StaffProfile,
} from '../types/employees';
import {
  INITIAL_ADVANCES,
  INITIAL_COMMISSIONS,
  INITIAL_DOCUMENTS,
  INITIAL_LEAVES,
  INITIAL_LEAVE_ACCRUALS,
  INITIAL_OFFBOARDING,
  INITIAL_PAYROLL_LINES,
  INITIAL_PUNCHES,
  INITIAL_SETTLEMENTS,
  INITIAL_STAFF,
  INITIAL_TARGETS,
  INITIAL_TIMELINE,
} from '../data/mockEmployees';
import { formatRupeesFromPaise } from '../utils/formatters';

const EMPLOYEES_STORAGE_KEY = 'kallah_pos_employees_desktop_v1';

interface PersistedEmployeesState {
  staff: StaffProfile[];
  punches: AttendancePunch[];
  leaveAccruals: LeaveAccrual[];
  leaves: LeaveRequest[];
  payLines: PayrollLine[];
  advances: SalaryAdvance[];
  commissions: CommissionRecord[];
  targets: SalesTargetRecord[];
  documents: StaffDocument[];
  offboarding: OffboardingTask[];
  settlements: FullFinalSettlement[];
  timeline: EmploymentTimelineEvent[];
}

function loadInitialEmployees(): PersistedEmployeesState {
  try {
    const raw = localStorage.getItem(EMPLOYEES_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedEmployeesState>;
      if (Array.isArray(parsed.staff) && parsed.staff.length > 0) {
        return {
          staff: parsed.staff,
          punches: parsed.punches || INITIAL_PUNCHES,
          leaveAccruals: parsed.leaveAccruals || INITIAL_LEAVE_ACCRUALS,
          leaves: parsed.leaves || INITIAL_LEAVES,
          payLines: parsed.payLines || INITIAL_PAYROLL_LINES,
          advances: parsed.advances || INITIAL_ADVANCES,
          commissions: parsed.commissions || INITIAL_COMMISSIONS,
          targets: parsed.targets || INITIAL_TARGETS,
          documents: parsed.documents || INITIAL_DOCUMENTS,
          offboarding: parsed.offboarding || INITIAL_OFFBOARDING,
          settlements: parsed.settlements || INITIAL_SETTLEMENTS,
          timeline: parsed.timeline || INITIAL_TIMELINE,
        };
      }
    }
  } catch {
    // ignore
  }
  return {
    staff: INITIAL_STAFF,
    punches: INITIAL_PUNCHES,
    leaveAccruals: INITIAL_LEAVE_ACCRUALS,
    leaves: INITIAL_LEAVES,
    payLines: INITIAL_PAYROLL_LINES,
    advances: INITIAL_ADVANCES,
    commissions: INITIAL_COMMISSIONS,
    targets: INITIAL_TARGETS,
    documents: INITIAL_DOCUMENTS,
    offboarding: INITIAL_OFFBOARDING,
    settlements: INITIAL_SETTLEMENTS,
    timeline: INITIAL_TIMELINE,
  };
}

export interface SalaryCashDisburseCallback {
  (payload: {
    type: 'SALARY_PAYMENT';
    amountPaise: number;
    counterparty: string;
    sourceModule: 'employees';
    sourceRef: string;
    note: string;
  }): boolean;
}

export interface PayrollRecognizeExpenseCallback {
  (payload: {
    payrollCode: string;
    staffName: string;
    netPayPaise: number;
    periodLabel: string;
  }): void;
}

export function useEmployeesModule(
  actorName: string,
  role: ActorRole,
  onDisburseSalaryCash: SalaryCashDisburseCallback,
  onRecognizePayrollExpense: PayrollRecognizeExpenseCallback,
  pushToast: (msg: string, tone?: ToastNotice['tone']) => void,
) {
  const [state, setState] = useState<PersistedEmployeesState>(loadInitialEmployees);
  const [activeTab, setActiveTab] = useState<EmployeesSubModuleId>('overview');
  const [dirSection, setDirSection] = useState<DirectoryAttendanceSection>('directory');
  const [paySection, setPaySection] = useState<PayrollIncentivesSection>('payroll');
  const [docSection, setDocSection] = useState<DocumentsOffboardingSection>('documents');
  const [selectedStaffUid, setSelectedStaffUid] = useState<string>(INITIAL_STAFF[0].uid);

  useEffect(() => {
    try {
      localStorage.setItem(EMPLOYEES_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore
    }
  }, [state]);

  const addTimeline = useCallback(
    (staffUid: string, title: string, detail: string): EmploymentTimelineEvent => ({
      uid: `tl-${Date.now()}-${Math.random().toString(36).slice(2, 4)}`,
      staffUid,
      title,
      detail,
      eventMs: Date.now(),
    }),
    [],
  );

  // ── 1. Create / Edit Staff Profile & Salary Structure ──────────────────
  const saveStaffProfile = useCallback(
    (payload: {
      uid?: string;
      fullName: string;
      roleTitle: string;
      roleBadge: StaffProfile['roleBadge'];
      phone: string;
      shiftSlot: string;
      pinCode: string;
      baseSalaryRupees: number;
      hraRupees: number;
      shiftAllowanceRupees: number;
      pfDeductionRupees: number;
      emergencyContact: string;
    }) => {
      if (role !== 'SUPERVISOR') {
        pushToast('Supervisor role required to create or modify staff profiles & pay structure.', 'warning');
        return;
      }
      if (payload.uid) {
        const targetUid = payload.uid;
        setState((prev) => ({
          ...prev,
          staff: prev.staff.map((s) =>
            s.uid === targetUid
              ? {
                  ...s,
                  fullName: payload.fullName.trim(),
                  roleTitle: payload.roleTitle.trim(),
                  roleBadge: payload.roleBadge,
                  phone: payload.phone.trim(),
                  shiftSlot: payload.shiftSlot.trim(),
                  pinCode: payload.pinCode.trim() || s.pinCode,
                  baseSalaryPaise: Math.round(payload.baseSalaryRupees * 100),
                  hraPaise: Math.round(payload.hraRupees * 100),
                  shiftAllowancePaise: Math.round(payload.shiftAllowanceRupees * 100),
                  pfDeductionPaise: Math.round(payload.pfDeductionRupees * 100),
                  emergencyContact: payload.emergencyContact.trim(),
                }
              : s,
          ),
          timeline: [
            addTimeline(targetUid, 'Profile & Salary Structure Updated', `Updated by ${actorName}`),
            ...prev.timeline,
          ],
        }));
        pushToast(`Updated profile & salary structure for ${payload.fullName}.`);
      } else {
        const uid = `emp-${Date.now()}`;
        const empCode = `EMP-${101 + state.staff.length}`;
        const created: StaffProfile = {
          uid,
          empCode,
          fullName: payload.fullName.trim(),
          roleTitle: payload.roleTitle.trim(),
          roleBadge: payload.roleBadge,
          phone: payload.phone.trim(),
          shiftSlot: payload.shiftSlot.trim() || '09:00 AM – 06:00 PM',
          pinCode: payload.pinCode.trim() || String(1010 + state.staff.length),
          joinedDateLabel: '09 Dec 2026',
          employmentState: 'ACTIVE',
          baseSalaryPaise: Math.round(payload.baseSalaryRupees * 100),
          hraPaise: Math.round(payload.hraRupees * 100),
          shiftAllowancePaise: Math.round(payload.shiftAllowanceRupees * 100),
          pfDeductionPaise: Math.round(payload.pfDeductionRupees * 100),
          emergencyContact: payload.emergencyContact.trim(),
        };
        setState((prev) => ({
          ...prev,
          staff: [created, ...prev.staff],
          leaveAccruals: [
            {
              uid: `la-${Date.now()}`,
              staffUid: uid,
              daysDelta: 6,
              reason: 'Joining pro-rata CL/SL quota',
              eventMs: Date.now(),
              actorName,
            },
            ...prev.leaveAccruals,
          ],
          timeline: [
            addTimeline(uid, `Joined Anna Nagar Branch (${empCode})`, `${created.roleTitle} · Shift ${created.shiftSlot}`),
            ...prev.timeline,
          ],
        }));
        setSelectedStaffUid(uid);
        pushToast(`Onboarded ${created.fullName} (${empCode}).`);
      }
    },
    [actorName, addTimeline, pushToast, role, state.staff.length],
  );

  const setStaffEmploymentState = useCallback(
    (staffUid: string, nextState: StaffProfile['employmentState']) => {
      if (role !== 'SUPERVISOR') {
        pushToast('Supervisor role required to deactivate or change staff status.', 'warning');
        return;
      }
      const st = state.staff.find((s) => s.uid === staffUid);
      if (!st) return;
      setState((prev) => ({
        ...prev,
        staff: prev.staff.map((s) => (s.uid === staffUid ? { ...s, employmentState: nextState } : s)),
        timeline: [
          addTimeline(staffUid, `Employment State → ${nextState}`, `Changed by ${actorName}`),
          ...prev.timeline,
        ],
      }));
      pushToast(`${st.fullName} status changed to ${nextState}.`, 'info');
    },
    [actorName, addTimeline, pushToast, role, state.staff],
  );

  // ── 2. Attendance Clock-In / Clock-Out & QR/PIN Verification ───────────
  const recordPunch = useCallback(
    (payload: {
      staffUid: string;
      kind: 'CLOCK_IN' | 'CLOCK_OUT';
      method: 'DESKTOP' | 'QR_PIN';
      pinEntered?: string;
      note?: string;
    }): boolean => {
      const st = state.staff.find((s) => s.uid === payload.staffUid);
      if (!st) return false;
      if (payload.method === 'QR_PIN' && payload.pinEntered !== st.pinCode) {
        pushToast(`Invalid PIN for ${st.fullName}. (Demo PIN: ${st.pinCode})`, 'warning');
        return false;
      }
      const lastIn = state.punches.find(
        (p) => p.staffUid === st.uid && p.kind === 'CLOCK_IN',
      );
      const workedMins =
        payload.kind === 'CLOCK_OUT' && lastIn
          ? Math.max(30, Math.round((Date.now() - lastIn.eventMs) / 60_000))
          : undefined;
      const punch: AttendancePunch = {
        uid: `pnc-${Date.now()}`,
        staffUid: st.uid,
        staffName: st.fullName,
        kind: payload.kind,
        method: payload.method,
        isLate: false,
        workedMinutesOnClose: workedMins,
        note: payload.note?.trim() || `${payload.method === 'QR_PIN' ? 'QR/PIN Kiosk' : 'Supervisor Desk'} ${payload.kind}`,
        eventMs: Date.now(),
      };
      setState((prev) => ({
        ...prev,
        punches: [punch, ...prev.punches],
      }));
      pushToast(
        `${st.fullName} ${payload.kind === 'CLOCK_IN' ? 'clocked IN' : 'clocked OUT'} (${payload.method}).`,
      );
      return true;
    },
    [pushToast, state.punches, state.staff],
  );

  // ── 3. Leave Accrual, Apply & Approval ─────────────────────────────────
  const accrueLeave = useCallback(
    (staffUid: string, daysDelta: number, reason: string) => {
      if (role !== 'SUPERVISOR') {
        pushToast('Supervisor role required to post leave accruals.', 'warning');
        return;
      }
      const st = state.staff.find((s) => s.uid === staffUid);
      if (!st) return;
      const acc: LeaveAccrual = {
        uid: `la-${Date.now()}`,
        staffUid,
        daysDelta,
        reason: reason.trim() || 'Monthly CL/SL accrual credit',
        eventMs: Date.now(),
        actorName,
      };
      setState((prev) => ({
        ...prev,
        leaveAccruals: [acc, ...prev.leaveAccruals],
      }));
      pushToast(`Credited +${daysDelta} leave days to ${st.fullName}.`);
    },
    [actorName, pushToast, role, state.staff],
  );

  const applyLeave = useCallback(
    (payload: {
      staffUid: string;
      leaveType: LeaveRequest['leaveType'];
      days: number;
      dateRangeLabel: string;
      reason: string;
    }) => {
      const st = state.staff.find((s) => s.uid === payload.staffUid);
      if (!st) return;
      const code = `LV-2026-${83 + state.leaves.length}`;
      const req: LeaveRequest = {
        uid: `lv-${Date.now()}`,
        leaveCode: code,
        staffUid: st.uid,
        staffName: st.fullName,
        leaveType: payload.leaveType,
        days: Math.max(0.5, payload.days),
        dateRangeLabel: payload.dateRangeLabel.trim() || '18 Dec 2026',
        reason: payload.reason.trim(),
        state: 'PENDING',
        createdAtMs: Date.now(),
      };
      setState((prev) => ({ ...prev, leaves: [req, ...prev.leaves] }));
      pushToast(`Leave request ${code} submitted for ${st.fullName}.`);
    },
    [pushToast, state.leaves.length, state.staff],
  );

  const reviewLeaveRequest = useCallback(
    (leaveUid: string, decision: 'APPROVED' | 'REJECTED') => {
      if (role !== 'SUPERVISOR') {
        pushToast('Supervisor role required to approve or reject leave requests.', 'warning');
        return;
      }
      const lv = state.leaves.find((l) => l.uid === leaveUid);
      if (!lv) return;
      setState((prev) => ({
        ...prev,
        leaves: prev.leaves.map((l) =>
          l.uid === leaveUid ? { ...l, state: decision, reviewedBy: actorName } : l,
        ),
        timeline: [
          addTimeline(lv.staffUid, `Leave ${lv.leaveCode} ${decision}`, `${lv.days}d ${lv.leaveType} (${lv.dateRangeLabel})`),
          ...prev.timeline,
        ],
      }));
      pushToast(`Leave ${lv.leaveCode} (${lv.staffName}) marked ${decision}.`);
    },
    [actorName, addTimeline, pushToast, role, state.leaves],
  );

  // ── 4. Payroll Draft, Salary Advance, Finalize Lock & Mark Paid ────────
  const postSalaryDraft = useCallback(
    (payload: {
      staffUid: string;
      periodLabel: string;
      workedDays: number;
      unpaidLeaveDays: number;
    }) => {
      const st = state.staff.find((s) => s.uid === payload.staffUid);
      if (!st) return;
      const fullGross = st.baseSalaryPaise + st.hraPaise + st.shiftAllowancePaise;
      const dailyRate = fullGross / 26;
      const proratedGross = Math.round(dailyRate * Math.max(0, payload.workedDays - payload.unpaidLeaveDays));
      const approvedIncentives = state.commissions
        .filter((c) => c.staffUid === st.uid && c.attributionState === 'APPROVED')
        .reduce((s, c) => s + (c.kind === 'RETURN_CLAWBACK' ? -c.commissionPaise : c.commissionPaise), 0);
      const pendingAdvance = state.advances
        .filter((a) => a.staffUid === st.uid && a.state === 'APPROVED_DISBURSED')
        .reduce((s, a) => s + a.amountPaise, 0);
      const netPay = Math.max(
        0,
        proratedGross + approvedIncentives - pendingAdvance - st.pfDeductionPaise,
      );
      const code = `PAY-2026-12-${101 + state.payLines.length}`;
      const line: PayrollLine = {
        uid: `pay-${Date.now()}`,
        payrollCode: code,
        periodLabel: payload.periodLabel || 'Dec 2026',
        staffUid: st.uid,
        staffName: st.fullName,
        workedDays: payload.workedDays,
        unpaidLeaveDays: payload.unpaidLeaveDays,
        baseGrossPaise: proratedGross,
        incentivesPaise: Math.max(0, approvedIncentives),
        advanceRecoveryPaise: pendingAdvance,
        statutoryDeductionPaise: st.pfDeductionPaise,
        netPayPaise: netPay,
        state: 'DRAFT',
      };
      setState((prev) => ({ ...prev, payLines: [line, ...prev.payLines] }));
      pushToast(`Generated payroll draft ${code} for ${st.fullName} (Net ${formatRupeesFromPaise(netPay)}).`);
    },
    [pushToast, state.advances, state.commissions, state.payLines.length, state.staff],
  );

  const finalizePayrollLock = useCallback(
    (payUid: string) => {
      if (role !== 'SUPERVISOR') {
        pushToast('Supervisor authority required to finalize & lock payroll.', 'warning');
        return;
      }
      const line = state.payLines.find((p) => p.uid === payUid);
      if (!line || line.state !== 'DRAFT') return;
      setState((prev) => ({
        ...prev,
        payLines: prev.payLines.map((p) =>
          p.uid === payUid ? { ...p, state: 'FINALIZED', finalizedBy: actorName } : p,
        ),
        advances: prev.advances.map((a) =>
          a.staffUid === line.staffUid && a.state === 'APPROVED_DISBURSED'
            ? { ...a, state: 'RECOVERED' }
            : a,
        ),
        timeline: [
          addTimeline(line.staffUid, `Payroll ${line.payrollCode} Finalized & Locked`, `Net obligation ${formatRupeesFromPaise(line.netPayPaise)} posted to Expenses`),
          ...prev.timeline,
        ],
      }));
      onRecognizePayrollExpense({
        payrollCode: line.payrollCode,
        staffName: line.staffName,
        netPayPaise: line.netPayPaise,
        periodLabel: line.periodLabel,
      });
      pushToast(
        `Locked payroll ${line.payrollCode} — recognized once into Expenses (${formatRupeesFromPaise(line.netPayPaise)}).`,
      );
    },
    [actorName, addTimeline, onRecognizePayrollExpense, pushToast, role, state.payLines],
  );

  const markPayrollPaid = useCallback(
    (payUid: string, paymentMode: 'BANK_TRANSFER' | 'CASH' | 'UPI', refNo: string) => {
      if (role !== 'SUPERVISOR') {
        pushToast('Supervisor role required to settle payroll payouts.', 'warning');
        return;
      }
      const line = state.payLines.find((p) => p.uid === payUid);
      if (!line || line.state !== 'FINALIZED') return;
      if (paymentMode === 'CASH') {
        const ok = onDisburseSalaryCash({
          type: 'SALARY_PAYMENT',
          amountPaise: line.netPayPaise,
          counterparty: line.staffName,
          sourceModule: 'employees',
          sourceRef: line.payrollCode,
          note: `Cash salary disbursement (${line.periodLabel})`,
        });
        if (!ok) return;
      }
      setState((prev) => ({
        ...prev,
        payLines: prev.payLines.map((p) =>
          p.uid === payUid
            ? {
                ...p,
                state: 'PAID',
                paymentMode,
                paymentRef: refNo.trim() || `${paymentMode}-OK`,
                paidAtMs: Date.now(),
              }
            : p,
        ),
      }));
      pushToast(`Marked ${line.payrollCode} PAID via ${paymentMode}.`);
    },
    [onDisburseSalaryCash, pushToast, role, state.payLines],
  );

  const requestSalaryAdvance = useCallback(
    (staffUid: string, amountRupees: number, reason: string, disburseCashNow: boolean) => {
      if (role !== 'SUPERVISOR') {
        pushToast('Supervisor approval required to issue salary advances.', 'warning');
        return;
      }
      const st = state.staff.find((s) => s.uid === staffUid);
      if (!st) return;
      const amtPaise = Math.max(100, Math.round(amountRupees * 100));
      const code = `SADV-2026-${20 + state.advances.length}`;
      if (disburseCashNow) {
        const ok = onDisburseSalaryCash({
          type: 'SALARY_PAYMENT',
          amountPaise: amtPaise,
          counterparty: st.fullName,
          sourceModule: 'employees',
          sourceRef: code,
          note: `Salary advance payout: ${reason.trim()}`,
        });
        if (!ok) return;
      }
      const adv: SalaryAdvance = {
        uid: `adv-${Date.now()}`,
        advanceCode: code,
        staffUid: st.uid,
        staffName: st.fullName,
        amountPaise: amtPaise,
        reason: reason.trim(),
        state: 'APPROVED_DISBURSED',
        createdAtMs: Date.now(),
        approvedBy: actorName,
      };
      setState((prev) => ({
        ...prev,
        advances: [adv, ...prev.advances],
        timeline: [
          addTimeline(st.uid, `Salary Advance ${code}`, `${formatRupeesFromPaise(amtPaise)} · ${reason.trim()}`),
          ...prev.timeline,
        ],
      }));
      pushToast(`Issued salary advance ${code} (${formatRupeesFromPaise(amtPaise)}) to ${st.fullName}.`);
    },
    [actorName, addTimeline, onDisburseSalaryCash, pushToast, role, state.advances.length, state.staff],
  );

  // ── 5. Incentives, Commissions, Attribution, Bonus & Return Adjustment ─
  const recordCommissionOrBonus = useCallback(
    (payload: {
      staffUid: string;
      sourceBillNo: string;
      saleRupees: number;
      commissionRupees: number;
      kind: CommissionRecord['kind'];
      note: string;
    }) => {
      const st = state.staff.find((s) => s.uid === payload.staffUid);
      if (!st) return;
      const code = `INC-2026-${215 + state.commissions.length}`;
      const rec: CommissionRecord = {
        uid: `com-${Date.now()}`,
        commCode: code,
        staffUid: st.uid,
        staffName: st.fullName,
        sourceBillNo: payload.sourceBillNo.trim() || 'BONUS-RUN',
        saleAmountPaise: Math.round(payload.saleRupees * 100),
        commissionPaise: Math.round(payload.commissionRupees * 100),
        kind: payload.kind,
        attributionState: payload.kind === 'RETURN_CLAWBACK' ? 'APPROVED' : 'PENDING_REVIEW',
        note: payload.note.trim(),
        eventMs: Date.now(),
      };
      setState((prev) => ({
        ...prev,
        commissions: [rec, ...prev.commissions],
      }));
      pushToast(
        `${payload.kind === 'RETURN_CLAWBACK' ? 'Return commission adjustment' : 'Incentive'} ${code} logged for ${st.fullName}.`,
      );
    },
    [pushToast, state.commissions.length, state.staff],
  );

  const reviewAttribution = useCallback(
    (commUid: string, decision: 'APPROVED' | 'DISPUTED') => {
      if (role !== 'SUPERVISOR') {
        pushToast('Supervisor role required to approve sales attribution & bonuses.', 'warning');
        return;
      }
      setState((prev) => ({
        ...prev,
        commissions: prev.commissions.map((c) =>
          c.uid === commUid ? { ...c, attributionState: decision } : c,
        ),
      }));
      pushToast(`Incentive attribution marked ${decision}.`);
    },
    [pushToast, role],
  );

  const saveSalesTarget = useCallback(
    (staffUid: string, targetRupees: number, achievedRupees: number, bonusRupees: number) => {
      if (role !== 'SUPERVISOR') {
        pushToast('Supervisor authority required to configure sales targets.', 'warning');
        return;
      }
      const st = state.staff.find((s) => s.uid === staffUid);
      if (!st) return;
      setState((prev) => {
        const exists = prev.targets.some((t) => t.staffUid === staffUid);
        const nextTargets = exists
          ? prev.targets.map((t) =>
              t.staffUid === staffUid
                ? {
                    ...t,
                    targetPaise: Math.round(targetRupees * 100),
                    achievedPaise: Math.round(achievedRupees * 100),
                    bonusOnHitPaise: Math.round(bonusRupees * 100),
                  }
                : t,
            )
          : [
              ...prev.targets,
              {
                uid: `tgt-${Date.now()}`,
                staffUid,
                staffName: st.fullName,
                periodLabel: 'Dec 2026',
                targetPaise: Math.round(targetRupees * 100),
                achievedPaise: Math.round(achievedRupees * 100),
                bonusOnHitPaise: Math.round(bonusRupees * 100),
              },
            ];
        return { ...prev, targets: nextTargets };
      });
      pushToast(`Updated Dec 2026 sales target for ${st.fullName}.`);
    },
    [pushToast, role, state.staff],
  );

  // ── 6. Documents, Offboarding Checklist & Full & Final Settlement ──────
  const addStaffDocument = useCallback(
    (staffUid: string, docType: StaffDocument['docType'], fileName: string) => {
      const st = state.staff.find((s) => s.uid === staffUid);
      if (!st || !fileName.trim()) return;
      const doc: StaffDocument = {
        uid: `doc-${Date.now()}`,
        staffUid,
        staffName: st.fullName,
        docType,
        fileName: fileName.trim(),
        verified: role === 'SUPERVISOR',
        uploadedAtMs: Date.now(),
      };
      setState((prev) => ({
        ...prev,
        documents: [doc, ...prev.documents],
        timeline: [
          addTimeline(staffUid, `Document Indexed: ${docType.replace(/_/g, ' ')}`, fileName.trim()),
          ...prev.timeline,
        ],
      }));
      pushToast(`Indexed ${fileName.trim()} for ${st.fullName}.`);
    },
    [addTimeline, pushToast, role, state.staff],
  );

  const addOffboardingTask = useCallback(
    (staffUid: string, ownerModule: OffboardingTask['ownerModule'], taskTitle: string) => {
      const st = state.staff.find((s) => s.uid === staffUid);
      if (!st || !taskTitle.trim()) return;
      const task: OffboardingTask = {
        uid: `off-${Date.now()}`,
        staffUid,
        staffName: st.fullName,
        ownerModule,
        taskTitle: taskTitle.trim(),
        cleared: false,
      };
      setState((prev) => ({ ...prev, offboarding: [task, ...prev.offboarding] }));
      pushToast(`Added ${ownerModule} exit clearance item for ${st.fullName}.`);
    },
    [pushToast, state.staff],
  );

  const toggleExitClearance = useCallback(
    (taskUid: string) => {
      if (role !== 'SUPERVISOR') {
        pushToast('Supervisor approval required to sign off exit clearances.', 'warning');
        return;
      }
      setState((prev) => ({
        ...prev,
        offboarding: prev.offboarding.map((t) =>
          t.uid === taskUid
            ? {
                ...t,
                cleared: !t.cleared,
                clearedBy: !t.cleared ? actorName : undefined,
                clearedAtMs: !t.cleared ? Date.now() : undefined,
              }
            : t,
        ),
      }));
      pushToast('Updated offboarding clearance sign-off.', 'info');
    },
    [actorName, pushToast, role],
  );

  const recordFullFinalSettlement = useCallback(
    (payload: {
      staffUid: string;
      proRataRupees: number;
      leaveEncashRupees: number;
      incentivesRupees: number;
      advanceDeductRupees: number;
    }) => {
      if (role !== 'SUPERVISOR') {
        pushToast('Supervisor role required to calculate & lock Full & Final Settlement.', 'warning');
        return;
      }
      const st = state.staff.find((s) => s.uid === payload.staffUid);
      if (!st) return;
      const netPaise = Math.max(
        0,
        Math.round(
          (payload.proRataRupees +
            payload.leaveEncashRupees +
            payload.incentivesRupees -
            payload.advanceDeductRupees) *
            100,
        ),
      );
      const code = `FNF-2026-${10 + state.settlements.length}`;
      const rec: FullFinalSettlement = {
        uid: `fnf-${Date.now()}`,
        settlementCode: code,
        staffUid: st.uid,
        staffName: st.fullName,
        proRataSalaryPaise: Math.round(payload.proRataRupees * 100),
        leaveEncashmentPaise: Math.round(payload.leaveEncashRupees * 100),
        pendingIncentivesPaise: Math.round(payload.incentivesRupees * 100),
        advanceDeductionPaise: Math.round(payload.advanceDeductRupees * 100),
        netPayablePaise: netPaise,
        state: 'SETTLED',
        createdAtMs: Date.now(),
        actorName,
      };
      setState((prev) => ({
        ...prev,
        settlements: [rec, ...prev.settlements],
        staff: prev.staff.map((s) =>
          s.uid === st.uid ? { ...s, employmentState: 'INACTIVE' } : s,
        ),
        timeline: [
          addTimeline(st.uid, `Full & Final Settlement ${code}`, `Net exit payable ${formatRupeesFromPaise(netPaise)} recorded`),
          ...prev.timeline,
        ],
      }));
      pushToast(`Full & Final Settlement ${code} recorded (${formatRupeesFromPaise(netPaise)}) for ${st.fullName}.`);
    },
    [actorName, addTimeline, pushToast, role, state.settlements.length, state.staff],
  );

  const resetEmployeesDemo = useCallback(() => {
    try {
      localStorage.removeItem(EMPLOYEES_STORAGE_KEY);
    } catch {
      // ignore
    }
    setState({
      staff: INITIAL_STAFF,
      punches: INITIAL_PUNCHES,
      leaveAccruals: INITIAL_LEAVE_ACCRUALS,
      leaves: INITIAL_LEAVES,
      payLines: INITIAL_PAYROLL_LINES,
      advances: INITIAL_ADVANCES,
      commissions: INITIAL_COMMISSIONS,
      targets: INITIAL_TARGETS,
      documents: INITIAL_DOCUMENTS,
      offboarding: INITIAL_OFFBOARDING,
      settlements: INITIAL_SETTLEMENTS,
      timeline: INITIAL_TIMELINE,
    });
    setSelectedStaffUid(INITIAL_STAFF[0].uid);
  }, []);

  // ── Derived Metrics & Helpers ──────────────────────────────────────────
  const leaveBalanceDays = useCallback(
    (staffUid: string) => {
      const accrued = state.leaveAccruals
        .filter((a) => a.staffUid === staffUid)
        .reduce((s, a) => s + a.daysDelta, 0);
      const used = state.leaves
        .filter((l) => l.staffUid === staffUid && l.state === 'APPROVED' && l.leaveType !== 'UNPAID')
        .reduce((s, l) => s + l.days, 0);
      return Math.max(0, accrued - used);
    },
    [state.leaveAccruals, state.leaves],
  );

  const staffClockStatus = useCallback(
    (staffUid: string): 'ON_DUTY' | 'CLOCKED_OUT' | 'ABSENT' => {
      const latest = state.punches.find((p) => p.staffUid === staffUid);
      if (!latest) return 'ABSENT';
      return latest.kind === 'CLOCK_IN' ? 'ON_DUTY' : 'CLOCKED_OUT';
    },
    [state.punches],
  );

  const metrics = useMemo(() => {
    const activeStaff = state.staff.filter((s) => s.employmentState !== 'INACTIVE');
    const onDutyNow = activeStaff.filter((s) => staffClockStatus(s.uid) === 'ON_DUTY');
    const presentToday = activeStaff.filter((s) => state.punches.some((p) => p.staffUid === s.uid));
    const latePunches = state.punches.filter((p) => p.isLate);
    const pendingLeaves = state.leaves.filter((l) => l.state === 'PENDING');
    const draftPayroll = state.payLines.filter((p) => p.state === 'DRAFT');
    const finalizedPayroll = state.payLines.filter((p) => p.state === 'FINALIZED' || p.state === 'PAID');
    const pendingAttribution = state.commissions.filter((c) => c.attributionState === 'PENDING_REVIEW');
    const totalIncentivesPaise = state.commissions
      .filter((c) => c.attributionState === 'APPROVED')
      .reduce((s, c) => s + (c.kind === 'RETURN_CLAWBACK' ? -c.commissionPaise : c.commissionPaise), 0);
    const pendingOffboardingCount = state.offboarding.filter((o) => !o.cleared).length;

    return {
      totalStaffCount: state.staff.length,
      activeStaffCount: activeStaff.length,
      availabilityPct: Math.round((presentToday.length / Math.max(1, activeStaff.length)) * 100),
      presentTodayCount: presentToday.length,
      absentTodayCount: Math.max(0, activeStaff.length - presentToday.length),
      onDutyNowCount: onDutyNow.length,
      onDutyStaff: onDutyNow,
      attentionCount: latePunches.length + Math.max(0, activeStaff.length - presentToday.length),
      pendingLeavesCount: pendingLeaves.length,
      draftPayrollCount: draftPayroll.length,
      finalizedPayrollCount: finalizedPayroll.length,
      pendingAttributionCount: pendingAttribution.length,
      totalIncentivesPaise,
      pendingOffboardingCount,
    };
  }, [staffClockStatus, state.commissions, state.leaves, state.offboarding, state.payLines, state.punches, state.staff]);

  return {
    state,
    activeTab,
    setActiveTab,
    dirSection,
    setDirSection,
    paySection,
    setPaySection,
    docSection,
    setDocSection,
    selectedStaffUid,
    setSelectedStaffUid,
    metrics,
    helpers: {
      leaveBalanceDays,
      staffClockStatus,
    },
    handlers: {
      saveStaffProfile,
      setStaffEmploymentState,
      recordPunch,
      accrueLeave,
      applyLeave,
      reviewLeaveRequest,
      postSalaryDraft,
      finalizePayrollLock,
      markPayrollPaid,
      requestSalaryAdvance,
      recordCommissionOrBonus,
      reviewAttribution,
      saveSalesTarget,
      addStaffDocument,
      addOffboardingTask,
      toggleExitClearance,
      recordFullFinalSettlement,
      resetEmployeesDemo,
    },
  };
}
