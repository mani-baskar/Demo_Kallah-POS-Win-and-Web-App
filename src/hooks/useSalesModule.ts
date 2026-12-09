import { useCallback, useEffect, useMemo, useState } from 'react';
import { CustomerProfile, ToastNotice } from '../types/customers';
import { InventoryProduct, StockMovementKind } from '../types/inventory';
import {
  HeldBill,
  HistoryPaymentsSection,
  ImportedLegacyBill,
  PaymentMethod,
  QuotationStatus,
  QuotesRecurringSection,
  RecurringFrequency,
  RecurringSchedule,
  SaleLineItem,
  SalesInvoice,
  SalesPaymentRecord,
  SalesQuotation,
  SalesSubModuleId,
} from '../types/sales';
import {
  INITIAL_HELD_BILLS,
  INITIAL_INVOICES,
  INITIAL_LEGACY_IMPORT_BILLS,
  INITIAL_PAYMENTS,
  INITIAL_QUOTATIONS,
  INITIAL_RECURRING_SCHEDULES,
} from '../data/mockSales';
import { formatRupeesFromPaise } from '../utils/formatters';

const SALES_STORAGE_KEY = 'kallah_pos_sales_desktop_v1';

interface PersistedSalesState {
  invoices: SalesInvoice[];
  heldBills: HeldBill[];
  quotations: SalesQuotation[];
  recurringSchedules: RecurringSchedule[];
  payments: SalesPaymentRecord[];
  legacyImportBills: ImportedLegacyBill[];
}

function loadInitialSales(): PersistedSalesState {
  try {
    const raw = localStorage.getItem(SALES_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedSalesState>;
      if (Array.isArray(parsed.invoices) && parsed.invoices.length > 0) {
        return {
          invoices: parsed.invoices,
          heldBills: parsed.heldBills || INITIAL_HELD_BILLS,
          quotations: parsed.quotations || INITIAL_QUOTATIONS,
          recurringSchedules: parsed.recurringSchedules || INITIAL_RECURRING_SCHEDULES,
          payments: parsed.payments || INITIAL_PAYMENTS,
          legacyImportBills: parsed.legacyImportBills || INITIAL_LEGACY_IMPORT_BILLS,
        };
      }
    }
  } catch {
    // fall back to fresh seed data
  }
  return {
    invoices: INITIAL_INVOICES,
    heldBills: INITIAL_HELD_BILLS,
    quotations: INITIAL_QUOTATIONS,
    recurringSchedules: INITIAL_RECURRING_SCHEDULES,
    payments: INITIAL_PAYMENTS,
    legacyImportBills: INITIAL_LEGACY_IMPORT_BILLS,
  };
}

export function calculateBillTotals(
  items: SaleLineItem[],
  discountMode: 'FLAT' | 'PCT',
  discountValue: number,
) {
  const subtotalPaise = items.reduce((s, it) => s + it.unitPricePaise * it.qty, 0);
  const rawDiscountPaise =
    discountMode === 'PCT'
      ? Math.round(subtotalPaise * (Math.min(100, Math.max(0, discountValue)) / 100))
      : Math.round(Math.max(0, discountValue) * 100);
  const discountPaise = Math.min(subtotalPaise, rawDiscountPaise);
  const discountRatio = subtotalPaise > 0 ? (subtotalPaise - discountPaise) / subtotalPaise : 1;
  const taxPaise = Math.round(
    items.reduce(
      (s, it) => s + it.unitPricePaise * it.qty * discountRatio * (it.gstPct / 100),
      0,
    ),
  );
  const grandTotalPaise = Math.max(0, subtotalPaise - discountPaise + taxPaise);
  return { subtotalPaise, discountPaise, taxPaise, grandTotalPaise };
}

export interface StockPostCallback {
  (payload: {
    idempotencyKey: string;
    documentNo: string;
    sourceModule: string;
    kind: StockMovementKind;
    productUid: string;
    qtyDelta: number;
    note: string;
  }): boolean;
}

export function useSalesModule(
  actorName: string,
  customers: CustomerProfile[],
  products: InventoryProduct[],
  onPostStockMovement: StockPostCallback,
  pushToast: (msg: string, tone?: ToastNotice['tone']) => void,
) {
  const [state, setState] = useState<PersistedSalesState>(loadInitialSales);
  const [activeTab, setActiveTab] = useState<SalesSubModuleId>('overview');
  const [quotesSection, setQuotesSection] = useState<QuotesRecurringSection>('quotations');
  const [historySection, setHistorySection] = useState<HistoryPaymentsSection>('history');

  // POS Counter live register state
  const [cart, setCart] = useState<SaleLineItem[]>([]);
  const [selectedCustomerUid, setSelectedCustomerUid] = useState<string | null>(null);
  const [discountMode, setDiscountMode] = useState<'FLAT' | 'PCT'>('FLAT');
  const [discountValue, setDiscountValue] = useState<number>(0);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('CASH');
  const [cashTenderedRupees, setCashTenderedRupees] = useState<string>('');
  const [utrRef, setUtrRef] = useState<string>('');
  const [billNote, setBillNote] = useState<string>('');
  const [billingFullscreen, setBillingFullscreen] = useState<boolean>(false);

  useEffect(() => {
    try {
      localStorage.setItem(SALES_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota errors
    }
  }, [state]);

  const cartTotals = useMemo(
    () => calculateBillTotals(cart, discountMode, discountValue),
    [cart, discountMode, discountValue],
  );

  // Derived KPI metrics
  const todayStartMs = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d.getTime();
  }, []);

  const todayInvoices = useMemo(
    () => state.invoices.filter((inv) => inv.createdAtMs >= todayStartMs),
    [state.invoices, todayStartMs],
  );

  const todayPostedSalesPaise = useMemo(
    () => todayInvoices.reduce((s, inv) => s + inv.grandTotalPaise, 0),
    [todayInvoices],
  );

  const unpaidBalancePaise = useMemo(
    () => state.invoices.reduce((s, inv) => s + inv.balancePaise, 0),
    [state.invoices],
  );

  const pendingVerifyPayments = useMemo(
    () => state.payments.filter((p) => p.state === 'PENDING_VERIFY'),
    [state.payments],
  );

  const pendingVerifyTotalPaise = useMemo(
    () => pendingVerifyPayments.reduce((s, p) => s + p.amountPaise, 0),
    [pendingVerifyPayments],
  );

  const nextBillNo = useCallback(() => {
    const num = 4109 + state.invoices.length;
    return `INV-2026-${num}`;
  }, [state.invoices.length]);

  // ── POS Cart Handlers ──────────────────────────────────────────────────
  const addCartItem = useCallback((product: InventoryProduct) => {
    setCart((prev) => {
      const existing = prev.find((it) => it.productUid === product.uid);
      if (existing) {
        return prev.map((it) =>
          it.productUid === product.uid
            ? {
                ...it,
                qty: it.qty + 1,
                lineTotalPaise: (it.qty + 1) * it.unitPricePaise,
              }
            : it,
        );
      }
      return [
        ...prev,
        {
          productUid: product.uid,
          sku: product.sku,
          name: product.name,
          unitCode: product.unitCode,
          qty: 1,
          unitPricePaise: product.sellingPricePaise,
          gstPct: product.gstPct,
          lineTotalPaise: product.sellingPricePaise,
        },
      ];
    });
  }, []);

  const updateCartQty = useCallback((productUid: string, nextQty: number) => {
    if (nextQty <= 0) {
      setCart((prev) => prev.filter((it) => it.productUid !== productUid));
      return;
    }
    setCart((prev) =>
      prev.map((it) =>
        it.productUid === productUid
          ? { ...it, qty: nextQty, lineTotalPaise: nextQty * it.unitPricePaise }
          : it,
      ),
    );
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
    setSelectedCustomerUid(null);
    setDiscountMode('FLAT');
    setDiscountValue(0);
    setPaymentMethod('CASH');
    setCashTenderedRupees('');
    setUtrRef('');
    setBillNote('');
  }, []);

  // ── Post Bill (Cash / UPI / Card / Credit) + Sync Inventory ────────────
  const postCurrentBill = useCallback(
    (overrideMethod?: PaymentMethod) => {
      if (cart.length === 0) {
        pushToast('Add at least one product to the POS cart before posting.', 'warning');
        return null;
      }
      const method = overrideMethod || paymentMethod;
      const customer = selectedCustomerUid
        ? customers.find((c) => c.partyUid === selectedCustomerUid) || null
        : null;

      if (method === 'CREDIT' && !customer) {
        pushToast('Credit bills require selecting an existing customer profile.', 'warning');
        return null;
      }

      const billNo = nextBillNo();
      const invUid = `inv-${Date.now()}`;
      const { subtotalPaise, discountPaise, taxPaise, grandTotalPaise } = cartTotals;

      const tenderedPaise =
        method === 'CASH'
          ? Math.max(
              grandTotalPaise,
              Math.round((Number(cashTenderedRupees) || grandTotalPaise / 100) * 100),
            )
          : undefined;
      const changeReturnedPaise =
        method === 'CASH' && tenderedPaise !== undefined
          ? Math.max(0, tenderedPaise - grandTotalPaise)
          : undefined;

      // UPI & Card without verified UTR enter PENDING_VERIFY (exact Kallah POS workflow)
      const isPendingNonCash = (method === 'UPI' || method === 'CARD') && !utrRef.trim();
      const isCredit = method === 'CREDIT';

      const paidPaise = isCredit || isPendingNonCash ? 0 : grandTotalPaise;
      const balancePaise = Math.max(0, grandTotalPaise - paidPaise);
      const status: SalesInvoice['status'] = isCredit
        ? 'UNPAID'
        : isPendingNonCash
          ? 'PENDING_VERIFY'
          : 'PAID';

      const invoice: SalesInvoice = {
        uid: invUid,
        billNo,
        customerUid: customer ? customer.partyUid : null,
        customerName: customer ? customer.name : 'Walk-in Counter',
        customerPhone: customer ? customer.phone : '',
        customerGstin: customer?.taxNumber || undefined,
        items: cart.map((it) => ({ ...it })), // Preserved immutable invoice snapshot
        subtotalPaise,
        discountPaise,
        taxPaise,
        grandTotalPaise,
        paidPaise,
        balancePaise,
        paymentMethod: method,
        status,
        cashTenderedPaise: tenderedPaise,
        changeReturnedPaise,
        utrReference: utrRef.trim() || (method === 'UPI' ? `UPI-${Date.now().toString().slice(-6)}` : undefined),
        note: billNote.trim() || undefined,
        sourceKind: 'POS',
        createdAtMs: Date.now(),
        actorName,
      };

      // Decrement Inventory via idempotent SALE_POST ledger entry
      cart.forEach((line) => {
        onPostStockMovement({
          idempotencyKey: `sale-${billNo}-${line.productUid}`,
          documentNo: billNo,
          sourceModule: 'Sales & Billing',
          kind: 'SALE_POST',
          productUid: line.productUid,
          qtyDelta: -line.qty,
          note: `POS ${method} sale to ${invoice.customerName}`,
        });
      });

      const newPayments: SalesPaymentRecord[] = [];
      if (!isCredit) {
        newPayments.push({
          uid: `pay-${Date.now()}`,
          receiptNo: `RCP-2026-${882 + state.payments.length}`,
          invoiceUid: invUid,
          billNo,
          customerName: invoice.customerName,
          method,
          amountPaise: grandTotalPaise,
          reference:
            utrRef.trim() ||
            (method === 'CASH' ? 'TILL-01-CASH' : `${method}-PENDING-${Date.now().toString().slice(-5)}`),
          state: isPendingNonCash ? 'PENDING_VERIFY' : 'VERIFIED',
          receivedAtMs: Date.now(),
          verifiedBy: isPendingNonCash ? undefined : actorName,
          verifiedAtMs: isPendingNonCash ? undefined : Date.now(),
          note: isPendingNonCash
            ? 'Recorded without verified UTR — awaiting payment reconciliation'
            : undefined,
        });
      }

      setState((prev) => ({
        ...prev,
        invoices: [invoice, ...prev.invoices],
        payments: [...newPayments, ...prev.payments],
      }));

      clearCart();
      pushToast(
        isCredit
          ? `Credit bill ${billNo} posted (${formatRupeesFromPaise(grandTotalPaise)}) & stock updated.`
          : isPendingNonCash
            ? `${billNo} posted as Pending ${method} Verification (${formatRupeesFromPaise(grandTotalPaise)}).`
            : `Bill ${billNo} settled via ${method} (${formatRupeesFromPaise(grandTotalPaise)}) & stock decremented.`,
      );
      return invoice;
    },
    [
      actorName,
      billNote,
      cart,
      cartTotals,
      cashTenderedRupees,
      clearCart,
      customers,
      nextBillNo,
      onPostStockMovement,
      paymentMethod,
      pushToast,
      selectedCustomerUid,
      state.payments.length,
      utrRef,
    ],
  );

  // ── Hold & Resume Draft Bills ──────────────────────────────────────────
  const holdCurrentBill = useCallback(
    (label?: string) => {
      if (cart.length === 0) {
        pushToast('Cart is empty — nothing to hold.', 'warning');
        return;
      }
      const customer = selectedCustomerUid
        ? customers.find((c) => c.partyUid === selectedCustomerUid) || null
        : null;
      const holdCode = `HLD-${String(43 + state.heldBills.length).padStart(3, '0')}`;
      const held: HeldBill = {
        uid: `hold-${Date.now()}`,
        holdCode,
        label: label?.trim() || `Counter Hold · ${customer ? customer.name : 'Walk-in'}`,
        customerUid: customer ? customer.partyUid : null,
        customerName: customer ? customer.name : 'Walk-in Counter',
        items: cart.map((i) => ({ ...i })),
        discountMode,
        discountValue,
        note: billNote.trim() || 'Parked from POS billing screen',
        heldAtMs: Date.now(),
        actorName,
      };
      setState((prev) => ({ ...prev, heldBills: [held, ...prev.heldBills] }));
      clearCart();
      pushToast(`Bill parked as ${holdCode}. Resume anytime from POS or Held Bills.`, 'info');
    },
    [
      actorName,
      billNote,
      cart,
      clearCart,
      customers,
      discountMode,
      discountValue,
      pushToast,
      selectedCustomerUid,
      state.heldBills.length,
    ],
  );

  const resumeHeldBill = useCallback(
    (holdUid: string) => {
      const target = state.heldBills.find((h) => h.uid === holdUid);
      if (!target) return;
      setCart(target.items.map((i) => ({ ...i })));
      setSelectedCustomerUid(target.customerUid);
      setDiscountMode(target.discountMode);
      setDiscountValue(target.discountValue);
      setBillNote(target.note);
      setState((prev) => ({
        ...prev,
        heldBills: prev.heldBills.filter((h) => h.uid !== holdUid),
      }));
      setActiveTab('billing');
      pushToast(`Resumed held bill ${target.holdCode} into POS Counter.`);
    },
    [pushToast, state.heldBills],
  );

  const voidHeldBill = useCallback(
    (holdUid: string) => {
      const target = state.heldBills.find((h) => h.uid === holdUid);
      if (!target) return;
      setState((prev) => ({
        ...prev,
        heldBills: prev.heldBills.filter((h) => h.uid !== holdUid),
      }));
      pushToast(`Voided held draft ${target.holdCode}.`, 'info');
    },
    [pushToast, state.heldBills],
  );

  const importHeldBillFromOrders = useCallback(
    (payload: {
      orderNo: string;
      label: string;
      customerUid: string | null;
      customerName: string;
      items: SaleLineItem[];
      note: string;
    }): string => {
      const holdCode = `HLD-${String(43 + state.heldBills.length + Math.floor(Math.random() * 4)).padStart(3, '0')}`;
      const held: HeldBill = {
        uid: `hold-ord-${Date.now()}`,
        holdCode,
        label: payload.label,
        customerUid: payload.customerUid,
        customerName: payload.customerName,
        items: payload.items.map((i) => ({ ...i })),
        discountMode: 'FLAT',
        discountValue: 0,
        note: payload.note || `Handoff from ${payload.orderNo}`,
        heldAtMs: Date.now(),
        actorName,
      };
      setState((prev) => ({ ...prev, heldBills: [held, ...prev.heldBills] }));
      return holdCode;
    },
    [actorName, state.heldBills.length],
  );

  // ── Quotations & Proforma ──────────────────────────────────────────────
  const createQuotation = useCallback(
    (payload: {
      docType: 'QUOTATION' | 'PROFORMA';
      customerUid: string | null;
      productUid: string;
      qty: number;
      discountRupees: number;
      validDays: number;
      note: string;
    }) => {
      const product = products.find((p) => p.uid === payload.productUid);
      if (!product) return;
      const customer = payload.customerUid
        ? customers.find((c) => c.partyUid === payload.customerUid) || null
        : null;
      const line: SaleLineItem = {
        productUid: product.uid,
        sku: product.sku,
        name: product.name,
        unitCode: product.unitCode,
        qty: Math.max(1, payload.qty),
        unitPricePaise: product.sellingPricePaise,
        gstPct: product.gstPct,
        lineTotalPaise: Math.max(1, payload.qty) * product.sellingPricePaise,
      };
      const totals = calculateBillTotals([line], 'FLAT', payload.discountRupees);
      const prefix = payload.docType === 'PROFORMA' ? 'PF' : 'QT';
      const quoteNo = `${prefix}-2026-${95 + state.quotations.length}`;
      const created: SalesQuotation = {
        uid: `qt-${Date.now()}`,
        quoteNo,
        docType: payload.docType,
        customerUid: customer ? customer.partyUid : null,
        customerName: customer ? customer.name : 'Walk-in Inquiry',
        customerPhone: customer ? customer.phone : '',
        items: [line],
        ...totals,
        validUntilMs: Date.now() + payload.validDays * 86_400_000,
        status: 'DRAFT',
        note: payload.note.trim(),
        createdAtMs: Date.now(),
        actorName,
      };
      setState((prev) => ({ ...prev, quotations: [created, ...prev.quotations] }));
      pushToast(`${payload.docType} ${quoteNo} created (${formatRupeesFromPaise(totals.grandTotalPaise)}).`);
    },
    [actorName, customers, products, pushToast, state.quotations.length],
  );

  const updateQuotationState = useCallback(
    (quoteUid: string, nextStatus: QuotationStatus) => {
      setState((prev) => ({
        ...prev,
        quotations: prev.quotations.map((q) =>
          q.uid === quoteUid ? { ...q, status: nextStatus } : q,
        ),
      }));
      pushToast(`Quotation status updated to ${nextStatus}.`, 'info');
    },
    [pushToast],
  );

  const convertQuotationToInvoice = useCallback(
    (quoteUid: string, method: PaymentMethod = 'CREDIT') => {
      const quote = state.quotations.find((q) => q.uid === quoteUid);
      if (!quote || quote.status === 'CONVERTED') return;

      const billNo = nextBillNo();
      const invUid = `inv-${Date.now()}`;
      const isCredit = method === 'CREDIT';
      const invoice: SalesInvoice = {
        uid: invUid,
        billNo,
        customerUid: quote.customerUid,
        customerName: quote.customerName,
        customerPhone: quote.customerPhone,
        items: quote.items.map((i) => ({ ...i })),
        subtotalPaise: quote.subtotalPaise,
        discountPaise: quote.discountPaise,
        taxPaise: quote.taxPaise,
        grandTotalPaise: quote.grandTotalPaise,
        paidPaise: isCredit ? 0 : quote.grandTotalPaise,
        balancePaise: isCredit ? quote.grandTotalPaise : 0,
        paymentMethod: method,
        status: isCredit ? 'UNPAID' : 'PAID',
        note: `Converted from ${quote.quoteNo}. ${quote.note}`,
        sourceKind: 'QUOTATION',
        sourceRef: quote.quoteNo,
        createdAtMs: Date.now(),
        actorName,
      };

      quote.items.forEach((line) => {
        onPostStockMovement({
          idempotencyKey: `quote-${billNo}-${line.productUid}`,
          documentNo: billNo,
          sourceModule: 'Sales & Billing',
          kind: 'SALE_POST',
          productUid: line.productUid,
          qtyDelta: -line.qty,
          note: `Converted ${quote.quoteNo} to ${billNo}`,
        });
      });

      setState((prev) => ({
        ...prev,
        invoices: [invoice, ...prev.invoices],
        quotations: prev.quotations.map((q) =>
          q.uid === quoteUid ? { ...q, status: 'CONVERTED', convertedInvoiceNo: billNo } : q,
        ),
        payments: isCredit
          ? prev.payments
          : [
              {
                uid: `pay-${Date.now()}`,
                receiptNo: `RCP-2026-${882 + prev.payments.length}`,
                invoiceUid: invUid,
                billNo,
                customerName: quote.customerName,
                method,
                amountPaise: quote.grandTotalPaise,
                reference: `QT-CONV-${quote.quoteNo}`,
                state: 'VERIFIED',
                receivedAtMs: Date.now(),
                verifiedBy: actorName,
                verifiedAtMs: Date.now(),
              },
              ...prev.payments,
            ],
      }));
      pushToast(`Converted ${quote.quoteNo} into Invoice ${billNo} & updated stock.`);
    },
    [actorName, nextBillNo, onPostStockMovement, pushToast, state.quotations],
  );

  // ── Recurring Schedules ────────────────────────────────────────────────
  const createRecurringSchedule = useCallback(
    (payload: {
      title: string;
      customerUid: string;
      productUid: string;
      qty: number;
      frequency: RecurringFrequency;
      paymentMethod: PaymentMethod;
      note: string;
    }) => {
      const customer = customers.find((c) => c.partyUid === payload.customerUid);
      const product = products.find((p) => p.uid === payload.productUid);
      if (!customer || !product) return;
      const line: SaleLineItem = {
        productUid: product.uid,
        sku: product.sku,
        name: product.name,
        unitCode: product.unitCode,
        qty: Math.max(1, payload.qty),
        unitPricePaise: product.sellingPricePaise,
        gstPct: product.gstPct,
        lineTotalPaise: Math.max(1, payload.qty) * product.sellingPricePaise,
      };
      const totals = calculateBillTotals([line], 'FLAT', 0);
      const scheduleCode = `REC-${String(state.recurringSchedules.length + 1).padStart(3, '0')}`;
      const nextDays = payload.frequency === 'DAILY' ? 1 : payload.frequency === 'WEEKLY' ? 7 : 30;
      const created: RecurringSchedule = {
        uid: `rec-${Date.now()}`,
        scheduleCode,
        title: payload.title.trim(),
        customerUid: customer.partyUid,
        customerName: customer.name,
        frequency: payload.frequency,
        nextRunMs: Date.now() + nextDays * 86_400_000,
        items: [line],
        totalPaise: totals.grandTotalPaise,
        paymentMethod: payload.paymentMethod,
        isActive: true,
        runsCompleted: 0,
        note: payload.note.trim(),
      };
      setState((prev) => ({
        ...prev,
        recurringSchedules: [created, ...prev.recurringSchedules],
      }));
      pushToast(`Recurring billing schedule ${scheduleCode} created.`);
    },
    [customers, products, pushToast, state.recurringSchedules.length],
  );

  const toggleRecurringSchedule = useCallback(
    (uid: string) => {
      setState((prev) => ({
        ...prev,
        recurringSchedules: prev.recurringSchedules.map((r) =>
          r.uid === uid ? { ...r, isActive: !r.isActive } : r,
        ),
      }));
      pushToast('Recurring schedule status toggled.', 'info');
    },
    [pushToast],
  );

  const runRecurringNow = useCallback(
    (uid: string) => {
      const rec = state.recurringSchedules.find((r) => r.uid === uid);
      if (!rec) return;
      const customer = customers.find((c) => c.partyUid === rec.customerUid);
      const totals = calculateBillTotals(rec.items, 'FLAT', 0);
      const billNo = nextBillNo();
      const invUid = `inv-${Date.now()}`;
      const isCredit = rec.paymentMethod === 'CREDIT';
      const invoice: SalesInvoice = {
        uid: invUid,
        billNo,
        customerUid: rec.customerUid,
        customerName: rec.customerName,
        customerPhone: customer?.phone || '',
        customerGstin: customer?.taxNumber || undefined,
        items: rec.items.map((i) => ({ ...i })),
        ...totals,
        paidPaise: isCredit ? 0 : totals.grandTotalPaise,
        balancePaise: isCredit ? totals.grandTotalPaise : 0,
        paymentMethod: rec.paymentMethod,
        status: isCredit ? 'UNPAID' : 'PAID',
        note: `Generated from recurring schedule ${rec.scheduleCode}`,
        sourceKind: 'RECURRING',
        sourceRef: rec.scheduleCode,
        createdAtMs: Date.now(),
        actorName,
      };
      rec.items.forEach((line) => {
        onPostStockMovement({
          idempotencyKey: `rec-${billNo}-${line.productUid}`,
          documentNo: billNo,
          sourceModule: 'Sales & Billing',
          kind: 'SALE_POST',
          productUid: line.productUid,
          qtyDelta: -line.qty,
          note: `Recurring run ${rec.scheduleCode}`,
        });
      });
      setState((prev) => ({
        ...prev,
        invoices: [invoice, ...prev.invoices],
        recurringSchedules: prev.recurringSchedules.map((r) =>
          r.uid === uid
            ? { ...r, runsCompleted: r.runsCompleted + 1, lastRunMs: Date.now() }
            : r,
        ),
      }));
      pushToast(`Generated invoice ${billNo} from ${rec.scheduleCode}.`);
    },
    [actorName, customers, nextBillNo, onPostStockMovement, pushToast, state.recurringSchedules],
  );

  // ── Payments & Verification (Cash Collection + Verify / Cancel Non-Cash) ─
  const collectPayment = useCallback(
    (invoiceUid: string, method: PaymentMethod, amountRupees: number, reference: string) => {
      const inv = state.invoices.find((i) => i.uid === invoiceUid);
      if (!inv) return;
      const amountPaise = Math.min(inv.balancePaise, Math.round(amountRupees * 100));
      if (amountPaise <= 0) {
        pushToast('Enter a valid collection amount greater than ₹0.', 'warning');
        return;
      }

      const isPendingNonCash = (method === 'UPI' || method === 'CARD') && !reference.trim();
      const payment: SalesPaymentRecord = {
        uid: `pay-${Date.now()}`,
        receiptNo: `RCP-2026-${882 + state.payments.length}`,
        invoiceUid: inv.uid,
        billNo: inv.billNo,
        customerName: inv.customerName,
        method,
        amountPaise,
        reference: reference.trim() || (method === 'CASH' ? 'TILL-01-CASH' : `${method}-UNVERIFIED`),
        state: isPendingNonCash ? 'PENDING_VERIFY' : 'VERIFIED',
        receivedAtMs: Date.now(),
        verifiedBy: isPendingNonCash ? undefined : actorName,
        verifiedAtMs: isPendingNonCash ? undefined : Date.now(),
      };

      setState((prev) => ({
        ...prev,
        payments: [payment, ...prev.payments],
        invoices: prev.invoices.map((item) => {
          if (item.uid !== invoiceUid) return item;
          if (isPendingNonCash) {
            return { ...item, status: 'PENDING_VERIFY' };
          }
          const nextPaid = item.paidPaise + amountPaise;
          const nextBal = Math.max(0, item.grandTotalPaise - nextPaid);
          return {
            ...item,
            paidPaise: nextPaid,
            balancePaise: nextBal,
            status: nextBal === 0 ? 'PAID' : 'PARTIAL',
          };
        }),
      }));

      pushToast(
        isPendingNonCash
          ? `Recorded pending ${method} receipt for ${inv.billNo} — verify UTR to settle.`
          : `Collected ${formatRupeesFromPaise(amountPaise)} (${method}) against ${inv.billNo}.`,
      );
    },
    [actorName, pushToast, state.invoices, state.payments.length],
  );

  const confirmPendingPayment = useCallback(
    (paymentUid: string, verifiedRef: string) => {
      const target = state.payments.find((p) => p.uid === paymentUid);
      if (!target || target.state !== 'PENDING_VERIFY') return;

      setState((prev) => ({
        ...prev,
        payments: prev.payments.map((p) =>
          p.uid === paymentUid
            ? {
                ...p,
                state: 'VERIFIED',
                reference: verifiedRef.trim() || p.reference,
                verifiedBy: actorName,
                verifiedAtMs: Date.now(),
              }
            : p,
        ),
        invoices: prev.invoices.map((inv) => {
          if (inv.uid !== target.invoiceUid) return inv;
          const nextPaid = Math.min(inv.grandTotalPaise, inv.paidPaise + target.amountPaise);
          const nextBal = Math.max(0, inv.grandTotalPaise - nextPaid);
          return {
            ...inv,
            paidPaise: nextPaid,
            balancePaise: nextBal,
            status: nextBal === 0 ? 'PAID' : 'PARTIAL',
            utrReference: verifiedRef.trim() || inv.utrReference,
          };
        }),
      }));
      pushToast(`Verified ${target.method} payment ${target.receiptNo} for ${target.billNo}.`);
    },
    [actorName, pushToast, state.payments],
  );

  const cancelPendingPayment = useCallback(
    (paymentUid: string, reason: string) => {
      const target = state.payments.find((p) => p.uid === paymentUid);
      if (!target || target.state !== 'PENDING_VERIFY') return;
      setState((prev) => ({
        ...prev,
        payments: prev.payments.map((p) =>
          p.uid === paymentUid
            ? {
                ...p,
                state: 'CANCELLED',
                note: reason.trim() || 'Rejected — UTR not received in bank statement',
                verifiedBy: actorName,
                verifiedAtMs: Date.now(),
              }
            : p,
        ),
        invoices: prev.invoices.map((inv) =>
          inv.uid === target.invoiceUid
            ? {
                ...inv,
                status: inv.paidPaise > 0 ? 'PARTIAL' : 'UNPAID',
              }
            : inv,
        ),
      }));
      pushToast(`Cancelled unverified payment ${target.receiptNo}; invoice reverted to unpaid.`, 'warning');
    },
    [actorName, pushToast, state.payments],
  );

  // ── Invoice Sharing & Return Handoff ───────────────────────────────────
  const formatInvoiceText = useCallback((inv: SalesInvoice) => {
    const lines = inv.items
      .map(
        (it) =>
          `- ${it.name} x${it.qty} = ${formatRupeesFromPaise(it.lineTotalPaise)}`,
      )
      .join('\n');
    return [
      `PONMALAR BAKERY & FOODS · Anna Nagar East`,
      `Invoice: ${inv.billNo} (${inv.status})`,
      `Customer: ${inv.customerName}`,
      `----------------------------`,
      lines,
      `----------------------------`,
      `Subtotal: ${formatRupeesFromPaise(inv.subtotalPaise)}`,
      inv.discountPaise > 0
        ? `Discount: -${formatRupeesFromPaise(inv.discountPaise)}`
        : null,
      `GST: ${formatRupeesFromPaise(inv.taxPaise)}`,
      `GRAND TOTAL: ${formatRupeesFromPaise(inv.grandTotalPaise)}`,
      `Paid (${inv.paymentMethod}): ${formatRupeesFromPaise(inv.paidPaise)} · Balance: ${formatRupeesFromPaise(inv.balancePaise)}`,
      `Thank you for visiting Ponmalar Bakery!`,
    ]
      .filter(Boolean)
      .join('\n');
  }, []);

  const shareTextInvoice = useCallback(
    (inv: SalesInvoice) => {
      const text = formatInvoiceText(inv);
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(text).catch(() => {});
      }
      pushToast(`Formatted receipt text for ${inv.billNo} copied to clipboard.`);
    },
    [formatInvoiceText, pushToast],
  );

  const flagInvoiceForReturn = useCallback(
    (invoiceUid: string, reason: string) => {
      setState((prev) => ({
        ...prev,
        invoices: prev.invoices.map((inv) =>
          inv.uid === invoiceUid
            ? {
                ...inv,
                returnFlagged: true,
                returnNote: reason.trim() || 'Queued for Returns & Refunds desk',
              }
            : inv,
        ),
      }));
      pushToast('Invoice flagged & handed off to Returns & Refunds queue.', 'info');
    },
    [pushToast],
  );

  // ── Bulk History Import & Reconciliation ───────────────────────────────
  const stageCustomLegacyRows = useCallback(
    (rows: Omit<ImportedLegacyBill, 'uid' | 'imported' | 'reconciled'>[]) => {
      const mapped: ImportedLegacyBill[] = rows.map((r, idx) => ({
        ...r,
        uid: `imp-csv-${Date.now()}-${idx}`,
        imported: false,
        reconciled: false,
      }));
      setState((prev) => ({
        ...prev,
        legacyImportBills: [...mapped, ...prev.legacyImportBills],
      }));
      pushToast(`Staged ${mapped.length} legacy bill rows for local history import.`, 'info');
    },
    [pushToast],
  );

  const confirmLocalHistoryImport = useCallback(() => {
    const pendingRows = state.legacyImportBills.filter((r) => !r.imported);
    if (pendingRows.length === 0) {
      pushToast('All staged legacy bills have already been imported.', 'info');
      return;
    }

    const newInvoices: SalesInvoice[] = pendingRows.map((row, idx) => {
      const invUid = `inv-imp-${Date.now()}-${idx}`;
      const bal = Math.max(0, row.grandTotalPaise - row.paidPaise);
      return {
        uid: invUid,
        billNo: row.legacyBillNo,
        customerUid: null,
        customerName: row.customerName,
        customerPhone: row.customerPhone,
        items: [
          {
            productUid: 'legacy-item',
            sku: 'LEGACY-IMP',
            name: row.itemSummary,
            unitCode: 'PCS',
            qty: 1,
            unitPricePaise: row.grandTotalPaise,
            gstPct: 0,
            lineTotalPaise: row.grandTotalPaise,
          },
        ],
        subtotalPaise: row.grandTotalPaise,
        discountPaise: 0,
        taxPaise: 0,
        grandTotalPaise: row.grandTotalPaise,
        paidPaise: row.paidPaise,
        balancePaise: bal,
        paymentMethod: row.paymentMethod,
        status: bal === 0 ? 'PAID' : row.paidPaise > 0 ? 'PARTIAL' : 'UNPAID',
        note: `Imported from legacy POS history (${row.billDateLabel})`,
        sourceKind: 'IMPORTED',
        sourceRef: row.legacyBillNo,
        createdAtMs: Date.now() - (idx + 3) * 86_400_000,
        actorName,
      };
    });

    const uidMap = new Map<string, string>();
    pendingRows.forEach((row, idx) => uidMap.set(row.uid, newInvoices[idx].uid));

    setState((prev) => ({
      ...prev,
      invoices: [...prev.invoices, ...newInvoices],
      legacyImportBills: prev.legacyImportBills.map((row) =>
        uidMap.has(row.uid)
          ? {
              ...row,
              imported: true,
              reconciled: row.paidPaise >= row.grandTotalPaise,
              importedInvoiceUid: uidMap.get(row.uid),
            }
          : row,
      ),
    }));
    pushToast(`Imported ${newInvoices.length} legacy bills into Bill History.`);
  }, [actorName, pushToast, state.legacyImportBills]);

  const reconcileImportedPayments = useCallback(() => {
    const unreconciled = state.legacyImportBills.filter((r) => r.imported && !r.reconciled);
    if (unreconciled.length === 0) {
      pushToast('No unreconciled imported payments remaining.', 'info');
      return;
    }

    const newPayments: SalesPaymentRecord[] = unreconciled.map((row, idx) => {
      const remaining = Math.max(0, row.grandTotalPaise - row.paidPaise);
      return {
        uid: `pay-rec-${Date.now()}-${idx}`,
        receiptNo: `RCP-IMP-${900 + idx}`,
        invoiceUid: row.importedInvoiceUid || row.uid,
        billNo: row.legacyBillNo,
        customerName: row.customerName,
        method: row.paymentMethod === 'CREDIT' ? 'CASH' : row.paymentMethod,
        amountPaise: remaining,
        reference: `RECON-${row.legacyBillNo}`,
        state: 'VERIFIED',
        receivedAtMs: Date.now(),
        verifiedBy: actorName,
        verifiedAtMs: Date.now(),
        note: 'Bulk reconciled imported legacy bill balance',
      };
    });

    const reconciledInvUids = new Set(unreconciled.map((r) => r.importedInvoiceUid));

    setState((prev) => ({
      ...prev,
      payments: [...newPayments, ...prev.payments],
      invoices: prev.invoices.map((inv) =>
        reconciledInvUids.has(inv.uid)
          ? { ...inv, paidPaise: inv.grandTotalPaise, balancePaise: 0, status: 'PAID' }
          : inv,
      ),
      legacyImportBills: prev.legacyImportBills.map((r) =>
        r.imported ? { ...r, paidPaise: r.grandTotalPaise, reconciled: true } : r,
      ),
    }));
    pushToast(`Reconciled ${unreconciled.length} imported legacy bill payments.`);
  }, [actorName, pushToast, state.legacyImportBills]);

  const resetSalesDemo = useCallback(() => {
    try {
      localStorage.removeItem(SALES_STORAGE_KEY);
    } catch {
      // ignore
    }
    setState({
      invoices: INITIAL_INVOICES,
      heldBills: INITIAL_HELD_BILLS,
      quotations: INITIAL_QUOTATIONS,
      recurringSchedules: INITIAL_RECURRING_SCHEDULES,
      payments: INITIAL_PAYMENTS,
      legacyImportBills: INITIAL_LEGACY_IMPORT_BILLS,
    });
    clearCart();
  }, [clearCart]);

  return {
    state,
    activeTab,
    setActiveTab,
    quotesSection,
    setQuotesSection,
    historySection,
    setHistorySection,
    // POS register state
    pos: {
      cart,
      cartTotals,
      selectedCustomerUid,
      setSelectedCustomerUid,
      discountMode,
      setDiscountMode,
      discountValue,
      setDiscountValue,
      paymentMethod,
      setPaymentMethod,
      cashTenderedRupees,
      setCashTenderedRupees,
      utrRef,
      setUtrRef,
      billNote,
      setBillNote,
      billingFullscreen,
      setBillingFullscreen,
    },
    metrics: {
      todayInvoices,
      todayPostedSalesPaise,
      todayPostedBillCount: todayInvoices.length,
      unpaidBalancePaise,
      pendingVerifyPayments,
      pendingVerifyTotalPaise,
      heldCount: state.heldBills.length,
      openQuotesCount: state.quotations.filter(
        (q) => q.status === 'DRAFT' || q.status === 'SENT' || q.status === 'ACCEPTED',
      ).length,
      activeRecurringCount: state.recurringSchedules.filter((r) => r.isActive).length,
    },
    handlers: {
      addCartItem,
      updateCartQty,
      clearCart,
      postCurrentBill,
      holdCurrentBill,
      resumeHeldBill,
      voidHeldBill,
      importHeldBillFromOrders,
      createQuotation,
      updateQuotationState,
      convertQuotationToInvoice,
      createRecurringSchedule,
      toggleRecurringSchedule,
      runRecurringNow,
      collectPayment,
      confirmPendingPayment,
      cancelPendingPayment,
      formatInvoiceText,
      shareTextInvoice,
      flagInvoiceForReturn,
      stageCustomLegacyRows,
      confirmLocalHistoryImport,
      reconcileImportedPayments,
      resetSalesDemo,
    },
  };
}
