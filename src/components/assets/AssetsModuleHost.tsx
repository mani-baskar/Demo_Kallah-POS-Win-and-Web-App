import { FormEvent, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BellOff,
  CheckCircle2,
  Download,
  ExternalLink,
  Plus,
  QrCode,
  Search,
  ShieldCheck,
  TrendingDown,
  UserCheck,
  Wrench,
  X,
} from 'lucide-react';
import { ActorRole } from '../../types/customers';
import { StaffProfile } from '../../types/employees';
import { AssetCustodyLog, AssetRecord, MaintenanceWorkOrder } from '../../types/assets';
import { useAssetsModule } from '../../hooks/useAssetsModule';
import { PosModuleId } from '../../data/moduleRegistry';
import { exportCsv, formatDateTime, formatRupeesFromPaise } from '../../utils/formatters';

interface AssetsModuleHostProps {
  assets: ReturnType<typeof useAssetsModule>;
  staff: StaffProfile[];
  role: ActorRole;
  onNavigateModule: (id: PosModuleId) => void;
}

export function AssetsModuleHost({
  assets,
  staff,
  role,
  onNavigateModule,
}: AssetsModuleHostProps) {
  const { state, activeTab, setActiveTab, regSection, setRegSection, maintSection, setMaintSection, metrics, helpers, handlers } =
    assets;

  const [searchQuery, setSearchQuery] = useState('');
  const [condFilter, setCondFilter] = useState<'ALL' | AssetRecord['conditionState']>('ALL');

  // Modals
  const [addAssetOpen, setAddAssetOpen] = useState(false);
  const [aName, setAName] = useState('');
  const [aCat, setACat] = useState<AssetRecord['category']>('Baking & Ovens');
  const [aSerial, setASerial] = useState('');
  const [aZone, setAZone] = useState('Hot Bakery Kitchen');
  const [aCost, setACost] = useState('45000');
  const [aLife, setALife] = useState('60');
  const [aPoRef, setAPoRef] = useState('PO-2026-089');
  const [aVendor, setAVendor] = useState('Madras Bakery Machineries');
  const [aCustodianUid, setACustodianUid] = useState(staff[0]?.uid || '');

  const [qrAsset, setQrAsset] = useState<AssetRecord | null>(null);

  const [faultOpen, setFaultOpen] = useState(false);
  const [fAssetUid, setFAssetUid] = useState(state.assets[0]?.uid || '');
  const [fKind, setFKind] = useState<MaintenanceWorkOrder['kind']>('CORRECTIVE');
  const [fPriority, setFPriority] = useState<MaintenanceWorkOrder['priority']>('HIGH');
  const [fSummary, setFSummary] = useState('');
  const [fTech, setFTech] = useState('Madras Bakery Machineries (External)');
  const [fOutOfService, setFOutOfService] = useState(false);
  const [fCovered, setFCovered] = useState(false);

  const [completingWo, setCompletingWo] = useState<MaintenanceWorkOrder | null>(null);
  const [cDowntime, setCDowntime] = useState('4');
  const [cCharge, setCCharge] = useState('4850');
  const [cSpares, setCSpares] = useState('');
  const [cNote, setCNote] = useState('');
  const [cHandoffExpense, setCHandoffExpense] = useState(true);

  const [custodyModalAsset, setCustodyModalAsset] = useState<AssetRecord | null>(null);
  const [cuAction, setCuAction] = useState<AssetCustodyLog['action']>('ASSIGNED');
  const [cuStaffUid, setCuStaffUid] = useState(staff[0]?.uid || '');
  const [cuZone, setCuZone] = useState('');
  const [cuNote, setCuNote] = useState('');

  const [claimOpen, setClaimOpen] = useState(false);
  const [clAssetUid, setClAssetUid] = useState(state.assets[1]?.uid || state.assets[0]?.uid || '');
  const [clIssue, setClIssue] = useState('');
  const [clSavings, setClSavings] = useState('4500');

  const [retireModalAsset, setRetireModalAsset] = useState<AssetRecord | null>(null);
  const [retireMode, setRetireMode] = useState<'SCRAP' | 'SALE_HANDOFF' | 'WRITE_OFF'>('SCRAP');
  const [retireNote, setRetireNote] = useState('');

  const filteredAssets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return state.assets.filter((a) => {
      if (condFilter !== 'ALL' && a.conditionState !== condFilter) return false;
      if (!q) return true;
      return `${a.assetCode} ${a.qrTag} ${a.name} ${a.serialNo} ${a.locationZone} ${a.custodianStaffName}`
        .toLowerCase()
        .includes(q);
    });
  }, [condFilter, searchQuery, state.assets]);

  const handleRegisterAsset = (e: FormEvent) => {
    e.preventDefault();
    const st = staff.find((s) => s.uid === aCustodianUid) || staff[0];
    const ok = handlers.registerAsset({
      name: aName,
      category: aCat,
      serialNo: aSerial,
      locationZone: aZone,
      purchaseCostRupees: Number(aCost) || 0,
      usefulLifeMonths: Number(aLife) || 60,
      purchaseRefNo: aPoRef,
      vendorName: aVendor,
      custodianStaffName: st?.fullName || 'Senthil Nathan',
      custodianEmpCode: st?.empCode || 'EMP-101',
      warrantyExpiryLabel: '09 Dec 2027 (Active)',
    });
    if (ok) {
      setAddAssetOpen(false);
      setAName('');
      setASerial('');
    }
  };

  const handleReportFault = (e: FormEvent) => {
    e.preventDefault();
    handlers.reportFaultWorkOrder({
      assetUid: fAssetUid,
      kind: fKind,
      priority: fPriority,
      faultSummary: fSummary,
      assignedTechnician: fTech,
      isExternalVendor: true,
      markOutOfService: fOutOfService,
      coveredByWarrantyOrAmc: fCovered,
    });
    setFaultOpen(false);
    setFSummary('');
  };

  const handleCompleteWo = (e: FormEvent) => {
    e.preventDefault();
    if (!completingWo) return;
    handlers.completeWorkOrder({
      woUid: completingWo.uid,
      downtimeHours: Number(cDowntime) || 0,
      serviceChargeRupees: Number(cCharge) || 0,
      sparePartNote: cSpares,
      completionNote: cNote || 'Verified operational after repair.',
      handoffToExpenses: cHandoffExpense,
    });
    setCompletingWo(null);
  };

  const handleCustodySubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!custodyModalAsset) return;
    const st = staff.find((s) => s.uid === cuStaffUid) || staff[0];
    handlers.recordCustodyAction({
      assetUid: custodyModalAsset.uid,
      action: cuAction,
      toHolder: st?.fullName || 'Branch Store Room',
      toEmpCode: st?.empCode || 'STORE',
      zone: cuZone || custodyModalAsset.locationZone,
      conditionNote: cuNote,
    });
    setCustodyModalAsset(null);
    setCuNote('');
  };

  const handleClaimSubmit = (e: FormEvent) => {
    e.preventDefault();
    handlers.createWarrantyClaim(clAssetUid, clIssue, Number(clSavings) || 0);
    setClaimOpen(false);
    setClIssue('');
  };

  const handleRetireSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!retireModalAsset) return;
    handlers.retireAsset(retireModalAsset.uid, retireMode, retireNote);
    setRetireModalAsset(null);
    setRetireNote('');
  };

  const handleExportAssets = () => {
    exportCsv(
      'kallah_assets_register.csv',
      ['Code', 'QR Tag', 'Equipment', 'Category', 'Serial No', 'Zone', 'Condition', 'Custodian', 'Cost (INR)'],
      state.assets.map((a) => [
        a.assetCode,
        a.qrTag,
        a.name,
        a.category,
        a.serialNo,
        a.locationZone,
        a.conditionState,
        `${a.custodianStaffName} (${a.custodianEmpCode})`,
        (a.purchaseCostPaise / 100).toFixed(2),
      ]),
    );
  };

  // Non-statutory informational depreciation helper
  const calcBookValuePaise = (a: AssetRecord) => {
    const depreciable = Math.max(0, a.purchaseCostPaise - a.salvageValuePaise);
    const ratio = Math.min(1, a.ageMonths / Math.max(1, a.usefulLifeMonths));
    return Math.max(a.salvageValuePaise, Math.round(a.purchaseCostPaise - depreciable * ratio));
  };

  return (
    <div className="p-6 max-w-[1440px] mx-auto space-y-6">
      {/* ── SUB-MODULE 1: OVERVIEW & OPERATIONAL ALERTS ────────────────── */}
      {activeTab === 'overview' && (
        <>
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Branch Equipment & Maintenance Control · IST Operational Cutoff Active
              </p>
              <h1 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                Assets & Maintenance Overview
              </h1>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setFaultOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <Wrench className="w-3.5 h-3.5" />
                Report Fault
              </button>
              <button
                type="button"
                onClick={() => setAddAssetOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white"
              >
                <Plus className="w-3.5 h-3.5" />
                Register Asset
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4">
              <p className="text-xs text-slate-500 dark:text-slate-400">Equipment Health</p>
              <p className="font-mono tabular-nums text-2xl font-semibold text-slate-900 dark:text-slate-100 mt-1">
                {metrics.workingCount} Working · {metrics.outOfServiceCount} Down
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {metrics.attentionCount} attention required · {state.assets.length} registered
              </p>
            </div>
            <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4">
              <p className="text-xs text-slate-500 dark:text-slate-400">Open Maintenance Jobs</p>
              <p className="font-mono tabular-nums text-2xl font-semibold text-amber-700 dark:text-amber-400 mt-1">
                {metrics.openWorkOrdersCount} Open · {metrics.overdueServiceCount} Overdue
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Cumulative repair spend: {formatRupeesFromPaise(metrics.totalRepairSpendPaise)}
              </p>
            </div>
            <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4">
              <p className="text-xs text-slate-500 dark:text-slate-400">Gross Asset Register Value</p>
              <p className="font-mono tabular-nums text-2xl font-semibold text-slate-900 dark:text-slate-100 mt-1">
                {formatRupeesFromPaise(metrics.totalGrossAssetValuePaise)}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {metrics.activeAmcCount} active AMC contract(s)
              </p>
            </div>
            <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4">
              <p className="text-xs text-slate-500 dark:text-slate-400">Active Operational Alerts</p>
              <p className="font-mono tabular-nums text-2xl font-semibold text-rose-700 dark:text-rose-400 mt-1">
                {metrics.activeAlertsCount} Active
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Service due · AMC expiry · Repeat fault watch
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Operational Alerts Queue (Service, Warranty, AMC & Repeat Faults)
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Acknowledge or snooze to next IST 09:00 shift review
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigateModule('reports')}
                  className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline inline-flex items-center gap-1"
                >
                  Cost & Downtime Reports <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {state.alerts.map((al) => (
                  <div key={al.uid} className="p-4 flex flex-wrap items-start justify-between gap-3 text-xs">
                    <div className="space-y-1 max-w-xl">
                      <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                        <span
                          className={`font-semibold ${
                            al.severity === 'CRITICAL'
                              ? 'text-rose-700 dark:text-rose-400'
                              : 'text-amber-700 dark:text-amber-400'
                          }`}
                        >
                          {al.kind.replace(/_/g, ' ')}
                        </span>
                        <span>·</span>
                        <span className="font-mono">{al.assetCode}</span>
                        <span>·</span>
                        <span className="font-medium text-slate-900 dark:text-slate-100">{al.assetName}</span>
                      </div>
                      <p className="text-slate-700 dark:text-slate-300 leading-relaxed">{al.message}</p>
                      <p className="text-[11px] text-slate-400">
                        State: {al.state}
                        {al.snoozeUntilLabel ? ` (${al.snoozeUntilLabel})` : ''} · {formatDateTime(al.updatedAtMs)}
                      </p>
                    </div>
                    {al.state === 'ACTIVE' && (
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => handlers.updateAlertState(al.uid, 'SNOOZED')}
                          className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1"
                        >
                          <BellOff className="w-3 h-3" /> Snooze
                        </button>
                        <button
                          type="button"
                          onClick={() => handlers.updateAlertState(al.uid, 'ACKNOWLEDGED')}
                          className="px-2.5 py-1 rounded bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 font-medium"
                        >
                          Acknowledge
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Recent Equipment & Maintenance Events
                </h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('maintenance_amc')}
                  className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline"
                >
                  Work Queue →
                </button>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {state.audits.slice(0, 6).map((a) => (
                  <div key={a.uid} className="px-4 py-3">
                    <p className="font-medium text-slate-900 dark:text-slate-100">
                      <span className="font-mono text-blue-700 dark:text-blue-400">{a.refCode}</span> ·{' '}
                      {a.action.replace(/_/g, ' ')}
                    </p>
                    <p className="text-slate-500 dark:text-slate-400 mt-0.5">{a.detail}</p>
                    <p className="text-[11px] text-slate-400 mt-1">
                      {a.actorName} · {formatDateTime(a.eventMs)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}

      {/* ── SUB-MODULE 2: ASSET REGISTER & STAFF CUSTODY ───────────────── */}
      {activeTab === 'register_custody' && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
            <div>
              <h1 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                Asset Register, QR Tags & Staff Custody
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Durable equipment catalog distinct from resale Inventory · Custody & offboarding clearance bridge
              </p>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setRegSection('register')}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium ${
                    regSection === 'register'
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Asset Register ({state.assets.length})
                </button>
                <button
                  type="button"
                  onClick={() => setRegSection('custody')}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium ${
                    regSection === 'custody'
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Custody & Offboarding ({state.custodyLogs.length})
                </button>
              </div>
              <button
                type="button"
                onClick={handleExportAssets}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200"
              >
                <Download className="w-3.5 h-3.5" /> CSV
              </button>
              <button
                type="button"
                onClick={() => setAddAssetOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white"
              >
                <Plus className="w-3.5 h-3.5" /> Register Asset
              </button>
            </div>
          </div>

          {regSection === 'register' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="relative flex-1 min-w-[260px] max-w-md">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Scan QR tag or search code, serial, custodian..."
                    className="w-full pl-9 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900">
                  {(['ALL', 'WORKING', 'ATTENTION', 'OUT_OF_SERVICE', 'RETIRED'] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setCondFilter(st)}
                      className={`px-2.5 py-1 rounded text-xs font-medium whitespace-nowrap ${
                        condFilter === st
                          ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {st.replace(/_/g, ' ')}
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-900/50">
                        <th className="py-2.5 px-4 font-medium">Equipment & Serial</th>
                        <th className="py-2.5 px-4 font-medium">Zone & Custodian</th>
                        <th className="py-2.5 px-4 font-medium">Purchase Ref & Vendor</th>
                        <th className="py-2.5 px-4 font-medium">Condition</th>
                        <th className="py-2.5 px-4 font-medium text-right">Purchase Cost</th>
                        <th className="py-2.5 px-4 font-medium text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {filteredAssets.map((a) => (
                        <tr key={a.uid} className="hover:bg-slate-50 dark:hover:bg-slate-900/40">
                          <td className="py-3 px-4">
                            <p className="font-medium text-slate-900 dark:text-slate-100">{a.name}</p>
                            <p className="font-mono text-[11px] text-slate-500">
                              {a.assetCode} · S/N {a.serialNo} · {a.category}
                            </p>
                          </td>
                          <td className="py-3 px-4">
                            <p className="text-slate-900 dark:text-slate-100">{a.locationZone}</p>
                            <p className="text-[11px] text-slate-500">
                              {a.custodianStaffName} ({a.custodianEmpCode})
                            </p>
                          </td>
                          <td className="py-3 px-4">
                            <p className="font-mono text-slate-900 dark:text-slate-100">{a.purchaseRefNo}</p>
                            <p className="text-[11px] text-slate-500">{a.vendorName}</p>
                          </td>
                          <td className="py-3 px-4">
                            <span
                              className={`font-semibold ${
                                a.conditionState === 'WORKING'
                                  ? 'text-emerald-700 dark:text-emerald-400'
                                  : a.conditionState === 'OUT_OF_SERVICE'
                                    ? 'text-rose-700 dark:text-rose-400'
                                    : a.conditionState === 'ATTENTION'
                                      ? 'text-amber-700 dark:text-amber-400'
                                      : 'text-slate-500'
                              }`}
                            >
                              {a.conditionState.replace(/_/g, ' ')}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900 dark:text-slate-100">
                            {formatRupeesFromPaise(a.purchaseCostPaise)}
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap space-x-2">
                            <button
                              type="button"
                              onClick={() => setQrAsset(a)}
                              className="text-slate-600 dark:text-slate-300 hover:text-blue-700 dark:hover:text-blue-400 font-medium inline-flex items-center gap-1"
                            >
                              <QrCode className="w-3.5 h-3.5" /> QR
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setCustodyModalAsset(a);
                                setCuZone(a.locationZone);
                              }}
                              className="text-blue-700 dark:text-blue-400 hover:underline font-medium"
                            >
                              Custody
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {regSection === 'custody' && (
            <div className="space-y-4">
              <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <p className="font-semibold text-slate-900 dark:text-slate-100">
                    Employee Offboarding Asset Clearance Bridge
                  </p>
                  <p className="text-slate-500 dark:text-slate-400 mt-0.5">
                    1 active equipment item (<span className="font-mono">AST-POS-005</span> Lenovo POS Tablet) held by Divya Bharathi (On Notice) — inspect return before F&F settlement.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigateModule('employees')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                >
                  Open Employees Offboarding <ExternalLink className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800">
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Custody Handover, Relocation & Return Chronology
                  </h2>
                </div>
                <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                  {state.custodyLogs.map((log) => (
                    <div key={log.uid} className="px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="font-medium text-slate-900 dark:text-slate-100">
                          <span className="font-mono text-blue-700 dark:text-blue-400">{log.assetCode}</span> ·{' '}
                          {log.assetName} · <span className="font-semibold">{log.action.replace(/_/g, ' ')}</span>
                        </p>
                        <p className="text-slate-600 dark:text-slate-400 mt-0.5">
                          {log.fromHolder} → {log.toHolder} · Zone: {log.zone}
                        </p>
                        <p className="text-slate-500 mt-0.5">{log.conditionNote}</p>
                      </div>
                      <div className="text-right text-[11px] text-slate-500">
                        <p>{log.actorName}</p>
                        <p>{formatDateTime(log.eventMs)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* ── SUB-MODULE 3: MAINTENANCE WORK ORDERS, WARRANTY & AMC ──────── */}
      {activeTab === 'maintenance_amc' && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
            <div>
              <h1 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                Maintenance Work Orders, Warranty & AMC Coverage
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Fault queue, downtime tracking, live Expenses cost handoff, warranty claims & AMC visit counters
              </p>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setMaintSection('work_orders')}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium ${
                    maintSection === 'work_orders'
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Work Orders ({state.workOrders.length})
                </button>
                <button
                  type="button"
                  onClick={() => setMaintSection('warranty_amc')}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium ${
                    maintSection === 'warranty_amc'
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Warranty & AMC ({metrics.activeAmcCount})
                </button>
              </div>
              {maintSection === 'work_orders' ? (
                <button
                  type="button"
                  onClick={() => setFaultOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white"
                >
                  <Plus className="w-3.5 h-3.5" /> Report Fault / Job
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setClaimOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white"
                >
                  <ShieldCheck className="w-3.5 h-3.5" /> New Warranty Claim
                </button>
              )}
            </div>
          </div>

          {maintSection === 'work_orders' && (
            <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-900/50">
                      <th className="py-2.5 px-4 font-medium">WO & Equipment</th>
                      <th className="py-2.5 px-4 font-medium">Fault & Spare Parts</th>
                      <th className="py-2.5 px-4 font-medium">Technician / Coverage</th>
                      <th className="py-2.5 px-4 font-medium text-right">Downtime</th>
                      <th className="py-2.5 px-4 font-medium text-right">Service Charge</th>
                      <th className="py-2.5 px-4 font-medium text-right">Status / Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {state.workOrders.map((wo) => (
                      <tr key={wo.uid} className="hover:bg-slate-50 dark:hover:bg-slate-900/40">
                        <td className="py-3 px-4">
                          <p className="font-medium text-slate-900 dark:text-slate-100">
                            <span className="font-mono text-blue-700 dark:text-blue-400">{wo.woCode}</span> · {wo.kind}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {wo.assetCode} · {wo.assetName}
                          </p>
                        </td>
                        <td className="py-3 px-4 max-w-sm">
                          <p className="text-slate-900 dark:text-slate-100">{wo.faultSummary}</p>
                          {wo.sparePartNote && (
                            <p className="text-[11px] text-slate-500 mt-0.5">Spares: {wo.sparePartNote}</p>
                          )}
                        </td>
                        <td className="py-3 px-4">
                          <p className="text-slate-900 dark:text-slate-100">{wo.assignedTechnician}</p>
                          <p className="text-[11px] text-slate-500">
                            {wo.coveredByWarrantyOrAmc ? 'Covered (Warranty/AMC)' : 'Billable Repair'} · Priority {wo.priority}
                          </p>
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                          {wo.downtimeHours}h
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums">
                          <p className="text-slate-900 dark:text-slate-100">
                            {formatRupeesFromPaise(wo.serviceChargePaise)}
                          </p>
                          {wo.expenseRecognized && (
                            <p className="text-[11px] text-emerald-700 dark:text-emerald-400">
                              Recognized in Expenses
                            </p>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right">
                          {wo.state !== 'COMPLETED' ? (
                            <button
                              type="button"
                              onClick={() => {
                                setCompletingWo(wo);
                                setCDowntime(String(wo.downtimeHours || 2));
                                setCCharge(String(Math.round(wo.serviceChargePaise / 100) || (wo.coveredByWarrantyOrAmc ? 0 : 2500)));
                                setCSpares(wo.sparePartNote || '');
                                setCNote('');
                                setCHandoffExpense(!wo.coveredByWarrantyOrAmc);
                              }}
                              className="px-2.5 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-semibold"
                            >
                              Complete Job
                            </button>
                          ) : (
                            <span className="text-emerald-700 dark:text-emerald-400 font-medium">Completed</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {maintSection === 'warranty_amc' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-7 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800">
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Warranty & AMC Coverage Matrix
                  </h2>
                </div>
                <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                  {state.assets.map((a) => (
                    <div key={a.uid} className="p-4 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="font-medium text-slate-900 dark:text-slate-100">
                          <span className="font-mono text-slate-500">{a.assetCode}</span> · {a.name}
                        </p>
                        <p className="text-slate-500 dark:text-slate-400 mt-0.5">
                          Warranty: <span className={a.warrantyActive ? 'text-emerald-700 dark:text-emerald-400 font-medium' : ''}>{a.warrantyExpiryLabel}</span>
                          {a.amcContractNo
                            ? ` · AMC ${a.amcContractNo} (${a.amcVisitsUsed}/${a.amcVisitsTotal} visits · Exp ${a.amcExpiryLabel})`
                            : ' · No AMC attached'}
                        </p>
                      </div>
                      {a.amcContractNo && (
                        <button
                          type="button"
                          onClick={() => handlers.approveAmcRenewal(a.uid)}
                          className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 font-medium"
                        >
                          Approve AMC Renewal
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-5 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800">
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Warranty Claims & Cost Avoidance
                  </h2>
                </div>
                <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                  {state.warrantyClaims.map((cl) => (
                    <div key={cl.uid} className="p-4 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-semibold text-blue-700 dark:text-blue-400">{cl.claimNo}</span>
                        <span className="font-medium text-amber-700 dark:text-amber-400">
                          {cl.state.replace(/_/g, ' ')}
                        </span>
                      </div>
                      <p className="font-medium text-slate-900 dark:text-slate-100">{cl.assetName}</p>
                      <p className="text-slate-600 dark:text-slate-400">{cl.issueSummary}</p>
                      <p className="text-emerald-700 dark:text-emerald-400 font-mono">
                        Avoided Cost Est: {formatRupeesFromPaise(cl.estimatedSavingsPaise)} · {cl.providerName}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* ── SUB-MODULE 4: LIFECYCLE, TCO, DEPRECIATION & DISPOSAL ──────── */}
      {activeTab === 'lifecycle_tco' && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
            <div>
              <h1 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                Asset Lifecycle, Total Cost of Ownership (TCO) & Disposal
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Repair-vs-replace guidance · Non-statutory informational depreciation · Replacement handoff to Purchase
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateModule('purchase')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white"
            >
              Raise Replacement PR in Purchase <ExternalLink className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-900/50">
                    <th className="py-2.5 px-4 font-medium">Equipment</th>
                    <th className="py-2.5 px-4 font-medium">Useful Life Elapsed</th>
                    <th className="py-2.5 px-4 font-medium text-right">Purchase Cost</th>
                    <th className="py-2.5 px-4 font-medium text-right">Provisional Book Val</th>
                    <th className="py-2.5 px-4 font-medium text-right">Repair Spend (Ratio)</th>
                    <th className="py-2.5 px-4 font-medium">Repair vs Replace</th>
                    <th className="py-2.5 px-4 font-medium text-right">Retirement</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {state.assets.map((a) => {
                    const repairPaise = helpers.repairSpendByAsset(a.uid);
                    const ratioPct = Math.round((repairPaise / Math.max(1, a.purchaseCostPaise)) * 100);
                    const bookVal = calcBookValuePaise(a);
                    const lifePct = Math.min(100, Math.round((a.ageMonths / Math.max(1, a.usefulLifeMonths)) * 100));
                    const guidance =
                      a.conditionState === 'RETIRED'
                        ? 'Retired'
                        : ratioPct >= 15 || a.conditionState === 'OUT_OF_SERVICE'
                          ? 'Review Replacement'
                          : 'Keep & Maintain';

                    return (
                      <tr key={a.uid} className="hover:bg-slate-50 dark:hover:bg-slate-900/40">
                        <td className="py-3 px-4">
                          <p className="font-medium text-slate-900 dark:text-slate-100">{a.name}</p>
                          <p className="font-mono text-[11px] text-slate-500">
                            {a.assetCode} · {a.depreciationMethod}
                          </p>
                        </td>
                        <td className="py-3 px-4">
                          <p className="font-mono tabular-nums text-slate-700 dark:text-slate-300">
                            {a.ageMonths} / {a.usefulLifeMonths} mo ({lifePct}%)
                          </p>
                          <div className="w-28 h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden mt-1">
                            <div
                              className={`h-full ${lifePct > 75 ? 'bg-amber-600' : 'bg-blue-600'}`}
                              style={{ width: `${lifePct}%` }}
                            />
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums">
                          {formatRupeesFromPaise(a.purchaseCostPaise)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                          {formatRupeesFromPaise(bookVal)}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums">
                          {formatRupeesFromPaise(repairPaise)} ({ratioPct}%)
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`font-semibold ${
                              guidance === 'Review Replacement'
                                ? 'text-amber-700 dark:text-amber-400'
                                : guidance === 'Retired'
                                  ? 'text-slate-500'
                                  : 'text-emerald-700 dark:text-emerald-400'
                            }`}
                          >
                            {guidance}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          {a.conditionState !== 'RETIRED' ? (
                            <button
                              type="button"
                              onClick={() => setRetireModalAsset(a)}
                              className="text-rose-700 dark:text-rose-400 hover:underline font-medium"
                            >
                              Retire / Dispose
                            </button>
                          ) : (
                            <span className="text-[11px] text-slate-500">{a.retirementNote || 'Retired'}</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* ── MODAL: REGISTER ASSET ──────────────────────────────────────── */}
      {addAssetOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-[1px] flex items-center justify-center p-4">
          <form
            onSubmit={handleRegisterAsset}
            className="w-full max-w-lg bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Register Durable Branch Equipment
              </h3>
              <button type="button" onClick={() => setAddAssetOpen(false)} className="text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="sm:col-span-2">
                <label className="block font-medium mb-1">Equipment Name</label>
                <input
                  required
                  value={aName}
                  onChange={(e) => setAName(e.target.value)}
                  placeholder="e.g. Western 300L Deep Freezer"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Category</label>
                <select
                  value={aCat}
                  onChange={(e) => setACat(e.target.value as AssetRecord['category'])}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                >
                  <option>Baking & Ovens</option>
                  <option>Refrigeration</option>
                  <option>POS & Printers</option>
                  <option>Display & Counters</option>
                  <option>Kitchen Prep</option>
                </select>
              </div>
              <div>
                <label className="block font-medium mb-1">Serial Number (Unique Guard)</label>
                <input
                  required
                  value={aSerial}
                  onChange={(e) => setASerial(e.target.value)}
                  placeholder="e.g. WST-300-2026-771"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Location Zone</label>
                <input
                  required
                  value={aZone}
                  onChange={(e) => setAZone(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Purchase Cost (₹)</label>
                <input
                  type="number"
                  min={500}
                  required
                  value={aCost}
                  onChange={(e) => setACost(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Purchase PO Reference</label>
                <input
                  value={aPoRef}
                  onChange={(e) => setAPoRef(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Custodian Staff</label>
                <select
                  value={aCustodianUid}
                  onChange={(e) => setACustodianUid(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                >
                  {staff.map((s) => (
                    <option key={s.uid} value={s.uid}>
                      {s.fullName} ({s.empCode})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium mb-1">Vendor / Supplier</label>
                <input
                  value={aVendor}
                  onChange={(e) => setAVendor(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Useful Life (Months)</label>
                <input
                  type="number"
                  min={12}
                  value={aLife}
                  onChange={(e) => setALife(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                />
              </div>
            </div>
            <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
              <button type="button" onClick={() => setAddAssetOpen(false)} className="px-3 py-1.5 text-xs text-slate-600">
                Cancel
              </button>
              <button type="submit" className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 text-white">
                Register & Generate QR
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ── MODAL: QR TAG PREVIEW ──────────────────────────────────────── */}
      {qrAsset && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-[1px] flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 text-center space-y-3 shadow-2xl">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-900 dark:text-slate-100">Asset QR Tag Label</span>
              <button type="button" onClick={() => setQrAsset(null)} className="text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 space-y-2">
              <QrCode className="w-20 h-20 mx-auto text-slate-900 dark:text-slate-100" />
              <p className="font-mono text-xs font-semibold text-slate-900 dark:text-slate-100">{qrAsset.qrTag}</p>
              <p className="text-xs font-medium text-slate-700 dark:text-slate-300">{qrAsset.name}</p>
              <p className="font-mono text-[11px] text-slate-500">
                {qrAsset.assetCode} · S/N {qrAsset.serialNo}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setQrAsset(null)}
              className="w-full py-2 rounded-lg text-xs font-semibold bg-blue-700 text-white"
            >
              Done
            </button>
          </div>
        </div>
      )}

      {/* ── MODAL: REPORT FAULT / WORK ORDER ───────────────────────────── */}
      {faultOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-[1px] flex items-center justify-center p-4">
          <form
            onSubmit={handleReportFault}
            className="w-full max-w-md bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Report Fault & Open Work Order
              </h3>
              <button type="button" onClick={() => setFaultOpen(false)} className="text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div>
                <label className="block font-medium mb-1">Equipment</label>
                <select
                  value={fAssetUid}
                  onChange={(e) => setFAssetUid(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                >
                  {state.assets.map((a) => (
                    <option key={a.uid} value={a.uid}>
                      {a.assetCode} · {a.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium mb-1">Job Type</label>
                  <select
                    value={fKind}
                    onChange={(e) => setFKind(e.target.value as MaintenanceWorkOrder['kind'])}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  >
                    <option value="CORRECTIVE">Corrective Fault</option>
                    <option value="PREVENTIVE">Preventive Service</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium mb-1">Priority</label>
                  <select
                    value={fPriority}
                    onChange={(e) => setFPriority(e.target.value as MaintenanceWorkOrder['priority'])}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  >
                    <option value="CRITICAL">Critical</option>
                    <option value="HIGH">High</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="LOW">Low</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-medium mb-1">Fault / Service Description</label>
                <textarea
                  required
                  rows={2}
                  value={fSummary}
                  onChange={(e) => setFSummary(e.target.value)}
                  placeholder="Describe observed issue or scheduled service checklist..."
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Assigned Technician / Service Provider</label>
                <input
                  value={fTech}
                  onChange={(e) => setFTech(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={fOutOfService}
                  onChange={(e) => setFOutOfService(e.target.checked)}
                />
                <span>Mark equipment OUT OF SERVICE (triggers critical downtime alert)</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={fCovered}
                  onChange={(e) => setFCovered(e.target.checked)}
                />
                <span>Covered under active Warranty or AMC contract</span>
              </label>
            </div>
            <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
              <button type="button" onClick={() => setFaultOpen(false)} className="px-3 py-1.5 text-xs text-slate-600">
                Cancel
              </button>
              <button type="submit" className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 text-white">
                Open Work Order
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ── MODAL: COMPLETE WORK ORDER + EXPENSES HANDOFF ──────────────── */}
      {completingWo && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-[1px] flex items-center justify-center p-4">
          <form
            onSubmit={handleCompleteWo}
            className="w-full max-w-md bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Complete {completingWo.woCode} · {completingWo.assetCode}
              </h3>
              <button type="button" onClick={() => setCompletingWo(null)} className="text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium mb-1">Total Downtime (Hours)</label>
                  <input
                    type="number"
                    min={0}
                    value={cDowntime}
                    onChange={(e) => setCDowntime(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">Service & Parts Charge (₹)</label>
                  <input
                    type="number"
                    min={0}
                    value={cCharge}
                    onChange={(e) => setCCharge(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="block font-medium mb-1">Spare Parts Used</label>
                <input
                  value={cSpares}
                  onChange={(e) => setCSpares(e.target.value)}
                  placeholder="Optional spare parts invoice ref"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Completion Inspection Note</label>
                <input
                  required
                  value={cNote}
                  onChange={(e) => setCNote(e.target.value)}
                  placeholder="e.g. Motor load tested & calibration passed"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </div>
              {!completingWo.coveredByWarrantyOrAmc && Number(cCharge) > 0 && (
                <label className="flex items-center gap-2 cursor-pointer text-emerald-700 dark:text-emerald-400">
                  <input
                    type="checkbox"
                    checked={cHandoffExpense}
                    onChange={(e) => setCHandoffExpense(e.target.checked)}
                  />
                  <span>Hand off billable service charge live to Expenses module</span>
                </label>
              )}
            </div>
            <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
              <button type="button" onClick={() => setCompletingWo(null)} className="px-3 py-1.5 text-xs text-slate-600">
                Cancel
              </button>
              <button type="submit" className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-emerald-700 text-white">
                Verify & Close Job
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ── MODAL: CUSTODY ACTION ──────────────────────────────────────── */}
      {custodyModalAsset && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-[1px] flex items-center justify-center p-4">
          <form
            onSubmit={handleCustodySubmit}
            className="w-full max-w-md bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Custody Handover · {custodyModalAsset.assetCode}
              </h3>
              <button type="button" onClick={() => setCustodyModalAsset(null)} className="text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div>
                <label className="block font-medium mb-1">Action</label>
                <select
                  value={cuAction}
                  onChange={(e) => setCuAction(e.target.value as AssetCustodyLog['action'])}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                >
                  <option value="ASSIGNED">Assign to Staff</option>
                  <option value="RELOCATED">Relocate Zone</option>
                  <option value="RETURNED">Accept Return Inspection</option>
                  <option value="MISSING_REPORTED">Report Missing / Escalate</option>
                  <option value="TRANSFER_REQUESTED">Inter-Branch Transfer Request</option>
                </select>
              </div>
              <div>
                <label className="block font-medium mb-1">Target Custodian</label>
                <select
                  value={cuStaffUid}
                  onChange={(e) => setCuStaffUid(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                >
                  {staff.map((s) => (
                    <option key={s.uid} value={s.uid}>
                      {s.fullName} ({s.empCode})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium mb-1">Target Zone</label>
                <input
                  value={cuZone}
                  onChange={(e) => setCuZone(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Handover / Inspection Condition Note</label>
                <input
                  value={cuNote}
                  onChange={(e) => setCuNote(e.target.value)}
                  placeholder="Condition checklist & accessories verified"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </div>
            </div>
            <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
              <button type="button" onClick={() => setCustodyModalAsset(null)} className="px-3 py-1.5 text-xs text-slate-600">
                Cancel
              </button>
              <button type="submit" className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 text-white">
                Save Custody Log
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ── MODAL: NEW WARRANTY CLAIM ──────────────────────────────────── */}
      {claimOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-[1px] flex items-center justify-center p-4">
          <form
            onSubmit={handleClaimSubmit}
            className="w-full max-w-md bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Submit Warranty / AMC Coverage Claim
              </h3>
              <button type="button" onClick={() => setClaimOpen(false)} className="text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div>
                <label className="block font-medium mb-1">Asset (Eligibility Checked)</label>
                <select
                  value={clAssetUid}
                  onChange={(e) => setClAssetUid(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                >
                  {state.assets.map((a) => (
                    <option key={a.uid} value={a.uid}>
                      {a.assetCode} · {a.name} ({a.warrantyActive ? 'Warranty Active' : a.amcContractNo ? 'AMC Active' : 'Uncovered'})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium mb-1">Covered Fault Summary</label>
                <input
                  required
                  value={clIssue}
                  onChange={(e) => setClIssue(e.target.value)}
                  placeholder="e.g. Digital display sensor replacement"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Estimated Cost Avoidance (₹)</label>
                <input
                  type="number"
                  min={0}
                  value={clSavings}
                  onChange={(e) => setClSavings(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                />
              </div>
            </div>
            <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
              <button type="button" onClick={() => setClaimOpen(false)} className="px-3 py-1.5 text-xs text-slate-600">
                Cancel
              </button>
              <button type="submit" className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 text-white">
                Submit Claim
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ── MODAL: RETIRE / DISPOSE ASSET ──────────────────────────────── */}
      {retireModalAsset && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-[1px] flex items-center justify-center p-4">
          <form
            onSubmit={handleRetireSubmit}
            className="w-full max-w-md bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Retire / Dispose Asset · {retireModalAsset.assetCode}
              </h3>
              <button type="button" onClick={() => setRetireModalAsset(null)} className="text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div>
                <label className="block font-medium mb-1">Disposal / Resolution Path</label>
                <select
                  value={retireMode}
                  onChange={(e) => setRetireMode(e.target.value as 'SCRAP' | 'SALE_HANDOFF' | 'WRITE_OFF')}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                >
                  <option value="SCRAP">Scrap / Recycle</option>
                  <option value="SALE_HANDOFF">Disposal Sale Handoff (Sales Owner)</option>
                  <option value="WRITE_OFF">Damaged / Loss Write-Off</option>
                </select>
              </div>
              <div>
                <label className="block font-medium mb-1">Supervisor Approval Note</label>
                <input
                  required
                  value={retireNote}
                  onChange={(e) => setRetireNote(e.target.value)}
                  placeholder="Reason & replacement PO link if applicable"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                />
              </div>
              {role !== 'SUPERVISOR' && (
                <p className="text-amber-700 dark:text-amber-400">
                  Supervisor policy required to commit retirement.
                </p>
              )}
            </div>
            <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
              <button type="button" onClick={() => setRetireModalAsset(null)} className="px-3 py-1.5 text-xs text-slate-600">
                Cancel
              </button>
              <button type="submit" className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-rose-700 text-white">
                Confirm Retirement
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
