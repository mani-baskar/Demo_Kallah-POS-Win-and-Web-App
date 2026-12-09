import { PosModuleId } from '../data/moduleRegistry';

export type DashboardSubModuleId = 'overview' | 'profit_payments' | 'quick_access';

export type DashboardPeriodId = 'today' | 'last_7_days' | 'this_month';

export interface DashboardFeatureVisibility {
  showKpiGrid: boolean;
  showAttentionStrip: boolean;
  showSalesTrend: boolean;
  showProfitPreview: boolean;
  showPaymentPie: boolean;
}

export interface DashboardAttentionItem {
  id: string;
  severity: 'critical' | 'warning' | 'info';
  title: string;
  subtitle: string;
  targetModule: PosModuleId;
  actionLabel: string;
}

export interface DashboardLiveMetrics {
  todaySalesPaise: number;
  todayBillCount: number;
  upiPendingPaise: number;
  billsNeedingReview: number;
  collectionsPaise: number;
  paidExpensesPaise: number;
  purchasesPaise: number;
  cashDrawerPaise: number;
  estimatedCogsPaise: number;
  paymentMix: {
    name: string;
    valueRupees: number;
    color: string;
  }[];
  attentionItems: DashboardAttentionItem[];
}
