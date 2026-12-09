import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActorRole, ToastNotice } from '../types/customers';
import {
  CashAuditEntry,
  CashDrawer,
  CashEntryType,
  CashLedgerEntry,
  CashSubModuleId,
  CashTransferKind,
  CashTransferRecord,
  DenominationCount,
  PaymentsTransfersSection,
  RegisterSession,
  RegisterShiftsSection,
  ShiftHandoverRecord,
} from '../types/cash';
import {
  INITIAL_CASH_AUDITS,
  INITIAL_CASH_ENTRIES,
  INITIAL_DRAWERS,
  INITIAL_HANDOVERS,
  INITIAL_SESSIONS,
  INITIAL_TRANSFERS,
} from '../data/mockCash';
import { formatRupeesFromPaise } from '../utils/formatters';

const CASH_STORAGE_KEY = 'kallah_pos_cash_desktop_v1';

interface PersistedCashState {
  drawers: CashDrawer[];
  sessions: RegisterSession[];
  entries: CashLedgerEntry[];
  handovers: ShiftHandoverRecord[];
  transfers: CashTransferRecord[];
  audits: CashAuditEntry[];
  eodFrozen: boolean;
}

function loadInitialCash(): PersistedCashState {
  try {
    const raw = localStorage.getItem(CASH_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedCashState>;
      if (Array.isArray(parsed.drawers) && parsed.drawers.length > 0) {
        return {
          drawers: parsed.drawers,
          sessions: parsed.sessions || INITIAL_SESSIONS,
          entries: parsed.entries || INITIAL_CASH_ENTRIES,
          handovers: parsed.handovers || INITIAL_HANDOVERS,
          transfers: parsed.transfers || INITIAL_TRANSFERS,
          audits: parsed.audits || INITIAL_CASH_AUDITS,
          eodFrozen: Boolean(parsed.eodFrozen),
        };
      }
    }
  } catch {
    // ignore
  }
  return {
    drawers: INITIAL_DRAWERS,
    sessions: INITIAL_SESSIONS,
    entries: INITIAL_CASH_ENTRIES,
    handovers: INITIAL_HANDOVERS,
    transfers: INITIAL_TRANSFERS,
    audits: INITIAL_CASH_AUDITS,
    eodFrozen: false,
  };
}

export function calcDenominationTotalPaise(d: DenominationCount): number {
  const rupees =
    d.n500 * 500 +
    d.n200 * 200 +
    d.n100 * 100 +
    d.n50 * 50 +
    d.n20 * 20 +
    d.n10 * 10 +
    d.coinsRupees;
  return Math.round(rupees * 100);
}

export function useCashModule(
  actorName: string,
  role: ActorRole,
  pushToast: (msg: string, tone?: ToastNotice['tone']) => void,
) {
  const [state, setState] = useState<PersistedCashState>(loadInitialCash);
  const [activeTab, setActiveTab] = useState<CashSubModuleId>('overview');
  const [registerSection, setRegisterSection] = useState<RegisterShiftsSection>('register');
  const [paymentsSection, setPaymentsSection] = useState<PaymentsTransfersSection>('payments');

  useEffect(() => {
    try {
      localStorage.setItem(CASH_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore
    }
  }, [state]);

  const appendAudit = useCallback(
    (action: string, refCode: string, detail: string): CashAuditEntry => ({
      uid: `ca-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      action,
      refCode,
      detail,
      actorName,
      eventMs: Date.now(),
    }),
    [actorName],
  );

  // Active open session helper (prioritize Main Counter if open)
  const openSessions = useMemo(
    () => state.sessions.filter((s) => s.state === 'OPEN'),
    [state.sessions],
  );

  const primaryOpenSession = useMemo(
    () => openSessions[0] || null,
    [openSessions],
  );

  // ── 1. Add Drawer (Multiple Drawers) ───────────────────────────────────
  const addDrawer = useCallback(
    (payload: {
      name: string;
      terminalLabel: string;
      assignedCashierUid: string;
      assignedCashierName: string;
      cashLimitRupees: number;
      note: string;
    }) => {
      if (role !== 'SUPERVISOR') {
        pushToast('Supervisor role required to configure additional cash drawers.', 'warning');
        return;
      }
      const code = `DRW-${String(state.drawers.length + 1).padStart(2, '0')}`;
      const drawer: CashDrawer = {
        uid: `drw-${Date.now()}`,
        code,
        name: payload.name.trim(),
        terminalLabel: payload.terminalLabel.trim() || `POS-WIN-0${state.drawers.length + 1}`,
        assignedCashierUid: payload.assignedCashierUid,
        assignedCashierName: payload.assignedCashierName,
        cashLimitPaise: Math.max(1000, payload.cashLimitRupees) * 100,
        isActive: true,
        note: payload.note.trim(),
      };
      setState((prev) => ({
        ...prev,
        drawers: [...prev.drawers, drawer],
        audits: [
          appendAudit('DRAWER_ADDED', code, `Configured ${drawer.name} (limit ${formatRupeesFromPaise(drawer.cashLimitPaise)})`),
          ...prev.audits,
        ],
      }));
      pushToast(`Added cash drawer ${drawer.name} (${code}).`);
    },
    [appendAudit, pushToast, role, state.drawers.length],
  );

  // ── 2. Assign Cashier ──────────────────────────────────────────────────
  const assignCashier = useCallback(
    (drawerUid: string, cashierUid: string, cashierName: string) => {
      if (role !== 'SUPERVISOR') {
        pushToast('Supervisor approval required to reassign drawer cashier.', 'warning');
        return;
      }
      const target = state.drawers.find((d) => d.uid === drawerUid);
      if (!target) return;
      setState((prev) => ({
        ...prev,
        drawers: prev.drawers.map((d) =>
          d.uid === drawerUid
            ? { ...d, assignedCashierUid: cashierUid, assignedCashierName: cashierName }
            : d,
        ),
        audits: [
          appendAudit('CASHIER_ASSIGNED', target.code, `${cashierName} assigned to ${target.name}`),
          ...prev.audits,
        ],
      }));
      pushToast(`${cashierName} assigned to ${target.name}.`);
    },
    [appendAudit, pushToast, role, state.drawers],
  );

  // ── 3. Open Register ───────────────────────────────────────────────────
  const openRegister = useCallback(
    (payload: {
      drawerUid: string;
      openingFloatRupees: number;
      note: string;
    }) => {
      if (state.eodFrozen) {
        pushToast('End-of-Day cash freeze is active. Unfreeze EOD before opening a new register.', 'warning');
        return;
      }
      const drawer = state.drawers.find((d) => d.uid === payload.drawerUid);
      if (!drawer) return;
      const alreadyOpen = state.sessions.some(
        (s) => s.drawerUid === drawer.uid && s.state === 'OPEN',
      );
      if (alreadyOpen) {
        pushToast(`${drawer.name} already has an open shift session.`, 'warning');
        return;
      }
      const openingPaise = Math.max(0, Math.round(payload.openingFloatRupees * 100));
      const sessionCode = `REG-2026-${410 + state.sessions.length}`;
      const sessionUid = `ses-${Date.now()}`;
      const session: RegisterSession = {
        uid: sessionUid,
        sessionCode,
        drawerUid: drawer.uid,
        drawerName: drawer.name,
        cashierUid: drawer.assignedCashierUid,
        cashierName: drawer.assignedCashierName,
        openingFloatPaise: openingPaise,
        expectedClosePaise: openingPaise,
        countedClosePaise: null,
        variancePaise: null,
        state: 'OPEN',
        blindClosed: false,
        openedAtMs: Date.now(),
      };
      const entry: CashLedgerEntry = {
        uid: `ce-${Date.now()}`,
        voucherNo: `CV-2026-${816 + state.entries.length}`,
        sessionUid,
        drawerUid: drawer.uid,
        drawerName: drawer.name,
        type: 'OPENING_FLOAT',
        direction: 'IN',
        amountPaise: openingPaise,
        counterparty: 'Branch Safe Float',
        sourceModule: 'cash',
        sourceRef: sessionCode,
        note: payload.note.trim() || 'Shift opening float counted',
        actorName,
        eventMs: Date.now(),
      };
      setState((prev) => ({
        ...prev,
        sessions: [session, ...prev.sessions],
        entries: [entry, ...prev.entries],
        audits: [
          appendAudit('REGISTER_OPENED', sessionCode, `${drawer.name} opened by ${drawer.assignedCashierName} with ${formatRupeesFromPaise(openingPaise)}`),
          ...prev.audits,
        ],
      }));
      pushToast(`Opened ${drawer.name} (${sessionCode}) with ${formatRupeesFromPaise(openingPaise)} float.`);
    },
    [actorName, appendAudit, pushToast, state.drawers, state.entries.length, state.eodFrozen, state.sessions],
  );

  // ── 4. Blind Cash Close Register ───────────────────────────────────────
  const closeRegister = useCallback(
    (payload: {
      sessionUid: string;
      denominations: DenominationCount;
      closingNote: string;
    }) => {
      const session = state.sessions.find((s) => s.uid === payload.sessionUid);
      if (!session || session.state !== 'OPEN') return;
      const countedPaise = calcDenominationTotalPaise(payload.denominations);
      const variancePaise = countedPaise - session.expectedClosePaise;
      const needsApproval = variancePaise !== 0;

      setState((prev) => ({
        ...prev,
        sessions: prev.sessions.map((s) =>
          s.uid === session.uid
            ? {
                ...s,
                countedClosePaise: countedPaise,
                variancePaise,
                blindClosed: true,
                closedAtMs: Date.now(),
                closingNote: payload.closingNote.trim() || 'Blind denomination count submitted',
                denominations: payload.denominations,
                state: needsApproval ? 'PENDING_VARIANCE_APPROVAL' : 'CLOSED',
                varianceApprovedBy: needsApproval ? undefined : actorName,
                varianceDecisionNote: needsApproval ? undefined : 'Exact match — auto-closed.',
              }
            : s,
        ),
        audits: [
          appendAudit(
            needsApproval ? 'BLIND_CLOSE_VARIANCE' : 'REGISTER_CLOSED',
            session.sessionCode,
            `${session.drawerName} counted ${formatRupeesFromPaise(countedPaise)} vs expected ${formatRupeesFromPaise(session.expectedClosePaise)} (variance ${variancePaise >= 0 ? '+' : ''}${formatRupeesFromPaise(variancePaise)})`,
          ),
          ...prev.audits,
        ],
      }));

      if (needsApproval) {
        pushToast(
          `${session.sessionCode} closed with variance ${variancePaise >= 0 ? '+' : ''}${formatRupeesFromPaise(variancePaise)} — sent to Supervisor Variance Queue.`,
          'warning',
        );
      } else {
        pushToast(`${session.sessionCode} closed with exact zero variance!`);
      }
    },
    [actorName, appendAudit, pushToast, state.sessions],
  );

  // ── 5. Variance Approval (Supervisor Gate) ─────────────────────────────
  const approveVariance = useCallback(
    (sessionUid: string, decision: 'APPROVE' | 'RECOUNT', note: string) => {
      if (role !== 'SUPERVISOR') {
        pushToast('Supervisor authority required to approve or reject drawer variance.', 'warning');
        return;
      }
      const session = state.sessions.find((s) => s.uid === sessionUid);
      if (!session) return;

      setState((prev) => ({
        ...prev,
        sessions: prev.sessions.map((s) =>
          s.uid === sessionUid
            ? decision === 'APPROVE'
              ? {
                  ...s,
                  state: 'CLOSED',
                  varianceApprovedBy: actorName,
                  varianceDecisionNote: note.trim() || 'Variance accepted & posted to reconciliation ledger.',
                }
              : {
                  ...s,
                  state: 'OPEN',
                  countedClosePaise: null,
                  variancePaise: null,
                  closingNote: `Recount ordered by ${actorName}: ${note.trim() || 'Verify physical notes again'}`,
                }
            : s,
        ),
        audits: [
          appendAudit(
            decision === 'APPROVE' ? 'VARIANCE_APPROVED' : 'VARIANCE_RECOUNT_ORDERED',
            session.sessionCode,
            `${session.drawerName}: ${note.trim() || decision}`,
          ),
          ...prev.audits,
        ],
      }));
      pushToast(
        decision === 'APPROVE'
          ? `Approved variance on ${session.sessionCode} — session finalized.`
          : `Reopened ${session.sessionCode} for cashier recount.`,
        decision === 'APPROVE' ? 'success' : 'info',
      );
    },
    [actorName, appendAudit, pushToast, role, state.sessions],
  );

  // ── 6. Post Operational Cash Entry (All 8 Canonical Cash In/Out Flows) ─
  const postOperationalCash = useCallback(
    (payload: {
      drawerUid?: string;
      type: CashEntryType;
      amountPaise: number;
      counterparty: string;
      sourceModule?: CashLedgerEntry['sourceModule'];
      sourceRef?: string;
      note: string;
    }): boolean => {
      if (state.eodFrozen) {
        pushToast('End-of-Day cash freeze is active — cash entries are temporarily locked.', 'warning');
        return false;
      }
      const targetSession = payload.drawerUid
        ? state.sessions.find((s) => s.drawerUid === payload.drawerUid && s.state === 'OPEN')
        : state.sessions.find((s) => s.state === 'OPEN');

      if (!targetSession) {
        pushToast('No open cash register session found. Open a drawer first.', 'warning');
        return false;
      }

      const direction: 'IN' | 'OUT' =
        payload.type === 'OPENING_FLOAT' ||
        payload.type === 'MANUAL_CASH_IN' ||
        payload.type === 'SALE_COLLECTION' ||
        payload.type === 'CUSTOMER_ADVANCE'
          ? 'IN'
          : 'OUT';

      const amt = Math.max(0, Math.round(payload.amountPaise));
      if (amt <= 0) return false;

      if (direction === 'OUT' && amt > targetSession.expectedClosePaise) {
        pushToast(
          `Insufficient cash in ${targetSession.drawerName} (${formatRupeesFromPaise(targetSession.expectedClosePaise)} available).`,
          'warning',
        );
        return false;
      }

      const voucherNo = `CV-2026-${816 + state.entries.length + Math.floor(Math.random() * 2)}`;
      const entry: CashLedgerEntry = {
        uid: `ce-${Date.now()}-${Math.random().toString(36).slice(2, 4)}`,
        voucherNo,
        sessionUid: targetSession.uid,
        drawerUid: targetSession.drawerUid,
        drawerName: targetSession.drawerName,
        type: payload.type,
        direction,
        amountPaise: amt,
        counterparty: payload.counterparty.trim() || 'Counter Cash',
        sourceModule: payload.sourceModule || 'cash',
        sourceRef: payload.sourceRef?.trim() || voucherNo,
        note: payload.note.trim() || payload.type.replace(/_/g, ' '),
        actorName,
        eventMs: Date.now(),
      };

      const nextBalance =
        targetSession.expectedClosePaise + (direction === 'IN' ? amt : -amt);

      setState((prev) => ({
        ...prev,
        entries: [entry, ...prev.entries],
        sessions: prev.sessions.map((s) =>
          s.uid === targetSession.uid ? { ...s, expectedClosePaise: nextBalance } : s,
        ),
        audits: [
          appendAudit(
            payload.type,
            voucherNo,
            `${direction} ${formatRupeesFromPaise(amt)} · ${entry.counterparty} (${targetSession.drawerName})`,
          ),
          ...prev.audits,
        ],
      }));

      pushToast(
        `${voucherNo}: ${direction === 'IN' ? '+' : '-'}${formatRupeesFromPaise(amt)} posted to ${targetSession.drawerName}.`,
      );
      return true;
    },
    [actorName, appendAudit, pushToast, state.entries.length, state.eodFrozen, state.sessions],
  );

  // ── 7. Shift Handover Request, Receiver Acceptance & Emergency Reassign ─
  const requestShiftHandover = useCallback(
    (payload: {
      drawerUid: string;
      toCashierName: string;
      countedRupees: number;
      note: string;
    }) => {
      const ses = state.sessions.find(
        (s) => s.drawerUid === payload.drawerUid && s.state === 'OPEN',
      );
      if (!ses) {
        pushToast('Drawer must have an OPEN session to request a shift handover.', 'warning');
        return;
      }
      const handoverCode = `SH-2026-${119 + state.handovers.length}`;
      const rec: ShiftHandoverRecord = {
        uid: `hnd-${Date.now()}`,
        handoverCode,
        drawerUid: ses.drawerUid,
        drawerName: ses.drawerName,
        fromCashierName: ses.cashierName,
        toCashierName: payload.toCashierName,
        expectedPaise: ses.expectedClosePaise,
        countedPaise: Math.round(payload.countedRupees * 100),
        state: 'PENDING',
        note: payload.note.trim() || 'Routine shift changeover handover',
        createdAtMs: Date.now(),
      };
      setState((prev) => ({
        ...prev,
        handovers: [rec, ...prev.handovers],
        audits: [
          appendAudit('HANDOVER_REQUESTED', handoverCode, `${ses.cashierName} → ${payload.toCashierName} on ${ses.drawerName}`),
          ...prev.audits,
        ],
      }));
      pushToast(`Shift handover ${handoverCode} sent to ${payload.toCashierName} for acceptance.`);
    },
    [appendAudit, pushToast, state.handovers.length, state.sessions],
  );

  const acceptShiftHandover = useCallback(
    (handoverUid: string, decision: 'ACCEPTED' | 'REJECTED') => {
      const target = state.handovers.find((h) => h.uid === handoverUid);
      if (!target || target.state !== 'PENDING') return;
      setState((prev) => ({
        ...prev,
        handovers: prev.handovers.map((h) =>
          h.uid === handoverUid
            ? { ...h, state: decision, resolvedAtMs: Date.now(), resolvedBy: actorName }
            : h,
        ),
        sessions:
          decision === 'ACCEPTED'
            ? prev.sessions.map((s) =>
                s.drawerUid === target.drawerUid && s.state === 'OPEN'
                  ? { ...s, cashierName: target.toCashierName }
                  : s,
              )
            : prev.sessions,
        drawers:
          decision === 'ACCEPTED'
            ? prev.drawers.map((d) =>
                d.uid === target.drawerUid ? { ...d, assignedCashierName: target.toCashierName } : d,
              )
            : prev.drawers,
        audits: [
          appendAudit(
            decision === 'ACCEPTED' ? 'HANDOVER_ACCEPTED' : 'HANDOVER_REJECTED',
            target.handoverCode,
            `${target.drawerName} handover ${decision.toLowerCase()} by ${actorName}`,
          ),
          ...prev.audits,
        ],
      }));
      pushToast(
        decision === 'ACCEPTED'
          ? `Handover ${target.handoverCode} accepted — ${target.toCashierName} now owns ${target.drawerName}.`
          : `Handover ${target.handoverCode} rejected — remains with ${target.fromCashierName}.`,
        decision === 'ACCEPTED' ? 'success' : 'warning',
      );
    },
    [actorName, appendAudit, pushToast, state.handovers],
  );

  const emergencyReassignShift = useCallback(
    (drawerUid: string, newCashierName: string, reason: string) => {
      if (role !== 'SUPERVISOR') {
        pushToast('Supervisor authority required for emergency shift reassignment.', 'warning');
        return;
      }
      const ses = state.sessions.find((s) => s.drawerUid === drawerUid && s.state === 'OPEN');
      if (!ses) {
        pushToast('Select an OPEN drawer session for emergency reassignment.', 'warning');
        return;
      }
      const code = `EMR-2026-${119 + state.handovers.length}`;
      const rec: ShiftHandoverRecord = {
        uid: `hnd-${Date.now()}`,
        handoverCode: code,
        drawerUid: ses.drawerUid,
        drawerName: ses.drawerName,
        fromCashierName: ses.cashierName,
        toCashierName: newCashierName,
        expectedPaise: ses.expectedClosePaise,
        countedPaise: ses.expectedClosePaise,
        state: 'EMERGENCY_REASSIGNED',
        note: `Emergency override: ${reason.trim()}`,
        createdAtMs: Date.now(),
        resolvedAtMs: Date.now(),
        resolvedBy: actorName,
      };
      setState((prev) => ({
        ...prev,
        handovers: [rec, ...prev.handovers],
        sessions: prev.sessions.map((s) =>
          s.uid === ses.uid ? { ...s, cashierName: newCashierName } : s,
        ),
        drawers: prev.drawers.map((d) =>
          d.uid === drawerUid ? { ...d, assignedCashierName: newCashierName } : d,
        ),
        audits: [
          appendAudit('EMERGENCY_REASSIGN', code, `${ses.drawerName} reassigned ${ses.cashierName} → ${newCashierName}: ${reason.trim()}`),
          ...prev.audits,
        ],
      }));
      pushToast(`Emergency shift override completed: ${newCashierName} assigned to ${ses.drawerName}.`, 'warning');
    },
    [actorName, appendAudit, pushToast, role, state.handovers.length, state.sessions],
  );

  // ── 8. Safe Drops, Bank Deposits & Inter-Branch Handoffs ───────────────
  const requestTransfer = useCallback(
    (payload: {
      kind: CashTransferKind;
      drawerUid: string;
      amountRupees: number;
      destination: string;
      referenceNo: string;
      note: string;
    }) => {
      const ses = state.sessions.find(
        (s) => s.drawerUid === payload.drawerUid && s.state === 'OPEN',
      );
      const drawer = state.drawers.find((d) => d.uid === payload.drawerUid);
      if (!drawer) return;
      const amtPaise = Math.round(payload.amountRupees * 100);
      if (amtPaise <= 0) return;
      if (ses && amtPaise > ses.expectedClosePaise) {
        pushToast(
          `Transfer exceeds ${drawer.name} expected balance (${formatRupeesFromPaise(ses.expectedClosePaise)}).`,
          'warning',
        );
        return;
      }
      const transferCode = `CTR-2026-${62 + state.transfers.length}`;
      const trf: CashTransferRecord = {
        uid: `trf-${Date.now()}`,
        transferCode,
        kind: payload.kind,
        drawerUid: drawer.uid,
        drawerName: drawer.name,
        amountPaise: amtPaise,
        destination: payload.destination.trim(),
        referenceNo: payload.referenceNo.trim() || transferCode,
        state: 'REQUESTED',
        requestedBy: actorName,
        requestedAtMs: Date.now(),
        note: payload.note.trim(),
      };
      setState((prev) => ({
        ...prev,
        transfers: [trf, ...prev.transfers],
        audits: [
          appendAudit('TRANSFER_REQUESTED', transferCode, `${payload.kind.replace(/_/g, ' ')} ${formatRupeesFromPaise(amtPaise)} → ${trf.destination}`),
          ...prev.audits,
        ],
      }));
      pushToast(`Cash transfer ${transferCode} (${formatRupeesFromPaise(amtPaise)}) queued for Supervisor approval.`);
    },
    [actorName, appendAudit, pushToast, state.drawers, state.sessions, state.transfers.length],
  );

  const approveTransfer = useCallback(
    (transferUid: string, decision: 'APPROVED' | 'REJECTED') => {
      if (role !== 'SUPERVISOR') {
        pushToast('Supervisor approval required for safe drops, bank deposits, and inter-branch handoffs.', 'warning');
        return;
      }
      const trf = state.transfers.find((t) => t.uid === transferUid);
      if (!trf || trf.state !== 'REQUESTED') return;

      const entryType: CashEntryType =
        trf.kind === 'DRAWER_TO_MANAGER'
          ? 'SAFE_DROP'
          : trf.kind === 'BANK_DEPOSIT'
            ? 'BANK_DEPOSIT'
            : 'INTERBRANCH_HANDOFF';

      const openSes = state.sessions.find(
        (s) => s.drawerUid === trf.drawerUid && s.state === 'OPEN',
      );

      setState((prev) => {
        const nextEntries = [...prev.entries];
        const nextSessions = prev.sessions.map((s) => {
          if (decision === 'APPROVED' && openSes && s.uid === openSes.uid) {
            return { ...s, expectedClosePaise: Math.max(0, s.expectedClosePaise - trf.amountPaise) };
          }
          return s;
        });
        if (decision === 'APPROVED' && openSes) {
          nextEntries.unshift({
            uid: `ce-${Date.now()}`,
            voucherNo: `CV-2026-${816 + prev.entries.length}`,
            sessionUid: openSes.uid,
            drawerUid: trf.drawerUid,
            drawerName: trf.drawerName,
            type: entryType,
            direction: 'OUT',
            amountPaise: trf.amountPaise,
            counterparty: trf.destination,
            sourceModule: 'cash',
            sourceRef: trf.transferCode,
            note: trf.note || `Approved ${trf.kind.replace(/_/g, ' ')}`,
            actorName,
            eventMs: Date.now(),
          });
        }
        return {
          ...prev,
          transfers: prev.transfers.map((t) =>
            t.uid === transferUid
              ? {
                  ...t,
                  state:
                    decision === 'APPROVED' && trf.kind === 'DRAWER_TO_MANAGER'
                      ? 'SETTLED_VERIFIED'
                      : decision,
                  approvedBy: actorName,
                  approvedAtMs: Date.now(),
                  verifiedAtMs:
                    decision === 'APPROVED' && trf.kind === 'DRAWER_TO_MANAGER'
                      ? Date.now()
                      : undefined,
                }
              : t,
          ),
          sessions: nextSessions,
          entries: nextEntries,
          audits: [
            appendAudit(
              decision === 'APPROVED' ? 'TRANSFER_APPROVED' : 'TRANSFER_REJECTED',
              trf.transferCode,
              `${formatRupeesFromPaise(trf.amountPaise)} to ${trf.destination} ${decision.toLowerCase()}`,
            ),
            ...prev.audits,
          ],
        };
      });

      pushToast(
        decision === 'APPROVED'
          ? `Approved ${trf.transferCode} (${formatRupeesFromPaise(trf.amountPaise)}) — drawer balance updated.`
          : `Rejected transfer request ${trf.transferCode}.`,
        decision === 'APPROVED' ? 'success' : 'info',
      );
    },
    [actorName, appendAudit, pushToast, role, state.sessions, state.transfers],
  );

  const verifyBankSettlement = useCallback(
    (transferUid: string, bankSlipRef: string) => {
      if (role !== 'SUPERVISOR') {
        pushToast('Supervisor role required to verify bank/branch cash settlement.', 'warning');
        return;
      }
      const trf = state.transfers.find((t) => t.uid === transferUid);
      if (!trf || trf.state !== 'APPROVED') return;
      setState((prev) => ({
        ...prev,
        transfers: prev.transfers.map((t) =>
          t.uid === transferUid
            ? {
                ...t,
                state: 'SETTLED_VERIFIED',
                bankSettlementRef: bankSlipRef.trim() || t.referenceNo,
                verifiedAtMs: Date.now(),
              }
            : t,
        ),
        audits: [
          appendAudit(
            'BANK_SETTLEMENT_VERIFIED',
            trf.transferCode,
            `Verified ${formatRupeesFromPaise(trf.amountPaise)} settlement ref ${bankSlipRef.trim() || trf.referenceNo}`,
          ),
          ...prev.audits,
        ],
      }));
      pushToast(`Settlement verified for ${trf.transferCode} (${bankSlipRef.trim() || trf.referenceNo}).`);
    },
    [appendAudit, pushToast, role, state.transfers],
  );

  // ── 9. End-of-Day Cash Close & Freeze Toggle ───────────────────────────
  const toggleEodFreeze = useCallback(() => {
    if (role !== 'SUPERVISOR') {
      pushToast('Supervisor authority required to run or unlock End-of-Day Cash Close.', 'warning');
      return;
    }
    setState((prev) => {
      const next = !prev.eodFrozen;
      return {
        ...prev,
        eodFrozen: next,
        audits: [
          appendAudit(
            next ? 'EOD_CASH_FROZEN' : 'EOD_CASH_UNFROZEN',
            'EOD-CLOSE',
            next
              ? 'End-of-Day branch cash book finalized & locked.'
              : 'End-of-Day cash lock released for next shift.',
          ),
          ...prev.audits,
        ],
      };
    });
    pushToast(
      state.eodFrozen
        ? 'End-of-Day Cash lock released.'
        : 'End-of-Day Cash Close finalized & drawer postings locked.',
      'info',
    );
  }, [appendAudit, pushToast, role, state.eodFrozen]);

  const resetCashDemo = useCallback(() => {
    try {
      localStorage.removeItem(CASH_STORAGE_KEY);
    } catch {
      // ignore
    }
    setState({
      drawers: INITIAL_DRAWERS,
      sessions: INITIAL_SESSIONS,
      entries: INITIAL_CASH_ENTRIES,
      handovers: INITIAL_HANDOVERS,
      transfers: INITIAL_TRANSFERS,
      audits: INITIAL_CASH_AUDITS,
      eodFrozen: false,
    });
  }, []);

  // ── Derived Metrics ────────────────────────────────────────────────────
  const metrics = useMemo(() => {
    const totalExpectedInOpenDrawersPaise = openSessions.reduce(
      (s, ses) => s + ses.expectedClosePaise,
      0,
    );
    const totalCashInPaise = state.entries
      .filter((e) => e.direction === 'IN' && e.type !== 'OPENING_FLOAT')
      .reduce((s, e) => s + e.amountPaise, 0);
    const totalCashOutPaise = state.entries
      .filter((e) => e.direction === 'OUT')
      .reduce((s, e) => s + e.amountPaise, 0);
    const pendingVarianceSessions = state.sessions.filter(
      (s) => s.state === 'PENDING_VARIANCE_APPROVAL',
    );
    const pendingHandovers = state.handovers.filter((h) => h.state === 'PENDING');
    const pendingTransfers = state.transfers.filter((t) => t.state === 'REQUESTED');
    const pendingBankSettlements = state.transfers.filter((t) => t.state === 'APPROVED');
    const totalVariancePaise = state.sessions.reduce(
      (s, ses) => s + (ses.variancePaise || 0),
      0,
    );

    const overLimitSessions = openSessions.filter((ses) => {
      const drw = state.drawers.find((d) => d.uid === ses.drawerUid);
      return drw && ses.expectedClosePaise >= drw.cashLimitPaise;
    });

    const totalPendingApprovals =
      pendingVarianceSessions.length + pendingHandovers.length + pendingTransfers.length;

    return {
      openSessions,
      primaryOpenSession,
      totalExpectedInOpenDrawersPaise,
      totalCashInPaise,
      totalCashOutPaise,
      totalVariancePaise,
      pendingVarianceSessions,
      pendingHandovers,
      pendingTransfers,
      pendingBankSettlements,
      overLimitSessions,
      totalPendingApprovals,
    };
  }, [openSessions, primaryOpenSession, state.drawers, state.entries, state.handovers, state.sessions, state.transfers]);

  return {
    state,
    activeTab,
    setActiveTab,
    registerSection,
    setRegisterSection,
    paymentsSection,
    setPaymentsSection,
    metrics,
    handlers: {
      addDrawer,
      assignCashier,
      openRegister,
      closeRegister,
      approveVariance,
      postOperationalCash,
      requestShiftHandover,
      acceptShiftHandover,
      emergencyReassignShift,
      requestTransfer,
      approveTransfer,
      verifyBankSettlement,
      toggleEodFreeze,
      resetCashDemo,
    },
  };
}
