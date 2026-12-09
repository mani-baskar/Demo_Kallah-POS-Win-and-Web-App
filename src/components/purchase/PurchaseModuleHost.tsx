import { FormEvent, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  ClipboardList,
  Download,
  FileSpreadsheet,
  PackageCheck,
  Plus,
  Receipt,
  ShoppingBag,
  Truck,
  X,
} from 'lucide-react';
import { ActorRole } from '../../types/customers';
import { InventoryProduct } from '../../types/inventory';
import { SupplierProfile } from '../../types/suppliers';
import { PurchaseOrder } from '../../types/purchase';
import { usePurchaseModule } from '../../hooks/usePurchaseModule';
import {
  exportCsv,
  formatDateTime,
  formatRupeesFromPaise,
} from '../../utils/formatters';

interface PurchaseModuleHostProps {
  purchase: ReturnType<typeof usePurchaseModule>;
  suppliers: SupplierProfile[];
  products: InventoryProduct[];
  role: ActorRole;
}

export function PurchaseModuleHost({
  purchase,
  suppliers,
  products,
  role,
}: PurchaseModuleHostProps) {
  const {
    state,
    activeTab,
    setActiveTab,
    planningSection,
    setPlanningSection,
    receivingSection,
    setReceivingSection,
    metrics,
    handlers,
  } = purchase;

  const activeProducts = products.filter((p) => p.isActive);
  const activeSuppliers = suppliers.filter((s) => s.isActive);

  // Modals
  const [prModalOpen, setPrModalOpen] = useState(false);
  const [prProductUid, setPrProductUid] = useState(activeProducts[0]?.uid || '');
  const [prSupplierUid, setPrSupplierUid] = useState(activeSuppliers[0]?.partyUid || '');
  const [prQty, setPrQty] = useState('15');
  const [prReason, setPrReason] = useState('');

  const [poModalOpen, setPoModalOpen] = useState(false);
  const [poSupplierUid, setPoSupplierUid] = useState(activeSuppliers[0]?.partyUid || '');
  const [poProductUid, setPoProductUid] = useState(activeProducts[0]?.uid || '');
  const [poQty, setPoQty] = useState('20');
  const [poCostRupees, setPoCostRupees] = useState('240');
  const [poExpected, setPoExpected] = useState('Tomorrow · 9:00 AM');
  const [poSourcePrUid, setPoSourcePrUid] = useState<string | undefined>(undefined);

  const [inspectPo, setInspectPo] = useState<PurchaseOrder | null>(null);
  const [amendPo, setAmendPo] = useState<PurchaseOrder | null>(null);
  const [amendQty, setAmendQty] = useState('');
  const [amendNote, setAmendNote] = useState('');

  const [grnModalOpen, setGrnModalOpen] = useState(false);
  const [grnPoUid, setGrnPoUid] = useState(state.orders[0]?.uid || '');
  const [grnReceivedQty, setGrnReceivedQty] = useState('10');
  const [grnBatch, setGrnBatch] = useState('BATCH-DEC09-B');
  const [grnNote, setGrnNote] = useState('');

  const [invModalOpen, setInvModalOpen] = useState(false);
  const [invPoUid, setInvPoUid] = useState(state.orders[0]?.uid || '');
  const [invVendorBill, setInvVendorBill] = useState('');
  const [invGoodsRupees, setInvGoodsRupees] = useState('3500');
  const [invGstRupees, setInvGstRupees] = useState('175');
  const [invFreightRupees, setInvFreightRupees] = useState('150');
  const [invHandlingRupees, setInvHandlingRupees] = useState('50');

  const openPos = state.orders.filter(
    (o) => o.status === 'OPEN' || o.status === 'PARTIAL_RECEIVED' || o.status === 'AMENDED',
  );

  const handleSubmitPr = (e: FormEvent) => {
    e.preventDefault();
    handlers.createPurchaseRequest({
      productUid: prProductUid || activeProducts[0]?.uid || '',
      requestedQty: Number(prQty) || 1,
      supplierUid: prSupplierUid || activeSuppliers[0]?.partyUid || '',
      reason: prReason,
    });
    setPrModalOpen(false);
    setPrReason('');
  };

  const handleSubmitPo = (e: FormEvent) => {
    e.preventDefault();
    handlers.createPurchaseOrder({
      supplierUid: poSupplierUid || activeSuppliers[0]?.partyUid || '',
      productUid: poProductUid || activeProducts[0]?.uid || '',
      qty: Number(poQty) || 1,
      unitCostRupees: Number(poCostRupees) || 100,
      expectedDateLabel: poExpected,
      sourcePrUid: poSourcePrUid,
    });
    setPoModalOpen(false);
    setPoSourcePrUid(undefined);
  };

  const handleSubmitGrn = (e: FormEvent) => {
    e.preventDefault();
    handlers.createGoodsReceipt({
      poUid: grnPoUid || openPos[0]?.uid || state.orders[0]?.uid || '',
      receivedQty: Number(grnReceivedQty) || 1,
      batchCode: grnBatch,
      dockNote: grnNote,
    });
    setGrnModalOpen(false);
    setGrnNote('');
  };

  const handleSubmitInvoice = (e: FormEvent) => {
    e.preventDefault();
    handlers.captureSupplierInvoice({
      poUid: invPoUid || state.orders[0]?.uid || '',
      supplierBillNo: invVendorBill,
      goodsSubtotalRupees: Number(invGoodsRupees) || 0,
      gstTaxRupees: Number(invGstRupees) || 0,
      freightRupees: Number(invFreightRupees) || 0,
      handlingRupees: Number(invHandlingRupees) || 0,
    });
    setInvModalOpen(false);
    setInvVendorBill('');
  };

  // ═════════════════════════════════════════════════════════════════════════
  // 1. OVERVIEW
  // ═════════════════════════════════════════════════════════════════════════
  const renderOverview = () => (
    <div className="p-6 max-w-[1440px] mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
            Purchase &amp; Procurement Overview
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Branch purchase requests, open supplier POs, partial/full GRN receiving into Inventory, and 3-way invoice matching
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setPlanningSection('planning');
              setActiveTab('planning_orders');
              setPrModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
          >
            <ClipboardList className="w-3.5 h-3.5 text-blue-600" />
            New PR
          </button>
          <button
            type="button"
            onClick={() => {
              setPlanningSection('orders');
              setActiveTab('planning_orders');
              setPoModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white"
          >
            <Plus className="w-3.5 h-3.5" />
            Create PO
          </button>
        </div>
      </div>

      {/* 4 Canonical KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => {
            setPlanningSection('orders');
            setActiveTab('planning_orders');
          }}
          className="text-left bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 hover:border-blue-400 rounded-xl p-4"
        >
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Open Purchase Orders</span>
            <ShoppingBag className="w-4 h-4 text-blue-600" />
          </div>
          <div className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {metrics.openOrdersCount}
          </div>
          <p className="mt-1 text-[11px] text-slate-500">
            Value: {formatRupeesFromPaise(metrics.openOrdersValuePaise)}
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            setReceivingSection('receipts');
            setActiveTab('receiving_invoices');
          }}
          className="text-left bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 hover:border-blue-400 rounded-xl p-4"
        >
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Expected Receipts &amp; GRNs</span>
            <Truck className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {metrics.expectedReceiptsCount} POs
          </div>
          <p className="mt-1 text-[11px] text-amber-700 dark:text-amber-400 font-medium">
            {metrics.pendingGrnCount} GRN awaiting stock approval →
          </p>
        </button>

        <button
          type="button"
          onClick={() => {
            setReceivingSection('invoices');
            setActiveTab('receiving_invoices');
          }}
          className="text-left bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 hover:border-amber-400 rounded-xl p-4"
        >
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Invoice Exceptions</span>
            <AlertTriangle className="w-4 h-4 text-rose-600" />
          </div>
          <div className="mt-2 font-display text-2xl font-bold tabular-nums text-rose-700 dark:text-rose-400">
            {metrics.invoiceExceptionsCount}
          </div>
          <p className="mt-1 text-[11px] text-slate-500">
            Landed-cost / 3-way match variances
          </p>
        </button>

        <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Posted Supplier Spend</span>
            <Receipt className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="mt-2 font-display text-2xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
            {formatRupeesFromPaise(metrics.postedInvoicesPaise)}
          </div>
          <p className="mt-1 text-[11px] text-slate-500">
            {metrics.pendingPrCount} PR awaiting approval
          </p>
        </div>
      </div>

      {/* Pending Supplier Orders + Recent Approvals */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <h2 className="text-sm font-semibold">Pending Supplier Orders ({openPos.length})</h2>
            <button
              type="button"
              onClick={() => {
                setPlanningSection('orders');
                setActiveTab('planning_orders');
              }}
              className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline inline-flex items-center gap-1"
            >
              Manage POs <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
            {openPos.map((po) => (
              <div key={po.uid} className="px-5 py-3 flex items-center justify-between gap-3">
                <div>
                  <div className="font-semibold text-slate-900 dark:text-slate-100">
                    <span className="font-mono text-blue-700 dark:text-blue-400 mr-2">{po.poNo}</span>
                    {po.supplierName}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    {po.lines.map((l) => `${l.receivedQty}/${l.orderedQty} ${l.unitCode} ${l.name}`).join(', ')} · ETA {po.expectedDateLabel}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="font-semibold tabular-nums">{formatRupeesFromPaise(po.totalPaise)}</div>
                  <div className="text-[11px] text-amber-700 dark:text-amber-400 font-semibold">
                    {po.status.replace('_', ' ')}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <h2 className="text-sm font-semibold">Latest Approval Decisions</h2>
            <button
              type="button"
              onClick={() => setActiveTab('history')}
              className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline"
            >
              Full Audit →
            </button>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
            {state.audits.slice(0, 5).map((a) => (
              <div key={a.uid} className="px-5 py-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-semibold text-slate-900 dark:text-slate-100">
                    {a.docNo} ({a.docType})
                  </span>
                  <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                    {a.decision}
                  </span>
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  {a.note} · {a.actorName}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );

  // ═════════════════════════════════════════════════════════════════════════
  // 2. PLANNING & PURCHASE ORDERS
  // ═════════════════════════════════════════════════════════════════════════
  const renderPlanningOrders = () => (
    <div className="p-6 max-w-[1440px] mx-auto space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
            Purchase Planning &amp; Supplier Orders
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Approve internal replenishment requests, issue POs, inspect line details, and amend or cancel open orders
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-0.5">
            <button
              type="button"
              onClick={() => setPlanningSection('planning')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium ${
                planningSection === 'planning'
                  ? 'bg-blue-700 text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Purchase Requests ({state.requests.length})
            </button>
            <button
              type="button"
              onClick={() => setPlanningSection('orders')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium ${
                planningSection === 'orders'
                  ? 'bg-blue-700 text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Purchase Orders ({state.orders.length})
            </button>
          </div>

          <button
            type="button"
            onClick={() =>
              planningSection === 'planning' ? setPrModalOpen(true) : setPoModalOpen(true)
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white"
          >
            <Plus className="w-3.5 h-3.5" />
            {planningSection === 'planning' ? 'New PR' : 'New PO'}
          </button>
        </div>
      </div>

      {planningSection === 'planning' ? (
        <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                  <th className="py-2.5 px-4">PR No</th>
                  <th className="py-2.5 px-4">Product &amp; Qty</th>
                  <th className="py-2.5 px-4">Preferred Supplier</th>
                  <th className="py-2.5 px-4">Reason</th>
                  <th className="py-2.5 px-4">Status</th>
                  <th className="py-2.5 px-4 text-right">Workflow Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {state.requests.map((pr) => (
                  <tr key={pr.uid} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                    <td className="py-3 px-4 font-mono font-semibold">
                      {pr.prNo}
                      <div className="text-[10px] font-sans font-normal text-slate-400">
                        By {pr.requestedBy}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900 dark:text-slate-100">
                        {pr.requestedQty} {pr.unitCode} · {pr.productName}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        Est. {formatRupeesFromPaise(pr.estimatedUnitCostPaise)} / {pr.unitCode}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-slate-700 dark:text-slate-300">
                      {pr.preferredSupplierName}
                    </td>
                    <td className="py-3 px-4 text-slate-500">{pr.reason}</td>
                    <td className="py-3 px-4 font-semibold">
                      <span
                        className={
                          pr.status === 'APPROVED' || pr.status === 'CONVERTED'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : pr.status === 'REJECTED'
                              ? 'text-rose-600'
                              : 'text-amber-700 dark:text-amber-400'
                        }
                      >
                        {pr.status}
                      </span>
                      {pr.convertedPoNo && (
                        <div className="text-[10px] font-mono text-slate-400">
                          → {pr.convertedPoNo}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap space-x-2">
                      {pr.status === 'PENDING' && (
                        <>
                          <button
                            type="button"
                            onClick={() => handlers.reviewPurchaseRequest(pr.uid, true, 'Approved')}
                            className="px-2.5 py-1 rounded bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-semibold"
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => handlers.reviewPurchaseRequest(pr.uid, false, 'Deferred')}
                            className="text-rose-600 hover:underline font-medium"
                          >
                            Reject
                          </button>
                        </>
                      )}
                      {pr.status === 'APPROVED' && (
                        <button
                          type="button"
                          onClick={() => {
                            setPoSupplierUid(pr.preferredSupplierUid);
                            setPoProductUid(pr.productUid);
                            setPoQty(String(pr.requestedQty));
                            setPoCostRupees((pr.estimatedUnitCostPaise / 100).toFixed(0));
                            setPoSourcePrUid(pr.uid);
                            setPoModalOpen(true);
                          }}
                          className="px-2.5 py-1 rounded bg-blue-700 hover:bg-blue-800 text-white text-[11px] font-semibold"
                        >
                          Convert to PO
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
        <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                  <th className="py-2.5 px-4">PO No</th>
                  <th className="py-2.5 px-4">Supplier</th>
                  <th className="py-2.5 px-4">Line Progress</th>
                  <th className="py-2.5 px-4">Expected</th>
                  <th className="py-2.5 px-4 text-right">PO Total</th>
                  <th className="py-2.5 px-4">Status</th>
                  <th className="py-2.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {state.orders.map((po) => (
                  <tr key={po.uid} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                    <td className="py-3 px-4 font-mono font-semibold">
                      {po.poNo}
                      {po.sourcePrNo && (
                        <div className="text-[10px] text-slate-400">From {po.sourcePrNo}</div>
                      )}
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-900 dark:text-slate-100">
                      {po.supplierName}
                    </td>
                    <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                      {po.lines.map((l) => `${l.name} (${l.receivedQty}/${l.orderedQty} ${l.unitCode})`).join(', ')}
                    </td>
                    <td className="py-3 px-4 text-slate-500">{po.expectedDateLabel}</td>
                    <td className="py-3 px-4 text-right font-semibold tabular-nums">
                      {formatRupeesFromPaise(po.totalPaise)}
                    </td>
                    <td className="py-3 px-4 font-semibold">
                      <span
                        className={
                          po.status === 'RECEIVED'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : po.status === 'CANCELLED'
                              ? 'text-rose-600'
                              : 'text-blue-700 dark:text-blue-400'
                        }
                      >
                        {po.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap space-x-2">
                      <button
                        type="button"
                        onClick={() => setInspectPo(po)}
                        className="text-blue-700 dark:text-blue-400 hover:underline font-medium"
                      >
                        Detail
                      </button>
                      {po.status !== 'RECEIVED' && po.status !== 'CANCELLED' && (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setAmendPo(po);
                              setAmendQty(String(po.lines[0]?.orderedQty || 10));
                              setAmendNote('');
                            }}
                            className="text-amber-700 dark:text-amber-400 hover:underline font-medium"
                          >
                            Amend / Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setGrnPoUid(po.uid);
                              setGrnReceivedQty(
                                String(
                                  Math.max(
                                    1,
                                    (po.lines[0]?.orderedQty || 1) -
                                      (po.lines[0]?.receivedQty || 0),
                                  ),
                                ),
                              );
                              setReceivingSection('receipts');
                              setActiveTab('receiving_invoices');
                              setGrnModalOpen(true);
                            }}
                            className="px-2.5 py-1 rounded bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-semibold"
                          >
                            Receive GRN
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );

  // ═════════════════════════════════════════════════════════════════════════
  // 3. GOODS RECEIVING (GRN) & SUPPLIER INVOICES
  // ═════════════════════════════════════════════════════════════════════════
  const renderReceivingInvoices = () => (
    <div className="p-6 max-w-[1440px] mx-auto space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
            Goods Receiving (GRN) &amp; Supplier Invoices
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Approving a GRN posts a live PURCHASE_RECEIPT into Inventory; capture freight/handling landed costs on supplier bills
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-0.5">
            <button
              type="button"
              onClick={() => setReceivingSection('receipts')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium ${
                receivingSection === 'receipts'
                  ? 'bg-blue-700 text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Goods Receipts ({state.grns.length})
            </button>
            <button
              type="button"
              onClick={() => setReceivingSection('invoices')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium ${
                receivingSection === 'invoices'
                  ? 'bg-blue-700 text-white'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              Supplier Invoices ({state.invoices.length})
            </button>
          </div>

          <button
            type="button"
            onClick={() =>
              receivingSection === 'receipts' ? setGrnModalOpen(true) : setInvModalOpen(true)
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white"
          >
            <Plus className="w-3.5 h-3.5" />
            {receivingSection === 'receipts' ? 'Log Goods Receipt' : 'Capture Supplier Invoice'}
          </button>
        </div>
      </div>

      {receivingSection === 'receipts' ? (
        <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                  <th className="py-2.5 px-4">GRN &amp; PO</th>
                  <th className="py-2.5 px-4">Supplier &amp; Item</th>
                  <th className="py-2.5 px-4">Received vs Ordered</th>
                  <th className="py-2.5 px-4">Batch &amp; Dock Note</th>
                  <th className="py-2.5 px-4">Approval Status</th>
                  <th className="py-2.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {state.grns.map((grn) => (
                  <tr key={grn.uid} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                    <td className="py-3 px-4 font-mono font-semibold">
                      {grn.grnNo}
                      <div className="text-[10px] text-slate-400">PO: {grn.poNo}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900 dark:text-slate-100">
                        {grn.productName}
                      </div>
                      <div className="text-[11px] text-slate-400">{grn.supplierName}</div>
                    </td>
                    <td className="py-3 px-4 font-semibold tabular-nums">
                      {grn.receivedQty} / {grn.orderedQty} {grn.unitCode}
                      <span
                        className={`ml-2 text-[11px] ${
                          grn.isPartial ? 'text-amber-700 dark:text-amber-400' : 'text-emerald-700'
                        }`}
                      >
                        · {grn.isPartial ? 'Partial Receipt' : 'Full Receipt'}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-mono text-[11px]">{grn.batchCode}</div>
                      <div className="text-[11px] text-slate-400">{grn.dockNote}</div>
                    </td>
                    <td className="py-3 px-4 font-semibold">
                      <span
                        className={
                          grn.status === 'APPROVED'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : grn.status === 'REJECTED'
                              ? 'text-rose-600'
                              : 'text-amber-700 dark:text-amber-400'
                        }
                      >
                        {grn.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap space-x-2">
                      {grn.status === 'PENDING_APPROVAL' ? (
                        <>
                          <button
                            type="button"
                            onClick={() => handlers.reviewGoodsReceipt(grn.uid, true, '')}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-semibold"
                          >
                            <PackageCheck className="w-3.5 h-3.5" />
                            Approve &amp; Post Stock
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handlers.reviewGoodsReceipt(grn.uid, false, 'Dock inspection rejected')
                            }
                            className="text-rose-600 hover:underline font-medium"
                          >
                            Reject
                          </button>
                        </>
                      ) : (
                        <span className="text-[11px] text-slate-400">
                          {grn.reviewedBy || 'Completed'}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                  <th className="py-2.5 px-4">Invoice &amp; Vendor Bill</th>
                  <th className="py-2.5 px-4">Supplier &amp; PO</th>
                  <th className="py-2.5 px-4 text-right">Goods + GST</th>
                  <th className="py-2.5 px-4 text-right">Addl. Charges</th>
                  <th className="py-2.5 px-4 text-right">Landed Total</th>
                  <th className="py-2.5 px-4">3-Way Status</th>
                  <th className="py-2.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {state.invoices.map((inv) => (
                  <tr key={inv.uid} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                    <td className="py-3 px-4 font-mono font-semibold">
                      {inv.invoiceNo}
                      <div className="text-[10px] text-slate-400">Bill: {inv.supplierBillNo}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-900 dark:text-slate-100">
                        {inv.supplierName}
                      </div>
                      <div className="text-[11px] font-mono text-slate-400">PO: {inv.poNo}</div>
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums">
                      {formatRupeesFromPaise(inv.goodsSubtotalPaise + inv.gstTaxPaise)}
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums text-slate-500">
                      {formatRupeesFromPaise(inv.freightChargePaise + inv.handlingChargePaise)}
                    </td>
                    <td className="py-3 px-4 text-right font-bold tabular-nums">
                      {formatRupeesFromPaise(inv.grandTotalPaise)}
                    </td>
                    <td className="py-3 px-4">
                      <div
                        className={`font-semibold ${
                          inv.status === 'APPROVED_POSTED'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : inv.status === 'EXCEPTION'
                              ? 'text-rose-600'
                              : 'text-blue-700 dark:text-blue-400'
                        }`}
                      >
                        {inv.status.replace('_', ' ')}
                      </div>
                      {inv.exceptionReason && (
                        <div className="text-[10px] text-rose-600 dark:text-rose-400">
                          {inv.exceptionReason}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap space-x-2">
                      {(inv.status === 'DRAFT' || inv.status === 'EXCEPTION') && (
                        <>
                          <button
                            type="button"
                            onClick={() => handlers.approveAndPostInvoice(inv.uid, true)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-semibold"
                          >
                            <Check className="w-3 h-3" />
                            Approve &amp; Post
                          </button>
                          <button
                            type="button"
                            onClick={() => handlers.approveAndPostInvoice(inv.uid, false)}
                            className="text-rose-600 hover:underline font-medium"
                          >
                            Reject
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );

  // ═════════════════════════════════════════════════════════════════════════
  // 4. PURCHASE HISTORY & APPROVAL AUDIT
  // ═════════════════════════════════════════════════════════════════════════
  const renderHistory = () => (
    <div className="p-6 max-w-[1440px] mx-auto space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
            Purchase History &amp; Approval Audit Trail
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Immutable approval history across PRs, POs, GRNs, and posted supplier invoices · Role: {role}
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            exportCsv(
              'ponmalar_purchase_approvals.csv',
              ['Doc Type', 'Doc No', 'Decision', 'Actor', 'Note', 'Timestamp'],
              state.audits.map((a) => [
                a.docType,
                a.docNo,
                a.decision,
                a.actorName,
                a.note,
                formatDateTime(a.atMs),
              ]),
            )
          }
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
        >
          <Download className="w-3.5 h-3.5" />
          Export Audit CSV
        </button>
      </div>

      <div className="bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                <th className="py-2.5 px-4">Timestamp</th>
                <th className="py-2.5 px-4">Document</th>
                <th className="py-2.5 px-4">Decision</th>
                <th className="py-2.5 px-4">Actor</th>
                <th className="py-2.5 px-4">Audit Note</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {state.audits.map((a) => (
                <tr key={a.uid} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                  <td className="py-2.5 px-4 text-slate-500 tabular-nums">
                    {formatDateTime(a.atMs)}
                  </td>
                  <td className="py-2.5 px-4 font-mono font-semibold">
                    {a.docNo}{' '}
                    <span className="font-sans text-[11px] font-normal text-slate-400">
                      ({a.docType})
                    </span>
                  </td>
                  <td className="py-2.5 px-4 font-semibold">
                    <span
                      className={
                        a.decision === 'REJECTED' || a.decision === 'CANCELLED'
                          ? 'text-rose-600'
                          : 'text-emerald-700 dark:text-emerald-400'
                      }
                    >
                      {a.decision}
                    </span>
                  </td>
                  <td className="py-2.5 px-4 font-medium">{a.actorName}</td>
                  <td className="py-2.5 px-4 text-slate-600 dark:text-slate-300">{a.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {activeTab === 'overview' && renderOverview()}
      {activeTab === 'planning_orders' && renderPlanningOrders()}
      {activeTab === 'receiving_invoices' && renderReceivingInvoices()}
      {activeTab === 'history' && renderHistory()}

      {/* MODAL: NEW PR */}
      {prModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          onMouseDown={(e) => e.target === e.currentTarget && setPrModalOpen(false)}
        >
          <form
            onSubmit={handleSubmitPr}
            className="w-full max-w-md rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 p-5 space-y-3 text-xs"
          >
            <h3 className="text-sm font-semibold">Create Purchase Request (PR)</h3>
            <div>
              <label className="block font-medium mb-1">Product</label>
              <select
                value={prProductUid}
                onChange={(e) => setPrProductUid(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
              >
                {activeProducts.map((p) => (
                  <option key={p.uid} value={p.uid}>
                    {p.name} (On-hand: {p.onHandQty} {p.unitCode})
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block font-medium mb-1">Requested Qty</label>
                <input
                  type="number"
                  min={1}
                  value={prQty}
                  onChange={(e) => setPrQty(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Preferred Supplier</label>
                <select
                  value={prSupplierUid}
                  onChange={(e) => setPrSupplierUid(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                >
                  {activeSuppliers.map((s) => (
                    <option key={s.partyUid} value={s.partyUid}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="block font-medium mb-1">Justification</label>
              <input
                type="text"
                value={prReason}
                onChange={(e) => setPrReason(e.target.value)}
                placeholder="e.g. Weekend pastry surge replenishment"
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
              />
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={() => setPrModalOpen(false)} className="px-3 py-1.5">
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-lg bg-blue-700 text-white font-semibold"
              >
                Submit PR
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: NEW PO */}
      {poModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          onMouseDown={(e) => e.target === e.currentTarget && setPoModalOpen(false)}
        >
          <form
            onSubmit={handleSubmitPo}
            className="w-full max-w-md rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 p-5 space-y-3 text-xs"
          >
            <h3 className="text-sm font-semibold">Issue Purchase Order (PO)</h3>
            <div>
              <label className="block font-medium mb-1">Supplier</label>
              <select
                value={poSupplierUid}
                onChange={(e) => setPoSupplierUid(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
              >
                {activeSuppliers.map((s) => (
                  <option key={s.partyUid} value={s.partyUid}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-medium mb-1">Product</label>
              <select
                value={poProductUid}
                onChange={(e) => setPoProductUid(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
              >
                {activeProducts.map((p) => (
                  <option key={p.uid} value={p.uid}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block font-medium mb-1">Order Qty</label>
                <input
                  type="number"
                  min={1}
                  value={poQty}
                  onChange={(e) => setPoQty(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Unit Cost (₹)</label>
                <input
                  type="number"
                  min={1}
                  value={poCostRupees}
                  onChange={(e) => setPoCostRupees(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                />
              </div>
            </div>
            <div>
              <label className="block font-medium mb-1">Expected Delivery Slot</label>
              <input
                type="text"
                value={poExpected}
                onChange={(e) => setPoExpected(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
              />
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={() => setPoModalOpen(false)} className="px-3 py-1.5">
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-lg bg-blue-700 text-white font-semibold"
              >
                Issue PO
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: PO DETAIL */}
      {inspectPo && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          onMouseDown={(e) => e.target === e.currentTarget && setInspectPo(null)}
        >
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="font-mono text-sm font-bold">{inspectPo.poNo} · Detail</h3>
              <button type="button" onClick={() => setInspectPo(null)}>
                <X className="w-4 h-4 text-slate-400" />
              </button>
            </div>
            <div className="text-slate-500">
              Supplier: <strong className="text-slate-900 dark:text-slate-100">{inspectPo.supplierName}</strong> · ETA {inspectPo.expectedDateLabel}
            </div>
            {inspectPo.lines.map((l) => (
              <div key={l.productUid} className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900 flex justify-between">
                <div>
                  <div className="font-semibold">{l.name}</div>
                  <div className="text-[11px] text-slate-400">
                    Ordered {l.orderedQty} · Received {l.receivedQty} {l.unitCode}
                  </div>
                </div>
                <div className="font-semibold tabular-nums">
                  {formatRupeesFromPaise(l.unitCostPaise * l.orderedQty)}
                </div>
              </div>
            ))}
            <div className="flex justify-between font-bold text-sm pt-2 border-t border-slate-200 dark:border-slate-800">
              <span>PO Grand Total</span>
              <span className="tabular-nums">{formatRupeesFromPaise(inspectPo.totalPaise)}</span>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: AMEND OR CANCEL PO */}
      {amendPo && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          onMouseDown={(e) => e.target === e.currentTarget && setAmendPo(null)}
        >
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 p-5 space-y-3 text-xs">
            <h3 className="text-sm font-semibold">Amend or Cancel · {amendPo.poNo}</h3>
            <div>
              <label className="block font-medium mb-1">Revised Order Qty</label>
              <input
                type="number"
                min={1}
                value={amendQty}
                onChange={(e) => setAmendQty(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Audit Reason</label>
              <input
                type="text"
                value={amendNote}
                onChange={(e) => setAmendNote(e.target.value)}
                placeholder="Supplier stock revision / branch adjustment"
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
              />
            </div>
            <div className="flex justify-between pt-1">
              <button
                type="button"
                onClick={() => {
                  handlers.amendOrCancelOrder(amendPo.uid, 'CANCEL', amendNote);
                  setAmendPo(null);
                }}
                className="px-3 py-1.5 rounded-lg bg-rose-700 text-white font-semibold"
              >
                Cancel PO
              </button>
              <div className="flex gap-2">
                <button type="button" onClick={() => setAmendPo(null)} className="px-2 py-1.5">
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => {
                    handlers.amendOrCancelOrder(
                      amendPo.uid,
                      'AMEND',
                      amendNote,
                      Number(amendQty) || undefined,
                    );
                    setAmendPo(null);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-blue-700 text-white font-semibold"
                >
                  Save Amendment
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: CREATE GRN */}
      {grnModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          onMouseDown={(e) => e.target === e.currentTarget && setGrnModalOpen(false)}
        >
          <form
            onSubmit={handleSubmitGrn}
            className="w-full max-w-md rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 p-5 space-y-3 text-xs"
          >
            <h3 className="text-sm font-semibold">Log Goods Receipt Note (GRN)</h3>
            <div>
              <label className="block font-medium mb-1">Select Open Purchase Order</label>
              <select
                value={grnPoUid}
                onChange={(e) => setGrnPoUid(e.target.value)}
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
              >
                {state.orders
                  .filter((o) => o.status !== 'CANCELLED')
                  .map((po) => (
                    <option key={po.uid} value={po.uid}>
                      {po.poNo} · {po.supplierName} ({po.lines[0]?.name})
                    </option>
                  ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block font-medium mb-1">Qty Received Now</label>
                <input
                  type="number"
                  min={1}
                  value={grnReceivedQty}
                  onChange={(e) => setGrnReceivedQty(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Batch Code</label>
                <input
                  type="text"
                  value={grnBatch}
                  onChange={(e) => setGrnBatch(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono"
                />
              </div>
            </div>
            <div>
              <label className="block font-medium mb-1">Dock Inspection Note</label>
              <input
                type="text"
                value={grnNote}
                onChange={(e) => setGrnNote(e.target.value)}
                placeholder="Temperature & seal verified"
                className="w-full px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
              />
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={() => setGrnModalOpen(false)} className="px-3 py-1.5">
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-lg bg-blue-700 text-white font-semibold"
              >
                Stage GRN
              </button>
            </div>
          </form>
        </div>
      )}

      {/* MODAL: CAPTURE SUPPLIER INVOICE + ADDITIONAL CHARGES */}
      {invModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          onMouseDown={(e) => e.target === e.currentTarget && setInvModalOpen(false)}
        >
          <form
            onSubmit={handleSubmitInvoice}
            className="w-full max-w-md rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 p-5 space-y-3 text-xs"
          >
            <h3 className="text-sm font-semibold">
              Capture Supplier Invoice &amp; Additional Landed Charges
            </h3>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block font-medium mb-1">Reference PO</label>
                <select
                  value={invPoUid}
                  onChange={(e) => setInvPoUid(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                >
                  {state.orders.map((po) => (
                    <option key={po.uid} value={po.uid}>
                      {po.poNo} · {po.supplierName}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium mb-1">Supplier Bill No</label>
                <input
                  type="text"
                  required
                  value={invVendorBill}
                  onChange={(e) => setInvVendorBill(e.target.value)}
                  placeholder="e.g. KHF-GST-4410"
                  className="w-full px-2.5 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block font-medium mb-1">Goods Subtotal (₹)</label>
                <input
                  type="number"
                  value={invGoodsRupees}
                  onChange={(e) => setInvGoodsRupees(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">GST Tax (₹)</label>
                <input
                  type="number"
                  value={invGstRupees}
                  onChange={(e) => setInvGstRupees(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block font-medium mb-1">Freight Charge (₹)</label>
                <input
                  type="number"
                  value={invFreightRupees}
                  onChange={(e) => setInvFreightRupees(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                />
              </div>
              <div>
                <label className="block font-medium mb-1">Handling / Packing (₹)</label>
                <input
                  type="number"
                  value={invHandlingRupees}
                  onChange={(e) => setInvHandlingRupees(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <button type="button" onClick={() => setInvModalOpen(false)} className="px-3 py-1.5">
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-lg bg-blue-700 text-white font-semibold"
              >
                Capture Invoice
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
