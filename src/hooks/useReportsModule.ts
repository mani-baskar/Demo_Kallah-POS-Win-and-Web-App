import { useCallback, useEffect, useState } from 'react';
import { ToastNotice } from '../types/customers';
import {
  PeopleStudioSection,
  ReportDatasetKey,
  ReportRunAudit,
  ReportsSubModuleId,
  SavedCustomReport,
} from '../types/reports';

const REPORTS_STORAGE_KEY = 'kallah_pos_reports_desktop_v1';

const INITIAL_SAVED_REPORTS: SavedCustomReport[] = [
  {
    uid: 'cr-01',
    code: 'RPT-CUS-01',
    name: 'Daily Payment Tender Breakdown',
    dataset: 'SALES_INVOICES',
    groupBy: 'paymentMethod',
    metric: 'SUM_AMOUNT',
    scheduleCadence: 'DAILY_EOD',
    createdBy: 'Senthil Nathan',
    createdAtMs: Date.now() - 48 * 3600 * 1000,
  },
  {
    uid: 'cr-02',
    code: 'RPT-CUS-02',
    name: 'Operating Expense Burn by Category',
    dataset: 'EXPENSES_LEDGER',
    groupBy: 'category',
    metric: 'SUM_AMOUNT',
    scheduleCadence: 'WEEKLY_MON',
    createdBy: 'Senthil Nathan',
    createdAtMs: Date.now() - 96 * 3600 * 1000,
  },
];

const INITIAL_RUN_HISTORY: ReportRunAudit[] = [
  {
    uid: 'run-01',
    reportTitle: 'Branch Profit & Loss (P&L) Statement',
    format: 'CSV',
    rowCount: 14,
    privacyMasked: false,
    actorName: 'Senthil Nathan',
    eventMs: Date.now() - 5 * 3600 * 1000,
  },
  {
    uid: 'run-02',
    reportTitle: 'GST Taxable Invoice & Credit-Note Register',
    format: 'CSV',
    rowCount: 11,
    privacyMasked: false,
    actorName: 'Senthil Nathan',
    eventMs: Date.now() - 22 * 3600 * 1000,
  },
];

interface PersistedReportsState {
  favourites: string[];
  savedCustomReports: SavedCustomReport[];
  runHistory: ReportRunAudit[];
  hrPrivacyMasked: boolean;
}

function loadInitialReports(): PersistedReportsState {
  try {
    const raw = localStorage.getItem(REPORTS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedReportsState>;
      return {
        favourites: Array.isArray(parsed.favourites)
          ? parsed.favourites
          : ['pnl_statement', 'sales_margin', 'gst_register'],
        savedCustomReports: parsed.savedCustomReports || INITIAL_SAVED_REPORTS,
        runHistory: parsed.runHistory || INITIAL_RUN_HISTORY,
        hrPrivacyMasked: parsed.hrPrivacyMasked ?? true,
      };
    }
  } catch {
    // ignore
  }
  return {
    favourites: ['pnl_statement', 'sales_margin', 'gst_register'],
    savedCustomReports: INITIAL_SAVED_REPORTS,
    runHistory: INITIAL_RUN_HISTORY,
    hrPrivacyMasked: true,
  };
}

export function useReportsModule(
  actorName: string,
  pushToast: (msg: string, tone?: ToastNotice['tone']) => void,
) {
  const [state, setState] = useState<PersistedReportsState>(loadInitialReports);
  const [activeTab, setActiveTab] = useState<ReportsSubModuleId>('overview_sales');
  const [peopleSection, setPeopleSection] = useState<PeopleStudioSection>('people_orders');

  useEffect(() => {
    try {
      localStorage.setItem(REPORTS_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore
    }
  }, [state]);

  const toggleFavourite = useCallback((reportId: string) => {
    setState((prev) => ({
      ...prev,
      favourites: prev.favourites.includes(reportId)
        ? prev.favourites.filter((f) => f !== reportId)
        : [...prev.favourites, reportId],
    }));
  }, []);

  const toggleHrPrivacyMask = useCallback(() => {
    setState((prev) => ({ ...prev, hrPrivacyMasked: !prev.hrPrivacyMasked }));
  }, []);

  const saveCustomReport = useCallback(
    (payload: {
      name: string;
      dataset: ReportDatasetKey;
      groupBy: string;
      metric: SavedCustomReport['metric'];
      scheduleCadence: SavedCustomReport['scheduleCadence'];
    }) => {
      const code = `RPT-CUS-0${state.savedCustomReports.length + 1}`;
      const created: SavedCustomReport = {
        uid: `cr-${Date.now()}`,
        code,
        ...payload,
        createdBy: actorName,
        createdAtMs: Date.now(),
      };
      setState((prev) => ({
        ...prev,
        savedCustomReports: [created, ...prev.savedCustomReports],
      }));
      pushToast(`Saved custom report "${payload.name}" (${code}).`);
    },
    [actorName, pushToast, state.savedCustomReports.length],
  );

  const logReportRun = useCallback(
    (reportTitle: string, format: ReportRunAudit['format'], rowCount: number) => {
      const entry: ReportRunAudit = {
        uid: `run-${Date.now()}`,
        reportTitle,
        format,
        rowCount,
        privacyMasked: state.hrPrivacyMasked,
        actorName,
        eventMs: Date.now(),
      };
      setState((prev) => ({
        ...prev,
        runHistory: [entry, ...prev.runHistory].slice(0, 20),
      }));
      if (format === 'CSV') {
        pushToast(`Exported "${reportTitle}" (${rowCount} rows) — logged in export audit.`);
      }
    },
    [actorName, pushToast, state.hrPrivacyMasked],
  );

  const resetReportsDemo = useCallback(() => {
    try {
      localStorage.removeItem(REPORTS_STORAGE_KEY);
    } catch {
      // ignore
    }
    setState({
      favourites: ['pnl_statement', 'sales_margin', 'gst_register'],
      savedCustomReports: INITIAL_SAVED_REPORTS,
      runHistory: INITIAL_RUN_HISTORY,
      hrPrivacyMasked: true,
    });
  }, []);

  return {
    state,
    activeTab,
    setActiveTab,
    peopleSection,
    setPeopleSection,
    handlers: {
      toggleFavourite,
      toggleHrPrivacyMask,
      saveCustomReport,
      logReportRun,
      resetReportsDemo,
    },
  };
}
