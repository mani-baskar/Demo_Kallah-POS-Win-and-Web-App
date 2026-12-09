import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  ArrowRight,
  Check,
  CheckCircle2,
  Download,
  IndianRupee,
  PackageCheck,
  Plus,
  Printer,
  RotateCcw,
  Search,
  ShieldAlert,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import { ActorRole, CustomerProfile } from '../../types/customers';
import { InventoryProduct } from '../../types/inventory';
import { SalesInvoice } from '../../types/sales';
import { SupplierProfile } from '../../types/suppliers';
import { RefundMethod, ReturnCase } from '../../types/returns';
import { useReturnsModule } from '../../hooks/useReturnsModule';
import {
  exportCsv,
  formatDateTime,
  formatRupeesFromPaise,
} from '../../utils/formatters';

interface ReturnsModuleHostProps {
  returns: ReturnType<typeof useReturnsModule>;
  invoices: SalesInvoice[];
  customers: CustomerProfile[];
  products: InventoryProduct[];
  suppliers: SupplierProfile[];
  role: ActorRole;
  onOpenReports: () => void;
}

export function ReturnsModuleHost({
  returns,
  invoices,
  customers,
  products,
  suppliers,
  role,
  onOpenReports,
}: ReturnsModuleHostProps) {
  const {
    state,
    activeTab,
    setActiveTab,
    returnsSection,
    setReturnsSection,
    exchangesSection,
    setExchangesSection,
    approvalsSection,
    setApprovalsSection,
    prefillBillNo,
    setPrefillBillNo,
    metrics,
    handlers,
  } = returns;

  const activeProducts = products.filter((p) => p.isActive);
  const activeCustomers = customers.filter((c) => !c.mergedIntoUid);
  const activeSuppliers = suppliers.filter((s) => s.isActive);

  // Return Intake Form State
  const [noReceiptMode, setNoReceiptMode] = useState(false);
  const [selectedInvoiceUid, setSelectedInvoiceUid] = useState(invoices[0]?.uid || '');
  const [selectedProductUid, setSelectedProductUid] = useState('');
  const [returnQty, setReturnQty] = useState('1');
  const [returnReason, setReturnReason] = useState('Wrong item packed / customer changed mind');
  const [conditionNote, setConditionNote] = useState('Sealed original packaging');

  // Sync prefillBillNo from Sales or Orders handoff
  useEffect(() => {
    if (prefillBillNo) {
      const found = invoices.find((i) => i.billNo === prefillBillNo);
      if (found) {
        setNoReceiptMode(false);
        setSelectedInvoiceUid(found.uid);
        setSelectedProductUid(found.items[0]?.productUid || '');
      }
      setPrefillBillNo('');
    }
  }, [invoices, prefillBillNo, setPrefillBillNo]);

  const currentInvoice = useMemo(
    () => invoices.find((i) => i.uid === selectedInvoiceUid) || invoices[0] || null,
    [invoices, selectedInvoiceUid],
  );

  const effectiveProductUid = noReceiptMode
    ? selectedProductUid || activeProducts[0]?.uid || ''
    : currentInvoice?.items.some((it) => it.productUid === selectedProductUid)
      ? selectedProductUid
      : currentInvoice?.items[0]?.productUid || '';

  const previewReturnValuePaise = useMemo(() => {
    const qty = Math.max(1, Number(returnQty) || 1);
    if (!noReceiptMode && currentInvoice) {
      const line = currentInvoice.items.find((i) => i.productUid === effectiveProductUid);
      if (line) {
        const clamped = Math.min(qty, line.qty);
        const ratio =
          currentInvoice.subtotalPaise > 0
            ? (currentInvoice.subtotalPaise - currentInvoice.discountPaise) /
              currentInvoice.subtotalPaise
            : 1;
        return Math.round(clamped * line.unitPricePaise * ratio * (1 + line.gstPct / 100));
      }
    }
    const prod = products.find((p) => p.uid === effectiveProductUid);
    if (!prod) return 0;
    return Math.round(qty * prod.sellingPricePaise * (1 + prod.gstPct / 100));
  }, [currentInvoice, effectiveProductUid, noReceiptMode, products, returnQty]);

  // Refund Modal
  const [refundCase, setRefundCase] = useState<ReturnCase | null>(null);
  const [refundMethod, setRefundMethod] = useState<RefundMethod>('CASH');
  const [refundAmountRupees, setRefundAmountRupees] = useState('');
  const [refundRef, setRefundRef] = useState('');

  // Exchange Form State
  const [excBillNo, setExcBillNo] = useState(invoices[0]?.billNo || '');
  const [excCustomerName, setExcCustomerName] = useState(invoices[0]?.customerName || 'Walk-in');
  const [excRetProdUid, setExcRetProdUid] = useState(activeProducts[0]?.uid || '');
  const [excRetQty, setExcRetQty] = useState('1');
  const [excRepProdUid, setExcRepProdUid] = useState(activeProducts[1]?.uid || activeProducts[0]?.uid || '');
  const [excRepQty, setExcRepQty] = useState('1');
  const [excNote, setExcNote] = useState('');

  const exchangeDeltaPaise = useMemo(() => {
    const retP = products.find((p) => p.uid === excRetProdUid);
    const repP = products.find((p) => p.uid === excRepProdUid);
    if (!retP || !repP) return 0;
    const retV = Math.round((Number(excRetQty) || 1) * retP.sellingPricePaise * (1 + retP.gstPct / 100));
    const repV = Math.round((Number(excRepQty) || 1) * repP.sellingPricePaise * (1 + repP.gstPct / 100));
    return repV - retV;
  }, [excRepProdUid, excRepQty, excRetProdUid, excRetQty, products]);

  // Supplier Return Modal
  const [supRetModalOpen, setSupRetModalOpen] = useState(false);
  const [sretSupplierUid, setSretSupplierUid] = useState(activeSuppliers[0]?.partyUid || '');
  const [sretPoNo, setSretPoNo] = useState('PO-2026-508');
  const [sretProductUid, setSretProductUid] = useState(activeProducts[0]?.uid || '');
  const [sretQty, setSretQty] = useState('2');
  const [sretReason, setSretReason] = useState('Damaged box on arrival');
  const [creditNoteDrafts, setCreditNoteDrafts] = useState<Record<string, string>>({});

  // History Filters
  const [histSearch, setHistSearch] = useState('');
  const [histCustomerFilter, setHistCustomerFilter] = useState('ALL');
  const [printCase, setPrintCase] = useState<ReturnCase | null>(null);

  const filteredHistoryCases = useMemo(() => {
    const q = histSearch.trim().toLowerCase();
    return state.cases.filter((c) => {
      if (histCustomerFilter !== 'ALL' && c.customerUid !== histCustomerFilter) return false;
      if (!q) return true;
      return `${c.returnNo} ${c.billNo} ${c.creditNoteNo || ''} ${c.customerName} ${c.productName}`
        .toLowerCase()
        .includes(q);
    });
  }, [histCustomerFilter, histSearch, state.cases]);

  const handleSubmitReturn = (e: FormEvent) => {
    e.preventDefault();
    handlers.submitReturnRequest({
      invoiceUid: noReceiptMode ? null : currentInvoice?.uid || null,
      productUid: effectiveProductUid,
      returnedQty: Number(returnQty) || 1,
      reason: returnReason,
      conditionNote,
      isNoReceiptException: noReceiptMode,
    });
  };

  const handleOpenRefundModal = (c: ReturnCase) => {
    setRefundCase(c);
    setRefundMethod('CASH');
    setRefundAmountRupees(((c.returnValuePaise - c.refundedPaise) / 100).toFixed(0));
    setRefundRef('');
  };

  const handleSubmitRefund = (e: FormEvent) => {
    e.preventDefault();
    if (!refundCase) return;
    handlers.processRefund(
      refundCase.uid,
      refundMethod,
      Number(refundAmountRupees) || 0,
      refundRef,
    );
    setRefundCase(null);
  };

  const handleSubmitExchange = (e: FormEvent) => {
    e.preventDefault();
    handlers.postProductExchange({
      sourceBillNo: excBillNo,
      customerName: excCustomerName,
      returnedProductUid: excRetProdUid,
      returnedQty: Number(excRetQty) || 1,
      replacementProductUid: excRepProdUid,
      replacementQty: Number(excRepQty) || 1,
      settlementNote: excNote,
    });
    setExcNote('');
  };

  const handleSubmitSupplierReturn = (e: FormEvent) => {
    e.preventDefault();
    handlers.createSupplierReturnHandoff({
      supplierUid: sretSupplierUid || activeSuppliers[0]?.partyUid || '',
      poNo: sretPoNo,
      productUid: sretProductUid || activeProducts[0]?.uid || '',
      qty: Number(sretQty) || 1,
      defectReason: sretReason,
    });
    setSupRetModalOpen(false);
  };

  // ═════════════════════════════════════════════════════════════════════════
  // 1. OVERVIEW
  // ═════════════════════════════════════════════════════════════════════════
  const renderOverview = () => (
    <div className="p-6 max-w-[1440px] mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
            Returns, Refunds &amp; Exchanges Overview
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Invoice-linked reversals, credit notes, store credit, physical inspection restocking, and vendor defect returns
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setExchangesSection('exchanges');
              setActiveTab('exchanges_damaged');
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
          >
            <ArrowLeftRight className="w-3.5 h-3.5 text-blue-600" />
            Product Exchange
          </button>
          <button
            type="button"
            onClick={() => {
              setReturnsSection('intake');
              setActiveTab('returns_refunds');
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            New Sale Return
          </button>
        </div>
      </div>

      {/* 4 Canonical KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Today Return Cases</span>
            <RotateCcw className="w-4 h-4 text-blue-600" />
          </div>
          <div className="mt-2 font-display text-2xl font-bold tabular-nums">
            {metrics.todayReturnCount}
          </div>
          <p className="mt-1 text-[11px] text-slate-500">
            {metrics.exchangesCount} exchanges · {state.supplierReturns.length} vendor returns
          </p>
        </div>

        <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Approved Return Value</span>
            <IndianRupee className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-2 font-display text-2xl font-bold tabular-nums">
            {formatRupeesFromPaise(metrics.approvedReturnValuePaise)}
          </div>
          <p className="mt-1 text-[11px] text-slate-500">
            Credit notes issued separately from payouts
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setReturnsSection('refunds');
            setActiveTab('returns_refunds');
          }}
          className="text-left bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 hover:border-amber-400 rounded-xl p-4"
        >
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Outstanding Refunds</span>
            <AlertTriangle className="w-4 h-4 text-amber-600" />
          </div>
          <div className="mt-2 font-display text-2xl font-bold tabular-nums text-amber-700 dark:text-amber-400">
            {formatRupeesFromPaise(metrics.outstandingRefundPaise)}
          </div>
          <p className="mt-1 text-[11px] text-amber-700 dark:text-amber-400 font-medium">
            {metrics.outstandingRefundCount} unsettled · {metrics.pendingRefundConfirmCount} UPI confirm →
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            setApprovalsSection('approvals');
            setActiveTab('approvals_history');
          }}
          className="text-left bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 hover:border-rose-400 rounded-xl p-4"
        >
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Pending Approvals &amp; Stock QC</span>
            <ShieldAlert className="w-4 h-4 text-rose-600" />
          </div>
          <div className="mt-2 font-display text-2xl font-bold tabular-nums text-rose-700 dark:text-rose-400">
            {metrics.pendingApprovalsCount} Approvals
          </div>
          <p className="mt-1 text-[11px] text-slate-500">
            {metrics.pendingInspectionCount} returned items awaiting restock QC
          </p>
        </button>
      </div>

      {/* Active Cases Summary */}
      <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <h2 className="text-sm font-semibold">Recent Return Cases ({state.cases.length})</h2>
          <button
            type="button"
            onClick={() => {
              setApprovalsSection('history');
              setActiveTab('approvals_history');
            }}
            className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline inline-flex items-center gap-1"
          >
            Full Register <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                <th className="py-2.5 px-4">Return / CN</th>
                <th className="py-2.5 px-4">Source Bill &amp; Customer</th>
                <th className="py-2.5 px-4">Returned Item</th>
                <th className="py-2.5 px-4 text-right">Entitlement</th>
                <th className="py-2.5 px-4">Stock QC</th>
                <th className="py-2.5 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {state.cases.map((c) => (
                <tr key={c.uid} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                  <td className="py-2.5 px-4 font-mono font-semibold">
                    {c.returnNo}
                    {c.creditNoteNo && (
                      <div className="text-[10px] text-emerald-700 dark:text-emerald-400">
                        {c.creditNoteNo}
                      </div>
                    )}
                  </td>
                  <td className="py-2.5 px-4">
                    <div className="font-medium text-slate-900 dark:text-slate-100">{c.customerName}</div>
                    <div className="text-[11px] font-mono text-slate-400">{c.billNo}</div>
                  </td>
                  <td className="py-2.5 px-4">
                    {c.returnedQty}× {c.productName}
                  </td>
                  <td className="py-2.5 px-4 text-right font-semibold tabular-nums">
                    {formatRupeesFromPaise(c.returnValuePaise)}
                    {c.refundedPaise < c.returnValuePaise && c.status === 'POSTED' && (
                      <div className="text-[10px] text-amber-700">
                        Unrefunded: {formatRupeesFromPaise(c.returnValuePaise - c.refundedPaise)}
                      </div>
                    )}
                  </td>
                  <td className="py-2.5 px-4 text-[11px] font-medium text-slate-600 dark:text-slate-300">
                    {c.inspectionState.replace('_', ' ')}
                  </td>
                  <td className="py-2.5 px-4 font-semibold">
                    <span
                      className={
                        c.status === 'POSTED'
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : c.status === 'REJECTED'
                            ? 'text-rose-600'
                            : 'text-amber-700 dark:text-amber-400'
                      }
                    >
                      {c.status.replace('_', ' ')}
                    </span>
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
  // 2. SALES RETURNS & REFUNDS
  // ═════════════════════════════════════════════════════════════════════════
  const renderReturnsRefunds = () => (
    <div className="p-6 max-w-[1440px] mx-auto space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
            Sales Return Intake &amp; Refund Settlement
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Lookup live posted invoices with excess-qty &amp; discount/tax valuation, issue Credit Notes, and settle refunds or store credit
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-0.5">
          <button
            type="button"
            onClick={() => setReturnsSection('intake')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium ${
              returnsSection === 'intake'
                ? 'bg-blue-700 text-white'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Sales Return Intake
          </button>
          <button
            type="button"
            onClick={() => setReturnsSection('refunds')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium ${
              returnsSection === 'refunds'
                ? 'bg-blue-700 text-white'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            Refund Management ({metrics.outstandingRefundCount} open)
          </button>
        </div>
      </div>

      {returnsSection === 'intake' ? (
        <form onSubmit={handleSubmitReturn} className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-7 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">1. Lookup Original Posted Invoice</h2>
              <label className="inline-flex items-center gap-1.5 cursor-pointer text-amber-700 dark:text-amber-400 font-medium">
                <input
                  type="checkbox"
                  checked={noReceiptMode}
                  onChange={(e) => setNoReceiptMode(e.target.checked)}
                />
                No-Receipt Exception (Supervisor Approval)
              </label>
            </div>

            {!noReceiptMode ? (
              <div className="space-y-3">
                <div>
                  <label className="block font-medium mb-1">Posted Sales Invoice</label>
                  <select
                    value={selectedInvoiceUid}
                    onChange={(e) => {
                      setSelectedInvoiceUid(e.target.value);
                      const inv = invoices.find((i) => i.uid === e.target.value);
                      setSelectedProductUid(inv?.items[0]?.productUid || '');
                      setReturnQty('1');
                    }}
                    className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  >
                    {invoices.map((inv) => (
                      <option key={inv.uid} value={inv.uid}>
                        {inv.billNo} · {inv.customerName} · {formatRupeesFromPaise(inv.grandTotalPaise)} ({inv.paymentMethod})
                      </option>
                    ))}
                  </select>
                </div>

                {currentInvoice && (
                  <div>
                    <label className="block font-medium mb-1">Select Line Item to Return</label>
                    <select
                      value={effectiveProductUid}
                      onChange={(e) => setSelectedProductUid(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                    >
                      {currentInvoice.items.map((it) => (
                        <option key={it.productUid} value={it.productUid}>
                          {it.name} — Bought {it.qty} × {formatRupeesFromPaise(it.unitPricePaise)} (GST {it.gstPct}%)
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            ) : (
              <div>
                <label className="block font-medium mb-1">Select Product (No-Receipt Exception)</label>
                <select
                  value={effectiveProductUid}
                  onChange={(e) => setSelectedProductUid(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                >
                  {activeProducts.map((p) => (
                    <option key={p.uid} value={p.uid}>
                      {p.name} ({formatRupeesFromPaise(p.sellingPricePaise)})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-medium mb-1">Return Quantity (Guarded)</label>
                <input
                  type="number"
                  min={1}
                  max={
                    !noReceiptMode && currentInvoice
                      ? currentInvoice.items.find((i) => i.productUid === effectiveProductUid)?.qty || 1
                      : 20
                  }
                  value={returnQty}
                  onChange={(e) => setReturnQty(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 tabular-nums"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Physical Condition</label>
                <input
                  type="text"
                  value={conditionNote}
                  onChange={(e) => setConditionNote(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                />
              </div>
            </div>

            <div>
              <label className="block font-medium mb-1">Return Reason</label>
              <input
                type="text"
                required
                value={returnReason}
                onChange={(e) => setReturnReason(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
              />
            </div>
          </div>

          <div className="lg:col-span-5 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-col justify-between text-xs">
            <div className="space-y-3">
              <h2 className="text-sm font-semibold">2. Entitlement Calculation &amp; Policy</h2>
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2">
                <div className="flex justify-between text-slate-500">
                  <span>Source Reference</span>
                  <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                    {noReceiptMode ? 'NO-RECEIPT-EXC' : currentInvoice?.billNo}
                  </span>
                </div>
                <div className="flex justify-between text-slate-500">
                  <span>Actor Authority ({role})</span>
                  <span className="font-semibold text-blue-700 dark:text-blue-400">
                    {role === 'SUPERVISOR' && !noReceiptMode
                      ? 'Auto-Post + Issue Credit Note'
                      : 'Stages to Supervisor Approval Inbox'}
                  </span>
                </div>
                <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex justify-between items-baseline">
                  <span className="font-semibold text-slate-700 dark:text-slate-200">
                    Calculated Return Value (Incl. Tax &amp; Discount)
                  </span>
                  <span className="font-display text-lg font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                    {formatRupeesFromPaise(previewReturnValuePaise)}
                  </span>
                </div>
              </div>
              <p className="text-[11px] text-slate-500">
                Stock is never blindly restocked on intake. Returned items move into the Physical Inspection queue for Sellable Restock (`SALE_RETURN`) or Quarantine/Scrap.
              </p>
            </div>

            <button
              type="submit"
              className="mt-4 w-full py-2.5 rounded-lg font-semibold bg-blue-700 hover:bg-blue-800 text-white"
            >
              {role === 'SUPERVISOR' && !noReceiptMode
                ? 'Post Sale Return & Issue Credit Note'
                : 'Submit Return Request for Approval'}
            </button>
          </div>
        </form>
      ) : (
        /* REFUND MANAGEMENT */
        <div className="space-y-6">
          {/* Unrefunded Posted Cases */}
          <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
              <h2 className="text-sm font-semibold">
                Approved Returns Awaiting Refund / Store Credit / Credit-Sale Adjustment
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    <th className="py-2.5 px-4">Return / CN</th>
                    <th className="py-2.5 px-4">Customer &amp; Bill</th>
                    <th className="py-2.5 px-4 text-right">Entitlement Cap</th>
                    <th className="py-2.5 px-4 text-right">Refunded</th>
                    <th className="py-2.5 px-4 text-right">Remaining Cap</th>
                    <th className="py-2.5 px-4 text-right">Settle</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {state.cases
                    .filter((c) => c.status === 'POSTED' && c.returnValuePaise > c.refundedPaise)
                    .map((c) => (
                      <tr key={c.uid} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                        <td className="py-3 px-4 font-mono font-semibold">
                          {c.returnNo}
                          <div className="text-[10px] text-emerald-700">{c.creditNoteNo}</div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-medium">{c.customerName}</div>
                          <div className="text-[11px] font-mono text-slate-400">{c.billNo}</div>
                        </td>
                        <td className="py-3 px-4 text-right tabular-nums">
                          {formatRupeesFromPaise(c.returnValuePaise)}
                        </td>
                        <td className="py-3 px-4 text-right tabular-nums text-emerald-700">
                          {formatRupeesFromPaise(c.refundedPaise)}
                        </td>
                        <td className="py-3 px-4 text-right font-bold tabular-nums text-amber-700 dark:text-amber-400">
                          {formatRupeesFromPaise(c.returnValuePaise - c.refundedPaise)}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => handleOpenRefundModal(c)}
                            className="px-3 py-1 rounded bg-blue-700 hover:bg-blue-800 text-white text-[11px] font-semibold"
                          >
                            Process Refund
                          </button>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Refund Disbursements Ledger */}
          <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
              <h2 className="text-sm font-semibold">Refund Payouts &amp; Pending External Confirmations</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    <th className="py-2.5 px-4">Refund No</th>
                    <th className="py-2.5 px-4">Return / Customer</th>
                    <th className="py-2.5 px-4">Method &amp; Ref</th>
                    <th className="py-2.5 px-4 text-right">Amount</th>
                    <th className="py-2.5 px-4">Status</th>
                    <th className="py-2.5 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {state.refunds.map((r) => (
                    <tr key={r.uid} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                      <td className="py-2.5 px-4 font-mono font-semibold">{r.refundNo}</td>
                      <td className="py-2.5 px-4">
                        <div className="font-medium">{r.customerName}</div>
                        <div className="text-[11px] font-mono text-slate-400">{r.returnNo} · {r.billNo}</div>
                      </td>
                      <td className="py-2.5 px-4">
                        <strong>{r.method.replace('_', ' ')}</strong> ·{' '}
                        <span className="font-mono text-slate-500">{r.reference}</span>
                      </td>
                      <td className="py-2.5 px-4 text-right font-semibold tabular-nums">
                        {formatRupeesFromPaise(r.amountPaise)}
                      </td>
                      <td className="py-2.5 px-4 font-semibold">
                        <span
                          className={
                            r.status === 'COMPLETED'
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-amber-700 dark:text-amber-400'
                          }
                        >
                          {r.status.replace('_', ' ')}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        {r.status === 'PENDING_CONFIRMATION' && (
                          <button
                            type="button"
                            onClick={() => handlers.confirmRefundPayment(r.uid)}
                            className="px-2.5 py-1 rounded bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-semibold"
                          >
                            Confirm Settled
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
      )}
    </div>
  );

  // ═════════════════════════════════════════════════════════════════════════
  // 3. PRODUCT EXCHANGES & DAMAGED / VENDOR RETURNS
  // ═════════════════════════════════════════════════════════════════════════
  const renderExchangesDamaged = () => (
    <div className="p-6 max-w-[1440px] mx-auto space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
            Product Exchanges, Physical Stock QC &amp; Vendor Defect Returns
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Linked item swaps with price-delta calculation, sellable restock (`SALE_RETURN`), quarantine scrap, and supplier returns (`PURCHASE_RETURN`)
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-0.5">
            <button
              type="button"
              onClick={() => setExchangesSection('exchanges')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium ${
                exchangesSection === 'exchanges'
                  ? 'bg-blue-700 text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Product Exchanges ({state.exchanges.length})
            </button>
            <button
              type="button"
              onClick={() => setExchangesSection('damaged_vendor')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium ${
                exchangesSection === 'damaged_vendor'
                  ? 'bg-blue-700 text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Stock QC &amp; Vendor Returns ({state.supplierReturns.length})
            </button>
          </div>

          {exchangesSection === 'damaged_vendor' && (
            <button
              type="button"
              onClick={() => setSupRetModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white"
            >
              <Plus className="w-3.5 h-3.5" />
              Escalate Vendor Defect
            </button>
          )}
        </div>
      </div>

      {exchangesSection === 'exchanges' ? (
        <div className="space-y-5">
          <form
            onSubmit={handleSubmitExchange}
            className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4 text-xs"
          >
            <h2 className="text-sm font-semibold">Post Linked Product Exchange</h2>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <div>
                <label className="block font-medium mb-1">Source Bill No</label>
                <input
                  type="text"
                  value={excBillNo}
                  onChange={(e) => setExcBillNo(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Customer</label>
                <input
                  type="text"
                  value={excCustomerName}
                  onChange={(e) => setExcCustomerName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Returned Product (In)</label>
                <div className="flex gap-1.5">
                  <select
                    value={excRetProdUid}
                    onChange={(e) => setExcRetProdUid(e.target.value)}
                    className="flex-1 min-w-0 px-2 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  >
                    {activeProducts.map((p) => (
                      <option key={p.uid} value={p.uid}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min={1}
                    value={excRetQty}
                    onChange={(e) => setExcRetQty(e.target.value)}
                    className="w-14 px-2 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-center"
                  />
                </div>
              </div>
              <div>
                <label className="block font-medium mb-1">Replacement Product (Out)</label>
                <div className="flex gap-1.5">
                  <select
                    value={excRepProdUid}
                    onChange={(e) => setExcRepProdUid(e.target.value)}
                    className="flex-1 min-w-0 px-2 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                  >
                    {activeProducts.map((p) => (
                      <option key={p.uid} value={p.uid}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min={1}
                    value={excRepQty}
                    onChange={(e) => setExcRepQty(e.target.value)}
                    className="w-14 px-2 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-center"
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <span className="text-slate-500">Calculated Net Price Delta:</span>
                <span
                  className={`font-display text-sm font-bold tabular-nums ${
                    exchangeDeltaPaise > 0
                      ? 'text-blue-700 dark:text-blue-400'
                      : exchangeDeltaPaise < 0
                        ? 'text-amber-700 dark:text-amber-400'
                        : 'text-emerald-700'
                  }`}
                >
                  {exchangeDeltaPaise > 0
                    ? `Customer Pays +${formatRupeesFromPaise(exchangeDeltaPaise)}`
                    : exchangeDeltaPaise < 0
                      ? `Refund Customer ${formatRupeesFromPaise(Math.abs(exchangeDeltaPaise))}`
                      : 'Even Exchange (₹0.00)'}
                </span>
              </div>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white font-semibold"
              >
                Post Replacement &amp; Sync Stock
              </button>
            </div>
          </form>

          <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    <th className="py-2.5 px-4">Exchange No</th>
                    <th className="py-2.5 px-4">Customer &amp; Bill</th>
                    <th className="py-2.5 px-4">Returned → Replacement</th>
                    <th className="py-2.5 px-4 text-right">Net Delta</th>
                    <th className="py-2.5 px-4">Settlement</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {state.exchanges.map((ex) => (
                    <tr key={ex.uid} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                      <td className="py-3 px-4 font-mono font-semibold">{ex.exchangeNo}</td>
                      <td className="py-3 px-4">
                        <div className="font-medium">{ex.customerName}</div>
                        <div className="text-[11px] font-mono text-slate-400">{ex.sourceBillNo}</div>
                      </td>
                      <td className="py-3 px-4">
                        {ex.returnedQty}× {ex.returnedProductName} →{' '}
                        <strong>
                          {ex.replacementQty}× {ex.replacementProductName}
                        </strong>
                      </td>
                      <td className="py-3 px-4 text-right font-semibold tabular-nums">
                        {ex.netDeltaPaise >= 0 ? '+' : '-'}
                        {formatRupeesFromPaise(Math.abs(ex.netDeltaPaise))}
                      </td>
                      <td className="py-3 px-4 text-slate-500">{ex.settlementNote}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        /* STOCK INSPECTION QC + VENDOR DEFECT RETURNS */
        <div className="space-y-6">
          <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
              <h2 className="text-sm font-semibold">
                Physical Return Inspection &amp; Stock Disposition Queue
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    <th className="py-2.5 px-4">Return No</th>
                    <th className="py-2.5 px-4">Returned Item &amp; Condition</th>
                    <th className="py-2.5 px-4">Disposition State</th>
                    <th className="py-2.5 px-4 text-right">Stock Handoff Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {state.cases
                    .filter((c) => c.status === 'POSTED')
                    .map((c) => (
                      <tr key={c.uid} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                        <td className="py-3 px-4 font-mono font-semibold">{c.returnNo}</td>
                        <td className="py-3 px-4">
                          <div className="font-semibold">
                            {c.returnedQty}× {c.productName}
                          </div>
                          <div className="text-[11px] text-slate-400">{c.conditionNote}</div>
                        </td>
                        <td className="py-3 px-4 font-semibold">
                          <span
                            className={
                              c.inspectionState === 'RESTOCKED'
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : c.inspectionState === 'PENDING_INSPECTION'
                                  ? 'text-amber-700 dark:text-amber-400'
                                  : 'text-rose-600'
                            }
                          >
                            {c.inspectionState.replace('_', ' ')}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap space-x-2">
                          {c.inspectionState === 'PENDING_INSPECTION' && (
                            <>
                              <button
                                type="button"
                                onClick={() => handlers.inspectReturnedItem(c.uid, 'RESTOCKED')}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-semibold"
                              >
                                <PackageCheck className="w-3.5 h-3.5" />
                                Approve Restock
                              </button>
                              <button
                                type="button"
                                onClick={() => handlers.inspectReturnedItem(c.uid, 'QUARANTINED')}
                                className="px-2.5 py-1 rounded border border-amber-300 text-amber-800 dark:text-amber-300 text-[11px] font-semibold"
                              >
                                Quarantine
                              </button>
                              <button
                                type="button"
                                onClick={() => handlers.inspectReturnedItem(c.uid, 'WRITTEN_OFF')}
                                className="inline-flex items-center gap-1 text-rose-600 hover:underline font-medium"
                              >
                                <Trash2 className="w-3 h-3" />
                                Scrap
                              </button>
                            </>
                          )}
                          {c.inspectionState === 'QUARANTINED' && (
                            <button
                              type="button"
                              onClick={() => handlers.inspectReturnedItem(c.uid, 'WRITTEN_OFF')}
                              className="text-rose-600 hover:underline font-medium"
                            >
                              Authorize Damaged Write-Off
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Vendor Defect Returns */}
          <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
              <h2 className="text-sm font-semibold">
                Supplier Defect Returns &amp; Vendor Credit-Note Adjustments ({state.supplierReturns.length})
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    <th className="py-2.5 px-4">Debit Note / PO</th>
                    <th className="py-2.5 px-4">Supplier &amp; Defective Stock</th>
                    <th className="py-2.5 px-4 text-right">Claim Value</th>
                    <th className="py-2.5 px-4">Status</th>
                    <th className="py-2.5 px-4 text-right">Dispatch / Credit Note</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {state.supplierReturns.map((sr) => (
                    <tr key={sr.uid} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                      <td className="py-3 px-4 font-mono font-semibold">
                        {sr.debitNoteNo}
                        <div className="text-[10px] text-slate-400">PO: {sr.poNo}</div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold">
                          {sr.qty} {sr.unitCode} · {sr.productName}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {sr.supplierName} — {sr.defectReason}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right font-semibold tabular-nums">
                        {formatRupeesFromPaise(sr.claimValuePaise)}
                      </td>
                      <td className="py-3 px-4 font-semibold">
                        <span
                          className={
                            sr.status === 'CREDIT_ADJUSTED'
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : sr.status === 'DISPATCHED'
                                ? 'text-blue-700 dark:text-blue-400'
                                : 'text-amber-700 dark:text-amber-400'
                          }
                        >
                          {sr.status.replace('_', ' ')}
                        </span>
                        {sr.supplierCreditNoteRef && (
                          <div className="text-[10px] font-mono text-slate-400">
                            CN: {sr.supplierCreditNoteRef}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        {sr.status === 'STAGED' && (
                          <button
                            type="button"
                            onClick={() => handlers.dispatchSupplierReturn(sr.uid)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-blue-700 hover:bg-blue-800 text-white text-[11px] font-semibold"
                          >
                            <Truck className="w-3.5 h-3.5" />
                            Dispatch (PURCHASE_RETURN)
                          </button>
                        )}
                        {sr.status === 'DISPATCHED' && (
                          <div className="inline-flex items-center gap-1.5">
                            <input
                              type="text"
                              value={creditNoteDrafts[sr.uid] || ''}
                              onChange={(e) =>
                                setCreditNoteDrafts((p) => ({ ...p, [sr.uid]: e.target.value }))
                              }
                              placeholder="Vendor CN #"
                              className="w-28 px-2 py-1 text-[11px] font-mono rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                handlers.applySupplierCreditAdjustment(
                                  sr.uid,
                                  creditNoteDrafts[sr.uid] || '',
                                )
                              }
                              className="px-2.5 py-1 rounded bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-semibold"
                            >
                              Apply Credit
                            </button>
                          </div>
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

  // ═════════════════════════════════════════════════════════════════════════
  // 4. APPROVALS, DISPUTES & RETURN HISTORY
  // ═════════════════════════════════════════════════════════════════════════
  const renderApprovalsHistory = () => (
    <div className="p-6 max-w-[1440px] mx-auto space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
            Approvals, Disputes &amp; Return History
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Supervisor authority inbox, suspicious return &amp; dispute resolution, customer return history, and tamper-evident audit trail
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-0.5">
            <button
              type="button"
              onClick={() => setApprovalsSection('approvals')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium ${
                approvalsSection === 'approvals'
                  ? 'bg-blue-700 text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Approvals &amp; Disputes ({metrics.pendingApprovalsCount})
            </button>
            <button
              type="button"
              onClick={() => setApprovalsSection('history')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium ${
                approvalsSection === 'history'
                  ? 'bg-blue-700 text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Return Register &amp; Audit ({state.cases.length})
            </button>
          </div>
        </div>
      </div>

      {approvalsSection === 'approvals' ? (
        <div className="space-y-6">
          <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">
                Pending Return Approvals &amp; Disputed Claims ({metrics.pendingApprovalsCount})
              </h2>
              <span className="text-xs text-slate-500">
                Current Policy: <strong>{role}</strong>
              </span>
            </div>

            {state.cases.filter((c) => c.status === 'PENDING_APPROVAL').length === 0 ? (
              <p className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">
                Approval inbox is clear!
              </p>
            ) : (
              state.cases
                .filter((c) => c.status === 'PENDING_APPROVAL')
                .map((c) => (
                  <div
                    key={c.uid}
                    className="p-4 rounded-xl border border-amber-300 dark:border-amber-800 bg-amber-50/40 dark:bg-amber-950/20 flex flex-wrap items-center justify-between gap-4 text-xs"
                  >
                    <div className="space-y-1">
                      <div className="font-semibold text-slate-900 dark:text-slate-100">
                        <span className="font-mono text-blue-700 dark:text-blue-400 mr-2">
                          {c.returnNo}
                        </span>
                        {c.returnedQty}× {c.productName} ·{' '}
                        <span className="font-display font-bold">
                          {formatRupeesFromPaise(c.returnValuePaise)}
                        </span>
                        {c.isSuspiciousFlag && (
                          <span className="ml-2 text-rose-600 font-bold">· HIGH-RISK / DISPUTE</span>
                        )}
                      </div>
                      <div className="text-slate-600 dark:text-slate-300">
                        {c.customerName} ({c.billNo}) · Submitted by {c.submittedBy} · Reason: {c.reason}
                      </div>
                      {c.disputeNote && (
                        <div className="text-rose-700 dark:text-rose-400 font-medium">
                          Dispute Flag: {c.disputeNote}
                        </div>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handlers.reviewReturnCase(c.uid, true, 'Supervisor approved & resolved')}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-semibold"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Approve &amp; Issue CN
                      </button>
                      <button
                        type="button"
                        onClick={() => handlers.reviewReturnCase(c.uid, false, 'Rejected after review')}
                        className="px-3 py-1.5 rounded-lg border border-rose-300 text-rose-700 dark:text-rose-400 font-semibold"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ))
            )}
          </div>

          {/* Decision Audit Trail */}
          <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
              <h2 className="text-sm font-semibold">Tamper-Evident Decision Audit Trail</h2>
            </div>
            <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
              {state.audits.map((a) => (
                <div key={a.uid} className="px-5 py-2.5 flex items-center justify-between gap-4">
                  <div>
                    <span className="font-mono font-semibold text-slate-900 dark:text-slate-100 mr-2">
                      {a.caseNo}
                    </span>
                    <span className="font-semibold text-blue-700 dark:text-blue-400 mr-2">
                      {a.action}
                    </span>
                    <span className="text-slate-600 dark:text-slate-300">{a.note}</span>
                  </div>
                  <div className="text-[11px] text-slate-400 whitespace-nowrap">
                    {a.actorName} ({a.role}) · {formatDateTime(a.atMs)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        /* RETURN REGISTER & CUSTOMER HISTORY */
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-3">
            <div className="flex flex-wrap items-center gap-2 flex-1">
              <div className="relative min-w-[200px] flex-1 max-w-xs">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={histSearch}
                  onChange={(e) => setHistSearch(e.target.value)}
                  placeholder="Search return no, CN, invoice..."
                  className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                />
              </div>
              <select
                value={histCustomerFilter}
                onChange={(e) => setHistCustomerFilter(e.target.value)}
                className="px-2.5 py-1.5 text-xs rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
              >
                <option value="ALL">All Customers (Customer Return History)</option>
                {activeCustomers.map((c) => (
                  <option key={c.partyUid} value={c.partyUid}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onOpenReports}
                className="px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700"
              >
                Reports Handoff →
              </button>
              <button
                type="button"
                onClick={() =>
                  exportCsv(
                    'ponmalar_returns_history.csv',
                    ['Return No', 'Credit Note', 'Bill No', 'Customer', 'Product', 'Qty', 'Value (INR)', 'Status', 'Stock QC'],
                    filteredHistoryCases.map((c) => [
                      c.returnNo,
                      c.creditNoteNo || '',
                      c.billNo,
                      c.customerName,
                      c.productName,
                      String(c.returnedQty),
                      (c.returnValuePaise / 100).toFixed(2),
                      c.status,
                      c.inspectionState,
                    ]),
                  )
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700"
              >
                <Download className="w-3.5 h-3.5" />
                Export CSV
              </button>
            </div>
          </div>

          <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    <th className="py-2.5 px-4">Return / CN</th>
                    <th className="py-2.5 px-4">Customer &amp; Bill</th>
                    <th className="py-2.5 px-4">Item &amp; Staff</th>
                    <th className="py-2.5 px-4 text-right">Value</th>
                    <th className="py-2.5 px-4">Status / QC</th>
                    <th className="py-2.5 px-4 text-right">Receipt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredHistoryCases.map((c) => (
                    <tr key={c.uid} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                      <td className="py-2.5 px-4 font-mono font-semibold">
                        {c.returnNo}
                        <div className="text-[10px] text-emerald-700">{c.creditNoteNo || 'Pending CN'}</div>
                      </td>
                      <td className="py-2.5 px-4">
                        <div className="font-medium">{c.customerName}</div>
                        <div className="text-[11px] font-mono text-slate-400">{c.billNo}</div>
                      </td>
                      <td className="py-2.5 px-4">
                        <div>
                          {c.returnedQty}× {c.productName}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          Intake: {c.submittedBy} {c.reviewedBy ? `· Approved: ${c.reviewedBy}` : ''}
                        </div>
                      </td>
                      <td className="py-2.5 px-4 text-right font-semibold tabular-nums">
                        {formatRupeesFromPaise(c.returnValuePaise)}
                      </td>
                      <td className="py-2.5 px-4">
                        <div className="font-semibold">{c.status.replace('_', ' ')}</div>
                        <div className="text-[10px] text-slate-400">{c.inspectionState.replace('_', ' ')}</div>
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => setPrintCase(c)}
                          className="inline-flex items-center gap-1 text-blue-700 dark:text-blue-400 hover:underline font-medium"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          Credit Note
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

  return (
    <>
      {activeTab === 'overview' && renderOverview()}
      {activeTab === 'returns_refunds' && renderReturnsRefunds()}
      {activeTab === 'exchanges_damaged' && renderExchangesDamaged()}
      {activeTab === 'approvals_history' && renderApprovalsHistory()}

      {/* MODAL: PROCESS REFUND */}
      {refundCase && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          onMouseDown={(e) => e.target === e.currentTarget && setRefundCase(null)}
        >
          <form
            onSubmit={handleSubmitRefund}
            className="w-full max-w-md rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 p-5 space-y-3 text-xs"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Process Refund · {refundCase.returnNo}</h3>
              <button type="button" onClick={() => setRefundCase(null)}>
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900 flex justify-between">
              <span className="text-slate-500">Refundable Entitlement Cap</span>
              <strong className="font-display text-emerald-700 dark:text-emerald-400 tabular-nums">
                {formatRupeesFromPaise(refundCase.returnValuePaise - refundCase.refundedPaise)}
              </strong>
            </div>
            <div>
              <label className="block font-medium mb-1">Settlement Method</label>
              <select
                value={refundMethod}
                onChange={(e) => setRefundMethod(e.target.value as RefundMethod)}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
              >
                <option value="CASH">Cash Counter Payout</option>
                <option value="UPI">UPI Refund (Leave Ref blank for Pending Confirm)</option>
                <option value="CARD">Card Reversal</option>
                <option value="CREDIT_ADJUSTMENT">Credit-Sale Receivable Reduction</option>
                <option value="STORE_CREDIT">Issue Store Credit Voucher</option>
              </select>
            </div>
            <div>
              <label className="block font-medium mb-1">Refund Amount (₹)</label>
              <input
                type="number"
                step="0.01"
                required
                value={refundAmountRupees}
                onChange={(e) => setRefundAmountRupees(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 tabular-nums"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">UTR / Voucher Reference (Optional)</label>
              <input
                type="text"
                value={refundRef}
                onChange={(e) => setRefundRef(e.target.value)}
                placeholder="e.g. UPI-REF-88210"
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono"
              />
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={() => setRefundCase(null)} className="px-3 py-1.5">
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-lg bg-blue-700 text-white font-semibold"
              >
                Execute Refund
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: ESCALATE VENDOR DEFECT RETURN */}
      {supRetModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          onMouseDown={(e) => e.target === e.currentTarget && setSupRetModalOpen(false)}
        >
          <form
            onSubmit={handleSubmitSupplierReturn}
            className="w-full max-w-md rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 p-5 space-y-3 text-xs"
          >
            <h3 className="text-sm font-semibold">Escalate Vendor Defect Return</h3>
            <div>
              <label className="block font-medium mb-1">Supplier</label>
              <select
                value={sretSupplierUid}
                onChange={(e) => setSretSupplierUid(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
              >
                {activeSuppliers.map((s) => (
                  <option key={s.partyUid} value={s.partyUid}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block font-medium mb-1">Original PO No</label>
                <input
                  type="text"
                  value={sretPoNo}
                  onChange={(e) => setSretPoNo(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Defective Qty</label>
                <input
                  type="number"
                  min={1}
                  value={sretQty}
                  onChange={(e) => setSretQty(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                />
              </div>
            </div>
            <div>
              <label className="block font-medium mb-1">Product</label>
              <select
                value={sretProductUid}
                onChange={(e) => setSretProductUid(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
              >
                {activeProducts.map((p) => (
                  <option key={p.uid} value={p.uid}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-medium mb-1">Defect Description</label>
              <input
                type="text"
                value={sretReason}
                onChange={(e) => setSretReason(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
              />
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={() => setSupRetModalOpen(false)} className="px-3 py-1.5">
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-lg bg-blue-700 text-white font-semibold"
              >
                Stage Vendor Return
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: CREDIT NOTE / RETURN SLIP REPRINT */}
      {printCase && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          onMouseDown={(e) => e.target === e.currentTarget && setPrintCase(null)}
        >
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="font-mono text-sm font-bold">
                {printCase.creditNoteNo || printCase.returnNo} · Return Slip
              </h3>
              <button type="button" onClick={() => setPrintCase(null)}>
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>
            <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-1.5">
              <div className="font-display font-bold">PONMALAR BAKERY &amp; FOODS · CREDIT NOTE</div>
              <div className="text-slate-500">
                Original Invoice: <span className="font-mono">{printCase.billNo}</span> · Customer:{' '}
                <strong>{printCase.customerName}</strong>
              </div>
              <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex justify-between">
                <span>
                  {printCase.returnedQty}× {printCase.productName}
                </span>
                <strong className="tabular-nums">
                  {formatRupeesFromPaise(printCase.returnValuePaise)}
                </strong>
              </div>
              <div className="text-[11px] text-slate-500">
                Reason: {printCase.reason} · Approved by: {printCase.reviewedBy || 'Pending'}
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-blue-700 text-white font-semibold"
              >
                <Printer className="w-3.5 h-3.5" />
                Print Credit Note
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
