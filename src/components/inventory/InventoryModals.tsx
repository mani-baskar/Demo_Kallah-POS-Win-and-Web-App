import { FormEvent, useEffect, useState } from 'react';
import { DesktopModal } from '../DesktopModal';
import {
  InventoryCategory,
  InventoryProduct,
  InventoryUnit,
  StockLedgerEntry,
  StockMovementKind,
  StockPolicy,
  StockReservation,
} from '../../types/inventory';
import { formatDateTime } from '../../utils/formatters';

const INPUT =
  'w-full px-3 py-2 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/30';
const LABEL = 'block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1';
const CANCEL =
  'px-3.5 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800';
const PRIMARY =
  'px-4 py-2 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white';

export function ProductFormModal({
  open,
  existing,
  categories,
  units,
  onClose,
  onSave,
}: {
  open: boolean;
  existing: InventoryProduct | null;
  categories: InventoryCategory[];
  units: InventoryUnit[];
  onClose: () => void;
  onSave: (data: {
    name: string;
    sku: string;
    barcode: string;
    categoryUid: string;
    unitCode: string;
    sellingPriceRupees: number;
    costPriceRupees: number;
    gstPct: number;
    onHandQty: number;
    reorderThreshold: number;
    reorderTargetQty: number;
    socialCaption: string;
    isActive: boolean;
  }) => void;
}) {
  const [name, setName] = useState('');
  const [sku, setSku] = useState('');
  const [barcode, setBarcode] = useState('');
  const [categoryUid, setCategoryUid] = useState('');
  const [unitCode, setUnitCode] = useState('PCS');
  const [sellingPrice, setSellingPrice] = useState('150');
  const [costPrice, setCostPrice] = useState('75');
  const [gstPct, setGstPct] = useState('5');
  const [onHand, setOnHand] = useState('10');
  const [threshold, setThreshold] = useState('5');
  const [target, setTarget] = useState('20');
  const [caption, setCaption] = useState('');
  const [isActive, setIsActive] = useState(true);

  useEffect(() => {
    if (!open) return;
    if (existing) {
      setName(existing.name);
      setSku(existing.sku);
      setBarcode(existing.barcode);
      setCategoryUid(existing.categoryUid);
      setUnitCode(existing.unitCode);
      setSellingPrice(String(Math.round(existing.sellingPricePaise / 100)));
      setCostPrice(String(Math.round(existing.costPricePaise / 100)));
      setGstPct(String(existing.gstPct));
      setOnHand(String(existing.onHandQty));
      setThreshold(String(existing.reorderThreshold));
      setTarget(String(existing.reorderTargetQty));
      setCaption(existing.socialCaption);
      setIsActive(existing.isActive);
    } else {
      setName('');
      setSku(`PB-NEW-${Math.floor(100 + Math.random() * 899)}`);
      setBarcode(`89041200${Math.floor(10000 + Math.random() * 89999)}`);
      setCategoryUid(categories[0]?.uid || '');
      setUnitCode(units[0]?.code || 'PCS');
      setSellingPrice('180');
      setCostPrice('90');
      setGstPct('5');
      setOnHand('12');
      setThreshold('6');
      setTarget('24');
      setCaption('');
      setIsActive(true);
    }
  }, [open, existing, categories, units]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !sku.trim()) return;
    onSave({
      name: name.trim(),
      sku: sku.trim().toUpperCase(),
      barcode: barcode.trim(),
      categoryUid,
      unitCode,
      sellingPriceRupees: Math.max(0, Number(sellingPrice) || 0),
      costPriceRupees: Math.max(0, Number(costPrice) || 0),
      gstPct: Math.max(0, Number(gstPct) || 0),
      onHandQty: Math.round(Number(onHand) || 0),
      reorderThreshold: Math.max(0, Math.round(Number(threshold) || 0)),
      reorderTargetQty: Math.max(1, Math.round(Number(target) || 1)),
      socialCaption: caption.trim(),
      isActive,
    });
  };

  return (
    <DesktopModal
      open={open}
      title={existing ? 'Edit Product Master' : 'Create Inventory Product'}
      subtitle="SKU identity, branch selling & cost price, GST slab, and reorder thresholds."
      onClose={onClose}
    >
      <form onSubmit={submit} className="space-y-3">
        <div>
          <label className={LABEL}>Product Name *</label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g., Red Velvet Pastry Slice"
            className={INPUT}
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={LABEL}>SKU Code *</label>
            <input
              type="text"
              required
              value={sku}
              onChange={(e) => setSku(e.target.value)}
              className={`${INPUT} font-mono uppercase`}
            />
          </div>
          <div>
            <label className={LABEL}>Barcode / EAN</label>
            <input
              type="text"
              value={barcode}
              onChange={(e) => setBarcode(e.target.value)}
              className={`${INPUT} font-mono`}
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={LABEL}>Category</label>
            <select
              value={categoryUid}
              onChange={(e) => setCategoryUid(e.target.value)}
              className={INPUT}
            >
              {categories.map((c) => (
                <option key={c.uid} value={c.uid}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={LABEL}>Base Unit</label>
            <select
              value={unitCode}
              onChange={(e) => setUnitCode(e.target.value)}
              className={INPUT}
            >
              {units.map((u) => (
                <option key={u.uid} value={u.code}>
                  {u.code} · {u.name}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className={LABEL}>Selling Price (₹) *</label>
            <input
              type="number"
              min={0}
              required
              value={sellingPrice}
              onChange={(e) => setSellingPrice(e.target.value)}
              className={`${INPUT} font-mono`}
            />
          </div>
          <div>
            <label className={LABEL}>Cost Price (₹) *</label>
            <input
              type="number"
              min={0}
              required
              value={costPrice}
              onChange={(e) => setCostPrice(e.target.value)}
              className={`${INPUT} font-mono`}
            />
          </div>
          <div>
            <label className={LABEL}>GST (%)</label>
            <select
              value={gstPct}
              onChange={(e) => setGstPct(e.target.value)}
              className={`${INPUT} font-mono`}
            >
              <option value="0">0%</option>
              <option value="5">5%</option>
              <option value="12">12%</option>
              <option value="18">18%</option>
            </select>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-3">
          {!existing && (
            <div>
              <label className={LABEL}>Opening Qty</label>
              <input
                type="number"
                value={onHand}
                onChange={(e) => setOnHand(e.target.value)}
                className={`${INPUT} font-mono`}
              />
            </div>
          )}
          <div>
            <label className={LABEL}>Low-Stock Alert At</label>
            <input
              type="number"
              min={0}
              value={threshold}
              onChange={(e) => setThreshold(e.target.value)}
              className={`${INPUT} font-mono`}
            />
          </div>
          <div>
            <label className={LABEL}>Reorder Target</label>
            <input
              type="number"
              min={1}
              value={target}
              onChange={(e) => setTarget(e.target.value)}
              className={`${INPUT} font-mono`}
            />
          </div>
        </div>
        <div>
          <label className={LABEL}>WhatsApp / Social Share Caption</label>
          <input
            type="text"
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="Short promotional line for catalog sharing"
            className={INPUT}
          />
        </div>
        <label className="flex items-center justify-between px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 cursor-pointer">
          <span className="text-xs font-medium text-slate-800 dark:text-slate-200">
            Active for POS Billing &amp; Transfers
          </span>
          <input
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
            className="h-4 w-4 accent-blue-700"
          />
        </label>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className={CANCEL}>
            Cancel
          </button>
          <button type="submit" className={PRIMARY}>
            {existing ? 'Save Product' : 'Create Product'}
          </button>
        </div>
      </form>
    </DesktopModal>
  );
}

export function CategoryUnitModal({
  mode,
  units,
  onClose,
  onSaveCategory,
  onSaveUnit,
  onSaveConversion,
}: {
  mode: 'category' | 'unit' | 'conversion' | null;
  units: InventoryUnit[];
  onClose: () => void;
  onSaveCategory: (name: string, desc: string, caption: string) => void;
  onSaveUnit: (code: string, name: string, allowDecimals: boolean) => void;
  onSaveConversion: (from: string, to: string, factor: number, note: string) => void;
}) {
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const [caption, setCaption] = useState('');
  const [code, setCode] = useState('');
  const [allowDec, setAllowDec] = useState(false);
  const [fromU, setFromU] = useState('BOX');
  const [toU, setToU] = useState('PCS');
  const [factor, setFactor] = useState('6');

  useEffect(() => {
    if (!mode) return;
    setName('');
    setDesc('');
    setCaption('');
    setCode('');
    setAllowDec(false);
    setFromU(units[1]?.code || 'BOX');
    setToU(units[0]?.code || 'PCS');
    setFactor('6');
  }, [mode, units]);

  if (!mode) return null;

  return (
    <DesktopModal
      open={Boolean(mode)}
      title={
        mode === 'category'
          ? 'Add Product Category'
          : mode === 'unit'
            ? 'Add Measurement Unit'
            : 'Add Unit Conversion'
      }
      onClose={onClose}
    >
      {mode === 'category' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim()) return;
            onSaveCategory(name.trim(), desc.trim(), caption.trim());
            onClose();
          }}
          className="space-y-3"
        >
          <div>
            <label className={LABEL}>Category Name *</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Festive Gift Hampers"
              className={INPUT}
            />
          </div>
          <div>
            <label className={LABEL}>Description</label>
            <input
              type="text"
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              className={INPUT}
            />
          </div>
          <div>
            <label className={LABEL}>Social Caption</label>
            <input
              type="text"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              className={INPUT}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className={CANCEL}>
              Cancel
            </button>
            <button type="submit" className={PRIMARY}>
              Save Category
            </button>
          </div>
        </form>
      )}

      {mode === 'unit' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!code.trim() || !name.trim()) return;
            onSaveUnit(code.trim(), name.trim(), allowDec);
            onClose();
          }}
          className="space-y-3"
        >
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={LABEL}>Unit Code *</label>
              <input
                type="text"
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="e.g., TIN"
                className={`${INPUT} font-mono uppercase`}
              />
            </div>
            <div>
              <label className={LABEL}>Unit Name *</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Metal Tin"
                className={INPUT}
              />
            </div>
          </div>
          <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={allowDec}
              onChange={(e) => setAllowDec(e.target.checked)}
              className="accent-blue-700"
            />
            Allow decimal quantities (e.g., 0.5 kg)
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className={CANCEL}>
              Cancel
            </button>
            <button type="submit" className={PRIMARY}>
              Save Unit
            </button>
          </div>
        </form>
      )}

      {mode === 'conversion' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (fromU === toU) return;
            onSaveConversion(fromU, toU, Math.max(0.01, Number(factor) || 1), desc.trim());
            onClose();
          }}
          className="space-y-3"
        >
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className={LABEL}>1 From Unit</label>
              <select value={fromU} onChange={(e) => setFromU(e.target.value)} className={INPUT}>
                {units.map((u) => (
                  <option key={u.uid} value={u.code}>
                    {u.code}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={LABEL}>Equals Factor *</label>
              <input
                type="number"
                step="any"
                min={0.01}
                required
                value={factor}
                onChange={(e) => setFactor(e.target.value)}
                className={`${INPUT} font-mono`}
              />
            </div>
            <div>
              <label className={LABEL}>To Unit</label>
              <select value={toU} onChange={(e) => setToU(e.target.value)} className={INPUT}>
                {units.map((u) => (
                  <option key={u.uid} value={u.code}>
                    {u.code}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className={LABEL}>Conversion Note</label>
            <input
              type="text"
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              placeholder="e.g., Standard cake box pack"
              className={INPUT}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className={CANCEL}>
              Cancel
            </button>
            <button type="submit" className={PRIMARY}>
              Save Conversion
            </button>
          </div>
        </form>
      )}
    </DesktopModal>
  );
}

export function ReservationModal({
  open,
  products,
  onClose,
  onSave,
}: {
  open: boolean;
  products: InventoryProduct[];
  onClose: () => void;
  onSave: (
    productUid: string,
    qty: number,
    purpose: StockReservation['purpose'],
    note: string,
  ) => void;
}) {
  const [productUid, setProductUid] = useState('');
  const [qty, setQty] = useState('2');
  const [purpose, setPurpose] = useState<StockReservation['purpose']>('PRE_ORDER');
  const [note, setNote] = useState('');

  useEffect(() => {
    if (!open) return;
    setProductUid(products[0]?.uid || '');
    setQty('2');
    setPurpose('PRE_ORDER');
    setNote('');
  }, [open, products]);

  return (
    <DesktopModal
      open={open}
      title="Reserve Branch Stock"
      subtitle="Hold available inventory for pre-orders, corporate bookings, or branch transfers."
      onClose={onClose}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!productUid || !note.trim()) return;
          onSave(productUid, Math.max(1, Math.round(Number(qty) || 1)), purpose, note.trim());
          onClose();
        }}
        className="space-y-3"
      >
        <div>
          <label className={LABEL}>Product *</label>
          <select
            value={productUid}
            onChange={(e) => setProductUid(e.target.value)}
            className={INPUT}
          >
            {products.map((p) => (
              <option key={p.uid} value={p.uid}>
                {p.name} (On Hand: {p.onHandQty})
              </option>
            ))}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={LABEL}>Reserve Qty *</label>
            <input
              type="number"
              min={1}
              required
              value={qty}
              onChange={(e) => setQty(e.target.value)}
              className={`${INPUT} font-mono`}
            />
          </div>
          <div>
            <label className={LABEL}>Purpose</label>
            <select
              value={purpose}
              onChange={(e) => setPurpose(e.target.value as StockReservation['purpose'])}
              className={INPUT}
            >
              <option value="PRE_ORDER">Customer Pre-Order</option>
              <option value="CORPORATE_HOLD">Corporate Hold</option>
              <option value="TRANSFER">Branch Transfer</option>
            </select>
          </div>
        </div>
        <div>
          <label className={LABEL}>Reservation Note *</label>
          <input
            type="text"
            required
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Pickup time, customer or destination branch..."
            className={INPUT}
          />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className={CANCEL}>
            Cancel
          </button>
          <button type="submit" className={PRIMARY}>
            Create Reservation
          </button>
        </div>
      </form>
    </DesktopModal>
  );
}

export function ManualMovementModal({
  open,
  products,
  onClose,
  onPost,
}: {
  open: boolean;
  products: InventoryProduct[];
  onClose: () => void;
  onPost: (params: {
    kind: StockMovementKind;
    productUid: string;
    qtyDelta: number;
    documentNo: string;
    sourceModule: string;
    note: string;
    idempotencyKey: string;
  }) => boolean;
}) {
  const [kind, setKind] = useState<StockMovementKind>('PURCHASE_RECEIPT');
  const [productUid, setProductUid] = useState('');
  const [qty, setQty] = useState('10');
  const [docNo, setDocNo] = useState('');
  const [note, setNote] = useState('');

  useEffect(() => {
    if (!open) return;
    setKind('PURCHASE_RECEIPT');
    setProductUid(products[0]?.uid || '');
    setQty('10');
    setDocNo(`GRN-2026-${Math.floor(320 + Math.random() * 600)}`);
    setNote('');
  }, [open, products]);

  const isOutbound =
    kind === 'SALE_POST' || kind === 'PURCHASE_RETURN' || kind === 'TRANSFER_OUT';

  const sourceMap: Record<StockMovementKind, string> = {
    SALE_POST: 'Sales & Billing',
    PURCHASE_RECEIPT: 'Purchase',
    SALE_RETURN: 'Returns & Refunds',
    PURCHASE_RETURN: 'Purchase',
    TRANSFER_OUT: 'Branches',
    TRANSFER_IN: 'Branches',
    ADJUSTMENT: 'Inventory & Stock',
  };

  return (
    <DesktopModal
      open={open}
      title="Post Idempotent Stock Movement"
      subtitle="Supports all 6 canonical Kallah POS stock ledger postings with duplicate-key protection."
      onClose={onClose}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!productUid || !docNo.trim()) return;
          const abs = Math.max(1, Math.round(Number(qty) || 1));
          const ok = onPost({
            kind,
            productUid,
            qtyDelta: isOutbound ? -abs : abs,
            documentNo: docNo.trim().toUpperCase(),
            sourceModule: sourceMap[kind],
            note: note.trim() || `${kind} posted`,
            idempotencyKey: `${kind}:${docNo.trim().toUpperCase()}:${productUid}`,
          });
          if (ok) onClose();
        }}
        className="space-y-3"
      >
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={LABEL}>Movement Kind *</label>
            <select
              value={kind}
              onChange={(e) => setKind(e.target.value as StockMovementKind)}
              className={INPUT}
            >
              <option value="PURCHASE_RECEIPT">Purchase Receipt (+)</option>
              <option value="SALE_POST">Sale Post (-)</option>
              <option value="SALE_RETURN">Sale Return (+)</option>
              <option value="PURCHASE_RETURN">Purchase Return (-)</option>
              <option value="TRANSFER_IN">Branch Transfer In (+)</option>
              <option value="TRANSFER_OUT">Branch Transfer Out (-)</option>
            </select>
          </div>
          <div>
            <label className={LABEL}>Source Document No *</label>
            <input
              type="text"
              required
              value={docNo}
              onChange={(e) => setDocNo(e.target.value)}
              className={`${INPUT} font-mono uppercase`}
            />
          </div>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <div className="col-span-2">
            <label className={LABEL}>Product *</label>
            <select
              value={productUid}
              onChange={(e) => setProductUid(e.target.value)}
              className={INPUT}
            >
              {products.map((p) => (
                <option key={p.uid} value={p.uid}>
                  {p.name} (On Hand: {p.onHandQty})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={LABEL}>Qty ({isOutbound ? 'Out' : 'In'}) *</label>
            <input
              type="number"
              min={1}
              required
              value={qty}
              onChange={(e) => setQty(e.target.value)}
              className={`${INPUT} font-mono`}
            />
          </div>
        </div>
        <div>
          <label className={LABEL}>Posting Note</label>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Batch or dispatch reference note..."
            className={INPUT}
          />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className={CANCEL}>
            Cancel
          </button>
          <button type="submit" className={PRIMARY}>
            Post to Ledger
          </button>
        </div>
      </form>
    </DesktopModal>
  );
}

export function SourceDocumentModal({
  entry,
  productName,
  onClose,
}: {
  entry: StockLedgerEntry | null;
  productName: string;
  onClose: () => void;
}) {
  if (!entry) return null;
  return (
    <DesktopModal
      open={Boolean(entry)}
      title={`Source Document · ${entry.documentNo}`}
      subtitle={`Owner Module: ${entry.sourceModule}`}
      onClose={onClose}
    >
      <dl className="grid grid-cols-2 gap-3 text-xs">
        <div>
          <dt className="text-[11px] text-slate-400">Movement Kind</dt>
          <dd className="font-mono font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
            {entry.kind}
          </dd>
        </div>
        <div>
          <dt className="text-[11px] text-slate-400">Idempotency Key</dt>
          <dd className="font-mono text-[11px] text-blue-700 dark:text-blue-400 mt-0.5 break-all">
            {entry.idempotencyKey}
          </dd>
        </div>
        <div className="col-span-2">
          <dt className="text-[11px] text-slate-400">Product</dt>
          <dd className="font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
            {productName}
          </dd>
        </div>
        <div>
          <dt className="text-[11px] text-slate-400">Quantity Delta</dt>
          <dd
            className={`font-mono font-bold mt-0.5 ${
              entry.qtyDelta >= 0
                ? 'text-emerald-700 dark:text-emerald-400'
                : 'text-red-600 dark:text-red-400'
            }`}
          >
            {entry.qtyDelta >= 0 ? `+${entry.qtyDelta}` : entry.qtyDelta}
          </dd>
        </div>
        <div>
          <dt className="text-[11px] text-slate-400">Balance After Posting</dt>
          <dd className="font-mono font-bold text-slate-900 dark:text-slate-100 mt-0.5">
            {entry.balanceAfter}
          </dd>
        </div>
        <div className="col-span-2">
          <dt className="text-[11px] text-slate-400">Audit Note</dt>
          <dd className="text-slate-700 dark:text-slate-300 mt-0.5">{entry.note}</dd>
        </div>
        <div>
          <dt className="text-[11px] text-slate-400">Posted By</dt>
          <dd className="text-slate-700 dark:text-slate-300 mt-0.5">{entry.actorName}</dd>
        </div>
        <div>
          <dt className="text-[11px] text-slate-400">Timestamp</dt>
          <dd className="font-mono text-slate-700 dark:text-slate-300 mt-0.5">
            {formatDateTime(entry.eventMs)}
          </dd>
        </div>
      </dl>
      <div className="flex justify-end pt-2">
        <button type="button" onClick={onClose} className={PRIMARY}>
          Close
        </button>
      </div>
    </DesktopModal>
  );
}

export function StockPolicyModal({
  open,
  policy,
  onClose,
  onSave,
}: {
  open: boolean;
  policy: StockPolicy;
  onClose: () => void;
  onSave: (allowNegative: boolean, varianceLimit: number, leadDays: number) => void;
}) {
  const [allowNeg, setAllowNeg] = useState(policy.allowNegativeOnSale);
  const [limit, setLimit] = useState(String(policy.requireSupervisorAboveVariance));
  const [lead, setLead] = useState(String(policy.defaultLeadDays));

  useEffect(() => {
    if (!open) return;
    setAllowNeg(policy.allowNegativeOnSale);
    setLimit(String(policy.requireSupervisorAboveVariance));
    setLead(String(policy.defaultLeadDays));
  }, [open, policy]);

  return (
    <DesktopModal
      open={open}
      title="Branch Stock Control Policy"
      subtitle="Configure negative stock tolerance and supervisor variance review rules."
      onClose={onClose}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSave(allowNeg, Number(limit) || 10, Number(lead) || 2);
          onClose();
        }}
        className="space-y-3.5"
      >
        <label className="flex items-center justify-between px-3 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 cursor-pointer">
          <div>
            <div className="text-xs font-medium text-slate-900 dark:text-slate-100">
              Allow Negative Balance on Counter Sale
            </div>
            <div className="text-[11px] text-slate-500">
              Permits billing during oven batch lag and flags SKU in Attention Strip
            </div>
          </div>
          <input
            type="checkbox"
            checked={allowNeg}
            onChange={(e) => setAllowNeg(e.target.checked)}
            className="h-4 w-4 accent-blue-700"
          />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={LABEL}>Supervisor Review Above Variance (± units)</label>
            <input
              type="number"
              min={1}
              value={limit}
              onChange={(e) => setLimit(e.target.value)}
              className={`${INPUT} font-mono`}
            />
          </div>
          <div>
            <label className={LABEL}>Default Replenishment Lead Days</label>
            <input
              type="number"
              min={1}
              value={lead}
              onChange={(e) => setLead(e.target.value)}
              className={`${INPUT} font-mono`}
            />
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className={CANCEL}>
            Cancel
          </button>
          <button type="submit" className={PRIMARY}>
            Save Policy
          </button>
        </div>
      </form>
    </DesktopModal>
  );
}
