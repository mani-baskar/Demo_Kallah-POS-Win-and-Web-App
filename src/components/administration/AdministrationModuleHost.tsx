import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Barcode,
  Check,
  CheckCircle2,
  Code2,
  Copy,
  Database,
  Download,
  ExternalLink,
  EyeOff,
  HardDrive,
  KeyRound,
  Lock,
  Printer,
  RefreshCw,
  RotateCcw,
  Save,
  Shield,
  ShieldAlert,
  Trash2,
  Upload,
} from 'lucide-react';
import { ActorRole, ToastNotice } from '../../types/customers';
import { BusinessSettingsConfig, OnboardingDatasetKind } from '../../types/administration';
import { BranchDeviceRecord } from '../../types/branches';
import { ACTIVE_BRANCH_PROFILE } from '../../data/mockBranches';
import { V2_ONBOARDING_SHEETS } from '../../data/mockAdministration';
import { KALLAH_MODULES, PosModuleId } from '../../data/moduleRegistry';
import { useAdministrationModule } from '../../hooks/useAdministrationModule';
import { useRbacPolicy } from '../../hooks/useRbacPolicy';
import {
  FEATURE_PERMISSIONS,
  USER_ROLE_PROFILES,
  UserRoleId,
} from '../../types/rbac';
import { exportCsv, formatDateTime } from '../../utils/formatters';

interface AdministrationModuleHostProps {
  admin: ReturnType<typeof useAdministrationModule>;
  rbac: ReturnType<typeof useRbacPolicy>;
  devices: BranchDeviceRecord[];
  role: ActorRole;
  onNavigateModule: (id: PosModuleId) => void;
  pushToast: (msg: string, tone?: ToastNotice['tone']) => void;
}

const SAMPLE_IMPORT_CSVS: Record<OnboardingDatasetKind, string> = {
  PRODUCTS: `SKU,Name,Category,Unit,PriceINR
CAK-PLM-50,Rich Christmas Plum Cake 500g,Cakes,pcs,620
PUF-PAN-01,Paneer Tikka Puff,Savouries,pcs,45`,
  CUSTOMERS: `Name,Phone,GSTIN,Group
Raghavan Iyer,+91 98401 22310,,VIP Bakery
Karpagam Sweets Catering,+91 98409 77812,33AAACK9122E1Z2,B2B Wholesale`,
  SUPPLIERS: `VendorName,Phone,GSTIN,TermsDays
Aavin Dairy Chennai,+91 44 2346 4500,33AAACA1122K1Z1,7`,
  OPENING_STOCK: `SKU,OpeningQty,CostINR
CAK-TRF-05,14,310`,
  EXPENSES: `Category,Title,Vendor,AmountINR
Packaging,Cake Boxes 8-inch (100 pcs),Sri Murugan Packagers,1650`,
  STAFF: `EmpCode,FullName,Role,MonthlyBaseINR
EMP-107,Lakshmi Narayanan,Counter Cashier,16500`,
};

export function AdministrationModuleHost({
  admin,
  rbac,
  devices,
  role,
  onNavigateModule,
  pushToast,
}: AdministrationModuleHostProps) {
  const [apiPreviewRole, setApiPreviewRole] = useState<UserRoleId>('CASHIER');
  const [showApiPayload, setShowApiPayload] = useState(false);
  const {
    state,
    activeTab,
    setActiveTab,
    dataSyncSection,
    setDataSyncSection,
    accessLicenseSection,
    setAccessLicenseSection,
    metrics,
    handlers,
  } = admin;

  const [dataset, setDataset] = useState<OnboardingDatasetKind>('PRODUCTS');
  const [csvDraft, setCsvDraft] = useState(SAMPLE_IMPORT_CSVS.PRODUCTS);
  const [draftSettings, setDraftSettings] = useState<BusinessSettingsConfig>(state.settings);

  useEffect(() => {
    setDraftSettings(state.settings);
  }, [state.settings]);

  const parsedCsvValidation = useMemo(() => {
    const lines = csvDraft
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length < 2) {
      return { valid: false, headerCols: 0, rowCount: 0, errors: ['Provide a header line and at least 1 data row.'] };
    }
    const headerCols = lines[0].split(',').length;
    const errors: string[] = [];
    lines.slice(1).forEach((ln, idx) => {
      const cols = ln.split(',');
      if (cols.length !== headerCols) {
        errors.push(`Row ${idx + 2}: expected ${headerCols} columns, found ${cols.length}.`);
      }
      if (!cols[0]?.trim()) {
        errors.push(`Row ${idx + 2}: primary identifier column is blank.`);
      }
    });
    return {
      valid: errors.length === 0,
      headerCols,
      rowCount: lines.length - 1,
      errors,
    };
  }, [csvDraft]);

  const handleDownloadTemplate = () => {
    const lines = SAMPLE_IMPORT_CSVS[dataset].split('\n');
    const headers = lines[0].split(',');
    const rows = lines.slice(1).map((r) => r.split(','));
    exportCsv(`kallah_template_${dataset.toLowerCase()}.csv`, headers, rows);
    pushToast(`Downloaded offline ${dataset} CSV onboarding template.`, 'info');
  };

  const handleBranchExport = () => {
    const lines = SAMPLE_IMPORT_CSVS[dataset].split('\n');
    const headers = lines[0].split(',');
    const rows = lines.slice(1).map((r) => r.split(','));
    exportCsv(`kallah_branch_export_${dataset.toLowerCase()}.csv`, headers, rows);
    handlers.recordDataExport(dataset, rows.length);
  };

  const handleSaveSettings = (e: FormEvent) => {
    e.preventDefault();
    handlers.saveBusinessSettings(draftSettings);
  };

  return (
    <div className="p-6 max-w-[1440px] mx-auto space-y-6">
      {/* ── SUB-MODULE 1: OVERVIEW, SYSTEM CATALOG & DIAGNOSTICS ──────── */}
      {activeTab === 'overview' && (
        <>
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Branch Administration & Governance · {ACTIVE_BRANCH_PROFILE.branchCode} · Windows Desktop v1.4.2
              </p>
              <h1 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                Administration Overview & System Health
              </h1>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlers.cleanupTempCache}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <Trash2 className="w-3.5 h-3.5" /> Clean Temp Cache ({state.tempCacheMb.toFixed(1)} MB)
              </button>
              <button
                type="button"
                onClick={handlers.createEncryptedBackup}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white"
              >
                <HardDrive className="w-3.5 h-3.5" /> Run Encrypted Backup
              </button>
            </div>
          </div>

          {role !== 'SUPERVISOR' && (
            <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-300 flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>
                  Cashier policy active — Administrative write actions (imports, backups, license requests, settings) are guarded with Permission Denied feedback.
                </span>
              </div>
              <span className="font-mono shrink-0">RBAC ENFORCED</span>
            </div>
          )}

          {/* 4-Column System Health Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4">
              <p className="text-xs text-slate-500 dark:text-slate-400">Sync Attention</p>
              <p className="font-mono tabular-nums text-2xl font-semibold text-amber-700 dark:text-amber-400 mt-1">
                {metrics.pendingSyncCount} Pending · {metrics.conflictSyncCount} Conflict
              </p>
              <button
                type="button"
                onClick={() => {
                  setDataSyncSection('backup_sync');
                  setActiveTab('data_backup_sync');
                }}
                className="text-xs text-blue-700 dark:text-blue-400 hover:underline mt-1 inline-flex items-center gap-1"
              >
                Open Backup & Sync <ArrowRight className="w-3 h-3" />
              </button>
            </div>

            <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4">
              <p className="text-xs text-slate-500 dark:text-slate-400">License & Plan Validity</p>
              <p className="font-mono tabular-nums text-2xl font-semibold text-slate-900 dark:text-slate-100 mt-1">
                {metrics.licenseDaysRemaining} Days Left
              </p>
              <button
                type="button"
                onClick={() => {
                  setAccessLicenseSection('license_devices');
                  setActiveTab('access_license');
                }}
                className="text-xs text-blue-700 dark:text-blue-400 hover:underline mt-1 inline-flex items-center gap-1"
              >
                License & {devices.filter((d) => d.status === 'ACTIVE').length}/6 Devices <ArrowRight className="w-3 h-3" />
              </button>
            </div>

            <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4">
              <p className="text-xs text-slate-500 dark:text-slate-400">Encrypted SQLCipher DB</p>
              <p className="font-mono tabular-nums text-2xl font-semibold text-emerald-700 dark:text-emerald-400 mt-1">
                Verified · {metrics.backupsCount} Snapshots
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Storage: 28.4 MB DB · {state.tempCacheMb.toFixed(1)} MB Temp
              </p>
            </div>

            <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4">
              <p className="text-xs text-slate-500 dark:text-slate-400">Desktop App & SystemSync</p>
              <p className="font-mono tabular-nums text-2xl font-semibold text-slate-900 dark:text-slate-100 mt-1">
                v1.4.2-win64
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Up to date · Last SystemSync {formatDateTime(state.lastSystemSyncMs)}
              </p>
            </div>
          </div>

          {/* Module Catalog Viewer + Admin Diagnostics */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Local Effective Module & Feature Catalog Status (15 Modules)
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Synced from Plan Entitlement + Branch Policy · Effective Enabled = 1
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    handlers.submitGovernanceRequest(
                      'CATALOG_CHANGE',
                      'Requested feature catalog refresh for BR-CHN-01.',
                    )
                  }
                  className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline"
                >
                  Request Catalog Update
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:gap-px bg-slate-100 dark:bg-slate-800 text-xs">
                {KALLAH_MODULES.map((m) => (
                  <div key={m.id} className="bg-white dark:bg-[#111827] p-3 flex items-center justify-between">
                    <div className="min-w-0">
                      <p className="font-medium text-slate-900 dark:text-slate-100 truncate">{m.title}</p>
                      <p className="text-[11px] text-slate-500">Plan Pro · Local Sync</p>
                    </div>
                    <span className="font-mono text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 shrink-0">
                      ON
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-5 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Sanitized Diagnostics & Admin Activity Log
                </h2>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs max-h-[360px] overflow-y-auto">
                {state.logs.map((lg) => (
                  <div key={lg.uid} className="px-4 py-3">
                    <p className="font-medium text-slate-900 dark:text-slate-100">
                      <span className="font-mono text-blue-700 dark:text-blue-400">{lg.category}</span> ·{' '}
                      {lg.action.replace(/_/g, ' ')}
                    </p>
                    <p className="text-slate-500 dark:text-slate-400 mt-0.5">{lg.maskedDetail}</p>
                    <p className="text-[11px] text-slate-400 mt-1">
                      {lg.actorName} · {formatDateTime(lg.eventMs)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}

      {/* ── SUB-MODULE 2: DATA MANAGEMENT, BACKUP & SYNC ───────────────── */}
      {activeTab === 'data_backup_sync' && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
            <div>
              <h1 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                Data Onboarding, Encrypted Backup & Sync Engine
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Schema-validated CSV/XLSX atomic import · SQLCipher AES-256 backups · Business & SystemSync diagnostics
              </p>
            </div>
            <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setDataSyncSection('data_mgmt')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium ${
                  dataSyncSection === 'data_mgmt'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Data Import & Export ({state.jobs.length})
              </button>
              <button
                type="button"
                onClick={() => setDataSyncSection('backup_sync')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium ${
                  dataSyncSection === 'backup_sync'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Backup & Sync ({metrics.totalSyncAttention} Attention)
              </button>
            </div>
          </div>

          {dataSyncSection === 'data_mgmt' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-7 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      Schema-Validated Atomic Data Import & Export
                    </h2>
                    <p className="text-slate-500">Zero partial writes · Duplicate matching on SKU/Phone · Plan quota checked</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleDownloadTemplate}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 font-medium inline-flex items-center gap-1"
                    >
                      <Download className="w-3.5 h-3.5" /> Template CSV
                    </button>
                    <button
                      type="button"
                      onClick={handleBranchExport}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 font-medium inline-flex items-center gap-1"
                    >
                      <Download className="w-3.5 h-3.5" /> Export Branch CSV
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {(['PRODUCTS', 'CUSTOMERS', 'SUPPLIERS', 'OPENING_STOCK', 'EXPENSES', 'STAFF'] as const).map(
                    (ds) => (
                      <button
                        key={ds}
                        type="button"
                        onClick={() => {
                          setDataset(ds);
                          setCsvDraft(SAMPLE_IMPORT_CSVS[ds]);
                        }}
                        className={`px-2.5 py-1 rounded-md font-medium ${
                          dataset === ds
                            ? 'bg-blue-700 text-white'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {ds.replace(/_/g, ' ')}
                      </button>
                    ),
                  )}
                </div>

                <div>
                  <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                    CSV Staging Payload ({dataset})
                  </label>
                  <textarea
                    rows={5}
                    value={csvDraft}
                    onChange={(e) => setCsvDraft(e.target.value)}
                    className="w-full p-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 font-mono text-[11px]"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div>
                    {parsedCsvValidation.valid ? (
                      <span className="text-emerald-700 dark:text-emerald-400 font-medium inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Schema valid: {parsedCsvValidation.rowCount} row(s), {parsedCsvValidation.headerCols} columns ready.
                      </span>
                    ) : (
                      <span className="text-rose-700 dark:text-rose-400 font-medium">
                        Validation failed: {parsedCsvValidation.errors[0]}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    disabled={!parsedCsvValidation.valid}
                    onClick={() =>
                      handlers.commitOnboardingImport(dataset, parsedCsvValidation.rowCount, 0)
                    }
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg font-semibold bg-blue-700 hover:bg-blue-800 disabled:opacity-40 text-white"
                  >
                    <Upload className="w-3.5 h-3.5" /> Atomic Commit Import
                  </button>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
                  <p className="font-medium text-slate-700 dark:text-slate-300 mb-1">
                    v2 Nine-Sheet Workbook Onboarding Map (Governance Preview)
                  </p>
                  <p className="font-mono text-[11px] text-slate-500 leading-relaxed">
                    {V2_ONBOARDING_SHEETS.join(' · ')}
                  </p>
                </div>
              </div>

              <div className="lg:col-span-5 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800">
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Import / Export Job Traceability
                  </h2>
                </div>
                <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                  {state.jobs.map((j) => (
                    <div key={j.uid} className="p-4 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-semibold text-blue-700 dark:text-blue-400">
                          {j.jobCode} · {j.kind}
                        </span>
                        <span className="text-emerald-700 dark:text-emerald-400 font-medium">{j.state}</span>
                      </div>
                      <p className="font-medium text-slate-900 dark:text-slate-100">
                        {j.dataset} · {j.rowsProcessed} rows ({j.duplicatesMatched} dup matched)
                      </p>
                      <p className="text-slate-500">{j.note}</p>
                      <p className="text-[11px] text-slate-400">
                        {j.actorName} · {formatDateTime(j.eventMs)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {dataSyncSection === 'backup_sync' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-6 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      Encrypted Local SQLCipher Backups
                    </h2>
                    <p className="text-xs text-slate-500">AES-256 · 30-day rolling retention · Integrity verified</p>
                  </div>
                  <button
                    type="button"
                    onClick={handlers.createEncryptedBackup}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white"
                  >
                    Backup Now
                  </button>
                </div>
                <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                  {state.backups.map((b) => (
                    <div key={b.uid} className="p-4 flex items-center justify-between gap-3">
                      <div>
                        <p className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                          {b.snapshotCode}
                        </p>
                        <p className="text-slate-500 mt-0.5">
                          {b.sizeMb} MB · {b.cipherSpec} · {b.integrityStatus}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {b.createdBy} · {formatDateTime(b.createdAtMs)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handlers.restoreBackupSnapshot(b.snapshotCode)}
                        className="px-2.5 py-1 rounded border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 font-medium shrink-0"
                      >
                        Verify Restore
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-6 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      Business Sync Queue & SystemSync Diagnostics
                    </h2>
                    <p className="text-xs text-slate-500">Active-branch sync only · Conflicts route to owning module</p>
                  </div>
                  <button
                    type="button"
                    onClick={handlers.retryBusinessSync}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-700 hover:bg-emerald-800 text-white"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> Retry Sync
                  </button>
                </div>
                <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                  {state.syncQueue.map((sq) => (
                    <div key={sq.uid} className="p-4 flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <p className="font-medium text-slate-900 dark:text-slate-100">
                          <span className="font-mono text-blue-700 dark:text-blue-400">{sq.queueCode}</span> ·{' '}
                          {sq.channel.replace(/_/g, ' ')} · {sq.moduleTitle}
                        </p>
                        <p className="text-slate-600 dark:text-slate-400">{sq.detail}</p>
                        <p className="text-[11px] text-slate-400">
                          Ref {sq.entityRef} · {formatDateTime(sq.updatedAtMs)}
                        </p>
                      </div>
                      <div className="text-right shrink-0 space-y-1">
                        <p
                          className={`font-semibold ${
                            sq.state === 'SYNCED'
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : sq.state === 'CONFLICT'
                                ? 'text-rose-700 dark:text-rose-400'
                                : 'text-amber-700 dark:text-amber-400'
                          }`}
                        >
                          {sq.state}
                        </p>
                        {sq.state === 'CONFLICT' && (
                          <button
                            type="button"
                            onClick={() => onNavigateModule('inventory')}
                            className="text-blue-700 dark:text-blue-400 hover:underline inline-flex items-center gap-0.5"
                          >
                            Resolve <ExternalLink className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* ── SUB-MODULE 3: ACCESS, SECURITY & LICENSE ───────────────────── */}
      {activeTab === 'access_license' && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
            <div>
              <h1 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                Access Control, Security Policy & License Devices
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                4-role RBAC permission matrix · Session inactivity & step-up lock · Subscription & device slot governance
              </p>
            </div>
            <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setAccessLicenseSection('access_security')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium ${
                  accessLicenseSection === 'access_security'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                Access & Security
              </button>
              <button
                type="button"
                onClick={() => setAccessLicenseSection('license_devices')}
                className={`px-3 py-1.5 rounded-md text-xs font-medium ${
                  accessLicenseSection === 'license_devices'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                License & Devices ({devices.filter((d) => d.status === 'ACTIVE').length}/6)
              </button>
            </div>
          </div>

          {accessLicenseSection === 'access_security' && (
            <div className="space-y-5">
              {/* Interactive 15-Module Visibility Control Matrix */}
              <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      4-User Module Access Controlling System (Strict UI Hide)
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Turn any module OFF for a user role — it immediately hides across Desktop, Tablet & Mobile (rail, bottom bar, tabs, search & hub).
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowApiPayload((v) => !v)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      <Code2 className="w-3.5 h-3.5" />
                      {showApiPayload ? 'Hide Flutter API JSON' : 'Flutter API Payload'}
                    </button>
                    <button
                      type="button"
                      onClick={rbac.resetRbacPolicy}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> Reset Policy
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handlers.submitGovernanceRequest(
                          'OTP_RECOVERY',
                          'Initiated supervisor OTP recovery & critical security policy review.',
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700"
                    >
                      <KeyRound className="w-3.5 h-3.5" /> OTP Recovery
                    </button>
                  </div>
                </div>

                {/* Flutter Backend API Contract Preview */}
                {showApiPayload && (
                  <div className="p-4 bg-slate-950 text-slate-100 border-b border-slate-800 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-emerald-400">GET /api/v1/auth/me/permissions</span>
                        <span className="text-slate-500">·</span>
                        <div className="flex items-center gap-1">
                          {USER_ROLE_PROFILES.map((p) => (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() => setApiPreviewRole(p.id)}
                              className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors ${
                                apiPreviewRole === p.id
                                  ? 'bg-blue-600 text-white'
                                  : 'bg-slate-800 text-slate-400 hover:text-white'
                              }`}
                            >
                              {p.label}
                            </button>
                          ))}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const payload = JSON.stringify(
                            {
                              branchCode: ACTIVE_BRANCH_PROFILE.branchCode,
                              role: apiPreviewRole,
                              visibleModules: Object.entries(rbac.policyMatrix[apiPreviewRole].modules)
                                .filter(([, ok]) => ok)
                                .map(([id]) => id),
                              capabilities: FEATURE_PERMISSIONS.filter(
                                (f) => rbac.policyMatrix[apiPreviewRole].features[f.id],
                              ).map((f) => f.apiKey),
                            },
                            null,
                            2,
                          );
                          navigator.clipboard?.writeText(payload);
                          pushToast(`Copied Flutter API permissions JSON for ${apiPreviewRole}.`, 'info');
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-[11px] text-slate-200"
                      >
                        <Copy className="w-3 h-3" /> Copy JSON
                      </button>
                    </div>
                    <pre className="text-[11px] font-mono text-slate-300 overflow-x-auto max-h-48 leading-relaxed">
                      {JSON.stringify(
                        {
                          branchCode: ACTIVE_BRANCH_PROFILE.branchCode,
                          role: apiPreviewRole,
                          visibleModules: Object.entries(rbac.policyMatrix[apiPreviewRole].modules)
                            .filter(([, ok]) => ok)
                            .map(([id]) => id),
                          capabilities: FEATURE_PERMISSIONS.filter(
                            (f) => rbac.policyMatrix[apiPreviewRole].features[f.id],
                          ).map((f) => f.apiKey),
                        },
                        null,
                        2,
                      )}
                    </pre>
                  </div>
                )}

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-900/50">
                        <th className="py-2.5 px-4 font-medium min-w-[200px]">Module (15 Total)</th>
                        {USER_ROLE_PROFILES.map((prof) => {
                          const count = Object.values(rbac.policyMatrix[prof.id].modules).filter(Boolean).length;
                          const isCurrent = rbac.userRole === prof.id;
                          return (
                            <th key={prof.id} className="py-2.5 px-3 font-medium text-center min-w-[116px]">
                              <div className="flex flex-col items-center gap-1">
                                <span className="font-semibold text-slate-900 dark:text-slate-100">
                                  {prof.label}{' '}
                                  <span className="font-mono text-[10px] text-slate-400 tabular-nums">
                                    ({count}/15)
                                  </span>
                                </span>
                                <button
                                  type="button"
                                  onClick={() => rbac.switchUserRole(prof.id)}
                                  className={`px-2 py-0.5 rounded text-[10px] font-medium transition-colors ${
                                    isCurrent
                                      ? 'bg-blue-600 text-white'
                                      : 'bg-slate-200/80 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-blue-50 dark:hover:bg-blue-950/60 hover:text-blue-700'
                                  }`}
                                >
                                  {isCurrent ? 'Active Session' : `Preview ${prof.shortLabel}`}
                                </button>
                              </div>
                            </th>
                          );
                        })}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {KALLAH_MODULES.map((mod) => {
                        const MIcon = mod.icon;
                        return (
                          <tr key={mod.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-900/40">
                            <td className="py-2.5 px-4">
                              <div className="flex items-center gap-2">
                                <MIcon className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                <span className="font-medium text-slate-900 dark:text-slate-100">
                                  {mod.title}
                                </span>
                              </div>
                            </td>
                            {USER_ROLE_PROFILES.map((prof) => {
                              const allowed = rbac.policyMatrix[prof.id].modules[mod.id];
                              const locked = prof.id === 'OWNER' && mod.id === 'administration';
                              return (
                                <td key={prof.id} className="py-2 px-3 text-center">
                                  <button
                                    type="button"
                                    disabled={locked || !rbac.canUseFeature('manageRbacPolicy')}
                                    onClick={() => rbac.toggleModulePermission(prof.id, mod.id)}
                                    title={
                                      locked
                                        ? 'Owner Administration access is locked to prevent lockout'
                                        : allowed
                                          ? `Hide ${mod.title} for ${prof.label}`
                                          : `Show ${mod.title} for ${prof.label}`
                                    }
                                    className={`inline-flex items-center justify-center gap-1 min-w-[82px] px-2.5 py-1.5 rounded-md text-[11px] font-semibold transition-colors disabled:opacity-50 ${
                                      allowed
                                        ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 dark:hover:bg-emerald-950'
                                        : 'bg-slate-100 dark:bg-slate-900 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-800 hover:border-slate-300'
                                    }`}
                                  >
                                    {allowed ? (
                                      <>
                                        <Check className="w-3 h-3" /> Visible
                                      </>
                                    ) : (
                                      <>
                                        <EyeOff className="w-3 h-3" /> Hidden
                                      </>
                                    )}
                                  </button>
                                </td>
                              );
                            })}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Interactive Granular Function / Feature Visibility Controls */}
              <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800">
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Granular Function & Action Visibility Controls
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    When disabled for a role, related sub-modules, profit/margin panels, primary creation buttons, and edit controls are completely hidden from the UI.
                  </p>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-900/50">
                        <th className="py-2.5 px-4 font-medium min-w-[240px]">Function / Capability</th>
                        {USER_ROLE_PROFILES.map((prof) => (
                          <th key={prof.id} className="py-2.5 px-3 font-medium text-center min-w-[104px]">
                            {prof.label}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {FEATURE_PERMISSIONS.map((feat) => (
                        <tr key={feat.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-900/40">
                          <td className="py-2.5 px-4">
                            <div className="font-medium text-slate-900 dark:text-slate-100">{feat.label}</div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                              {feat.description}
                            </div>
                          </td>
                          {USER_ROLE_PROFILES.map((prof) => {
                            const allowed = rbac.policyMatrix[prof.id].features[feat.id];
                            const locked = prof.id === 'OWNER' && feat.id === 'manageRbacPolicy';
                            return (
                              <td key={prof.id} className="py-2 px-3 text-center">
                                <button
                                  type="button"
                                  disabled={locked || !rbac.canUseFeature('manageRbacPolicy')}
                                  onClick={() => rbac.toggleFeaturePermission(prof.id, feat.id)}
                                  className={`inline-flex items-center justify-center gap-1 min-w-[82px] px-2.5 py-1.5 rounded-md text-[11px] font-semibold transition-colors disabled:opacity-50 ${
                                    allowed
                                      ? 'bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 hover:bg-blue-100'
                                      : 'bg-slate-100 dark:bg-slate-900 text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-800 hover:border-slate-300'
                                  }`}
                                >
                                  {allowed ? (
                                    <>
                                      <Check className="w-3 h-3" /> Allowed
                                    </>
                                  ) : (
                                    <>
                                      <EyeOff className="w-3 h-3" /> Hidden
                                    </>
                                  )}
                                </button>
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4 text-xs">
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                    <Lock className="w-4 h-4 text-blue-700 dark:text-blue-400" />
                    Session Inactivity Lock & Step-Up Authentication
                  </p>
                  <p className="text-slate-500">
                    Auto-lock unattended Windows terminals after <span className="font-mono font-semibold">{state.settings.sessionInactivityMins} mins</span> · Step-Up PIN required for Backup Restore, Payroll Lock & Variance Overrides: <span className="font-semibold">{state.settings.stepUpAuthForHighRisk ? 'ENABLED' : 'DISABLED'}</span>.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('business_settings')}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 font-medium text-slate-700 dark:text-slate-200"
                >
                  Configure Timeout →
                </button>
              </div>
            </div>
          )}

          {accessLicenseSection === 'license_devices' && (
            <div className="space-y-4">
              <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4 text-xs">
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {ACTIVE_BRANCH_PROFILE.planName} · {metrics.licenseDaysRemaining} Days Until Renewal
                  </p>
                  <p className="text-slate-500 mt-0.5">
                    Key <span className="font-mono">{ACTIVE_BRANCH_PROFILE.activationKeyMask}</span> ·{' '}
                    {devices.filter((d) => d.status === 'ACTIVE').length} / {ACTIVE_BRANCH_PROFILE.planDeviceCap} authorized branch device slots active.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      handlers.submitGovernanceRequest(
                        'DEVICE_REASSIGN',
                        'Submitted device reassignment request for AND-AN-03 to central HQ.',
                      )
                    }
                    className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 font-medium"
                  >
                    Request Device Reassign
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handlers.submitGovernanceRequest(
                        'LICENSE_ROTATION',
                        'Requested annual subscription license key rotation for BR-CHN-01.',
                      )
                    }
                    className="px-3 py-1.5 rounded-lg bg-blue-700 text-white font-semibold"
                  >
                    Request License Rotation
                  </button>
                </div>
              </div>

              <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-900/50">
                        <th className="py-2.5 px-4 font-medium">Device</th>
                        <th className="py-2.5 px-4 font-medium">Assigned User & Role</th>
                        <th className="py-2.5 px-4 font-medium">Activation Health</th>
                        <th className="py-2.5 px-4 font-medium text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {devices.map((d) => (
                        <tr key={d.uid}>
                          <td className="py-3 px-4">
                            <p className="font-medium text-slate-900 dark:text-slate-100">{d.deviceName}</p>
                            <p className="font-mono text-[11px] text-slate-500">{d.deviceCode} · {d.platform}</p>
                          </td>
                          <td className="py-3 px-4">{d.assignedUser} ({d.assignedRole})</td>
                          <td className="py-3 px-4 font-medium text-emerald-700 dark:text-emerald-400">
                            {d.activationHealth}
                          </td>
                          <td className="py-3 px-4 text-right font-medium">{d.status}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* ── SUB-MODULE 4: BUSINESS SETTINGS & PRINTER HARDWARE ─────────── */}
      {activeTab === 'business_settings' && (
        <form onSubmit={handleSaveSettings} className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
            <div>
              <h1 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                Business Defaults, Receipt Template & Printer Hardware
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                GST defaults, invoice prefix, thermal bill printer, barcode label printer & safe defaults restore
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlers.restoreSafeDefaults}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Restore Safe Defaults
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white"
              >
                <Save className="w-3.5 h-3.5" /> Save Configuration
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 text-xs">
            <div className="lg:col-span-7 space-y-5">
              <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Tax, Fiscal Period & Invoice Numbering Rule
                  </h2>
                </div>
                <div>
                  <label className="block font-medium mb-1">Default GST Slab</label>
                  <select
                    value={draftSettings.gstDefaultRate}
                    onChange={(e) =>
                      setDraftSettings((p) => ({
                        ...p,
                        gstDefaultRate: e.target.value as BusinessSettingsConfig['gstDefaultRate'],
                      }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  >
                    <option value="5_BAKERY">GST 5% — Fresh Bakery & Savouries</option>
                    <option value="12_PACKAGED">GST 12% — Packaged Confectionery</option>
                    <option value="18_BEVERAGE">GST 18% — Café Beverages & Cakes</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium mb-1">Financial Year Boundary</label>
                  <input
                    value={draftSettings.financialYear}
                    onChange={(e) => setDraftSettings((p) => ({ ...p, financialYear: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">Invoice Prefix Policy</label>
                  <input
                    value={draftSettings.invoicePrefix}
                    onChange={(e) => setDraftSettings((p) => ({ ...p, invoicePrefix: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                  />
                  <p className="text-[11px] text-slate-400 mt-1 font-mono">
                    Next preview: {draftSettings.invoicePrefix}
                    {'1043'.padStart(draftSettings.invoicePadDigits, '0')}
                  </p>
                </div>
                <div>
                  <label className="block font-medium mb-1">Session Idle Auto-Lock (Mins)</label>
                  <input
                    type="number"
                    min={5}
                    max={60}
                    value={draftSettings.sessionInactivityMins}
                    onChange={(e) =>
                      setDraftSettings((p) => ({ ...p, sessionInactivityMins: Number(e.target.value) || 15 }))
                    }
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                  />
                </div>
              </div>

              <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Thermal Bill Printer & Barcode Label Printer Setup
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-medium mb-1">Bill Printer Destination</label>
                    <input
                      value={draftSettings.billPrinterName}
                      onChange={(e) => setDraftSettings((p) => ({ ...p, billPrinterName: e.target.value }))}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block font-medium mb-1">Bill Paper Roll</label>
                    <select
                      value={draftSettings.billPaperSize}
                      onChange={(e) =>
                        setDraftSettings((p) => ({
                          ...p,
                          billPaperSize: e.target.value as BusinessSettingsConfig['billPaperSize'],
                        }))
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                    >
                      <option value="80MM_THERMAL">80mm Thermal POS Roll</option>
                      <option value="58MM_THERMAL">58mm Compact Thermal</option>
                      <option value="A4_LASER">A4 Tax Invoice Laser</option>
                    </select>
                  </div>
                  <div>
                    <label className="block font-medium mb-1">Barcode Label Printer</label>
                    <input
                      value={draftSettings.barcodePrinterName}
                      onChange={(e) => setDraftSettings((p) => ({ ...p, barcodePrinterName: e.target.value }))}
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block font-medium mb-1">Barcode Label Stock</label>
                    <select
                      value={draftSettings.barcodeLabelSize}
                      onChange={(e) =>
                        setDraftSettings((p) => ({
                          ...p,
                          barcodeLabelSize: e.target.value as BusinessSettingsConfig['barcodeLabelSize'],
                        }))
                      }
                      className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                    >
                      <option value="50X25MM">50 × 25 mm Bakery Sticker</option>
                      <option value="38X25MM">38 × 25 mm Shelf Tag</option>
                      <option value="40X30MM">40 × 30 mm Cake Box Label</option>
                    </select>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() =>
                      pushToast(`Sent 80mm test slip to ${draftSettings.billPrinterName}.`, 'info')
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 font-medium"
                  >
                    <Printer className="w-3.5 h-3.5" /> Test Bill Printer
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      pushToast(`Sent ${draftSettings.barcodeLabelSize} test barcode to ${draftSettings.barcodePrinterName}.`, 'info')
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 font-medium"
                  >
                    <Barcode className="w-3.5 h-3.5" /> Test Barcode Label
                  </button>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4 h-fit">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Receipt Template & Live Thermal Preview
              </h2>
              <div className="space-y-3">
                <div>
                  <label className="block font-medium mb-1">Receipt Header Title</label>
                  <input
                    value={draftSettings.receiptTitle}
                    onChange={(e) => setDraftSettings((p) => ({ ...p, receiptTitle: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">Receipt Footer Message</label>
                  <input
                    value={draftSettings.receiptFooter}
                    onChange={(e) => setDraftSettings((p) => ({ ...p, receiptFooter: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                </div>
              </div>
              <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 font-mono text-[11px] space-y-1.5 text-slate-700 dark:text-slate-300">
                <p className="text-center font-bold text-slate-900 dark:text-slate-100">
                  {draftSettings.receiptTitle}
                </p>
                <p className="text-center text-[10px]">
                  GSTIN: {ACTIVE_BRANCH_PROFILE.gstin} · FSSAI: {ACTIVE_BRANCH_PROFILE.fssaiNo}
                </p>
                <div className="border-y border-dashed border-slate-300 dark:border-slate-700 py-1.5 my-1 flex justify-between">
                  <span>Bill: {draftSettings.invoicePrefix}1043</span>
                  <span>09 Dec 2026</span>
                </div>
                <div className="flex justify-between">
                  <span>1 × Belgian Truffle 500g</span>
                  <span>₹650.00</span>
                </div>
                <div className="flex justify-between font-bold border-t border-dashed border-slate-300 dark:border-slate-700 pt-1.5">
                  <span>NET PAYABLE (Incl GST)</span>
                  <span>₹650.00</span>
                </div>
                <p className="text-center pt-1 text-[10px]">{draftSettings.receiptFooter}</p>
              </div>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
