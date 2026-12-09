import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActorRole, ToastNotice } from '../types/customers';
import {
  AdminAccessLicenseSection,
  AdminActivityLog,
  AdminDataSyncSection,
  AdminImportExportJob,
  AdministrationSubModuleId,
  BusinessSettingsConfig,
  EncryptedBackupSnapshot,
  OnboardingDatasetKind,
  SyncQueueItem,
} from '../types/administration';
import {
  DEFAULT_BUSINESS_SETTINGS,
  INITIAL_ADMIN_JOBS,
  INITIAL_ADMIN_LOGS,
  INITIAL_BACKUPS,
  INITIAL_SYNC_QUEUE,
} from '../data/mockAdministration';

const ADMIN_STORAGE_KEY = 'kallah_pos_admin_desktop_v1';

interface PersistedAdminState {
  settings: BusinessSettingsConfig;
  jobs: AdminImportExportJob[];
  backups: EncryptedBackupSnapshot[];
  syncQueue: SyncQueueItem[];
  logs: AdminActivityLog[];
  tempCacheMb: number;
  licenseDaysRemaining: number;
  lastSystemSyncMs: number;
}

function loadInitialAdmin(): PersistedAdminState {
  try {
    const raw = localStorage.getItem(ADMIN_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedAdminState>;
      if (parsed.settings) {
        return {
          settings: { ...DEFAULT_BUSINESS_SETTINGS, ...parsed.settings },
          jobs: parsed.jobs || INITIAL_ADMIN_JOBS,
          backups: parsed.backups || INITIAL_BACKUPS,
          syncQueue: parsed.syncQueue || INITIAL_SYNC_QUEUE,
          logs: parsed.logs || INITIAL_ADMIN_LOGS,
          tempCacheMb: typeof parsed.tempCacheMb === 'number' ? parsed.tempCacheMb : 42.6,
          licenseDaysRemaining:
            typeof parsed.licenseDaysRemaining === 'number' ? parsed.licenseDaysRemaining : 24,
          lastSystemSyncMs: parsed.lastSystemSyncMs || Date.now() - 35 * 60 * 1000,
        };
      }
    }
  } catch {
    // ignore
  }
  return {
    settings: DEFAULT_BUSINESS_SETTINGS,
    jobs: INITIAL_ADMIN_JOBS,
    backups: INITIAL_BACKUPS,
    syncQueue: INITIAL_SYNC_QUEUE,
    logs: INITIAL_ADMIN_LOGS,
    tempCacheMb: 42.6,
    licenseDaysRemaining: 24,
    lastSystemSyncMs: Date.now() - 35 * 60 * 1000,
  };
}

export function useAdministrationModule(
  actorName: string,
  role: ActorRole,
  pushToast: (msg: string, tone?: ToastNotice['tone']) => void,
) {
  const [state, setState] = useState<PersistedAdminState>(loadInitialAdmin);
  const [activeTab, setActiveTab] = useState<AdministrationSubModuleId>('overview');
  const [dataSyncSection, setDataSyncSection] = useState<AdminDataSyncSection>('data_mgmt');
  const [accessLicenseSection, setAccessLicenseSection] =
    useState<AdminAccessLicenseSection>('access_security');

  useEffect(() => {
    try {
      localStorage.setItem(ADMIN_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore
    }
  }, [state]);

  const appendLog = useCallback(
    (
      category: AdminActivityLog['category'],
      action: string,
      maskedDetail: string,
    ): AdminActivityLog => ({
      uid: `alog-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      category,
      action,
      maskedDetail,
      actorName,
      eventMs: Date.now(),
    }),
    [actorName],
  );

  // Atomic validated CSV import commit
  const commitOnboardingImport = useCallback(
    (dataset: OnboardingDatasetKind, rowsCount: number, duplicatesCount: number) => {
      if (role !== 'SUPERVISOR') {
        pushToast('Permission Denied: Supervisor role required to commit master data imports.', 'warning');
        return;
      }
      const jobCode = `IMP-2026-0${20 + state.jobs.length}`;
      const job: AdminImportExportJob = {
        uid: `job-${Date.now()}`,
        jobCode,
        kind: 'IMPORT',
        dataset,
        rowsProcessed: rowsCount,
        duplicatesMatched: duplicatesCount,
        state: 'COMMITTED',
        actorName,
        eventMs: Date.now(),
        note: `Atomic local import committed (${rowsCount} validated rows, ${duplicatesCount} duplicates matched).`,
      };
      setState((prev) => ({
        ...prev,
        jobs: [job, ...prev.jobs],
        logs: [
          appendLog('DATA', 'ATOMIC_IMPORT_COMMITTED', `${jobCode} · ${dataset} (${rowsCount} rows)`),
          ...prev.logs,
        ],
      }));
      pushToast(`Committed ${rowsCount} validated ${dataset} row(s) cleanly (${jobCode}).`);
    },
    [actorName, appendLog, pushToast, role, state.jobs.length],
  );

  const recordDataExport = useCallback(
    (dataset: OnboardingDatasetKind, rowsCount: number) => {
      const jobCode = `EXP-2026-0${45 + state.jobs.length}`;
      const job: AdminImportExportJob = {
        uid: `job-${Date.now()}`,
        jobCode,
        kind: 'EXPORT',
        dataset,
        rowsProcessed: rowsCount,
        duplicatesMatched: 0,
        state: 'COMPLETED',
        actorName,
        eventMs: Date.now(),
        note: `Authorized branch-scoped CSV export for ${dataset}.`,
      };
      setState((prev) => ({
        ...prev,
        jobs: [job, ...prev.jobs],
        logs: [
          appendLog('DATA', 'BRANCH_EXPORT_COMPLETED', `${jobCode} · ${dataset} (${rowsCount} rows)`),
          ...prev.logs,
        ],
      }));
      pushToast(`Exported ${dataset} dataset (${jobCode}).`);
    },
    [actorName, appendLog, pushToast, state.jobs.length],
  );

  // Encrypted local SQLCipher backup snapshot
  const createEncryptedBackup = useCallback(() => {
    if (role !== 'SUPERVISOR') {
      pushToast('Permission Denied: Supervisor authority required for encrypted backups.', 'warning');
      return;
    }
    const stamp = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 12);
    const snap: EncryptedBackupSnapshot = {
      uid: `bkp-${Date.now()}`,
      snapshotCode: `SQLC-AN-${stamp}`,
      sizeMb: Number((28.5 + state.backups.length * 0.3).toFixed(1)),
      cipherSpec: 'SQLCipher AES-256-CBC · PBKDF2',
      integrityStatus: 'VERIFIED',
      retentionDays: 30,
      createdAtMs: Date.now(),
      createdBy: actorName,
    };
    setState((prev) => ({
      ...prev,
      backups: [snap, ...prev.backups],
      logs: [
        appendLog('BACKUP', 'SNAPSHOT_CREATED_VERIFIED', `Created & verified ${snap.snapshotCode} (${snap.sizeMb} MB).`),
        ...prev.logs,
      ],
    }));
    pushToast(`Encrypted SQLCipher snapshot ${snap.snapshotCode} verified.`);
  }, [actorName, appendLog, pushToast, role, state.backups.length]);

  const restoreBackupSnapshot = useCallback(
    (snapshotCode: string) => {
      if (role !== 'SUPERVISOR') {
        pushToast('Permission Denied: Supervisor + Step-Up Auth required for snapshot restore.', 'warning');
        return;
      }
      setState((prev) => ({
        ...prev,
        logs: [
          appendLog('BACKUP', 'SNAPSHOT_RESTORE_SIMULATED', `Pre-flight eligibility check passed for ${snapshotCode}.`),
          ...prev.logs,
        ],
      }));
      pushToast(`Restore eligibility verified for ${snapshotCode} (pre-restore safety snapshot ready).`, 'info');
    },
    [appendLog, pushToast, role],
  );

  // Business Sync retry & SystemSync refresh
  const retryBusinessSync = useCallback(() => {
    setState((prev) => ({
      ...prev,
      syncQueue: prev.syncQueue.map((item) =>
        item.channel === 'BUSINESS_SYNC' && item.state === 'PENDING'
          ? {
              ...item,
              state: 'SYNCED',
              detail: 'SyncEngine.syncOnce completed — acknowledged by branch host.',
              updatedAtMs: Date.now(),
            }
          : item,
      ),
      lastSystemSyncMs: Date.now(),
      logs: [
        appendLog('BACKUP', 'SYNC_ENGINE_RETRY', 'Triggered SyncEngine.syncOnce for pending active-branch items.'),
        ...prev.logs,
      ],
    }));
    pushToast('Business Sync completed — pending branch queue flushed.');
  }, [appendLog, pushToast]);

  // Save Business Settings & Printer profiles
  const saveBusinessSettings = useCallback(
    (next: BusinessSettingsConfig) => {
      if (role !== 'SUPERVISOR') {
        pushToast('Permission Denied: Supervisor role required to update branch settings.', 'warning');
        return;
      }
      setState((prev) => ({
        ...prev,
        settings: next,
        logs: [
          appendLog(
            'SETTINGS',
            'BUSINESS_SETTINGS_SAVED',
            `Prefix ${next.invoicePrefix}, Bill Printer ${next.billPrinterName}, Idle Lock ${next.sessionInactivityMins}m.`,
          ),
          ...prev.logs,
        ],
      }));
      pushToast('Business, Tax & Printer settings saved.');
    },
    [appendLog, pushToast, role],
  );

  const restoreSafeDefaults = useCallback(() => {
    if (role !== 'SUPERVISOR') {
      pushToast('Permission Denied: Supervisor role required to restore safe defaults.', 'warning');
      return;
    }
    setState((prev) => ({
      ...prev,
      settings: DEFAULT_BUSINESS_SETTINGS,
      logs: [
        appendLog('SETTINGS', 'SAFE_DEFAULTS_RESTORED', 'Restored branch locale, tax, receipt & printer defaults.'),
        ...prev.logs,
      ],
    }));
    pushToast('Restored safe branch configuration defaults.', 'info');
  }, [appendLog, pushToast, role]);

  const cleanupTempCache = useCallback(() => {
    setState((prev) => ({
      ...prev,
      tempCacheMb: 2.1,
      logs: [
        appendLog('SYSTEM', 'TEMP_CACHE_CLEARED', 'Cleared temporary print spool & diagnostic cache (business DB untouched).'),
        ...prev.logs,
      ],
    }));
    pushToast('Temporary cache cleaned (40.5 MB freed; business database untouched).');
  }, [appendLog, pushToast]);

  const submitGovernanceRequest = useCallback(
    (kind: 'DEVICE_REASSIGN' | 'LICENSE_ROTATION' | 'CATALOG_CHANGE' | 'OTP_RECOVERY', summary: string) => {
      if (role !== 'SUPERVISOR') {
        pushToast('Permission Denied: Supervisor authority required for central HQ requests.', 'warning');
        return;
      }
      setState((prev) => ({
        ...prev,
        logs: [
          appendLog('LICENSE', `${kind}_REQUESTED`, summary),
          ...prev.logs,
        ],
      }));
      pushToast(`Submitted ${kind.replace(/_/g, ' ').toLowerCase()} request to central authorization.`);
    },
    [appendLog, pushToast, role],
  );

  const resetAdminDemo = useCallback(() => {
    try {
      localStorage.removeItem(ADMIN_STORAGE_KEY);
    } catch {
      // ignore
    }
    setState({
      settings: DEFAULT_BUSINESS_SETTINGS,
      jobs: INITIAL_ADMIN_JOBS,
      backups: INITIAL_BACKUPS,
      syncQueue: INITIAL_SYNC_QUEUE,
      logs: INITIAL_ADMIN_LOGS,
      tempCacheMb: 42.6,
      licenseDaysRemaining: 24,
      lastSystemSyncMs: Date.now() - 35 * 60 * 1000,
    });
  }, []);

  const metrics = useMemo(() => {
    const pendingSyncCount = state.syncQueue.filter((s) => s.state === 'PENDING').length;
    const conflictSyncCount = state.syncQueue.filter((s) => s.state === 'CONFLICT').length;
    return {
      pendingSyncCount,
      conflictSyncCount,
      totalSyncAttention: pendingSyncCount + conflictSyncCount,
      backupsCount: state.backups.length,
      jobsCount: state.jobs.length,
      licenseDaysRemaining: state.licenseDaysRemaining,
    };
  }, [state.backups.length, state.jobs.length, state.licenseDaysRemaining, state.syncQueue]);

  return {
    state,
    activeTab,
    setActiveTab,
    dataSyncSection,
    setDataSyncSection,
    accessLicenseSection,
    setAccessLicenseSection,
    metrics,
    handlers: {
      commitOnboardingImport,
      recordDataExport,
      createEncryptedBackup,
      restoreBackupSnapshot,
      retryBusinessSync,
      saveBusinessSettings,
      restoreSafeDefaults,
      cleanupTempCache,
      submitGovernanceRequest,
      resetAdminDemo,
    },
  };
}
