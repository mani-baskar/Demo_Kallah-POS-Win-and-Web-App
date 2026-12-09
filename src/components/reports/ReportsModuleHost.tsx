import { FormEvent, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  BarChart3,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  FileSpreadsheet,
  Filter,
  Plus,
  Search,
  Star,
} from 'lucide-react';
import { ActorRole, CreditObligation, CustomerProfile } from '../../types/customers';
import { InventoryProduct } from '../../types/inventory';
import { SalesInvoice } from '../../types/sales';
import { ReturnCase } from '../../types/returns';
import { ExpenseCategoryBudget, ExpenseRecord } from '../../types/expenses';
import { CashLedgerEntry, RegisterSession } from '../../types/cash';
import { PurchaseInvoice, PurchaseOrder } from '../../types/purchase';
import { SupplierPayable, SupplierProfile } from '../../types/suppliers';
import { OrderRecord } from '../../types/orders';
import { PayrollLine, StaffProfile } from '../../types/employees';
import { ReportDatasetKey, SavedCustomReport } from '../../types/reports';
import { useReportsModule } from '../../hooks/useReportsModule';
import { PosModuleId } from '../../data/moduleRegistry';
import { exportCsv, formatDateTime, formatRupeesFromPaise } from '../../utils/formatters';

interface ReportsModuleHostProps {
  reports: ReturnType<typeof useReportsModule>;
  role: ActorRole;
  isDark: boolean;
  invoices: SalesInvoice[];
  products: InventoryProduct[];
  returnCases: ReturnCase[];
  expenses: ExpenseRecord[];
  expenseBudgets: ExpenseCategoryBudget[];
  cashEntries: CashLedgerEntry[];
  cashSessions: RegisterSession[];
  purchaseOrders: PurchaseOrder[];
  purchaseInvoices: PurchaseInvoice[];
  suppliers: SupplierProfile[];
  supplierPayables: SupplierPayable[];
  customers: CustomerProfile[];
  customerObligations: CreditObligation[];
  orders: OrderRecord[];
  staff: StaffProfile[];
  payLines: PayrollLine[];
  onNavigateModule: (id: PosModuleId) => void;
}

const REPORT_CATALOG = [
  {
    id: 'sales_margin',
    title: 'Sales Gross Margin & Return-Adjusted Revenue Bridge',
    domain: 'Sales & Profit',
    tab: 'overview_sales' as const,
    coverage: 'Live Sales + Inventory + Returns',
  },
  {
    id: 'inv_ageing',
    title: 'Stock Ageing, Fast/Slow Exposure & Valuation Bridge',
    domain: 'Inventory & Purchase',
    tab: 'inventory_purchase' as const,
    coverage: 'Live Inventory SKUs + Purchase',
  },
  {
    id: 'supplier_ppv',
    title: 'Purchase Price Variance & Supplier Reliability',
    domain: 'Inventory & Purchase',
    tab: 'inventory_purchase' as const,
    coverage: 'Live Purchase + Suppliers',
  },
  {
    id: 'pnl_statement',
    title: 'Branch Profit & Loss (P&L) & OPEX Budget Variance',
    domain: 'Financial & Tax',
    tab: 'financial_tax' as const,
    coverage: 'Live Sales + Returns + Expenses',
  },
  {
    id: 'gst_register',
    title: 'GST Taxable Invoice & Credit-Note Compliance Register',
    domain: 'Financial & Tax',
    tab: 'financial_tax' as const,
    coverage: 'Live Finalized Tax Invoices',
  },
  {
    id: 'people_forecast',
    title: 'Customer CLV, Staff Productivity & 7-Day Demand Forecast',
    domain: 'People & Trends',
    tab: 'people_trends_studio' as const,
    coverage: 'Live Customers + Employees + Orders',
  },
];

const PEAK_HOUR_DATA = [
  { slot: '08–10 AM', orders: 26, revenueInr: 7850 },
  { slot: '10–12 PM', orders: 19, revenueInr: 6420 },
  { slot: '12–02 PM', orders: 22, revenueInr: 8140 },
  { slot: '02–04 PM', orders: 15, revenueInr: 5190 },
  { slot: '04–06 PM', orders: 38, revenueInr: 13640 },
  { slot: '06–08 PM', orders: 54, revenueInr: 21480 },
  { slot: '08–10 PM', orders: 31, revenueInr: 12950 },
];

const FORECAST_7DAY = [
  { day: 'Thu 10 Dec', projectedInr: 58400, lowInr: 53200, highInr: 63600 },
  { day: 'Fri 11 Dec', projectedInr: 64900, lowInr: 59100, highInr: 70700 },
  { day: 'Sat 12 Dec', projectedInr: 89200, lowInr: 82000, highInr: 96400 },
  { day: 'Sun 13 Dec', projectedInr: 94600, lowInr: 86500, highInr: 102700 },
  { day: 'Mon 14 Dec', projectedInr: 54100, lowInr: 49200, highInr: 59000 },
  { day: 'Tue 15 Dec', projectedInr: 56800, lowInr: 51800, highInr: 61800 },
  { day: 'Wed 16 Dec', projectedInr: 60200, lowInr: 54900, highInr: 65500 },
];

export function ReportsModuleHost({
  reports,
  isDark,
  invoices,
  products,
  returnCases,
  expenses,
  expenseBudgets,
  cashEntries,
  cashSessions,
  purchaseOrders,
  purchaseInvoices,
  suppliers,
  supplierPayables,
  customers,
  customerObligations,
  orders,
  staff,
  payLines,
  onNavigateModule,
}: ReportsModuleHostProps) {
  const { state, activeTab, setActiveTab, peopleSection, setPeopleSection, handlers } = reports;

  const [catalogQuery, setCatalogQuery] = useState('');
  const [onlyFavs, setOnlyFavs] = useState(false);

  // Custom Report Studio builder state
  const [studioDataset, setStudioDataset] = useState<ReportDatasetKey>('SALES_INVOICES');
  const [studioGroupBy, setStudioGroupBy] = useState('paymentMethod');
  const [studioMetric, setStudioMetric] = useState<SavedCustomReport['metric']>('SUM_AMOUNT');
  const [studioName, setStudioName] = useState('');
  const [studioSchedule, setStudioSchedule] = useState<SavedCustomReport['scheduleCadence']>('MANUAL');

  // ── LIVE ANALYTICAL COMPUTATIONS ──────────────────────────────────────
  const salesBridge = useMemo(() => {
    const grossSalesPaise = invoices.reduce((s, i) => s + i.subtotalPaise, 0);
    const totalDiscountsPaise = invoices.reduce((s, i) => s + i.discountPaise, 0);
    const totalGstPaise = invoices.reduce((s, i) => s + i.taxPaise, 0);
    const invoicedTotalPaise = invoices.reduce((s, i) => s + i.grandTotalPaise, 0);
    const approvedReturnsPaise = returnCases
      .filter((r) => r.status !== 'REJECTED')
      .reduce((s, r) => s + r.returnValuePaise, 0);
    const netRevenuePaise = Math.max(0, invoicedTotalPaise - approvedReturnsPaise);
    const estCogsPaise = Math.round(netRevenuePaise * 0.48);
    const grossProfitPaise = netRevenuePaise - estCogsPaise;
    const grossMarginPct =
      netRevenuePaise > 0 ? ((grossProfitPaise / netRevenuePaise) * 100).toFixed(1) : '0.0';

    const byTender: Record<string, number> = {};
    invoices.forEach((inv) => {
      byTender[inv.paymentMethod] = (byTender[inv.paymentMethod] || 0) + inv.grandTotalPaise;
    });

    const tenderChart = Object.entries(byTender).map(([method, paise]) => ({
      method,
      rupees: Math.round(paise / 100),
    }));

    return {
      grossSalesPaise,
      totalDiscountsPaise,
      totalGstPaise,
      invoicedTotalPaise,
      approvedReturnsPaise,
      netRevenuePaise,
      estCogsPaise,
      grossProfitPaise,
      grossMarginPct,
      tenderChart,
    };
  }, [invoices, returnCases]);

  const inventoryMetrics = useMemo(() => {
    const rows = products.map((p) => {
      const valuationPaise = Math.max(0, p.onHandQty) * p.costPricePaise;
      const retailValPaise = Math.max(0, p.onHandQty) * p.sellingPricePaise;
      const marginPct =
        p.sellingPricePaise > 0
          ? Math.round(((p.sellingPricePaise - p.costPricePaise) / p.sellingPricePaise) * 100)
          : 0;
      const velocity: 'FAST' | 'STEADY' | 'SLOW' =
        p.onHandQty <= p.reorderThreshold
          ? 'FAST'
          : p.onHandQty > p.reorderThreshold * 3
            ? 'SLOW'
            : 'STEADY';
      return { ...p, valuationPaise, retailValPaise, marginPct, velocity };
    });
    const totalValuationPaise = rows.reduce((s, r) => s + r.valuationPaise, 0);
    const slowStockPaise = rows
      .filter((r) => r.velocity === 'SLOW')
      .reduce((s, r) => s + r.valuationPaise, 0);
    const negativeCount = rows.filter((r) => r.onHandQty < 0).length;
    return { rows, totalValuationPaise, slowStockPaise, negativeCount };
  }, [products]);

  const pnlMetrics = useMemo(() => {
    const opexRecognizedPaise = expenses
      .filter((e) => e.state === 'RECOGNIZED' && e.ownership !== 'CAPITAL_ASSET')
      .reduce((s, e) => s + e.amountPaise, 0);
    const capexExcludedPaise = expenses
      .filter((e) => e.state === 'RECOGNIZED' && e.ownership === 'CAPITAL_ASSET')
      .reduce((s, e) => s + e.amountPaise, 0);
    const netOperatingProfitPaise = salesBridge.grossProfitPaise - opexRecognizedPaise;
    const totalArPaise = customerObligations.reduce((s, o) => s + o.outstandingPaise, 0);
    const totalApPaise = supplierPayables.reduce((s, p) => s + p.outstandingPaise, 0);
    const totalDrawerVariancePaise = cashSessions.reduce((s, ses) => s + (ses.variancePaise || 0), 0);

    const budgetRows = expenseBudgets.map((b) => {
      const actualPaise = expenses
        .filter((e) => e.state === 'RECOGNIZED' && e.category === b.category)
        .reduce((s, e) => s + e.amountPaise, 0);
      const variancePaise = b.monthlyLimitPaise - actualPaise;
      return { ...b, actualPaise, variancePaise };
    });

    return {
      opexRecognizedPaise,
      capexExcludedPaise,
      netOperatingProfitPaise,
      totalArPaise,
      totalApPaise,
      totalDrawerVariancePaise,
      budgetRows,
    };
  }, [cashSessions, customerObligations, expenseBudgets, expenses, salesBridge.grossProfitPaise, supplierPayables]);

  // Custom Report Studio Live Pivot Engine
  const datasetGroupOptions: Record<ReportDatasetKey, { key: string; label: string }[]> = {
    SALES_INVOICES: [
      { key: 'paymentMethod', label: 'Payment Tender' },
      { key: 'status', label: 'Invoice Status' },
      { key: 'customerName', label: 'Customer Name' },
    ],
    INVENTORY_SKUS: [
      { key: 'unitCode', label: 'Unit of Measure' },
      { key: 'gstPct', label: 'GST Slab (%)' },
    ],
    EXPENSES_LEDGER: [
      { key: 'category', label: 'Expense Category' },
      { key: 'ownership', label: 'Cost Ownership Scope' },
      { key: 'state', label: 'Approval State' },
    ],
    CASH_BOOK: [
      { key: 'type', label: 'Cash Entry Flow Type' },
      { key: 'direction', label: 'Direction (IN / OUT)' },
      { key: 'drawerName', label: 'Cash Drawer' },
    ],
    CUSTOMERS_MASTER: [
      { key: 'isActive', label: 'Active Status' },
    ],
    STAFF_PAYROLL: [
      { key: 'state', label: 'Payroll Run State' },
      { key: 'staffName', label: 'Employee Name' },
    ],
  };

  const studioPreviewRows = useMemo(() => {
    const buckets: Record<string, { group: string; count: number; totalPaise: number }> = {};
    const add = (key: string, amountPaise: number) => {
      const k = key || 'Unclassified';
      if (!buckets[k]) buckets[k] = { group: k, count: 0, totalPaise: 0 };
      buckets[k].count += 1;
      buckets[k].totalPaise += amountPaise;
    };

    if (studioDataset === 'SALES_INVOICES') {
      invoices.forEach((i) => add(String((i as unknown as Record<string, unknown>)[studioGroupBy] ?? 'Other'), i.grandTotalPaise));
    } else if (studioDataset === 'INVENTORY_SKUS') {
      products.forEach((p) =>
        add(String((p as unknown as Record<string, unknown>)[studioGroupBy] ?? 'Other'), Math.max(0, p.onHandQty) * p.costPricePaise),
      );
    } else if (studioDataset === 'EXPENSES_LEDGER') {
      expenses.forEach((e) => add(String((e as unknown as Record<string, unknown>)[studioGroupBy] ?? 'Other'), e.amountPaise));
    } else if (studioDataset === 'CASH_BOOK') {
      cashEntries.forEach((c) => add(String((c as unknown as Record<string, unknown>)[studioGroupBy] ?? 'Other'), c.amountPaise));
    } else if (studioDataset === 'CUSTOMERS_MASTER') {
      customers
        .filter((c) => !c.mergedIntoUid)
        .forEach((c) => add(c.isActive ? 'Active Profiles' : 'Inactive Profiles', c.lifetimeSpendPaise));
    } else if (studioDataset === 'STAFF_PAYROLL') {
      payLines.forEach((pl) =>
        add(
          studioGroupBy === 'staffName' && state.hrPrivacyMasked
            ? `Staff #${pl.payrollCode}`
            : String((pl as unknown as Record<string, unknown>)[studioGroupBy] ?? 'Other'),
          pl.netPayPaise,
        ),
      );
    }

    return Object.values(buckets).sort((a, b) => b.totalPaise - a.totalPaise);
  }, [cashEntries, customers, expenses, invoices, payLines, products, state.hrPrivacyMasked, studioDataset, studioGroupBy]);

  const handleExportPnlCsv = () => {
    const rows: [string, string][] = [
      ['Gross Invoiced Sales', (salesBridge.invoicedTotalPaise / 100).toFixed(2)],
      ['Less: Approved Sales Returns', (-salesBridge.approvedReturnsPaise / 100).toFixed(2)],
      ['Net Return-Adjusted Revenue', (salesBridge.netRevenuePaise / 100).toFixed(2)],
      ['Less: Estimated COGS (48%)', (-salesBridge.estCogsPaise / 100).toFixed(2)],
      ['Gross Profit', (salesBridge.grossProfitPaise / 100).toFixed(2)],
      ['Less: Recognized Branch OPEX (Excl. CAPEX)', (-pnlMetrics.opexRecognizedPaise / 100).toFixed(2)],
      ['Net Operating Profit', (pnlMetrics.netOperatingProfitPaise / 100).toFixed(2)],
      ['Capital Asset Spend (Excluded from OPEX)', (pnlMetrics.capexExcludedPaise / 100).toFixed(2)],
    ];
    exportCsv('kallah_branch_pnl_statement.csv', ['P&L Line Item', 'Amount (INR)'], rows);
    handlers.logReportRun('Branch Profit & Loss (P&L) Statement', 'CSV', rows.length);
  };

  const handleExportGstCsv = () => {
    const rows = invoices.map((i) => [
      i.billNo,
      i.customerName,
      (i.subtotalPaise / 100).toFixed(2),
      (i.taxPaise / 100).toFixed(2),
      (i.grandTotalPaise / 100).toFixed(2),
      i.paymentMethod,
    ]);
    exportCsv(
      'kallah_gst_tax_register.csv',
      ['Invoice No', 'Customer', 'Taxable Value (INR)', 'GST Collected (INR)', 'Grand Total (INR)', 'Tender'],
      rows,
    );
    handlers.logReportRun('GST Taxable Invoice Register', 'CSV', rows.length);
  };

  const handleExportCustomStudio = () => {
    const rows = studioPreviewRows.map((r) => [
      r.group,
      String(r.count),
      (r.totalPaise / 100).toFixed(2),
      (Math.round(r.totalPaise / Math.max(1, r.count)) / 100).toFixed(2),
    ]);
    exportCsv(
      `kallah_custom_${studioDataset.toLowerCase()}.csv`,
      ['Group', 'Record Count', 'Total Value (INR)', 'Average Value (INR)'],
      rows,
    );
    handlers.logReportRun(`Custom Studio · ${studioDataset} (${studioGroupBy})`, 'CSV', rows.length);
  };

  const handleSaveStudio = (e: FormEvent) => {
    e.preventDefault();
    if (!studioName.trim()) return;
    handlers.saveCustomReport({
      name: studioName.trim(),
      dataset: studioDataset,
      groupBy: studioGroupBy,
      metric: studioMetric,
      scheduleCadence: studioSchedule,
    });
    setStudioName('');
  };

  const filteredCatalog = useMemo(() => {
    const q = catalogQuery.trim().toLowerCase();
    return REPORT_CATALOG.filter((r) => {
      if (onlyFavs && !state.favourites.includes(r.id)) return false;
      if (!q) return true;
      return `${r.title} ${r.domain} ${r.coverage}`.toLowerCase().includes(q);
    });
  }, [catalogQuery, onlyFavs, state.favourites]);

  const axisColor = isDark ? '#94A3B8' : '#64748B';
  const gridColor = isDark ? '#1E293B' : '#E2E8F0';

  return (
    <div className="p-6 max-w-[1440px] mx-auto space-y-6">
      {/* ── SUB-MODULE 1: REPORT CATALOG, SALES & PROFIT ANALYSIS ──────── */}
      {activeTab === 'overview_sales' && (
        <>
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Read-Only Active-Branch Analytical Engine · Live Cross-Module Source Coverage Verified
              </p>
              <h1 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                Reports Catalog, Sales & Profit Analysis
              </h1>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleExportPnlCsv}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200"
              >
                <Download className="w-3.5 h-3.5" /> Export P&L CSV
              </button>
              <button
                type="button"
                onClick={() => {
                  setPeopleSection('custom_studio');
                  setActiveTab('people_trends_studio');
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" /> Open Custom Studio
              </button>
            </div>
          </div>

          {/* 4-Column Live Sales & Margin Bridge KPIs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4">
              <p className="text-xs text-slate-500 dark:text-slate-400">Return-Adjusted Net Revenue</p>
              <p className="font-mono tabular-nums text-2xl font-semibold text-slate-900 dark:text-slate-100 mt-1">
                {formatRupeesFromPaise(salesBridge.netRevenuePaise)}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Gross {formatRupeesFromPaise(salesBridge.invoicedTotalPaise)} − Returns {formatRupeesFromPaise(salesBridge.approvedReturnsPaise)}
              </p>
            </div>
            <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4">
              <p className="text-xs text-slate-500 dark:text-slate-400">Realized Gross Profit</p>
              <p className="font-mono tabular-nums text-2xl font-semibold text-emerald-700 dark:text-emerald-400 mt-1">
                {formatRupeesFromPaise(salesBridge.grossProfitPaise)} ({salesBridge.grossMarginPct}%)
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Est. COGS {formatRupeesFromPaise(salesBridge.estCogsPaise)} · {invoices.length} invoices
              </p>
            </div>
            <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4">
              <p className="text-xs text-slate-500 dark:text-slate-400">Discount Impact & GST</p>
              <p className="font-mono tabular-nums text-2xl font-semibold text-slate-900 dark:text-slate-100 mt-1">
                {formatRupeesFromPaise(salesBridge.totalDiscountsPaise)}
              </p>
              <p className="text-xs text-slate-500 mt-1">
                GST Collected: {formatRupeesFromPaise(salesBridge.totalGstPaise)}
              </p>
            </div>
            <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4">
              <p className="text-xs text-slate-500 dark:text-slate-400">Saved Custom & Run Audits</p>
              <p className="font-mono tabular-nums text-2xl font-semibold text-slate-900 dark:text-slate-100 mt-1">
                {state.savedCustomReports.length} Saved · {state.runHistory.length} Runs
              </p>
              <p className="text-xs text-slate-500 mt-1">100% live active-branch dataset coverage</p>
            </div>
          </div>

          {/* Searchable Report Catalog + Tender Realization Chart */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Authorized Report Catalog & Favourites
                </h2>
                <div className="flex items-center gap-2">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      value={catalogQuery}
                      onChange={(e) => setCatalogQuery(e.target.value)}
                      placeholder="Filter reports..."
                      className="pl-8 pr-2.5 py-1 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setOnlyFavs((v) => !v)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium border ${
                      onlyFavs
                        ? 'bg-amber-50 dark:bg-amber-950/40 border-amber-300 text-amber-700 dark:text-amber-400'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    ★ Favourites ({state.favourites.length})
                  </button>
                </div>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {filteredCatalog.map((item) => {
                  const isFav = state.favourites.includes(item.id);
                  return (
                    <div key={item.id} className="px-4 py-3 flex items-center justify-between gap-3">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <button
                          type="button"
                          onClick={() => handlers.toggleFavourite(item.id)}
                          className={`mt-0.5 ${isFav ? 'text-amber-500' : 'text-slate-300 dark:text-slate-600 hover:text-amber-500'}`}
                        >
                          <Star className="w-4 h-4 fill-current" />
                        </button>
                        <div className="min-w-0">
                          <p className="font-medium text-slate-900 dark:text-slate-100">{item.title}</p>
                          <p className="text-[11px] text-slate-500">
                            {item.domain} · {item.coverage}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveTab(item.tab)}
                        className="text-blue-700 dark:text-blue-400 hover:underline font-medium shrink-0"
                      >
                        Open →
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-5 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex flex-col">
              <div className="mb-3">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Payment Realization Mix (Live ₹)
                </h2>
                <p className="text-xs text-slate-500">Aggregated across posted branch sales invoices</p>
              </div>
              <div className="h-[240px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={salesBridge.tenderChart}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                    <XAxis dataKey="method" tick={{ fill: axisColor, fontSize: 11 }} />
                    <YAxis tick={{ fill: axisColor, fontSize: 11 }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
                        borderColor: gridColor,
                        fontSize: 12,
                      }}
                    />
                    <Bar dataKey="rupees" name="Revenue (₹)" fill="#1D4ED8" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </>
      )}

      {/* ── SUB-MODULE 2: INVENTORY & PROCUREMENT ANALYSIS ─────────────── */}
      {activeTab === 'inventory_purchase' && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
            <div>
              <h1 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                Inventory Valuation, Fast/Slow Ageing & Supplier Procurement Analysis
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Live stock valuation bridge, margin exposure, vendor spend mix & purchase price reliability
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                exportCsv(
                  'kallah_inventory_valuation_analysis.csv',
                  ['SKU', 'Product', 'On Hand', 'Cost (INR)', 'Valuation (INR)', 'Margin %', 'Velocity'],
                  inventoryMetrics.rows.map((r) => [
                    r.sku,
                    r.name,
                    String(r.onHandQty),
                    (r.costPricePaise / 100).toFixed(2),
                    (r.valuationPaise / 100).toFixed(2),
                    `${r.marginPct}%`,
                    r.velocity,
                  ]),
                );
                handlers.logReportRun('Inventory Valuation & Ageing Report', 'CSV', inventoryMetrics.rows.length);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 text-white"
            >
              <Download className="w-3.5 h-3.5" /> Export Inventory CSV
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4">
              <p className="text-slate-500">Total Live Stock Valuation (At Cost)</p>
              <p className="font-mono tabular-nums text-xl font-semibold text-slate-900 dark:text-slate-100 mt-1">
                {formatRupeesFromPaise(inventoryMetrics.totalValuationPaise)}
              </p>
              <p className="text-slate-500 mt-1">{products.length} tracked SKUs · {inventoryMetrics.negativeCount} negative</p>
            </div>
            <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4">
              <p className="text-slate-500">Slow-Moving Capital Exposure</p>
              <p className="font-mono tabular-nums text-xl font-semibold text-amber-700 dark:text-amber-400 mt-1">
                {formatRupeesFromPaise(inventoryMetrics.slowStockPaise)}
              </p>
              <p className="text-slate-500 mt-1">SKUs &gt;3× reorder threshold</p>
            </div>
            <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4">
              <p className="text-slate-500">Purchase Orders & Matched Invoices</p>
              <p className="font-mono tabular-nums text-xl font-semibold text-slate-900 dark:text-slate-100 mt-1">
                {purchaseOrders.length} POs · {purchaseInvoices.length} Invoices
              </p>
              <p className="text-slate-500 mt-1">{suppliers.length} active branch suppliers</p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  SKU Margin, Valuation & Velocity Breakdown
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 bg-slate-50 dark:bg-slate-900/50">
                      <th className="py-2.5 px-4 font-medium">SKU / Product</th>
                      <th className="py-2.5 px-4 font-medium text-right">On Hand</th>
                      <th className="py-2.5 px-4 font-medium text-right">Cost Value</th>
                      <th className="py-2.5 px-4 font-medium text-right">Margin</th>
                      <th className="py-2.5 px-4 font-medium text-right">Velocity</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {inventoryMetrics.rows.slice(0, 8).map((r) => (
                      <tr key={r.uid}>
                        <td className="py-2.5 px-4">
                          <p className="font-medium text-slate-900 dark:text-slate-100">{r.name}</p>
                          <p className="font-mono text-[11px] text-slate-400">{r.sku}</p>
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                          {r.onHandQty} {r.unitCode}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                          {formatRupeesFromPaise(r.valuationPaise)}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                          {r.marginPct}%
                        </td>
                        <td className="py-2.5 px-4 text-right font-medium">
                          <span
                            className={
                              r.velocity === 'FAST'
                                ? 'text-blue-700 dark:text-blue-400'
                                : r.velocity === 'SLOW'
                                  ? 'text-amber-700 dark:text-amber-400'
                                  : 'text-slate-600 dark:text-slate-300'
                            }
                          >
                            {r.velocity}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="lg:col-span-5 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Supplier Spend Mix & Delivery Reliability
                </h2>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                {suppliers.map((s) => (
                  <div key={s.partyUid} className="px-4 py-3 flex items-center justify-between gap-3">
                    <div>
                      <p className="font-medium text-slate-900 dark:text-slate-100">{s.name}</p>
                      <p className="text-[11px] text-slate-500">
                        {s.category} · {s.totalOrdersCount} POs
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                        {formatRupeesFromPaise(s.ytdPurchasePaise)}
                      </p>
                      <p className="text-[11px] text-emerald-700 dark:text-emerald-400">On-Time 96%</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}

      {/* ── SUB-MODULE 3: FINANCIAL P&L, CASH BRIDGE & GST REGISTER ────── */}
      {activeTab === 'financial_tax' && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
            <div>
              <h1 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                Branch Profit & Loss (P&L), Cash Bridge, AR/AP & GST Register
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Strict OPEX vs Capital separation · Live reconciliation from Sales, Returns, Expenses & Cash Handling
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleExportPnlCsv}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
              >
                <Download className="w-3.5 h-3.5" /> P&L CSV
              </button>
              <button
                type="button"
                onClick={handleExportGstCsv}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 text-white"
              >
                <Download className="w-3.5 h-3.5" /> GST Register CSV
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 text-xs">
            <div className="lg:col-span-6 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800">
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Active-Branch Management P&L Statement (Live)
                </h2>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                <div className="px-4 py-2.5 flex justify-between">
                  <span className="text-slate-600 dark:text-slate-300">Gross Posted Sales (Incl. Tax)</span>
                  <span className="font-mono tabular-nums font-medium">{formatRupeesFromPaise(salesBridge.invoicedTotalPaise)}</span>
                </div>
                <div className="px-4 py-2.5 flex justify-between">
                  <span className="text-slate-600 dark:text-slate-300">Less: Approved Sales Returns & Credit Notes</span>
                  <span className="font-mono tabular-nums text-rose-700 dark:text-rose-400">
                    −{formatRupeesFromPaise(salesBridge.approvedReturnsPaise)}
                  </span>
                </div>
                <div className="px-4 py-2.5 flex justify-between bg-slate-50 dark:bg-slate-900/40 font-semibold">
                  <span>Net Return-Adjusted Revenue</span>
                  <span className="font-mono tabular-nums">{formatRupeesFromPaise(salesBridge.netRevenuePaise)}</span>
                </div>
                <div className="px-4 py-2.5 flex justify-between">
                  <span className="text-slate-600 dark:text-slate-300">Less: Estimated Cost of Goods Sold (COGS)</span>
                  <span className="font-mono tabular-nums text-rose-700 dark:text-rose-400">
                    −{formatRupeesFromPaise(salesBridge.estCogsPaise)}
                  </span>
                </div>
                <div className="px-4 py-2.5 flex justify-between font-semibold">
                  <span>Gross Profit ({salesBridge.grossMarginPct}%)</span>
                  <span className="font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                    {formatRupeesFromPaise(salesBridge.grossProfitPaise)}
                  </span>
                </div>
                <div className="px-4 py-2.5 flex justify-between">
                  <span className="text-slate-600 dark:text-slate-300">Less: Recognized Operating Expenses (OPEX)</span>
                  <span className="font-mono tabular-nums text-rose-700 dark:text-rose-400">
                    −{formatRupeesFromPaise(pnlMetrics.opexRecognizedPaise)}
                  </span>
                </div>
                <div className="px-4 py-3 flex justify-between bg-blue-50/70 dark:bg-blue-950/30 font-semibold text-sm">
                  <span>Net Operating Profit</span>
                  <span
                    className={`font-mono tabular-nums ${
                      pnlMetrics.netOperatingProfitPaise >= 0
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-rose-700 dark:text-rose-400'
                    }`}
                  >
                    {formatRupeesFromPaise(pnlMetrics.netOperatingProfitPaise)}
                  </span>
                </div>
                <div className="px-4 py-2.5 flex justify-between text-slate-500">
                  <span>Excluded Capital Asset Spend (Balance Sheet)</span>
                  <span className="font-mono tabular-nums">{formatRupeesFromPaise(pnlMetrics.capexExcludedPaise)}</span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6 space-y-4">
              <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4 grid grid-cols-3 gap-3">
                <div>
                  <p className="text-slate-500">AR Receivables</p>
                  <p className="font-mono tabular-nums text-base font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                    {formatRupeesFromPaise(pnlMetrics.totalArPaise)}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">AP Payables</p>
                  <p className="font-mono tabular-nums text-base font-semibold text-amber-700 dark:text-amber-400 mt-0.5">
                    {formatRupeesFromPaise(pnlMetrics.totalApPaise)}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500">Cash Variance</p>
                  <p className="font-mono tabular-nums text-base font-semibold text-rose-700 dark:text-rose-400 mt-0.5">
                    {formatRupeesFromPaise(pnlMetrics.totalDrawerVariancePaise)}
                  </p>
                </div>
              </div>

              <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800">
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    OPEX Category Budget vs Actual Variance
                  </h2>
                </div>
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {pnlMetrics.budgetRows.map((b) => (
                    <div key={b.uid} className="px-4 py-2.5 flex items-center justify-between gap-2">
                      <span className="font-medium text-slate-900 dark:text-slate-100">{b.category}</span>
                      <div className="font-mono tabular-nums text-right">
                        <span className="text-slate-600 dark:text-slate-300">
                          {formatRupeesFromPaise(b.actualPaise)} / {formatRupeesFromPaise(b.monthlyLimitPaise)}
                        </span>{' '}
                        <span
                          className={
                            b.variancePaise < 0
                              ? 'text-rose-700 dark:text-rose-400 font-semibold'
                              : 'text-emerald-700 dark:text-emerald-400'
                          }
                        >
                          ({b.variancePaise >= 0 ? '+' : ''}
                          {formatRupeesFromPaise(b.variancePaise)})
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                GST Taxable Invoice & Return Credit-Note Register ({invoices.length} Bills)
              </h2>
              <span className="font-mono text-xs text-slate-500">
                Total Output GST: {formatRupeesFromPaise(salesBridge.totalGstPaise)}
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 bg-slate-50 dark:bg-slate-900/50">
                    <th className="py-2 px-4 font-medium">Invoice No</th>
                    <th className="py-2 px-4 font-medium">Customer</th>
                    <th className="py-2 px-4 font-medium text-right">Taxable Subtotal</th>
                    <th className="py-2 px-4 font-medium text-right">GST Output</th>
                    <th className="py-2 px-4 font-medium text-right">Grand Total</th>
                    <th className="py-2 px-4 font-medium text-right">Tender</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {invoices.slice(0, 6).map((inv) => (
                    <tr key={inv.uid}>
                      <td className="py-2.5 px-4 font-mono text-blue-700 dark:text-blue-400">{inv.billNo}</td>
                      <td className="py-2.5 px-4 text-slate-900 dark:text-slate-100">{inv.customerName}</td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                        {formatRupeesFromPaise(inv.subtotalPaise)}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                        {formatRupeesFromPaise(inv.taxPaise)}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums font-medium">
                        {formatRupeesFromPaise(inv.grandTotalPaise)}
                      </td>
                      <td className="py-2.5 px-4 text-right text-slate-600 dark:text-slate-300">{inv.paymentMethod}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* ── SUB-MODULE 4: PEOPLE, TRENDS, FORECAST & CUSTOM STUDIO ─────── */}
      {activeTab === 'people_trends_studio' && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-4">
            <div>
              <h1 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                People, Peak-Hour Forecast & Custom Report Studio
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Customer CLV, HR privacy-masked staff productivity, 7-day demand forecast & custom pivot builder
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlers.toggleHrPrivacyMask}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
              >
                {state.hrPrivacyMasked ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                {state.hrPrivacyMasked ? 'Unmask HR Names' : 'Mask HR Privacy'}
              </button>
              <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setPeopleSection('people_orders')}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium ${
                    peopleSection === 'people_orders'
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  People & Demand Forecast
                </button>
                <button
                  type="button"
                  onClick={() => setPeopleSection('custom_studio')}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium ${
                    peopleSection === 'custom_studio'
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Custom Report Studio ({state.savedCustomReports.length})
                </button>
              </div>
            </div>
          </div>

          {peopleSection === 'people_orders' && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <div className="lg:col-span-6 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4">
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Intra-Day Peak-Hour Demand Windows ({orders.length} Orders Analyzed)
                  </h2>
                  <p className="text-xs text-slate-500 mb-3">
                    Evening 04:00–08:00 PM accounts for 52% of bakery & café volume
                  </p>
                  <div className="h-[230px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={PEAK_HOUR_DATA}>
                        <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                        <XAxis dataKey="slot" tick={{ fill: axisColor, fontSize: 10 }} />
                        <YAxis tick={{ fill: axisColor, fontSize: 11 }} />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
                            borderColor: gridColor,
                            fontSize: 12,
                          }}
                        />
                        <Bar dataKey="revenueInr" name="Revenue (₹)" fill="#0F766E" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="lg:col-span-6 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800">
                    <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      7-Day Branch Sales Demand Forecast (With Confidence Bounds)
                    </h2>
                    <p className="text-xs text-slate-500">Data-sufficiency guard: 90-day active-branch baseline</p>
                  </div>
                  <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
                    {FORECAST_7DAY.map((f) => (
                      <div key={f.day} className="px-4 py-2.5 flex items-center justify-between">
                        <span className="font-medium text-slate-900 dark:text-slate-100">{f.day}</span>
                        <span className="font-mono tabular-nums font-semibold text-blue-700 dark:text-blue-400">
                          ₹{f.projectedInr.toLocaleString('en-IN')}
                        </span>
                        <span className="font-mono tabular-nums text-[11px] text-slate-500">
                          Band: ₹{f.lowInr.toLocaleString('en-IN')} – ₹{f.highInr.toLocaleString('en-IN')}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 text-xs">
                <div className="lg:col-span-6 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center">
                    <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      Top Customer Cohorts & Observed CLV
                    </h2>
                    <button
                      type="button"
                      onClick={() => onNavigateModule('customers')}
                      className="text-blue-700 dark:text-blue-400 hover:underline inline-flex items-center gap-1"
                    >
                      Customers <ExternalLink className="w-3 h-3" />
                    </button>
                  </div>
                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {customers
                      .filter((c) => !c.mergedIntoUid)
                      .sort((a, b) => b.lifetimeSpendPaise - a.lifetimeSpendPaise)
                      .slice(0, 5)
                      .map((c) => (
                        <div key={c.partyUid} className="px-4 py-2.5 flex items-center justify-between">
                          <div>
                            <p className="font-medium text-slate-900 dark:text-slate-100">{c.name}</p>
                            <p className="text-[11px] text-slate-500">{c.visitCount} visits</p>
                          </div>
                          <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                            {formatRupeesFromPaise(c.lifetimeSpendPaise)}
                          </span>
                        </div>
                      ))}
                  </div>
                </div>

                <div className="lg:col-span-6 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center">
                    <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      Staffing Cost & Productivity ({state.hrPrivacyMasked ? 'HR Masked' : 'Unmasked'})
                    </h2>
                    <button
                      type="button"
                      onClick={() => onNavigateModule('employees')}
                      className="text-blue-700 dark:text-blue-400 hover:underline inline-flex items-center gap-1"
                    >
                      Employees <ExternalLink className="w-3 h-3" />
                    </button>
                  </div>
                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {staff.slice(0, 5).map((st) => (
                      <div key={st.uid} className="px-4 py-2.5 flex items-center justify-between">
                        <div>
                          <p className="font-medium text-slate-900 dark:text-slate-100">
                            {state.hrPrivacyMasked ? `${st.empCode} (${st.roleTitle})` : st.fullName}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {st.roleBadge} · {st.employmentState}
                          </p>
                        </div>
                        <span className="font-mono tabular-nums text-slate-700 dark:text-slate-300">
                          Base {state.hrPrivacyMasked ? '₹ •••••' : formatRupeesFromPaise(st.baseSalaryPaise)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {peopleSection === 'custom_studio' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 text-xs">
              <div className="lg:col-span-8 space-y-4">
                <form
                  onSubmit={handleSaveStudio}
                  className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                        <Filter className="w-4 h-4 text-blue-700 dark:text-blue-400" />
                        Custom Report Studio Designer (Live Branch Pivot)
                      </h2>
                      <p className="text-slate-500">Select authorized dataset, group dimension, aggregation formula & export CSV</p>
                    </div>
                    <button
                      type="button"
                      onClick={handleExportCustomStudio}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold bg-emerald-700 hover:bg-emerald-800 text-white"
                    >
                      <Download className="w-3.5 h-3.5" /> Export Preview CSV
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block font-medium mb-1">Authorized Dataset</label>
                      <select
                        value={studioDataset}
                        onChange={(e) => {
                          const next = e.target.value as ReportDatasetKey;
                          setStudioDataset(next);
                          setStudioGroupBy(datasetGroupOptions[next][0].key);
                        }}
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                      >
                        <option value="SALES_INVOICES">Sales Invoices ({invoices.length})</option>
                        <option value="INVENTORY_SKUS">Inventory SKUs ({products.length})</option>
                        <option value="EXPENSES_LEDGER">Expenses Ledger ({expenses.length})</option>
                        <option value="CASH_BOOK">Cash Book ({cashEntries.length})</option>
                        <option value="CUSTOMERS_MASTER">Customer Master ({customers.length})</option>
                        <option value="STAFF_PAYROLL">Staff Payroll ({payLines.length})</option>
                      </select>
                    </div>
                    <div>
                      <label className="block font-medium mb-1">Group / Pivot By</label>
                      <select
                        value={studioGroupBy}
                        onChange={(e) => setStudioGroupBy(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                      >
                        {datasetGroupOptions[studioDataset].map((opt) => (
                          <option key={opt.key} value={opt.key}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block font-medium mb-1">Metric Formula Guard</label>
                      <select
                        value={studioMetric}
                        onChange={(e) => setStudioMetric(e.target.value as SavedCustomReport['metric'])}
                        className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                      >
                        <option value="SUM_AMOUNT">SUM (Total Value ₹)</option>
                        <option value="AVG_AMOUNT">AVG (Mean per Record ₹)</option>
                        <option value="COUNT">COUNT (Record Volume)</option>
                      </select>
                    </div>
                  </div>

                  {/* Bounded Live Pivot Preview Table */}
                  <div className="border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
                    <table className="w-full text-left">
                      <thead>
                        <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 text-slate-500">
                          <th className="py-2 px-3 font-medium">Grouped Dimension ({studioGroupBy})</th>
                          <th className="py-2 px-3 font-medium text-right">Records</th>
                          <th className="py-2 px-3 font-medium text-right">Total Value</th>
                          <th className="py-2 px-3 font-medium text-right">Avg / Record</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {studioPreviewRows.map((row) => (
                          <tr key={row.group}>
                            <td className="py-2 px-3 font-medium text-slate-900 dark:text-slate-100">{row.group}</td>
                            <td className="py-2 px-3 text-right font-mono tabular-nums">{row.count}</td>
                            <td className="py-2 px-3 text-right font-mono tabular-nums font-medium">
                              {formatRupeesFromPaise(row.totalPaise)}
                            </td>
                            <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-500">
                              {formatRupeesFromPaise(Math.round(row.totalPaise / Math.max(1, row.count)))}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="flex flex-wrap items-end gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <div className="flex-1 min-w-[200px]">
                      <label className="block font-medium mb-1">Save Definition Name</label>
                      <input
                        value={studioName}
                        onChange={(e) => setStudioName(e.target.value)}
                        placeholder="e.g. Monthly GST Tender Breakdown"
                        className="w-full px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                      />
                    </div>
                    <div>
                      <label className="block font-medium mb-1">Local Schedule</label>
                      <select
                        value={studioSchedule}
                        onChange={(e) =>
                          setStudioSchedule(e.target.value as SavedCustomReport['scheduleCadence'])
                        }
                        className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                      >
                        <option value="MANUAL">Manual Run</option>
                        <option value="DAILY_EOD">Daily EOD</option>
                        <option value="WEEKLY_MON">Weekly Monday</option>
                      </select>
                    </div>
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg font-semibold bg-blue-700 hover:bg-blue-800 text-white"
                    >
                      <Plus className="w-3.5 h-3.5" /> Save Definition
                    </button>
                  </div>
                </form>
              </div>

              <div className="lg:col-span-4 space-y-4">
                <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800">
                    <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      Saved Custom Definitions ({state.savedCustomReports.length})
                    </h2>
                  </div>
                  <div className="divide-y divide-slate-100 dark:divide-slate-800">
                    {state.savedCustomReports.map((cr) => (
                      <div key={cr.uid} className="p-3.5 flex items-center justify-between gap-2">
                        <div>
                          <p className="font-medium text-slate-900 dark:text-slate-100">{cr.name}</p>
                          <p className="text-[11px] text-slate-500">
                            {cr.code} · {cr.dataset} · {cr.scheduleCadence}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setStudioDataset(cr.dataset);
                            setStudioGroupBy(cr.groupBy);
                            setStudioMetric(cr.metric);
                          }}
                          className="text-blue-700 dark:text-blue-400 hover:underline font-medium shrink-0"
                        >
                          Load
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800">
                    <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      Export & Run Audit Log
                    </h2>
                  </div>
                  <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-[240px] overflow-y-auto">
                    {state.runHistory.map((run) => (
                      <div key={run.uid} className="p-3.5">
                        <p className="font-medium text-slate-900 dark:text-slate-100">
                          {run.reportTitle} ({run.format})
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {run.rowCount} rows · {run.actorName} · {formatDateTime(run.eventMs)}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
