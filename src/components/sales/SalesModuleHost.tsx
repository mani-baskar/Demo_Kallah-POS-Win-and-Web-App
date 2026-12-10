import { FormEvent, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  Check,
  CheckCircle2,
  ClipboardCopy,
  CreditCard,
  Download,
  FileCheck2,
  FilePlus2,
  FileSpreadsheet,
  FileText,
  History,
  IndianRupee,
  Maximize2,
  Minimize2,
  PauseCircle,
  Play,
  Plus,
  Printer,
  QrCode,
  RotateCcw,
  Search,
  Share2,
  ShoppingCart,
  Trash2,
  Upload,
  UserCheck,
  Wallet,
  X,
} from 'lucide-react';
import { ActorRole, CustomerProfile } from '../../types/customers';
import { InventoryCategory, InventoryProduct } from '../../types/inventory';
import { PaymentMethod, RecurringFrequency, SalesInvoice } from '../../types/sales';
import { useSalesModule } from '../../hooks/useSalesModule';
import { useDeviceClass } from '../../context/DeviceViewportContext';
import {
  exportCsv,
  formatDate,
  formatDateTime,
  formatPaiseShort,
  formatRupeesFromPaise,
} from '../../utils/formatters';

interface SalesModuleHostProps {
  sales: ReturnType<typeof useSalesModule>;
  customers: CustomerProfile[];
  products: InventoryProduct[];
  categories: InventoryCategory[];
  role: ActorRole;
  onOpenReturnsModule: (billNo: string) => void;
}

const PERIOD_INFO = {
  today: { label: 'Today', caption: '09 Dec 2026 · Current Shift', factor: 1 },
  last_7_days: { label: 'Last 7 Days', caption: '03 Dec – 09 Dec 2026', factor: 5.8 },
  this_month: { label: 'This Month', caption: 'December 2026 MTD', factor: 16.4 },
};

export function SalesModuleHost({
  sales,
  customers,
  products,
  categories,
  role,
  onOpenReturnsModule,
}: SalesModuleHostProps) {
  const { state, activeTab, setActiveTab, quotesSection, setQuotesSection, historySection, setHistorySection, pos, metrics, handlers } =
    sales;

  // Overview period state
  const [period, setPeriod] = useState<'today' | 'last_7_days' | 'this_month'>('today');

  // POS counter filters
  const [posSearch, setPosSearch] = useState('');
  const [posCategoryUid, setPosCategoryUid] = useState<string>('ALL');
  const [mobilePosPane, setMobilePosPane] = useState<'catalog' | 'cart'>('catalog');
  const device = useDeviceClass();
  const isMobile = device === 'mobile';
  const isTablet = device === 'tablet';

  // History filters
  const [histSearch, setHistSearch] = useState('');
  const [histCustomerFilter, setHistCustomerFilter] = useState<string>('ALL');
  const [histStatusFilter, setHistStatusFilter] = useState<string>('ALL');

  // Modals
  const [inspectInvoice, setInspectInvoice] = useState<SalesInvoice | null>(null);
  const [collectInvoice, setCollectInvoice] = useState<SalesInvoice | null>(null);
  const [collectMethod, setCollectMethod] = useState<PaymentMethod>('CASH');
  const [collectAmountRupees, setCollectAmountRupees] = useState('');
  const [collectRef, setCollectRef] = useState('');

  const [quoteModalOpen, setQuoteModalOpen] = useState(false);
  const [qtType, setQtType] = useState<'QUOTATION' | 'PROFORMA'>('PROFORMA');
  const [qtCustomerUid, setQtCustomerUid] = useState<string>('');
  const [qtProductUid, setQtProductUid] = useState<string>(products[0]?.uid || '');
  const [qtQty, setQtQty] = useState<string>('5');
  const [qtDiscount, setQtDiscount] = useState<string>('0');
  const [qtValidDays, setQtValidDays] = useState<string>('7');
  const [qtNote, setQtNote] = useState<string>('');

  const [recurringModalOpen, setRecurringModalOpen] = useState(false);
  const [recTitle, setRecTitle] = useState('');
  const [recCustomerUid, setRecCustomerUid] = useState(customers[0]?.partyUid || '');
  const [recProductUid, setRecProductUid] = useState(products[0]?.uid || '');
  const [recQty, setRecQty] = useState('5');
  const [recFreq, setRecFreq] = useState<RecurringFrequency>('WEEKLY');
  const [recMethod, setRecMethod] = useState<PaymentMethod>('CREDIT');
  const [recNote, setRecNote] = useState('');

  const [verifyDraftUtr, setVerifyDraftUtr] = useState<Record<string, string>>({});
  const [csvImportOpen, setCsvImportOpen] = useState(false);
  const [csvPasteText, setCsvPasteText] = useState(
    'OLD-POS-9918,05 Dec 2026,Priya Venkatesh,+91 98401 22418,2x Belgian Truffle Cake,2688,2688,UPI\nOLD-POS-9919,05 Dec 2026,Walk-in Counter,,6x Veg Puff & 2x Masala Bun,492,0,CASH',
  );

  const activeProducts = useMemo(() => products.filter((p) => p.isActive), [products]);
  const activeCustomers = useMemo(
    () => customers.filter((c) => !c.mergedIntoUid),
    [customers],
  );

  const filteredPosProducts = useMemo(() => {
    const q = posSearch.trim().toLowerCase();
    return activeProducts.filter((p) => {
      if (posCategoryUid !== 'ALL' && p.categoryUid !== posCategoryUid) return false;
      if (!q) return true;
      return `${p.name} ${p.sku} ${p.barcode}`.toLowerCase().includes(q);
    });
  }, [activeProducts, posCategoryUid, posSearch]);

  const filteredInvoices = useMemo(() => {
    const q = histSearch.trim().toLowerCase();
    return state.invoices.filter((inv) => {
      if (histCustomerFilter !== 'ALL' && inv.customerUid !== histCustomerFilter) return false;
      if (histStatusFilter !== 'ALL' && inv.status !== histStatusFilter) return false;
      if (!q) return true;
      return `${inv.billNo} ${inv.customerName} ${inv.customerPhone} ${inv.utrReference || ''}`
        .toLowerCase()
        .includes(q);
    });
  }, [histCustomerFilter, histSearch, histStatusFilter, state.invoices]);

  // Payment method summary across invoices
  const paymentBreakdown = useMemo(() => {
    const totals = {
      CASH: 0,
      UPI_VERIFIED: 0,
      UPI_PENDING: 0,
      CARD: 0,
      CREDIT_DUE: 0,
    };
    state.invoices.forEach((inv) => {
      if (inv.paymentMethod === 'CASH') totals.CASH += inv.paidPaise;
      else if (inv.paymentMethod === 'UPI') {
        if (inv.status === 'PENDING_VERIFY') totals.UPI_PENDING += inv.balancePaise;
        else totals.UPI_VERIFIED += inv.paidPaise;
      } else if (inv.paymentMethod === 'CARD') totals.CARD += inv.paidPaise;
      totals.CREDIT_DUE += inv.status === 'PENDING_VERIFY' ? 0 : inv.balancePaise;
    });
    return totals;
  }, [state.invoices]);

  const periodData = PERIOD_INFO[period];
  const periodSalesPaise = Math.round(metrics.todayPostedSalesPaise * periodData.factor);
  const periodBillsCount = Math.round(metrics.todayPostedBillCount * periodData.factor);

  const handleOpenCollectModal = (inv: SalesInvoice) => {
    setCollectInvoice(inv);
    setCollectMethod('CASH');
    setCollectAmountRupees((inv.balancePaise / 100).toFixed(0));
    setCollectRef('');
  };

  const handleSubmitCollect = (e: FormEvent) => {
    e.preventDefault();
    if (!collectInvoice) return;
    handlers.collectPayment(
      collectInvoice.uid,
      collectMethod,
      Number(collectAmountRupees) || 0,
      collectRef,
    );
    setCollectInvoice(null);
  };

  const handleSubmitQuotation = (e: FormEvent) => {
    e.preventDefault();
    handlers.createQuotation({
      docType: qtType,
      customerUid: qtCustomerUid || null,
      productUid: qtProductUid || activeProducts[0]?.uid || '',
      qty: Number(qtQty) || 1,
      discountRupees: Number(qtDiscount) || 0,
      validDays: Number(qtValidDays) || 7,
      note: qtNote,
    });
    setQuoteModalOpen(false);
    setQtNote('');
  };

  const handleSubmitRecurring = (e: FormEvent) => {
    e.preventDefault();
    if (!recTitle.trim()) return;
    handlers.createRecurringSchedule({
      title: recTitle,
      customerUid: recCustomerUid || activeCustomers[0]?.partyUid || '',
      productUid: recProductUid || activeProducts[0]?.uid || '',
      qty: Number(recQty) || 1,
      frequency: recFreq,
      paymentMethod: recMethod,
      note: recNote,
    });
    setRecurringModalOpen(false);
    setRecTitle('');
    setRecNote('');
  };

  const handleParseCsvImport = (e: FormEvent) => {
    e.preventDefault();
    const lines = csvPasteText
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    const parsed = lines.map((line, i) => {
      const cols = line.split(',').map((c) => c.trim());
      const methodRaw = (cols[7] || 'CASH').toUpperCase();
      const method: PaymentMethod =
        methodRaw === 'UPI' || methodRaw === 'CARD' || methodRaw === 'CREDIT'
          ? methodRaw
          : 'CASH';
      return {
        legacyBillNo: cols[0] || `CSV-IMP-${100 + i}`,
        billDateLabel: cols[1] || '05 Dec 2026',
        customerName: cols[2] || 'Walk-in Counter',
        customerPhone: cols[3] || '',
        itemSummary: cols[4] || 'Imported POS Line Items',
        grandTotalPaise: Math.round((Number(cols[5]) || 0) * 100),
        paidPaise: Math.round((Number(cols[6]) || 0) * 100),
        paymentMethod: method,
      };
    });
    if (parsed.length > 0) {
      handlers.stageCustomLegacyRows(parsed);
      setCsvImportOpen(false);
    }
  };

  const statusTone = (status: SalesInvoice['status']) => {
    if (status === 'PAID') return 'text-emerald-700 dark:text-emerald-400';
    if (status === 'PENDING_VERIFY') return 'text-amber-700 dark:text-amber-400';
    if (status === 'PARTIAL') return 'text-blue-700 dark:text-blue-400';
    return 'text-rose-700 dark:text-rose-400';
  };

  const renderStatusText = (status: SalesInvoice['status']) => {
    if (status === 'PENDING_VERIFY') return 'Pending Verify';
    if (status === 'PAID') return 'Paid';
    if (status === 'PARTIAL') return 'Partial';
    return 'Unpaid';
  };

  // ═════════════════════════════════════════════════════════════════════════
  // 1. OVERVIEW WORKSPACE
  // ═════════════════════════════════════════════════════════════════════════
  const renderOverview = () => (
    <div className="p-6 max-w-[1440px] mx-auto space-y-6">
      {/* Header & Period Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
            Sales &amp; Billing Overview
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {periodData.caption} · Counter billing, quotations, recurring schedules &amp; payment verification
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-0.5">
            {(['today', 'last_7_days', 'this_month'] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPeriod(p)}
                className={`px-3 py-1 rounded-md text-xs font-medium transition-colors ${
                  period === p
                    ? 'bg-blue-700 text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {PERIOD_INFO[p].label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setActiveTab('billing')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white transition-colors"
          >
            <ShoppingCart className="w-3.5 h-3.5" />
            Open POS Counter
          </button>
        </div>
      </div>

      {/* 4 Primary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>{periodData.label} Posted Sales</span>
            <IndianRupee className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          </div>
          <div className="mt-2 font-display text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
            {formatRupeesFromPaise(periodSalesPaise)}
          </div>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            {periodData.caption} · GST inclusive
          </p>
        </div>

        <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Posted Sales Bills</span>
            <FileCheck2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="mt-2 font-display text-2xl font-bold text-slate-900 dark:text-slate-100 tabular-nums">
            {periodBillsCount}
          </div>
          <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
            {metrics.heldCount} held drafts · {metrics.openQuotesCount} active quotes
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setHistorySection('payments');
            setActiveTab('history_payments');
          }}
          className="text-left bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 hover:border-blue-400 dark:hover:border-blue-600 rounded-xl p-4 transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Recent Unpaid &amp; Credit</span>
            <Wallet className="w-4 h-4 text-rose-600 dark:text-rose-400" />
          </div>
          <div className="mt-2 font-display text-2xl font-bold text-rose-700 dark:text-rose-400 tabular-nums">
            {formatRupeesFromPaise(metrics.unpaidBalancePaise)}
          </div>
          <p className="mt-1 text-[11px] text-blue-700 dark:text-blue-400 font-medium">
            Open collections queue →
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            setHistorySection('payments');
            setActiveTab('history_payments');
          }}
          className="text-left bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 hover:border-amber-400 dark:hover:border-amber-600 rounded-xl p-4 transition-colors"
        >
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Pending UPI / Card Verify</span>
            <QrCode className="w-4 h-4 text-amber-600 dark:text-amber-400" />
          </div>
          <div className="mt-2 font-display text-2xl font-bold text-amber-700 dark:text-amber-400 tabular-nums">
            {formatRupeesFromPaise(metrics.pendingVerifyTotalPaise)}
          </div>
          <p className="mt-1 text-[11px] text-amber-700 dark:text-amber-400 font-medium">
            {metrics.pendingVerifyPayments.length} receipts awaiting UTR check →
          </p>
        </button>
      </div>

      {/* Payment Method Summary Link + Quick Operations */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Payment Method Summary
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Live settlement breakdown across posted bills
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setHistorySection('payments');
                setActiveTab('history_payments');
              }}
              className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline inline-flex items-center gap-1"
            >
              Manage Payments
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {[
              { label: 'Cash Settled', value: paymentBreakdown.CASH, tone: 'text-emerald-700 dark:text-emerald-400' },
              { label: 'UPI Verified', value: paymentBreakdown.UPI_VERIFIED, tone: 'text-blue-700 dark:text-blue-400' },
              { label: 'UPI Pending', value: paymentBreakdown.UPI_PENDING, tone: 'text-amber-700 dark:text-amber-400' },
              { label: 'Card Settled', value: paymentBreakdown.CARD, tone: 'text-indigo-700 dark:text-indigo-400' },
              { label: 'Credit Due', value: paymentBreakdown.CREDIT_DUE, tone: 'text-rose-700 dark:text-rose-400' },
            ].map((item) => (
              <div
                key={item.label}
                className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-100 dark:border-slate-800"
              >
                <div className="text-[11px] text-slate-500 dark:text-slate-400">{item.label}</div>
                <div className={`mt-1 font-display text-sm font-bold tabular-nums ${item.tone}`}>
                  {formatPaiseShort(item.value)}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-3">
            Counter Quick Actions
          </h2>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setActiveTab('billing')}
              className="flex items-center justify-between p-3 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-left transition-colors"
            >
              <div>
                <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">POS Register</div>
                <div className="text-[11px] text-slate-500">Cash · UPI · Credit</div>
              </div>
              <ShoppingCart className="w-4 h-4 text-blue-600" />
            </button>

            <button
              type="button"
              onClick={() => {
                setQuotesSection('held_recurring');
                setActiveTab('quotes_recurring');
              }}
              className="flex items-center justify-between p-3 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-left transition-colors"
            >
              <div>
                <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  Held Bills ({metrics.heldCount})
                </div>
                <div className="text-[11px] text-slate-500">Resume parked carts</div>
              </div>
              <PauseCircle className="w-4 h-4 text-amber-600" />
            </button>

            <button
              type="button"
              onClick={() => {
                setQuotesSection('quotations');
                setActiveTab('quotes_recurring');
                setQuoteModalOpen(true);
              }}
              className="flex items-center justify-between p-3 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-left transition-colors"
            >
              <div>
                <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">New Quotation</div>
                <div className="text-[11px] text-slate-500">Proforma &amp; Convert</div>
              </div>
              <FilePlus2 className="w-4 h-4 text-emerald-600" />
            </button>

            <button
              type="button"
              onClick={() => {
                setHistorySection('import');
                setActiveTab('history_payments');
              }}
              className="flex items-center justify-between p-3 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-left transition-colors"
            >
              <div>
                <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">Legacy Import</div>
                <div className="text-[11px] text-slate-500">Bulk bills &amp; reconcile</div>
              </div>
              <Upload className="w-4 h-4 text-indigo-600" />
            </button>
          </div>
        </div>
      </div>

      {/* Recent Posted Invoices */}
      <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Recent Posted Invoices
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Click any invoice to inspect its immutable line-item snapshot or share via WhatsApp
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setHistorySection('history');
              setActiveTab('history_payments');
            }}
            className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline"
          >
            View All ({state.invoices.length}) →
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                <th className="py-2.5 px-4">Invoice No</th>
                <th className="py-2.5 px-4">Customer</th>
                <th className="py-2.5 px-4">Items</th>
                <th className="py-2.5 px-4">Tender</th>
                <th className="py-2.5 px-4 text-right">Total</th>
                <th className="py-2.5 px-4 text-right">Balance</th>
                <th className="py-2.5 px-4">Status</th>
                <th className="py-2.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {state.invoices.slice(0, 6).map((inv) => (
                <tr
                  key={inv.uid}
                  className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                >
                  <td className="py-2.5 px-4 font-mono font-semibold text-slate-900 dark:text-slate-100">
                    {inv.billNo}
                    <div className="text-[10px] font-sans font-normal text-slate-400">
                      {formatDateTime(inv.createdAtMs)}
                    </div>
                  </td>
                  <td className="py-2.5 px-4">
                    <div className="font-medium text-slate-900 dark:text-slate-100">
                      {inv.customerName}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {inv.sourceKind} {inv.sourceRef ? `· ${inv.sourceRef}` : ''}
                    </div>
                  </td>
                  <td className="py-2.5 px-4 text-slate-600 dark:text-slate-300 tabular-nums">
                    {inv.items.reduce((s, it) => s + it.qty, 0)} qty ({inv.items.length} lines)
                  </td>
                  <td className="py-2.5 px-4 font-medium text-slate-700 dark:text-slate-300">
                    {inv.paymentMethod}
                  </td>
                  <td className="py-2.5 px-4 text-right font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                    {formatRupeesFromPaise(inv.grandTotalPaise)}
                  </td>
                  <td className="py-2.5 px-4 text-right tabular-nums text-slate-600 dark:text-slate-300">
                    {inv.balancePaise > 0 ? formatRupeesFromPaise(inv.balancePaise) : '—'}
                  </td>
                  <td className={`py-2.5 px-4 font-semibold ${statusTone(inv.status)}`}>
                    {renderStatusText(inv.status)}
                    {inv.returnFlagged && (
                      <span className="ml-1.5 text-[10px] text-amber-600 dark:text-amber-400">
                        · Return Flagged
                      </span>
                    )}
                  </td>
                  <td className="py-2.5 px-4 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => setInspectInvoice(inv)}
                      className="text-blue-700 dark:text-blue-400 hover:underline font-medium mr-3"
                    >
                      Inspect
                    </button>
                    {inv.balancePaise > 0 && inv.status !== 'PENDING_VERIFY' && (
                      <button
                        type="button"
                        onClick={() => handleOpenCollectModal(inv)}
                        className="text-emerald-700 dark:text-emerald-400 hover:underline font-medium"
                      >
                        Collect
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  // ═════════════════════════════════════════════════════════════════════════
  // 2. POS COUNTER BILLING WORKSPACE (Full 2-Pane Register + Fullscreen Mode)
  // ═════════════════════════════════════════════════════════════════════════
  const tenderedNum = Number(pos.cashTenderedRupees) || 0;
  const changePaise =
    pos.paymentMethod === 'CASH'
      ? Math.max(0, Math.round(tenderedNum * 100) - pos.cartTotals.grandTotalPaise)
      : 0;

  const renderBilling = () => (
    <div
      className={
        pos.billingFullscreen
          ? 'fixed inset-0 z-40 flex flex-col bg-[#F5F7FA] dark:bg-[#0B1120]'
          : 'h-full flex flex-col overflow-hidden'
      }
    >
      {/* POS Top Strip */}
      <div className={`shrink-0 ${isMobile ? 'px-3 py-2' : 'px-4 py-2.5'} bg-white dark:bg-[#111827] border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2`}>
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
            POS Counter Register
          </span>
          {!isMobile && (
            <>
              <span className="text-slate-300 dark:text-slate-700">·</span>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Posting decrements Inventory live (SALE_POST)
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-2">
          {state.heldBills.length > 0 && (
            <div className="hidden lg:flex items-center gap-1.5 mr-2">
              <span className="text-[11px] font-medium text-amber-700 dark:text-amber-400">
                Held ({state.heldBills.length}):
              </span>
              {state.heldBills.slice(0, 2).map((h) => (
                <button
                  key={h.uid}
                  type="button"
                  onClick={() => handlers.resumeHeldBill(h.uid)}
                  className="px-2 py-1 rounded-md text-[11px] font-medium border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 hover:bg-amber-100 dark:hover:bg-amber-900/50 transition-colors"
                >
                  Resume {h.holdCode}
                </button>
              ))}
            </div>
          )}

          {!isMobile && (
            <button
              type="button"
              onClick={() => pos.setBillingFullscreen(!pos.billingFullscreen)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              {pos.billingFullscreen ? (
                <>
                  <Minimize2 className="w-3.5 h-3.5" />
                  Exit Fullscreen
                </>
              ) : (
                <>
                  <Maximize2 className="w-3.5 h-3.5" />
                  Fullscreen POS
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Mobile POS Pane Switcher (Catalog vs Cart & Pay) */}
      {isMobile && (
        <div className="shrink-0 px-3 py-2 bg-slate-50 dark:bg-slate-900/70 border-b border-slate-200 dark:border-slate-800 grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => setMobilePosPane('catalog')}
            className={`py-1.5 px-2.5 rounded-lg text-xs font-semibold transition-colors ${
              mobilePosPane === 'catalog'
                ? 'bg-blue-700 text-white shadow-xs'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
            }`}
          >
            Catalog ({filteredPosProducts.length})
          </button>
          <button
            type="button"
            onClick={() => setMobilePosPane('cart')}
            className={`py-1.5 px-2.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
              mobilePosPane === 'cart'
                ? 'bg-blue-700 text-white shadow-xs'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
            }`}
          >
            <ShoppingCart className="w-3.5 h-3.5" />
            Cart ({pos.cart.reduce((s, i) => s + i.qty, 0)}) ·{' '}
            {formatRupeesFromPaise(pos.cartTotals.grandTotalPaise)}
          </button>
        </div>
      )}

      {/* 2-Pane Split Register */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* Left Catalog Grid */}
        {(!isMobile || mobilePosPane === 'catalog') && (
        <div
          className={`flex-1 min-w-0 flex flex-col ${
            isMobile ? '' : 'border-r border-slate-200 dark:border-slate-800'
          } bg-[#F5F7FA] dark:bg-[#0B1120]`}
        >
          {/* Search + Category Bar */}
          <div className="p-3 bg-white dark:bg-[#111827] border-b border-slate-200 dark:border-slate-800 space-y-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={posSearch}
                onChange={(e) => setPosSearch(e.target.value)}
                placeholder="Scan barcode or search product name / SKU..."
                className="w-full pl-9 pr-3 py-2 text-xs rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
              <button
                type="button"
                onClick={() => setPosCategoryUid('ALL')}
                className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                  posCategoryUid === 'ALL'
                    ? 'bg-slate-900 dark:bg-blue-700 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                All Items ({activeProducts.length})
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.uid}
                  type="button"
                  onClick={() => setPosCategoryUid(cat.uid)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                    posCategoryUid === cat.uid
                      ? 'bg-slate-900 dark:bg-blue-700 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          </div>

          {/* Product Grid */}
          <div className="flex-1 overflow-y-auto p-3">
            <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-2.5">
              {filteredPosProducts.map((prod) => {
                const inCart = pos.cart.find((c) => c.productUid === prod.uid);
                const stockTone =
                  prod.onHandQty <= 0
                    ? 'text-rose-600 dark:text-rose-400'
                    : prod.onHandQty <= prod.reorderThreshold
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-emerald-600 dark:text-emerald-400';

                return (
                  <button
                    key={prod.uid}
                    type="button"
                    onClick={() => handlers.addCartItem(prod)}
                    className={`text-left p-3 rounded-xl border transition-all bg-white dark:bg-[#111827] hover:border-blue-500 dark:hover:border-blue-500 flex flex-col justify-between ${
                      inCart
                        ? 'border-blue-600 ring-1 ring-blue-600/30'
                        : 'border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-[10px] font-mono text-slate-400">
                        <span>{prod.sku}</span>
                        {inCart && (
                          <span className="font-sans font-semibold text-blue-700 dark:text-blue-400">
                            ×{inCart.qty} in cart
                          </span>
                        )}
                      </div>
                      <div className="mt-1 text-xs font-semibold text-slate-900 dark:text-slate-100 line-clamp-2">
                        {prod.name}
                      </div>
                    </div>

                    <div className="mt-3 pt-2 border-t border-slate-100 dark:border-slate-800 flex items-end justify-between">
                      <div>
                        <div className="font-display text-sm font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                          {formatRupeesFromPaise(prod.sellingPricePaise)}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {prod.unitCode} · GST {prod.gstPct}%
                        </div>
                      </div>
                      <div className={`text-[11px] font-semibold tabular-nums ${stockTone}`}>
                        {prod.onHandQty} left
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Mobile sticky View Cart bar when items exist */}
          {isMobile && pos.cart.length > 0 && (
            <div className="shrink-0 p-2.5 bg-white dark:bg-[#111827] border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setMobilePosPane('cart')}
                className="w-full py-2.5 px-4 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold flex items-center justify-between shadow-sm"
              >
                <span className="inline-flex items-center gap-1.5">
                  <ShoppingCart className="w-4 h-4" />
                  View Cart ({pos.cart.reduce((s, i) => s + i.qty, 0)} items)
                </span>
                <span className="inline-flex items-center gap-1 font-mono tabular-nums font-bold">
                  {formatRupeesFromPaise(pos.cartTotals.grandTotalPaise)}
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </button>
            </div>
          )}
        </div>
        )}

        {/* Right Checkout Cart Panel */}
        {(!isMobile || mobilePosPane === 'cart') && (
        <div
          className={`${
            isMobile
              ? 'flex-1 w-full'
              : isTablet
                ? 'w-[320px] shrink-0'
                : 'w-[410px] xl:w-[440px] shrink-0'
          } flex flex-col bg-white dark:bg-[#111827]`}
        >
          {isMobile && (
            <div className="px-3.5 py-2 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 shrink-0">
              <button
                type="button"
                onClick={() => setMobilePosPane('catalog')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 dark:text-blue-400"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Add More Items from Catalog
              </button>
            </div>
          )}
          {/* Customer Selection */}
          <div className="p-3.5 border-b border-slate-200 dark:border-slate-800 space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                <UserCheck className="w-3.5 h-3.5" />
                Customer Profile
              </label>
              <span className="text-[11px] text-slate-400">
                {pos.cart.reduce((s, i) => s + i.qty, 0)} items
              </span>
            </div>
            <select
              value={pos.selectedCustomerUid || ''}
              onChange={(e) => pos.setSelectedCustomerUid(e.target.value || null)}
              className="w-full px-2.5 py-1.5 text-xs rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
            >
              <option value="">Walk-in Counter Customer</option>
              {activeCustomers.map((c) => (
                <option key={c.partyUid} value={c.partyUid}>
                  {c.name} ({c.phone})
                </option>
              ))}
            </select>
          </div>

          {/* Cart Items */}
          <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
            {pos.cart.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center p-6 text-center text-slate-400">
                <ShoppingCart className="w-8 h-8 mb-2 opacity-40" />
                <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  Cart is empty
                </p>
                <p className="text-[11px] mt-1">
                  Click products on the left or resume a held draft to start billing.
                </p>
              </div>
            ) : (
              pos.cart.map((item) => (
                <div key={item.productUid} className="px-3.5 py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                      {item.name}
                    </div>
                    <div className="text-[11px] text-slate-400 tabular-nums">
                      {formatRupeesFromPaise(item.unitPricePaise)} · GST {item.gstPct}%
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => handlers.updateCartQty(item.productUid, item.qty - 1)}
                      className="w-6 h-6 rounded border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      -
                    </button>
                    <span className="w-7 text-center text-xs font-semibold tabular-nums">
                      {item.qty}
                    </span>
                    <button
                      type="button"
                      onClick={() => handlers.updateCartQty(item.productUid, item.qty + 1)}
                      className="w-6 h-6 rounded border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      +
                    </button>
                  </div>
                  <div className="w-20 text-right font-semibold text-xs tabular-nums text-slate-900 dark:text-slate-100 shrink-0">
                    {formatRupeesFromPaise(item.lineTotalPaise)}
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Discount + Totals + Tender */}
          <div className="shrink-0 border-t border-slate-200 dark:border-slate-800 p-3.5 space-y-3 bg-slate-50/80 dark:bg-slate-900/60">
            {/* Discount Row */}
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs text-slate-600 dark:text-slate-300 font-medium">
                Bill Discount
              </span>
              <div className="flex items-center gap-1.5">
                <div className="inline-flex rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-0.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => pos.setDiscountMode('FLAT')}
                    className={`px-2 py-0.5 rounded font-medium ${
                      pos.discountMode === 'FLAT'
                        ? 'bg-blue-700 text-white'
                        : 'text-slate-500'
                    }`}
                  >
                    ₹
                  </button>
                  <button
                    type="button"
                    onClick={() => pos.setDiscountMode('PCT')}
                    className={`px-2 py-0.5 rounded font-medium ${
                      pos.discountMode === 'PCT'
                        ? 'bg-blue-700 text-white'
                        : 'text-slate-500'
                    }`}
                  >
                    %
                  </button>
                </div>
                <input
                  type="number"
                  min={0}
                  value={pos.discountValue || ''}
                  onChange={(e) => pos.setDiscountValue(Math.max(0, Number(e.target.value) || 0))}
                  placeholder="0"
                  className="w-20 px-2 py-1 text-right text-xs tabular-nums rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                />
              </div>
            </div>

            {/* Totals Breakdown */}
            <div className="space-y-1 text-xs border-y border-slate-200 dark:border-slate-800 py-2">
              <div className="flex justify-between text-slate-500 dark:text-slate-400">
                <span>Subtotal</span>
                <span className="tabular-nums">{formatRupeesFromPaise(pos.cartTotals.subtotalPaise)}</span>
              </div>
              {pos.cartTotals.discountPaise > 0 && (
                <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                  <span>Discount</span>
                  <span className="tabular-nums">-{formatRupeesFromPaise(pos.cartTotals.discountPaise)}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-500 dark:text-slate-400">
                <span>GST</span>
                <span className="tabular-nums">{formatRupeesFromPaise(pos.cartTotals.taxPaise)}</span>
              </div>
              <div className="flex justify-between text-sm font-bold text-slate-900 dark:text-slate-100 pt-1">
                <span>Grand Total</span>
                <span className="font-display tabular-nums">
                  {formatRupeesFromPaise(pos.cartTotals.grandTotalPaise)}
                </span>
              </div>
            </div>

            {/* Payment Method Selector */}
            <div className="grid grid-cols-4 gap-1.5">
              {(['CASH', 'UPI', 'CARD', 'CREDIT'] as PaymentMethod[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => pos.setPaymentMethod(m)}
                  className={`py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                    pos.paymentMethod === m
                      ? 'bg-blue-700 text-white border-blue-700'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>

            {/* Conditional Tender Inputs */}
            {pos.paymentMethod === 'CASH' && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-500">Cash Tendered (₹)</span>
                  <input
                    type="number"
                    min={0}
                    value={pos.cashTenderedRupees}
                    onChange={(e) => pos.setCashTenderedRupees(e.target.value)}
                    placeholder={(pos.cartTotals.grandTotalPaise / 100).toFixed(0)}
                    className="w-28 px-2 py-1 text-right text-xs tabular-nums rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  />
                </div>
                <div className="flex items-center justify-between text-[11px]">
                  <div className="flex gap-1">
                    {[500, 1000, 2000].map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => pos.setCashTenderedRupees(String(amt))}
                        className="px-2 py-0.5 rounded bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-300 dark:hover:bg-slate-700"
                      >
                        ₹{amt}
                      </button>
                    ))}
                  </div>
                  <span className="font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                    Change: {formatRupeesFromPaise(changePaise)}
                  </span>
                </div>
              </div>
            )}

            {(pos.paymentMethod === 'UPI' || pos.paymentMethod === 'CARD') && (
              <div>
                <input
                  type="text"
                  value={pos.utrRef}
                  onChange={(e) => pos.setUtrRef(e.target.value)}
                  placeholder="UTR / Auth Ref (leave blank to park as Pending Verify)"
                  className="w-full px-2.5 py-1.5 text-xs rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                />
              </div>
            )}

            {pos.paymentMethod === 'CREDIT' && !pos.selectedCustomerUid && (
              <p className="text-[11px] text-rose-600 dark:text-rose-400">
                Select an existing customer above to post a Credit bill.
              </p>
            )}

            {/* Action Buttons */}
            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => handlers.holdCurrentBill()}
                disabled={pos.cart.length === 0}
                className="flex-1 py-2 rounded-lg text-xs font-semibold border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-amber-800 dark:text-amber-300 hover:bg-amber-100 disabled:opacity-40"
              >
                Hold Bill
              </button>
              <button
                type="button"
                onClick={handlers.clearCart}
                disabled={pos.cart.length === 0}
                className="px-3 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 disabled:opacity-40"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={() => {
                  const posted = handlers.postCurrentBill();
                  if (posted) setInspectInvoice(posted);
                }}
                disabled={pos.cart.length === 0}
                className="flex-[1.3] py-2 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white disabled:opacity-40"
              >
                Post Bill
              </button>
            </div>
          </div>
        </div>
        )}
      </div>
    </div>
  );

  // ═════════════════════════════════════════════════════════════════════════
  // 3. QUOTATIONS & RECURRING WORKSPACE
  // ═════════════════════════════════════════════════════════════════════════
  const renderQuotesRecurring = () => (
    <div className="p-6 max-w-[1440px] mx-auto space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
            Quotations, Held Bills &amp; Recurring Schedules
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Create proforma estimates, convert directly to GST invoices, resume parked counter carts &amp; run recurring deliveries
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-0.5">
            <button
              type="button"
              onClick={() => setQuotesSection('quotations')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                quotesSection === 'quotations'
                  ? 'bg-blue-700 text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              Quotations &amp; Proforma ({state.quotations.length})
            </button>
            <button
              type="button"
              onClick={() => setQuotesSection('held_recurring')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                quotesSection === 'held_recurring'
                  ? 'bg-blue-700 text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              Held ({state.heldBills.length}) &amp; Recurring ({state.recurringSchedules.length})
            </button>
          </div>

          {quotesSection === 'quotations' ? (
            <button
              type="button"
              onClick={() => setQuoteModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white"
            >
              <Plus className="w-3.5 h-3.5" />
              New Quotation
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setRecurringModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white"
            >
              <Plus className="w-3.5 h-3.5" />
              New Recurring Schedule
            </button>
          )}
        </div>
      </div>

      {quotesSection === 'quotations' ? (
        <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                  <th className="py-2.5 px-4">Quote / Proforma</th>
                  <th className="py-2.5 px-4">Customer</th>
                  <th className="py-2.5 px-4">Items Summary</th>
                  <th className="py-2.5 px-4">Valid Until</th>
                  <th className="py-2.5 px-4 text-right">Grand Total</th>
                  <th className="py-2.5 px-4">Status</th>
                  <th className="py-2.5 px-4 text-right">Workflow Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {state.quotations.map((q) => (
                  <tr key={q.uid} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                    <td className="py-3 px-4 font-mono font-semibold text-slate-900 dark:text-slate-100">
                      {q.quoteNo}
                      <div className="text-[10px] font-sans font-normal text-slate-400">
                        {q.docType}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-900 dark:text-slate-100">{q.customerName}</div>
                      <div className="text-[11px] text-slate-400">{q.note || q.customerPhone}</div>
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                      {q.items.map((i) => `${i.qty}× ${i.name}`).join(', ')}
                    </td>
                    <td className="py-3 px-4 text-slate-500 tabular-nums">
                      {formatDate(q.validUntilMs)}
                    </td>
                    <td className="py-3 px-4 text-right font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                      {formatRupeesFromPaise(q.grandTotalPaise)}
                    </td>
                    <td className="py-3 px-4 font-semibold">
                      <span
                        className={
                          q.status === 'CONVERTED'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : q.status === 'ACCEPTED'
                              ? 'text-blue-700 dark:text-blue-400'
                              : q.status === 'EXPIRED'
                                ? 'text-rose-600'
                                : 'text-amber-700 dark:text-amber-400'
                        }
                      >
                        {q.status}
                      </span>
                      {q.convertedInvoiceNo && (
                        <div className="text-[10px] font-mono text-slate-400">
                          → {q.convertedInvoiceNo}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap space-x-2">
                      {q.status === 'DRAFT' && (
                        <button
                          type="button"
                          onClick={() => handlers.updateQuotationState(q.uid, 'SENT')}
                          className="text-blue-700 dark:text-blue-400 hover:underline font-medium"
                        >
                          Mark Sent
                        </button>
                      )}
                      {q.status === 'SENT' && (
                        <button
                          type="button"
                          onClick={() => handlers.updateQuotationState(q.uid, 'ACCEPTED')}
                          className="text-blue-700 dark:text-blue-400 hover:underline font-medium"
                        >
                          Accept
                        </button>
                      )}
                      {q.status !== 'CONVERTED' && q.status !== 'EXPIRED' && (
                        <button
                          type="button"
                          onClick={() => handlers.convertQuotationToInvoice(q.uid, 'CREDIT')}
                          className="px-2.5 py-1 rounded-md bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-semibold"
                        >
                          Convert to Invoice
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Held Bills Queue */}
          <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-3">
              Parked / Held Counter Bills ({state.heldBills.length})
            </h2>
            {state.heldBills.length === 0 ? (
              <p className="text-xs text-slate-500">
                No held bills waiting. Use &ldquo;Hold Bill&rdquo; in POS Counter to park a cart.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {state.heldBills.map((h) => (
                  <div
                    key={h.uid}
                    className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-mono font-bold text-amber-700 dark:text-amber-400">
                          {h.holdCode}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          Held {formatDateTime(h.heldAtMs)} · {h.actorName}
                        </span>
                      </div>
                      <div className="mt-1 text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {h.label}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        Customer: {h.customerName} · {h.items.map((i) => `${i.qty}× ${i.name}`).join(', ')}
                      </div>
                      {h.note && <p className="text-[11px] text-slate-400 mt-1">{h.note}</p>}
                    </div>
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => handlers.voidHeldBill(h.uid)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Void Draft
                      </button>
                      <button
                        type="button"
                        onClick={() => handlers.resumeHeldBill(h.uid)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white"
                      >
                        <Play className="w-3.5 h-3.5" />
                        Resume in POS
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Recurring Billing Schedules */}
          <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <CalendarClock className="w-4 h-4 text-blue-600" />
                Recurring Billing Schedules ({state.recurringSchedules.length})
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    <th className="py-2.5 px-4">Code &amp; Schedule</th>
                    <th className="py-2.5 px-4">Customer</th>
                    <th className="py-2.5 px-4">Cadence</th>
                    <th className="py-2.5 px-4 text-right">Bill Value</th>
                    <th className="py-2.5 px-4">State</th>
                    <th className="py-2.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {state.recurringSchedules.map((rec) => (
                    <tr key={rec.uid} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900 dark:text-slate-100">
                          <span className="font-mono text-blue-700 dark:text-blue-400 mr-2">
                            {rec.scheduleCode}
                          </span>
                          {rec.title}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {rec.items.map((i) => `${i.qty}× ${i.name}`).join(', ')}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-slate-700 dark:text-slate-300">
                        {rec.customerName}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-900 dark:text-slate-100">
                          {rec.frequency} · {rec.paymentMethod}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          Next: {formatDate(rec.nextRunMs)} · {rec.runsCompleted} runs
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                        {formatRupeesFromPaise(rec.totalPaise)}
                      </td>
                      <td className="py-3 px-4 font-semibold">
                        <span
                          className={
                            rec.isActive
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-slate-400'
                          }
                        >
                          {rec.isActive ? 'Active' : 'Paused'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap space-x-2">
                        <button
                          type="button"
                          onClick={() => handlers.toggleRecurringSchedule(rec.uid)}
                          className="text-slate-600 dark:text-slate-300 hover:underline font-medium"
                        >
                          {rec.isActive ? 'Pause' : 'Resume'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handlers.runRecurringNow(rec.uid)}
                          className="px-2.5 py-1 rounded-md bg-blue-700 hover:bg-blue-800 text-white text-[11px] font-semibold"
                        >
                          Run Now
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
    </div>
  );

  // ═════════════════════════════════════════════════════════════════════════
  // 4. HISTORY, PAYMENTS & IMPORT WORKSPACE
  // ═════════════════════════════════════════════════════════════════════════
  const unpaidInvoices = useMemo(
    () => state.invoices.filter((i) => i.balancePaise > 0 && i.status !== 'PENDING_VERIFY'),
    [state.invoices],
  );

  const pendingImportCount = state.legacyImportBills.filter((r) => !r.imported).length;
  const unreconciledImportCount = state.legacyImportBills.filter(
    (r) => r.imported && !r.reconciled,
  ).length;

  const renderHistoryPayments = () => (
    <div className="p-6 max-w-[1440px] mx-auto space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
            Bill History, Payment Verification &amp; Bulk Import
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Immutable invoice snapshots, WhatsApp/PDF sharing, UPI UTR verification, cash collections &amp; legacy reconciliation
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-0.5">
          <button
            type="button"
            onClick={() => setHistorySection('history')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
              historySection === 'history'
                ? 'bg-blue-700 text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            Bill History ({state.invoices.length})
          </button>
          <button
            type="button"
            onClick={() => setHistorySection('payments')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
              historySection === 'payments'
                ? 'bg-blue-700 text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            Payments &amp; Verify ({metrics.pendingVerifyPayments.length} pending)
          </button>
          <button
            type="button"
            onClick={() => setHistorySection('import')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
              historySection === 'import'
                ? 'bg-blue-700 text-white'
                : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            Bulk Import ({pendingImportCount})
          </button>
        </div>
      </div>

      {/* SECTION A: BILL HISTORY */}
      {historySection === 'history' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-3">
            <div className="flex flex-wrap items-center gap-2.5 flex-1">
              <div className="relative min-w-[220px] flex-1 max-w-xs">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={histSearch}
                  onChange={(e) => setHistSearch(e.target.value)}
                  placeholder="Search bill no, customer, UTR..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                />
              </div>

              <select
                value={histCustomerFilter}
                onChange={(e) => setHistCustomerFilter(e.target.value)}
                className="px-2.5 py-1.5 text-xs rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
              >
                <option value="ALL">All Customers (Purchase History)</option>
                {activeCustomers.map((c) => (
                  <option key={c.partyUid} value={c.partyUid}>
                    {c.name}
                  </option>
                ))}
              </select>

              <select
                value={histStatusFilter}
                onChange={(e) => setHistStatusFilter(e.target.value)}
                className="px-2.5 py-1.5 text-xs rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
              >
                <option value="ALL">All Statuses</option>
                <option value="PAID">Paid</option>
                <option value="PENDING_VERIFY">Pending Verify</option>
                <option value="PARTIAL">Partial</option>
                <option value="UNPAID">Unpaid</option>
              </select>
            </div>

            <button
              type="button"
              onClick={() =>
                exportCsv(
                  'ponmalar_sales_invoices.csv',
                  ['Bill No', 'Date', 'Customer', 'Tender', 'Total (INR)', 'Paid (INR)', 'Balance (INR)', 'Status'],
                  filteredInvoices.map((i) => [
                    i.billNo,
                    formatDateTime(i.createdAtMs),
                    i.customerName,
                    i.paymentMethod,
                    (i.grandTotalPaise / 100).toFixed(2),
                    (i.paidPaise / 100).toFixed(2),
                    (i.balancePaise / 100).toFixed(2),
                    i.status,
                  ]),
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
          </div>

          <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    <th className="py-2.5 px-4">Bill No &amp; Time</th>
                    <th className="py-2.5 px-4">Customer</th>
                    <th className="py-2.5 px-4">Snapshot</th>
                    <th className="py-2.5 px-4">Tender</th>
                    <th className="py-2.5 px-4 text-right">Total</th>
                    <th className="py-2.5 px-4">Status</th>
                    <th className="py-2.5 px-4 text-right">Share &amp; Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredInvoices.map((inv) => (
                    <tr key={inv.uid} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                      <td className="py-2.5 px-4 font-mono font-semibold text-slate-900 dark:text-slate-100">
                        {inv.billNo}
                        <div className="text-[10px] font-sans font-normal text-slate-400">
                          {formatDateTime(inv.createdAtMs)} · {inv.actorName}
                        </div>
                      </td>
                      <td className="py-2.5 px-4">
                        <div className="font-medium text-slate-900 dark:text-slate-100">
                          {inv.customerName}
                        </div>
                        <div className="text-[11px] text-slate-400">{inv.customerPhone || 'Counter'}</div>
                      </td>
                      <td className="py-2.5 px-4 text-slate-600 dark:text-slate-300">
                        {inv.items[0]?.name}
                        {inv.items.length > 1 ? ` +${inv.items.length - 1} more` : ''}
                      </td>
                      <td className="py-2.5 px-4 font-medium text-slate-700 dark:text-slate-300">
                        {inv.paymentMethod}
                        {inv.utrReference && (
                          <div className="text-[10px] font-mono text-slate-400">{inv.utrReference}</div>
                        )}
                      </td>
                      <td className="py-2.5 px-4 text-right font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                        {formatRupeesFromPaise(inv.grandTotalPaise)}
                        {inv.balancePaise > 0 && (
                          <div className="text-[10px] text-rose-600">
                            Due {formatRupeesFromPaise(inv.balancePaise)}
                          </div>
                        )}
                      </td>
                      <td className={`py-2.5 px-4 font-semibold ${statusTone(inv.status)}`}>
                        {renderStatusText(inv.status)}
                      </td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap space-x-2">
                        <button
                          type="button"
                          onClick={() => handlers.shareTextInvoice(inv)}
                          title="Copy Formatted Text Receipt"
                          className="inline-flex items-center gap-1 text-slate-600 dark:text-slate-300 hover:text-blue-700"
                        >
                          <ClipboardCopy className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setInspectInvoice(inv)}
                          className="text-blue-700 dark:text-blue-400 hover:underline font-medium"
                        >
                          Receipt / PDF
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            handlers.flagInvoiceForReturn(inv.uid, 'Opened from Bill History');
                            onOpenReturnsModule(inv.billNo);
                          }}
                          className="text-amber-700 dark:text-amber-400 hover:underline font-medium"
                        >
                          Return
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

      {/* SECTION B: PAYMENTS & VERIFICATION */}
      {historySection === 'payments' && (
        <div className="space-y-6">
          {/* Pending Non-Cash Verification Queue */}
          <div className="bg-white dark:bg-[#111827] border border-amber-300 dark:border-amber-800/70 rounded-xl p-5">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                  <QrCode className="w-4 h-4 text-amber-600" />
                  External UPI / Card Verification Queue ({metrics.pendingVerifyPayments.length})
                </h2>
                <p className="text-xs text-slate-500">
                  Match soundbox / bank UTR reference to settle pending non-cash receipts or cancel &amp; revert to unpaid
                </p>
              </div>
              {role === 'CASHIER' && (
                <span className="text-[11px] font-medium text-amber-700 dark:text-amber-400">
                  Cashier Mode · Supervisor recommended for cancellations
                </span>
              )}
            </div>

            {metrics.pendingVerifyPayments.length === 0 ? (
              <p className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">
                All UPI and Card payments are verified!
              </p>
            ) : (
              <div className="space-y-2.5">
                {metrics.pendingVerifyPayments.map((p) => (
                  <div
                    key={p.uid}
                    className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div>
                      <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        <span className="font-mono text-blue-700 dark:text-blue-400 mr-2">
                          {p.billNo}
                        </span>
                        {p.customerName} · {p.method}{' '}
                        <span className="font-display font-bold tabular-nums text-amber-700 dark:text-amber-400 ml-1">
                          {formatRupeesFromPaise(p.amountPaise)}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {p.receiptNo} · Ref: {p.reference} · {p.note || formatDateTime(p.receivedAtMs)}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={verifyDraftUtr[p.uid] ?? p.reference}
                        onChange={(e) =>
                          setVerifyDraftUtr((prev) => ({ ...prev, [p.uid]: e.target.value }))
                        }
                        placeholder="Confirm UTR #"
                        className="w-40 px-2.5 py-1.5 text-xs font-mono rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          handlers.confirmPendingPayment(p.uid, verifyDraftUtr[p.uid] ?? p.reference)
                        }
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-700 hover:bg-emerald-800 text-white"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Verify
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          handlers.cancelPendingPayment(
                            p.uid,
                            'UTR not credited in merchant settlement',
                          )
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                      >
                        <X className="w-3.5 h-3.5" />
                        Cancel
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Unpaid / Partial Receivables to Collect */}
          <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Unpaid &amp; Credit Bills Awaiting Collection ({unpaidInvoices.length})
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    <th className="py-2.5 px-4">Invoice</th>
                    <th className="py-2.5 px-4">Customer</th>
                    <th className="py-2.5 px-4 text-right">Grand Total</th>
                    <th className="py-2.5 px-4 text-right">Paid</th>
                    <th className="py-2.5 px-4 text-right">Balance Due</th>
                    <th className="py-2.5 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {unpaidInvoices.map((inv) => (
                    <tr key={inv.uid} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                      <td className="py-2.5 px-4 font-mono font-semibold text-slate-900 dark:text-slate-100">
                        {inv.billNo}
                      </td>
                      <td className="py-2.5 px-4 text-slate-700 dark:text-slate-300">
                        {inv.customerName}
                      </td>
                      <td className="py-2.5 px-4 text-right tabular-nums">
                        {formatRupeesFromPaise(inv.grandTotalPaise)}
                      </td>
                      <td className="py-2.5 px-4 text-right tabular-nums text-emerald-700 dark:text-emerald-400">
                        {formatRupeesFromPaise(inv.paidPaise)}
                      </td>
                      <td className="py-2.5 px-4 text-right font-bold tabular-nums text-rose-700 dark:text-rose-400">
                        {formatRupeesFromPaise(inv.balancePaise)}
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => handleOpenCollectModal(inv)}
                          className="px-3 py-1 rounded-md bg-blue-700 hover:bg-blue-800 text-white text-[11px] font-semibold"
                        >
                          Record Collection
                        </button>
                      </td>
                    </tr>
                  ))}
                  {unpaidInvoices.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-6 text-center text-slate-400">
                        Zero unpaid credit invoices remaining.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Full Payment Receipts Ledger */}
          <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Payment Receipts Ledger ({state.payments.length})
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    <th className="py-2.5 px-4">Receipt No</th>
                    <th className="py-2.5 px-4">Bill No</th>
                    <th className="py-2.5 px-4">Customer</th>
                    <th className="py-2.5 px-4">Method &amp; Ref</th>
                    <th className="py-2.5 px-4 text-right">Amount</th>
                    <th className="py-2.5 px-4">Verification</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {state.payments.map((pay) => (
                    <tr key={pay.uid} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                      <td className="py-2.5 px-4 font-mono font-semibold text-slate-900 dark:text-slate-100">
                        {pay.receiptNo}
                      </td>
                      <td className="py-2.5 px-4 font-mono text-slate-600 dark:text-slate-300">
                        {pay.billNo}
                      </td>
                      <td className="py-2.5 px-4 text-slate-700 dark:text-slate-300">
                        {pay.customerName}
                      </td>
                      <td className="py-2.5 px-4">
                        <span className="font-semibold">{pay.method}</span> ·{' '}
                        <span className="font-mono text-slate-500">{pay.reference}</span>
                      </td>
                      <td className="py-2.5 px-4 text-right font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                        {formatRupeesFromPaise(pay.amountPaise)}
                      </td>
                      <td className="py-2.5 px-4 font-semibold">
                        <span
                          className={
                            pay.state === 'VERIFIED'
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : pay.state === 'PENDING_VERIFY'
                                ? 'text-amber-700 dark:text-amber-400'
                                : 'text-rose-600'
                          }
                        >
                          {pay.state === 'VERIFIED'
                            ? `Verified · ${pay.verifiedBy || ''}`
                            : pay.state === 'PENDING_VERIFY'
                              ? 'Pending Verify'
                              : 'Cancelled'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SECTION C: BULK HISTORY IMPORT & RECONCILIATION */}
      {historySection === 'import' && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                <FileSpreadsheet className="w-4 h-4 text-indigo-600" />
                Bulk Local Sales History Import &amp; Payment Reconciliation
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Stage legacy POS bills from CSV, confirm import into Bill History, and reconcile unpaid historical balances
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setCsvImportOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <Upload className="w-3.5 h-3.5" />
                Stage CSV Rows
              </button>
              <button
                type="button"
                onClick={handlers.confirmLocalHistoryImport}
                disabled={pendingImportCount === 0}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white disabled:opacity-40"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Confirm Import ({pendingImportCount})
              </button>
              <button
                type="button"
                onClick={handlers.reconcileImportedPayments}
                disabled={unreconciledImportCount === 0}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-700 hover:bg-emerald-800 text-white disabled:opacity-40"
              >
                <CreditCard className="w-3.5 h-3.5" />
                Reconcile Payments ({unreconciledImportCount})
              </button>
            </div>
          </div>

          <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    <th className="py-2.5 px-4">Legacy Bill No</th>
                    <th className="py-2.5 px-4">Date</th>
                    <th className="py-2.5 px-4">Customer &amp; Summary</th>
                    <th className="py-2.5 px-4">Tender</th>
                    <th className="py-2.5 px-4 text-right">Total</th>
                    <th className="py-2.5 px-4 text-right">Paid</th>
                    <th className="py-2.5 px-4">Import Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {state.legacyImportBills.map((row) => (
                    <tr key={row.uid} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                      <td className="py-2.5 px-4 font-mono font-semibold text-slate-900 dark:text-slate-100">
                        {row.legacyBillNo}
                      </td>
                      <td className="py-2.5 px-4 text-slate-500">{row.billDateLabel}</td>
                      <td className="py-2.5 px-4">
                        <div className="font-medium text-slate-900 dark:text-slate-100">
                          {row.customerName}
                        </div>
                        <div className="text-[11px] text-slate-400">{row.itemSummary}</div>
                      </td>
                      <td className="py-2.5 px-4 font-medium">{row.paymentMethod}</td>
                      <td className="py-2.5 px-4 text-right font-semibold tabular-nums">
                        {formatRupeesFromPaise(row.grandTotalPaise)}
                      </td>
                      <td className="py-2.5 px-4 text-right tabular-nums text-emerald-700 dark:text-emerald-400">
                        {formatRupeesFromPaise(row.paidPaise)}
                      </td>
                      <td className="py-2.5 px-4 font-semibold">
                        {!row.imported ? (
                          <span className="text-slate-500">Staged · Ready</span>
                        ) : row.reconciled ? (
                          <span className="text-emerald-700 dark:text-emerald-400">
                            Imported &amp; Reconciled
                          </span>
                        ) : (
                          <span className="text-amber-700 dark:text-amber-400">
                            Imported · Needs Payment Reconcile
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <>
      {activeTab === 'overview' && renderOverview()}
      {activeTab === 'billing' && renderBilling()}
      {activeTab === 'quotes_recurring' && renderQuotesRecurring()}
      {activeTab === 'history_payments' && renderHistoryPayments()}

      {/* ── MODAL 1: IMMUTABLE INVOICE SNAPSHOT / WHATSAPP PDF RECEIPT ─────── */}
      {inspectInvoice && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-[2px] p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setInspectInvoice(null);
          }}
        >
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-blue-600" />
                <span className="font-mono text-sm font-bold text-slate-900 dark:text-slate-100">
                  {inspectInvoice.billNo}
                </span>
                <span className={`text-xs font-semibold ${statusTone(inspectInvoice.status)}`}>
                  · {renderStatusText(inspectInvoice.status)}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setInspectInvoice(null)}
                className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 max-h-[70vh] overflow-y-auto text-xs">
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <div className="font-display font-bold text-slate-900 dark:text-slate-100">
                  PONMALAR BAKERY &amp; FOODS · ANNA NAGAR EAST
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  GSTIN: 33AABCP8841M1Z2 · Issued {formatDateTime(inspectInvoice.createdAtMs)} by{' '}
                  {inspectInvoice.actorName}
                </div>
                <div className="mt-2 pt-2 border-t border-slate-200 dark:border-slate-800 flex justify-between">
                  <span>
                    Bill To: <strong>{inspectInvoice.customerName}</strong>
                  </span>
                  <span className="text-slate-500">{inspectInvoice.customerPhone}</span>
                </div>
              </div>

              {/* Immutable Line Snapshot */}
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-[11px] text-slate-500">
                    <th className="py-1.5">Item (Preserved Snapshot)</th>
                    <th className="py-1.5 text-right">Qty</th>
                    <th className="py-1.5 text-right">Rate</th>
                    <th className="py-1.5 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {inspectInvoice.items.map((it, i) => (
                    <tr key={`${it.productUid}-${i}`}>
                      <td className="py-2 font-medium text-slate-900 dark:text-slate-100">
                        {it.name}
                        <span className="ml-1.5 text-[10px] text-slate-400">
                          GST {it.gstPct}%
                        </span>
                      </td>
                      <td className="py-2 text-right tabular-nums">{it.qty}</td>
                      <td className="py-2 text-right tabular-nums">
                        {formatRupeesFromPaise(it.unitPricePaise)}
                      </td>
                      <td className="py-2 text-right font-semibold tabular-nums">
                        {formatRupeesFromPaise(it.lineTotalPaise)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="border-t border-slate-200 dark:border-slate-800 pt-3 space-y-1">
                <div className="flex justify-between text-slate-500">
                  <span>Subtotal</span>
                  <span className="tabular-nums">{formatRupeesFromPaise(inspectInvoice.subtotalPaise)}</span>
                </div>
                {inspectInvoice.discountPaise > 0 && (
                  <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                    <span>Discount</span>
                    <span className="tabular-nums">-{formatRupeesFromPaise(inspectInvoice.discountPaise)}</span>
                  </div>
                )}
                <div className="flex justify-between text-slate-500">
                  <span>GST Tax</span>
                  <span className="tabular-nums">{formatRupeesFromPaise(inspectInvoice.taxPaise)}</span>
                </div>
                <div className="flex justify-between text-sm font-bold text-slate-900 dark:text-slate-100 pt-1">
                  <span>Grand Total ({inspectInvoice.paymentMethod})</span>
                  <span className="tabular-nums">{formatRupeesFromPaise(inspectInvoice.grandTotalPaise)}</span>
                </div>
                <div className="flex justify-between text-[11px] text-slate-500">
                  <span>Paid: {formatRupeesFromPaise(inspectInvoice.paidPaise)}</span>
                  <span>Balance: {formatRupeesFromPaise(inspectInvoice.balancePaise)}</span>
                </div>
              </div>
            </div>

            <div className="px-5 py-3 bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handlers.shareTextInvoice(inspectInvoice)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100"
                >
                  <Share2 className="w-3.5 h-3.5 text-emerald-600" />
                  WhatsApp Text
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100"
                >
                  <Printer className="w-3.5 h-3.5 text-blue-600" />
                  Print / PDF
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  handlers.flagInvoiceForReturn(inspectInvoice.uid, 'Opened from Receipt Inspector');
                  onOpenReturnsModule(inspectInvoice.billNo);
                  setInspectInvoice(null);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-amber-800 dark:text-amber-300 bg-amber-100 dark:bg-amber-950/60 hover:bg-amber-200"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Open Returns
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL 2: COLLECT PAYMENT ───────────────────────────────────────── */}
      {collectInvoice && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-[2px] p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setCollectInvoice(null);
          }}
        >
          <form
            onSubmit={handleSubmitCollect}
            className="w-full max-w-md rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Record Payment · {collectInvoice.billNo}
              </h3>
              <button type="button" onClick={() => setCollectInvoice(null)} className="text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900 flex justify-between">
                <span className="text-slate-500">Outstanding Balance</span>
                <strong className="font-display text-rose-700 dark:text-rose-400 tabular-nums">
                  {formatRupeesFromPaise(collectInvoice.balancePaise)}
                </strong>
              </div>
              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Collection Method
                </label>
                <select
                  value={collectMethod}
                  onChange={(e) => setCollectMethod(e.target.value as PaymentMethod)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                >
                  <option value="CASH">Cash (Instant Settle)</option>
                  <option value="UPI">UPI (Leave UTR blank for Pending Verify)</option>
                  <option value="CARD">Card POS</option>
                </select>
              </div>
              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Amount Collected (₹)
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  value={collectAmountRupees}
                  onChange={(e) => setCollectAmountRupees(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 tabular-nums"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Reference / UTR (Optional for UPI/Card pending check)
                </label>
                <input
                  type="text"
                  value={collectRef}
                  onChange={(e) => setCollectRef(e.target.value)}
                  placeholder="e.g. UTR894210042"
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono"
                />
              </div>
            </div>
            <div className="px-5 py-3 bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCollectInvoice(null)}
                className="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white"
              >
                Save Receipt
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ── MODAL 3: NEW QUOTATION / PROFORMA ──────────────────────────────── */}
      {quoteModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-[2px] p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setQuoteModalOpen(false);
          }}
        >
          <form
            onSubmit={handleSubmitQuotation}
            className="w-full max-w-md rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Create Quotation / Proforma Invoice
              </h3>
              <button type="button" onClick={() => setQuoteModalOpen(false)} className="text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2">
                {(['QUOTATION', 'PROFORMA'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setQtType(t)}
                    className={`py-1.5 rounded-lg font-semibold border ${
                      qtType === t
                        ? 'bg-blue-700 text-white border-blue-700'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
              <div>
                <label className="block font-medium mb-1">Customer</label>
                <select
                  value={qtCustomerUid}
                  onChange={(e) => setQtCustomerUid(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                >
                  <option value="">Walk-in Inquiry</option>
                  {activeCustomers.map((c) => (
                    <option key={c.partyUid} value={c.partyUid}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium mb-1">Primary Product</label>
                <select
                  value={qtProductUid}
                  onChange={(e) => setQtProductUid(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                >
                  {activeProducts.map((p) => (
                    <option key={p.uid} value={p.uid}>
                      {p.name} ({formatRupeesFromPaise(p.sellingPricePaise)})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block font-medium mb-1">Qty</label>
                  <input
                    type="number"
                    min={1}
                    value={qtQty}
                    onChange={(e) => setQtQty(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">Discount (₹)</label>
                  <input
                    type="number"
                    min={0}
                    value={qtDiscount}
                    onChange={(e) => setQtDiscount(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">Valid (Days)</label>
                  <input
                    type="number"
                    min={1}
                    value={qtValidDays}
                    onChange={(e) => setQtValidDays(e.target.value)}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  />
                </div>
              </div>
              <div>
                <label className="block font-medium mb-1">Event / Delivery Note</label>
                <input
                  type="text"
                  value={qtNote}
                  onChange={(e) => setQtNote(e.target.value)}
                  placeholder="e.g. Corporate Diwali hamper boxes"
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                />
              </div>
            </div>
            <div className="px-5 py-3 bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
              <button type="button" onClick={() => setQuoteModalOpen(false)} className="px-3 py-1.5 text-xs">
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white"
              >
                Create {qtType}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ── MODAL 4: NEW RECURRING SCHEDULE ────────────────────────────────── */}
      {recurringModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-[2px] p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setRecurringModalOpen(false);
          }}
        >
          <form
            onSubmit={handleSubmitRecurring}
            className="w-full max-w-md rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Create Recurring Billing Schedule
              </h3>
              <button type="button" onClick={() => setRecurringModalOpen(false)} className="text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div>
                <label className="block font-medium mb-1">Schedule Title</label>
                <input
                  type="text"
                  required
                  value={recTitle}
                  onChange={(e) => setRecTitle(e.target.value)}
                  placeholder="e.g. Monday Office Tea Snacks Tray"
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Customer</label>
                <select
                  value={recCustomerUid}
                  onChange={(e) => setRecCustomerUid(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                >
                  {activeCustomers.map((c) => (
                    <option key={c.partyUid} value={c.partyUid}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-2">
                  <label className="block font-medium mb-1">Product</label>
                  <select
                    value={recProductUid}
                    onChange={(e) => setRecProductUid(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  >
                    {activeProducts.map((p) => (
                      <option key={p.uid} value={p.uid}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-medium mb-1">Qty</label>
                  <input
                    type="number"
                    min={1}
                    value={recQty}
                    onChange={(e) => setRecQty(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-medium mb-1">Frequency</label>
                  <select
                    value={recFreq}
                    onChange={(e) => setRecFreq(e.target.value as RecurringFrequency)}
                    className="w-full px-2.5 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  >
                    <option value="DAILY">Daily</option>
                    <option value="WEEKLY">Weekly</option>
                    <option value="MONTHLY">Monthly</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium mb-1">Default Tender</label>
                  <select
                    value={recMethod}
                    onChange={(e) => setRecMethod(e.target.value as PaymentMethod)}
                    className="w-full px-2.5 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  >
                    <option value="CREDIT">Credit</option>
                    <option value="UPI">UPI</option>
                    <option value="CASH">Cash</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block font-medium mb-1">Dispatch Note</label>
                <input
                  type="text"
                  value={recNote}
                  onChange={(e) => setRecNote(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                />
              </div>
            </div>
            <div className="px-5 py-3 bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
              <button type="button" onClick={() => setRecurringModalOpen(false)} className="px-3 py-1.5 text-xs">
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white"
              >
                Save Schedule
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ── MODAL 5: STAGE CSV LEGACY BILLS ────────────────────────────────── */}
      {csvImportOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-[2px] p-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setCsvImportOpen(false);
          }}
        >
          <form
            onSubmit={handleParseCsvImport}
            className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 shadow-2xl overflow-hidden"
          >
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Stage Legacy CSV Sales History
              </h3>
              <button type="button" onClick={() => setCsvImportOpen(false)} className="text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-2.5 text-xs">
              <p className="text-slate-500">
                Format per line: <code className="font-mono">BillNo,Date,Customer,Phone,Summary,TotalINR,PaidINR,Method</code>
              </p>
              <textarea
                rows={5}
                value={csvPasteText}
                onChange={(e) => setCsvPasteText(e.target.value)}
                className="w-full p-3 font-mono text-[11px] rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
              />
            </div>
            <div className="px-5 py-3 bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-2">
              <button type="button" onClick={() => setCsvImportOpen(false)} className="px-3 py-1.5 text-xs">
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white"
              >
                Stage Rows
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
