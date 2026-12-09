import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActorRole, ToastNotice } from '../types/customers';
import {
  AssetAuditEntry,
  AssetConditionState,
  AssetCustodyLog,
  AssetMaintenanceAmcSection,
  AssetOperationalAlert,
  AssetRecord,
  AssetRegisterCustodySection,
  AssetsSubModuleId,
  MaintenanceWorkOrder,
  WarrantyClaimRecord,
} from '../types/assets';
import {
  INITIAL_ASSETS,
  INITIAL_ASSET_ALERTS,
  INITIAL_ASSET_AUDITS,
  INITIAL_CUSTODY_LOGS,
  INITIAL_WARRANTY_CLAIMS,
  INITIAL_WORK_ORDERS,
} from '../data/mockAssets';
import { formatRupeesFromPaise } from '../utils/formatters';

const ASSETS_STORAGE_KEY = 'kallah_pos_assets_desktop_v1';

interface PersistedAssetsState {
  assets: AssetRecord[];
  workOrders: MaintenanceWorkOrder[];
  custodyLogs: AssetCustodyLog[];
  warrantyClaims: WarrantyClaimRecord[];
  alerts: AssetOperationalAlert[];
  audits: AssetAuditEntry[];
}

function loadInitialAssets(): PersistedAssetsState {
  try {
    const raw = localStorage.getItem(ASSETS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedAssetsState>;
      if (Array.isArray(parsed.assets) && parsed.assets.length > 0) {
        return {
          assets: parsed.assets,
          workOrders: parsed.workOrders || INITIAL_WORK_ORDERS,
          custodyLogs: parsed.custodyLogs || INITIAL_CUSTODY_LOGS,
          warrantyClaims: parsed.warrantyClaims || INITIAL_WARRANTY_CLAIMS,
          alerts: parsed.alerts || INITIAL_ASSET_ALERTS,
          audits: parsed.audits || INITIAL_ASSET_AUDITS,
        };
      }
    }
  } catch {
    // ignore
  }
  return {
    assets: INITIAL_ASSETS,
    workOrders: INITIAL_WORK_ORDERS,
    custodyLogs: INITIAL_CUSTODY_LOGS,
    warrantyClaims: INITIAL_WARRANTY_CLAIMS,
    alerts: INITIAL_ASSET_ALERTS,
    audits: INITIAL_ASSET_AUDITS,
  };
}

export interface MaintenanceExpenseHandoffCallback {
  (payload: {
    category: string;
    title: string;
    vendorName: string;
    ownership: 'BRANCH_OPERATING';
    amountRupees: number;
    taxRupees: number;
    paymentMode: 'BANK_TRANSFER';
    receiptFileName: string;
    sourceCostLink: string;
    note: string;
  }): void;
}

export function useAssetsModule(
  actorName: string,
  role: ActorRole,
  onRecognizeMaintenanceExpense: MaintenanceExpenseHandoffCallback,
  pushToast: (msg: string, tone?: ToastNotice['tone']) => void,
) {
  const [state, setState] = useState<PersistedAssetsState>(loadInitialAssets);
  const [activeTab, setActiveTab] = useState<AssetsSubModuleId>('overview');
  const [regSection, setRegSection] = useState<AssetRegisterCustodySection>('register');
  const [maintSection, setMaintSection] = useState<AssetMaintenanceAmcSection>('work_orders');

  useEffect(() => {
    try {
      localStorage.setItem(ASSETS_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore
    }
  }, [state]);

  const appendAudit = useCallback(
    (refCode: string, action: string, detail: string): AssetAuditEntry => ({
      uid: `aa-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      refCode,
      action,
      detail,
      actorName,
      eventMs: Date.now(),
    }),
    [actorName],
  );

  // 1. Register new durable equipment (with duplicate serial guard)
  const registerAsset = useCallback(
    (payload: {
      name: string;
      category: AssetRecord['category'];
      serialNo: string;
      locationZone: string;
      purchaseCostRupees: number;
      usefulLifeMonths: number;
      purchaseRefNo: string;
      vendorName: string;
      custodianStaffName: string;
      custodianEmpCode: string;
      warrantyExpiryLabel: string;
    }) => {
      if (role !== 'SUPERVISOR') {
        pushToast('Supervisor role required to register durable branch assets.', 'warning');
        return false;
      }
      const dup = state.assets.some(
        (a) => a.serialNo.trim().toLowerCase() === payload.serialNo.trim().toLowerCase(),
      );
      if (dup) {
        pushToast(`Duplicate serial number "${payload.serialNo}" already exists in Asset Register.`, 'warning');
        return false;
      }
      const seq = String(state.assets.length + 1).padStart(3, '0');
      const assetCode = `AST-EQP-${seq}`;
      const created: AssetRecord = {
        uid: `ast-${Date.now()}`,
        assetCode,
        qrTag: `QR-BRCHN01-${assetCode.replace(/-/g, '')}`,
        name: payload.name.trim(),
        category: payload.category,
        serialNo: payload.serialNo.trim(),
        locationZone: payload.locationZone.trim(),
        conditionState: 'WORKING',
        purchaseDateLabel: '09 Dec 2026',
        usefulLifeMonths: Math.max(12, payload.usefulLifeMonths),
        ageMonths: 0,
        purchaseCostPaise: Math.round(payload.purchaseCostRupees * 100),
        salvageValuePaise: Math.round(payload.purchaseCostRupees * 10),
        depreciationMethod: 'STRAIGHT_LINE',
        purchaseRefNo: payload.purchaseRefNo.trim() || 'PO-LEGACY',
        vendorName: payload.vendorName.trim() || 'Authorized Vendor',
        custodianStaffName: payload.custodianStaffName,
        custodianEmpCode: payload.custodianEmpCode,
        warrantyExpiryLabel: payload.warrantyExpiryLabel.trim() || '09 Dec 2027 (Active)',
        warrantyActive: true,
        preventiveIntervalDays: 90,
        nextServiceDueLabel: '09 Mar 2027',
        serviceOverdue: false,
      };
      setState((prev) => ({
        ...prev,
        assets: [created, ...prev.assets],
        audits: [
          appendAudit(
            assetCode,
            'ASSET_REGISTERED',
            `Registered ${created.name} (S/N ${created.serialNo}) at ${created.locationZone}.`,
          ),
          ...prev.audits,
        ],
      }));
      pushToast(`Registered ${created.name} (${assetCode}) with QR tag ${created.qrTag}.`);
      return true;
    },
    [appendAudit, pushToast, role, state.assets],
  );

  // 2. Report equipment fault & create maintenance work order
  const reportFaultWorkOrder = useCallback(
    (payload: {
      assetUid: string;
      kind: MaintenanceWorkOrder['kind'];
      priority: MaintenanceWorkOrder['priority'];
      faultSummary: string;
      assignedTechnician: string;
      isExternalVendor: boolean;
      markOutOfService: boolean;
      coveredByWarrantyOrAmc: boolean;
    }) => {
      const asset = state.assets.find((a) => a.uid === payload.assetUid);
      if (!asset) return;
      const woCode = `WO-2026-${109 + state.workOrders.length}`;
      const created: MaintenanceWorkOrder = {
        uid: `wo-${Date.now()}`,
        woCode,
        assetUid: asset.uid,
        assetName: asset.name,
        assetCode: asset.assetCode,
        kind: payload.kind,
        priority: payload.priority,
        state: 'OPEN',
        faultSummary: payload.faultSummary.trim(),
        assignedTechnician: payload.assignedTechnician.trim() || asset.vendorName,
        isExternalVendor: payload.isExternalVendor,
        reportedBy: actorName,
        reportedAtMs: Date.now(),
        downtimeHours: payload.markOutOfService ? 1 : 0,
        serviceChargePaise: 0,
        expenseRecognized: false,
        coveredByWarrantyOrAmc: payload.coveredByWarrantyOrAmc,
      };
      setState((prev) => ({
        ...prev,
        workOrders: [created, ...prev.workOrders],
        assets: prev.assets.map((a) =>
          a.uid === asset.uid
            ? {
                ...a,
                conditionState: payload.markOutOfService
                  ? 'OUT_OF_SERVICE'
                  : a.conditionState === 'WORKING'
                    ? 'ATTENTION'
                    : a.conditionState,
              }
            : a,
        ),
        alerts: payload.markOutOfService
          ? [
              {
                uid: `alt-${Date.now()}`,
                assetCode: asset.assetCode,
                assetName: asset.name,
                kind: 'OUT_OF_SERVICE',
                severity: 'CRITICAL',
                message: `${woCode} opened: ${payload.faultSummary.trim()}`,
                state: 'ACTIVE',
                updatedAtMs: Date.now(),
              },
              ...prev.alerts,
            ]
          : prev.alerts,
        audits: [
          appendAudit(
            woCode,
            'WORK_ORDER_CREATED',
            `${asset.assetCode} (${payload.priority}): ${payload.faultSummary.trim()}`,
          ),
          ...prev.audits,
        ],
      }));
      pushToast(`Work order ${woCode} opened for ${asset.name}.`);
    },
    [actorName, appendAudit, pushToast, state.assets, state.workOrders.length],
  );

  // 3. Complete work order, log downtime & charge evidence, optionally hand off to Expenses
  const completeWorkOrder = useCallback(
    (payload: {
      woUid: string;
      downtimeHours: number;
      serviceChargeRupees: number;
      sparePartNote: string;
      completionNote: string;
      handoffToExpenses: boolean;
    }) => {
      const wo = state.workOrders.find((w) => w.uid === payload.woUid);
      if (!wo || wo.state === 'COMPLETED') return;
      const chargePaise = Math.max(0, Math.round(payload.serviceChargeRupees * 100));

      let recognized = false;
      if (payload.handoffToExpenses && chargePaise > 0 && !wo.coveredByWarrantyOrAmc) {
        onRecognizeMaintenanceExpense({
          category: 'Repairs & Maintenance',
          title: `${wo.woCode} — ${wo.assetName}`,
          vendorName: wo.assignedTechnician,
          ownership: 'BRANCH_OPERATING',
          amountRupees: payload.serviceChargeRupees,
          taxRupees: 0,
          paymentMode: 'BANK_TRANSFER',
          receiptFileName: `${wo.woCode}_service_bill.pdf`,
          sourceCostLink: wo.woCode,
          note: `Maintenance charge handoff from Assets (${wo.assetCode}): ${payload.completionNote}`,
        });
        recognized = true;
      }

      setState((prev) => ({
        ...prev,
        workOrders: prev.workOrders.map((w) =>
          w.uid === wo.uid
            ? {
                ...w,
                state: 'COMPLETED',
                completedAtMs: Date.now(),
                downtimeHours: Math.max(0, payload.downtimeHours),
                serviceChargePaise: chargePaise,
                sparePartNote: payload.sparePartNote.trim() || w.sparePartNote,
                completionNote: payload.completionNote.trim(),
                expenseRecognized: recognized,
              }
            : w,
        ),
        assets: prev.assets.map((a) =>
          a.uid === wo.assetUid
            ? {
                ...a,
                conditionState: 'WORKING',
                serviceOverdue: false,
                nextServiceDueLabel: '09 Mar 2027',
                amcVisitsUsed:
                  wo.coveredByWarrantyOrAmc && a.amcVisitsTotal
                    ? Math.min(a.amcVisitsTotal, (a.amcVisitsUsed || 0) + 1)
                    : a.amcVisitsUsed,
              }
            : a,
        ),
        audits: [
          appendAudit(
            wo.woCode,
            'WORK_ORDER_COMPLETED',
            `Completed with ${payload.downtimeHours}h downtime · Cost ${formatRupeesFromPaise(chargePaise)}${recognized ? ' (sent to Expenses)' : ''}.`,
          ),
          ...prev.audits,
        ],
      }));
      pushToast(
        recognized
          ? `${wo.woCode} completed — ${wo.assetName} restored & repair bill handed off to Expenses.`
          : `${wo.woCode} completed — ${wo.assetName} returned to WORKING state.`,
      );
    },
    [appendAudit, onRecognizeMaintenanceExpense, pushToast, state.workOrders],
  );

  // 4. Staff custody assignment / relocation / return / missing escalation
  const recordCustodyAction = useCallback(
    (payload: {
      assetUid: string;
      action: AssetCustodyLog['action'];
      toHolder: string;
      toEmpCode: string;
      zone: string;
      conditionNote: string;
    }) => {
      const asset = state.assets.find((a) => a.uid === payload.assetUid);
      if (!asset) return;
      const log: AssetCustodyLog = {
        uid: `cst-${Date.now()}`,
        assetUid: asset.uid,
        assetCode: asset.assetCode,
        assetName: asset.name,
        action: payload.action,
        fromHolder: `${asset.custodianStaffName} (${asset.custodianEmpCode})`,
        toHolder: `${payload.toHolder} (${payload.toEmpCode})`,
        zone: payload.zone.trim() || asset.locationZone,
        conditionNote: payload.conditionNote.trim() || 'Handover checklist verified.',
        actorName,
        eventMs: Date.now(),
      };
      setState((prev) => ({
        ...prev,
        assets: prev.assets.map((a) =>
          a.uid === asset.uid
            ? {
                ...a,
                custodianStaffName: payload.toHolder,
                custodianEmpCode: payload.toEmpCode,
                locationZone: payload.zone.trim() || a.locationZone,
                conditionState:
                  payload.action === 'MISSING_REPORTED' ? 'OUT_OF_SERVICE' : a.conditionState,
              }
            : a,
        ),
        custodyLogs: [log, ...prev.custodyLogs],
        audits: [
          appendAudit(
            asset.assetCode,
            `CUSTODY_${payload.action}`,
            `${asset.name} -> ${payload.toHolder} (${payload.zone || asset.locationZone})`,
          ),
          ...prev.audits,
        ],
      }));
      pushToast(`Custody ${payload.action.replace(/_/g, ' ').toLowerCase()} recorded for ${asset.assetCode}.`);
    },
    [actorName, appendAudit, pushToast, state.assets],
  );

  // 5. Create Warranty Claim or Renew AMC
  const createWarrantyClaim = useCallback(
    (assetUid: string, issueSummary: string, estimatedSavingsRupees: number) => {
      const asset = state.assets.find((a) => a.uid === assetUid);
      if (!asset) return;
      if (!asset.warrantyActive && !asset.amcContractNo) {
        pushToast('Coverage Eligibility Check failed: No active Warranty or AMC on this asset.', 'warning');
        return;
      }
      const claimNo = `WCL-2026-0${15 + state.warrantyClaims.length}`;
      const created: WarrantyClaimRecord = {
        uid: `wcl-${Date.now()}`,
        claimNo,
        assetUid: asset.uid,
        assetName: asset.name,
        providerName: asset.amcProvider || asset.vendorName,
        issueSummary: issueSummary.trim(),
        state: 'SUBMITTED',
        estimatedSavingsPaise: Math.round(Math.max(0, estimatedSavingsRupees) * 100),
        createdAtMs: Date.now(),
      };
      setState((prev) => ({
        ...prev,
        warrantyClaims: [created, ...prev.warrantyClaims],
        audits: [
          appendAudit(claimNo, 'WARRANTY_CLAIM_CREATED', `${asset.assetCode}: ${issueSummary.trim()}`),
          ...prev.audits,
        ],
      }));
      pushToast(`Warranty/AMC claim ${claimNo} submitted to ${created.providerName}.`);
    },
    [appendAudit, pushToast, state.assets, state.warrantyClaims.length],
  );

  const approveAmcRenewal = useCallback(
    (assetUid: string) => {
      if (role !== 'SUPERVISOR') {
        pushToast('Supervisor approval required to renew AMC contracts.', 'warning');
        return;
      }
      const asset = state.assets.find((a) => a.uid === assetUid);
      if (!asset) return;
      setState((prev) => ({
        ...prev,
        assets: prev.assets.map((a) =>
          a.uid === assetUid
            ? {
                ...a,
                amcExpiryLabel: '31 Dec 2027 (Renewed)',
                amcVisitsTotal: 4,
                amcVisitsUsed: 0,
              }
            : a,
        ),
        audits: [
          appendAudit(
            asset.amcContractNo || asset.assetCode,
            'AMC_RENEWED',
            `Renewed annual AMC for ${asset.name} through Dec 2027 (4 visits).`,
          ),
          ...prev.audits,
        ],
      }));
      pushToast(`AMC renewed for ${asset.name} through 31 Dec 2027.`);
    },
    [appendAudit, pushToast, role, state.assets],
  );

  // 6. Retire / Dispose asset (Lifecycle end-of-life governance)
  const retireAsset = useCallback(
    (assetUid: string, disposalMode: 'SCRAP' | 'SALE_HANDOFF' | 'WRITE_OFF', note: string) => {
      if (role !== 'SUPERVISOR') {
        pushToast('Supervisor approval required to retire or dispose of branch assets.', 'warning');
        return;
      }
      const asset = state.assets.find((a) => a.uid === assetUid);
      if (!asset) return;
      setState((prev) => ({
        ...prev,
        assets: prev.assets.map((a) =>
          a.uid === assetUid
            ? {
                ...a,
                conditionState: 'RETIRED',
                retirementNote: `${disposalMode}: ${note.trim() || 'End of useful life'}`,
              }
            : a,
        ),
        audits: [
          appendAudit(
            asset.assetCode,
            `ASSET_RETIRED_${disposalMode}`,
            `${asset.name}: ${note.trim() || 'Retired by supervisor'}`,
          ),
          ...prev.audits,
        ],
      }));
      pushToast(`${asset.assetCode} marked RETIRED (${disposalMode.replace(/_/g, ' ')}).`, 'info');
    },
    [appendAudit, pushToast, role, state.assets],
  );

  // 7. Operational Alert Acknowledge / Snooze
  const updateAlertState = useCallback(
    (alertUid: string, nextState: 'ACKNOWLEDGED' | 'SNOOZED') => {
      setState((prev) => ({
        ...prev,
        alerts: prev.alerts.map((al) =>
          al.uid === alertUid
            ? {
                ...al,
                state: nextState,
                snoozeUntilLabel: nextState === 'SNOOZED' ? 'Tomorrow 09:00 IST' : undefined,
                updatedAtMs: Date.now(),
              }
            : al,
        ),
      }));
      pushToast(
        nextState === 'ACKNOWLEDGED' ? 'Asset alert acknowledged.' : 'Asset alert snoozed until 09:00 IST.',
        'info',
      );
    },
    [pushToast],
  );

  const resetAssetsDemo = useCallback(() => {
    try {
      localStorage.removeItem(ASSETS_STORAGE_KEY);
    } catch {
      // ignore
    }
    setState({
      assets: INITIAL_ASSETS,
      workOrders: INITIAL_WORK_ORDERS,
      custodyLogs: INITIAL_CUSTODY_LOGS,
      warrantyClaims: INITIAL_WARRANTY_CLAIMS,
      alerts: INITIAL_ASSET_ALERTS,
      audits: INITIAL_ASSET_AUDITS,
    });
  }, []);

  // Derived Metrics & TCO Helpers
  const repairSpendByAsset = useCallback(
    (assetUid: string) =>
      state.workOrders
        .filter((w) => w.assetUid === assetUid)
        .reduce((s, w) => s + w.serviceChargePaise, 0),
    [state.workOrders],
  );

  const metrics = useMemo(() => {
    const workingCount = state.assets.filter((a) => a.conditionState === 'WORKING').length;
    const attentionCount = state.assets.filter((a) => a.conditionState === 'ATTENTION').length;
    const outOfServiceCount = state.assets.filter((a) => a.conditionState === 'OUT_OF_SERVICE').length;
    const overdueServiceCount = state.assets.filter((a) => a.serviceOverdue && a.conditionState !== 'RETIRED').length;
    const openWorkOrders = state.workOrders.filter((w) => w.state !== 'COMPLETED');
    const activeAlerts = state.alerts.filter((a) => a.state === 'ACTIVE');
    const totalGrossAssetValuePaise = state.assets
      .filter((a) => a.conditionState !== 'RETIRED')
      .reduce((s, a) => s + a.purchaseCostPaise, 0);
    const totalRepairSpendPaise = state.workOrders.reduce((s, w) => s + w.serviceChargePaise, 0);
    const activeAmcCount = state.assets.filter((a) => Boolean(a.amcContractNo)).length;
    return {
      workingCount,
      attentionCount,
      outOfServiceCount,
      overdueServiceCount,
      openWorkOrdersCount: openWorkOrders.length,
      activeAlertsCount: activeAlerts.length,
      totalGrossAssetValuePaise,
      totalRepairSpendPaise,
      activeAmcCount,
    };
  }, [state.alerts, state.assets, state.workOrders]);

  return {
    state,
    activeTab,
    setActiveTab,
    regSection,
    setRegSection,
    maintSection,
    setMaintSection,
    metrics,
    helpers: {
      repairSpendByAsset,
    },
    handlers: {
      registerAsset,
      reportFaultWorkOrder,
      completeWorkOrder,
      recordCustodyAction,
      createWarrantyClaim,
      approveAmcRenewal,
      retireAsset,
      updateAlertState,
      resetAssetsDemo,
    },
  };
}
