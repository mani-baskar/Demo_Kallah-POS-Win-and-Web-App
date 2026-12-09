import { FormEvent, useEffect, useState } from 'react';
import { DesktopModal } from '../DesktopModal';
import {
  InboundCatalogProposal,
  PurchaseCoordination,
  RawMaterialProduct,
  ShipmentProposal,
  SupplierCatalogOffer,
  SupplierProfile,
  SupplierTerms,
} from '../../types/suppliers';
import { formatRupeesFromPaise as formatRupees } from '../../utils/formatters';

const INPUT_CLS =
  'w-full px-3 py-2 rounded-lg text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/30';
const LABEL_CLS = 'block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1';
const BTN_CANCEL =
  'px-3.5 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800';
const BTN_PRIMARY =
  'px-4 py-2 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white disabled:opacity-40';

// 1. Add / Edit Supplier
export function SupplierFormModal({
  open,
  existing,
  onClose,
  onSave,
}: {
  open: boolean;
  existing: SupplierProfile | null;
  onClose: () => void;
  onSave: (data: {
    name: string;
    phone: string;
    taxNumber: string;
    address: string;
    category: string;
    isActive: boolean;
  }) => void;
}) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [taxNumber, setTaxNumber] = useState('');
  const [address, setAddress] = useState('');
  const [category, setCategory] = useState('Flour & Grains');
  const [isActive, setIsActive] = useState(true);

  useEffect(() => {
    if (!open) return;
    if (existing) {
      setName(existing.name);
      setPhone(existing.phone);
      setTaxNumber(existing.taxNumber);
      setAddress(existing.address);
      setCategory(existing.category);
      setIsActive(existing.isActive);
    } else {
      setName('');
      setPhone('+91 ');
      setTaxNumber('');
      setAddress('');
      setCategory('Flour & Grains');
      setIsActive(true);
    }
  }, [open, existing]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSave({
      name: name.trim(),
      phone: phone.trim(),
      taxNumber: taxNumber.trim().toUpperCase(),
      address: address.trim(),
      category: category.trim() || 'General Supplies',
      isActive,
    });
  };

  return (
    <DesktopModal
      open={open}
      title={existing ? 'Edit Supplier Profile' : 'Add New Supplier'}
      subtitle="Configure vendor details, GSTIN, and Anna Nagar branch sourcing eligibility."
      onClose={onClose}
    >
      <form onSubmit={submit} className="space-y-3.5">
        <div>
          <label className={LABEL_CLS}>Supplier Business Name *</label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g., Kaveri Dairy & Creamery Co."
            className={INPUT_CLS}
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={LABEL_CLS}>Supply Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className={INPUT_CLS}
            >
              <option>Flour &amp; Grains</option>
              <option>Dairy &amp; Fats</option>
              <option>Chocolate &amp; Cocoa</option>
              <option>Packaging</option>
              <option>Dry Fruits &amp; Spices</option>
              <option>Baking Ingredients</option>
              <option>Sweeteners</option>
            </select>
          </div>
          <div>
            <label className={LABEL_CLS}>Phone</label>
            <input
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98401 00000"
              className={INPUT_CLS}
            />
          </div>
        </div>
        <div>
          <label className={LABEL_CLS}>GSTIN / Tax Number</label>
          <input
            type="text"
            value={taxNumber}
            onChange={(e) => setTaxNumber(e.target.value)}
            placeholder="33AAACS4829K1Z4"
            className={`${INPUT_CLS} font-mono uppercase`}
          />
        </div>
        <div>
          <label className={LABEL_CLS}>Dispatch / Office Address</label>
          <textarea
            rows={2}
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="Industrial Estate / Wholesale Market address"
            className={INPUT_CLS}
          />
        </div>
        <label className="flex items-center justify-between px-3 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 cursor-pointer">
          <div>
            <div className="text-xs font-medium text-slate-800 dark:text-slate-200">
              Active &amp; Branch Eligible
            </div>
            <div className="text-[11px] text-slate-500">
              Allow purchase orders and RFQ sourcing for this branch
            </div>
          </div>
          <input
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
            className="h-4 w-4 rounded accent-blue-700"
          />
        </label>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className={BTN_CANCEL}>
            Cancel
          </button>
          <button type="submit" className={BTN_PRIMARY}>
            {existing ? 'Save Changes' : 'Create Supplier'}
          </button>
        </div>
      </form>
    </DesktopModal>
  );
}

// 2. Relationship Terms
export function RelationshipTermsModal({
  open,
  supplier,
  existing,
  onClose,
  onSave,
}: {
  open: boolean;
  supplier: SupplierProfile | null;
  existing?: SupplierTerms;
  onClose: () => void;
  onSave: (partyUid: string, paymentTerms: string, creditLimitRupees: number, returnPolicy: string) => void;
}) {
  const [paymentTerms, setPaymentTerms] = useState('');
  const [creditLimit, setCreditLimit] = useState('');
  const [returnPolicy, setReturnPolicy] = useState('');

  useEffect(() => {
    if (!open) return;
    setPaymentTerms(existing?.paymentTerms || 'Net 21 Days');
    setCreditLimit(existing ? String(Math.round(existing.creditLimitPaise / 100)) : '200000');
    setReturnPolicy(existing?.returnPolicy || '');
  }, [open, existing]);

  if (!supplier) return null;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!paymentTerms.trim()) return;
    onSave(
      supplier.partyUid,
      paymentTerms.trim(),
      Math.max(0, Number(creditLimit) || 0),
      returnPolicy.trim(),
    );
  };

  return (
    <DesktopModal
      open={open}
      title={`Relationship Terms · ${supplier.name}`}
      subtitle="Commercial credit limit, settlement window, and return policy."
      onClose={onClose}
    >
      <form onSubmit={submit} className="space-y-3.5">
        <div>
          <label className={LABEL_CLS}>Payment Terms *</label>
          <input
            type="text"
            required
            value={paymentTerms}
            onChange={(e) => setPaymentTerms(e.target.value)}
            placeholder="e.g., Net 21 Days · 1% early discount"
            className={INPUT_CLS}
          />
        </div>
        <div>
          <label className={LABEL_CLS}>Credit Limit (₹) *</label>
          <input
            type="number"
            min={0}
            required
            value={creditLimit}
            onChange={(e) => setCreditLimit(e.target.value)}
            className={`${INPUT_CLS} font-mono`}
          />
        </div>
        <div>
          <label className={LABEL_CLS}>Return &amp; Replacement Policy</label>
          <textarea
            rows={2}
            value={returnPolicy}
            onChange={(e) => setReturnPolicy(e.target.value)}
            placeholder="Damaged or out-of-spec lots replaced within 48 hours"
            className={INPUT_CLS}
          />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className={BTN_CANCEL}>
            Cancel
          </button>
          <button type="submit" className={BTN_PRIMARY}>
            Save Terms
          </button>
        </div>
      </form>
    </DesktopModal>
  );
}

// 3. Add Supplier Catalog Offer
export function CatalogOfferModal({
  open,
  suppliers,
  products,
  defaultSupplierUid,
  onClose,
  onSave,
}: {
  open: boolean;
  suppliers: SupplierProfile[];
  products: RawMaterialProduct[];
  defaultSupplierUid?: string;
  onClose: () => void;
  onSave: (data: {
    supplierUid: string;
    productUid: string;
    unitPriceRupees: number;
    estFreightRupees: number;
    estTaxRupees: number;
    moq: number;
    leadDays: number;
  }) => void;
}) {
  const [supplierUid, setSupplierUid] = useState('');
  const [productUid, setProductUid] = useState('');
  const [unitPrice, setUnitPrice] = useState('2200');
  const [freight, setFreight] = useState('60');
  const [tax, setTax] = useState('110');
  const [moq, setMoq] = useState('10');
  const [leadDays, setLeadDays] = useState('1');

  useEffect(() => {
    if (!open) return;
    setSupplierUid(defaultSupplierUid || suppliers[0]?.partyUid || '');
    setProductUid(products[0]?.productUid || '');
    setUnitPrice('2200');
    setFreight('60');
    setTax('110');
    setMoq('10');
    setLeadDays('1');
  }, [open, defaultSupplierUid, suppliers, products]);

  const landedPaise = Math.round(
    ((Number(unitPrice) || 0) + (Number(freight) || 0) + (Number(tax) || 0)) * 100,
  );

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!supplierUid || !productUid) return;
    onSave({
      supplierUid,
      productUid,
      unitPriceRupees: Math.max(1, Number(unitPrice) || 0),
      estFreightRupees: Math.max(0, Number(freight) || 0),
      estTaxRupees: Math.max(0, Number(tax) || 0),
      moq: Math.max(1, Math.round(Number(moq) || 1)),
      leadDays: Math.max(0, Math.round(Number(leadDays) || 0)),
    });
  };

  return (
    <DesktopModal
      open={open}
      title="Add Supplier Catalog Offer"
      subtitle="Link a product with base rate, freight, tax, MOQ, and lead time."
      onClose={onClose}
    >
      <form onSubmit={submit} className="space-y-3.5">
        <div>
          <label className={LABEL_CLS}>Supplier *</label>
          <select
            value={supplierUid}
            onChange={(e) => setSupplierUid(e.target.value)}
            className={INPUT_CLS}
          >
            {suppliers.map((s) => (
              <option key={s.partyUid} value={s.partyUid}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className={LABEL_CLS}>Raw Material / Product *</label>
          <select
            value={productUid}
            onChange={(e) => setProductUid(e.target.value)}
            className={INPUT_CLS}
          >
            {products.map((p) => (
              <option key={p.productUid} value={p.productUid}>
                {p.name} ({p.sku})
              </option>
            ))}
          </select>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className={LABEL_CLS}>Base Price (₹) *</label>
            <input
              type="number"
              min={1}
              required
              value={unitPrice}
              onChange={(e) => setUnitPrice(e.target.value)}
              className={`${INPUT_CLS} font-mono`}
            />
          </div>
          <div>
            <label className={LABEL_CLS}>Est. Freight (₹)</label>
            <input
              type="number"
              min={0}
              value={freight}
              onChange={(e) => setFreight(e.target.value)}
              className={`${INPUT_CLS} font-mono`}
            />
          </div>
          <div>
            <label className={LABEL_CLS}>Est. Tax (₹)</label>
            <input
              type="number"
              min={0}
              value={tax}
              onChange={(e) => setTax(e.target.value)}
              className={`${INPUT_CLS} font-mono`}
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={LABEL_CLS}>Minimum Order Qty *</label>
            <input
              type="number"
              min={1}
              required
              value={moq}
              onChange={(e) => setMoq(e.target.value)}
              className={`${INPUT_CLS} font-mono`}
            />
          </div>
          <div>
            <label className={LABEL_CLS}>Lead Days</label>
            <input
              type="number"
              min={0}
              max={365}
              value={leadDays}
              onChange={(e) => setLeadDays(e.target.value)}
              className={`${INPUT_CLS} font-mono`}
            />
          </div>
        </div>
        <div className="px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
          <span className="text-slate-500">Computed Estimated Landed Cost</span>
          <span className="font-mono font-bold text-slate-900 dark:text-slate-100">
            {formatRupees(landedPaise)}
          </span>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className={BTN_CANCEL}>
            Cancel
          </button>
          <button type="submit" className={BTN_PRIMARY}>
            Save Catalog Offer
          </button>
        </div>
      </form>
    </DesktopModal>
  );
}

// 4. Submit Inbound Catalog Proposal
export function InboundProposalModal({
  open,
  suppliers,
  products,
  defaultSupplierUid,
  onClose,
  onSubmitProposal,
}: {
  open: boolean;
  suppliers: SupplierProfile[];
  products: RawMaterialProduct[];
  defaultSupplierUid?: string;
  onClose: () => void;
  onSubmitProposal: (data: {
    supplierUid: string;
    productUid: string;
    proposedRateRupees: number;
    estFreightRupees: number;
    estTaxRupees: number;
    moq: number;
    leadDays: number;
    note: string;
  }) => void;
}) {
  const [supplierUid, setSupplierUid] = useState('');
  const [productUid, setProductUid] = useState('');
  const [rate, setRate] = useState('2100');
  const [freight, setFreight] = useState('60');
  const [tax, setTax] = useState('105');
  const [moq, setMoq] = useState('10');
  const [leadDays, setLeadDays] = useState('1');
  const [note, setNote] = useState('');

  useEffect(() => {
    if (!open) return;
    setSupplierUid(defaultSupplierUid || suppliers[0]?.partyUid || '');
    setProductUid(products[0]?.productUid || '');
    setRate('2100');
    setFreight('60');
    setTax('105');
    setMoq('10');
    setLeadDays('1');
    setNote('');
  }, [open, defaultSupplierUid, suppliers, products]);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!supplierUid || !productUid || !note.trim()) return;
    onSubmitProposal({
      supplierUid,
      productUid,
      proposedRateRupees: Math.max(1, Number(rate) || 0),
      estFreightRupees: Math.max(0, Number(freight) || 0),
      estTaxRupees: Math.max(0, Number(tax) || 0),
      moq: Math.max(1, Math.round(Number(moq) || 1)),
      leadDays: Math.max(0, Math.round(Number(leadDays) || 1)),
      note: note.trim(),
    });
  };

  return (
    <DesktopModal
      open={open}
      title="Log Inbound Catalog Proposal"
      subtitle="Submit a supplier-proposed price update for supervisor catalog review."
      onClose={onClose}
    >
      <form onSubmit={submit} className="space-y-3.5">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={LABEL_CLS}>Supplier *</label>
            <select
              value={supplierUid}
              onChange={(e) => setSupplierUid(e.target.value)}
              className={INPUT_CLS}
            >
              {suppliers.map((s) => (
                <option key={s.partyUid} value={s.partyUid}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={LABEL_CLS}>Product *</label>
            <select
              value={productUid}
              onChange={(e) => setProductUid(e.target.value)}
              className={INPUT_CLS}
            >
              {products.map((p) => (
                <option key={p.productUid} value={p.productUid}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className={LABEL_CLS}>Proposed Rate (₹) *</label>
            <input
              type="number"
              min={1}
              required
              value={rate}
              onChange={(e) => setRate(e.target.value)}
              className={`${INPUT_CLS} font-mono`}
            />
          </div>
          <div>
            <label className={LABEL_CLS}>Est. Freight (₹)</label>
            <input
              type="number"
              min={0}
              value={freight}
              onChange={(e) => setFreight(e.target.value)}
              className={`${INPUT_CLS} font-mono`}
            />
          </div>
          <div>
            <label className={LABEL_CLS}>Est. Tax (₹)</label>
            <input
              type="number"
              min={0}
              value={tax}
              onChange={(e) => setTax(e.target.value)}
              className={`${INPUT_CLS} font-mono`}
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={LABEL_CLS}>MOQ</label>
            <input
              type="number"
              min={1}
              value={moq}
              onChange={(e) => setMoq(e.target.value)}
              className={`${INPUT_CLS} font-mono`}
            />
          </div>
          <div>
            <label className={LABEL_CLS}>Lead Days</label>
            <input
              type="number"
              min={0}
              value={leadDays}
              onChange={(e) => setLeadDays(e.target.value)}
              className={`${INPUT_CLS} font-mono`}
            />
          </div>
        </div>
        <div>
          <label className={LABEL_CLS}>Proposal Note *</label>
          <textarea
            rows={2}
            required
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g., Seasonal bulk flour discount effective this week"
            className={INPUT_CLS}
          />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className={BTN_CANCEL}>
            Cancel
          </button>
          <button type="submit" className={BTN_PRIMARY}>
            Submit for Review
          </button>
        </div>
      </form>
    </DesktopModal>
  );
}

// 5. Review Inbound Proposal (Approve / Reject)
export function ReviewInboundModal({
  proposal,
  approve,
  onClose,
  onConfirm,
}: {
  proposal: InboundCatalogProposal | null;
  approve: boolean;
  onClose: () => void;
  onConfirm: (proposalUid: string, approve: boolean, reviewNote: string) => void;
}) {
  const [note, setNote] = useState('');
  useEffect(() => {
    if (proposal) {
      setNote(
        approve
          ? 'Approved and promoted to active branch catalog.'
          : 'Rate exceeds target landed cost threshold.',
      );
    }
  }, [proposal, approve]);

  if (!proposal) return null;

  return (
    <DesktopModal
      open={Boolean(proposal)}
      title={`${approve ? 'Approve' : 'Reject'} Proposal · ${proposal.documentNo}`}
      subtitle={
        approve
          ? 'Approving activates this rate as an ACTIVE catalog offer immediately.'
          : 'Rejecting closes this inbound catalog proposal with an audit note.'
      }
      onClose={onClose}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!note.trim()) return;
          onConfirm(proposal.recordUid, approve, note.trim());
        }}
        className="space-y-3.5"
      >
        <div>
          <label className={LABEL_CLS}>Supervisor Review Note *</label>
          <textarea
            rows={3}
            required
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className={INPUT_CLS}
          />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className={BTN_CANCEL}>
            Cancel
          </button>
          <button
            type="submit"
            className={`px-4 py-2 rounded-lg text-xs font-semibold text-white ${
              approve ? 'bg-emerald-700 hover:bg-emerald-800' : 'bg-red-600 hover:bg-red-700'
            }`}
          >
            {approve ? 'Approve & Activate' : 'Reject Proposal'}
          </button>
        </div>
      </form>
    </DesktopModal>
  );
}

// 6. Prepare RFQ
export function PrepareRfqModal({
  open,
  products,
  onClose,
  onSave,
}: {
  open: boolean;
  products: RawMaterialProduct[];
  onClose: () => void;
  onSave: (productUid: string, requiredQty: number, notes: string) => void;
}) {
  const [productUid, setProductUid] = useState('');
  const [qty, setQty] = useState('20');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!open) return;
    setProductUid(products[0]?.productUid || '');
    setQty('20');
    setNotes('');
  }, [open, products]);

  return (
    <DesktopModal
      open={open}
      title="Prepare Request for Quotation (RFQ)"
      subtitle="Specify required quantity and delivery specs for supplier quote collection."
      onClose={onClose}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!productUid || !notes.trim()) return;
          onSave(productUid, Math.max(1, Math.round(Number(qty) || 1)), notes.trim());
        }}
        className="space-y-3.5"
      >
        <div>
          <label className={LABEL_CLS}>Raw Material / Product *</label>
          <select
            value={productUid}
            onChange={(e) => setProductUid(e.target.value)}
            className={INPUT_CLS}
          >
            {products.map((p) => (
              <option key={p.productUid} value={p.productUid}>
                {p.name} ({p.unitLabel})
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className={LABEL_CLS}>Required Quantity *</label>
          <input
            type="number"
            min={1}
            required
            value={qty}
            onChange={(e) => setQty(e.target.value)}
            className={`${INPUT_CLS} font-mono`}
          />
        </div>
        <div>
          <label className={LABEL_CLS}>RFQ Specifications &amp; Notes *</label>
          <textarea
            rows={3}
            required
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Grade requirements, delivery window, batch shelf-life expectations..."
            className={INPUT_CLS}
          />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className={BTN_CANCEL}>
            Cancel
          </button>
          <button type="submit" className={BTN_PRIMARY}>
            Create RFQ
          </button>
        </div>
      </form>
    </DesktopModal>
  );
}

// 7. Select Catalog Offer
export function SelectOfferModal({
  offer,
  supplierName,
  productName,
  onClose,
  onConfirm,
}: {
  offer: SupplierCatalogOffer | null;
  supplierName: string;
  productName: string;
  onClose: () => void;
  onConfirm: (offer: SupplierCatalogOffer, decisionNote: string) => void;
}) {
  const [note, setNote] = useState('');
  useEffect(() => {
    if (offer) {
      setNote('Selected based on optimal landed cost and reliable lead time.');
    }
  }, [offer]);

  if (!offer) return null;
  const landed = offer.unitPricePaise + offer.estFreightPaise + offer.estTaxPaise;

  return (
    <DesktopModal
      open={Boolean(offer)}
      title="Select Winning Supplier Offer"
      subtitle={`${productName} · ${supplierName} · Landed ${formatRupees(landed)}`}
      onClose={onClose}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!note.trim()) return;
          onConfirm(offer, note.trim());
        }}
        className="space-y-3.5"
      >
        <div>
          <label className={LABEL_CLS}>Sourcing Decision Note *</label>
          <textarea
            rows={2}
            required
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className={INPUT_CLS}
          />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className={BTN_CANCEL}>
            Cancel
          </button>
          <button type="submit" className={BTN_PRIMARY}>
            Confirm Offer Selection
          </button>
        </div>
      </form>
    </DesktopModal>
  );
}

// 8. Request PO Confirmation
export function RequestPoConfirmModal({
  open,
  suppliers,
  defaultSupplierUid,
  onClose,
  onSave,
}: {
  open: boolean;
  suppliers: SupplierProfile[];
  defaultSupplierUid?: string;
  onClose: () => void;
  onSave: (supplierUid: string, poRef: string, requestNote: string) => void;
}) {
  const [supplierUid, setSupplierUid] = useState('');
  const [poRef, setPoRef] = useState('');
  const [note, setNote] = useState('');

  useEffect(() => {
    if (!open) return;
    setSupplierUid(defaultSupplierUid || suppliers[0]?.partyUid || '');
    setPoRef(`PO-2026-${Math.floor(420 + Math.random() * 79)}`);
    setNote('');
  }, [open, defaultSupplierUid, suppliers]);

  return (
    <DesktopModal
      open={open}
      title="Request PO Confirmation"
      subtitle="Initiate purchase order confirmation with supplier for dispatch tracking."
      onClose={onClose}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!supplierUid || !poRef.trim() || !note.trim()) return;
          onSave(supplierUid, poRef.trim().toUpperCase(), note.trim());
        }}
        className="space-y-3.5"
      >
        <div>
          <label className={LABEL_CLS}>Supplier *</label>
          <select
            value={supplierUid}
            onChange={(e) => setSupplierUid(e.target.value)}
            className={INPUT_CLS}
          >
            {suppliers.map((s) => (
              <option key={s.partyUid} value={s.partyUid}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className={LABEL_CLS}>PO Reference *</label>
          <input
            type="text"
            required
            value={poRef}
            onChange={(e) => setPoRef(e.target.value)}
            className={`${INPUT_CLS} font-mono`}
          />
        </div>
        <div>
          <label className={LABEL_CLS}>Order &amp; Delivery Request Note *</label>
          <textarea
            rows={3}
            required
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Quantities, preferred dock slot, temperature/packaging instructions..."
            className={INPUT_CLS}
          />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className={BTN_CANCEL}>
            Cancel
          </button>
          <button type="submit" className={BTN_PRIMARY}>
            Send Confirmation Request
          </button>
        </div>
      </form>
    </DesktopModal>
  );
}

// 9. Record Supplier Acknowledgement
export function RecordAckModal({
  coord,
  onClose,
  onSave,
}: {
  coord: PurchaseCoordination | null;
  onClose: () => void;
  onSave: (coordUid: string, ackRef: string) => void;
}) {
  const [ackRef, setAckRef] = useState('');
  useEffect(() => {
    if (coord) setAckRef(`ACK-${Math.floor(1000 + Math.random() * 8999)}`);
  }, [coord]);

  if (!coord) return null;

  return (
    <DesktopModal
      open={Boolean(coord)}
      title={`Record Acknowledgement · ${coord.documentNo}`}
      subtitle="Log supplier's sales order or confirmation reference number."
      onClose={onClose}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!ackRef.trim()) return;
          onSave(coord.recordUid, ackRef.trim());
        }}
        className="space-y-3.5"
      >
        <div>
          <label className={LABEL_CLS}>Supplier Acknowledgement Ref *</label>
          <input
            type="text"
            required
            value={ackRef}
            onChange={(e) => setAckRef(e.target.value)}
            placeholder="e.g., SMFM-SO-8841"
            className={`${INPUT_CLS} font-mono`}
          />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className={BTN_CANCEL}>
            Cancel
          </button>
          <button type="submit" className={BTN_PRIMARY}>
            Save Acknowledgement
          </button>
        </div>
      </form>
    </DesktopModal>
  );
}

// 10. Delivery Commitment
export function DeliveryCommitmentModal({
  coord,
  onClose,
  onSave,
}: {
  coord: PurchaseCoordination | null;
  onClose: () => void;
  onSave: (coordUid: string, promisedMs: number, note: string) => void;
}) {
  const [dateStr, setDateStr] = useState('');
  const [note, setNote] = useState('');

  useEffect(() => {
    if (!coord) return;
    const d = new Date(Date.now() + 2 * 86_400_000);
    setDateStr(d.toISOString().slice(0, 10));
    setNote('Morning 8:00 AM – 10:00 AM dock slot confirmed by vendor.');
  }, [coord]);

  if (!coord) return null;

  return (
    <DesktopModal
      open={Boolean(coord)}
      title={`Delivery Commitment · ${coord.documentNo}`}
      subtitle="Record vendor's promised delivery date and dock schedule note."
      onClose={onClose}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!dateStr || !note.trim()) return;
          onSave(coord.recordUid, new Date(dateStr).getTime(), note.trim());
        }}
        className="space-y-3.5"
      >
        <div>
          <label className={LABEL_CLS}>Promised Delivery Date *</label>
          <input
            type="date"
            required
            value={dateStr}
            onChange={(e) => setDateStr(e.target.value)}
            className={`${INPUT_CLS} font-mono`}
          />
        </div>
        <div>
          <label className={LABEL_CLS}>Promised Delivery Schedule Note *</label>
          <textarea
            rows={2}
            required
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className={INPUT_CLS}
          />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className={BTN_CANCEL}>
            Cancel
          </button>
          <button type="submit" className={BTN_PRIMARY}>
            Save Commitment
          </button>
        </div>
      </form>
    </DesktopModal>
  );
}

// 11. Record Dispatch / LR Reference
export function DispatchRefModal({
  coord,
  onClose,
  onSave,
}: {
  coord: PurchaseCoordination | null;
  onClose: () => void;
  onSave: (coordUid: string, dispatchRef: string, carrier: string) => void;
}) {
  const [dispatchRef, setDispatchRef] = useState('');
  const [carrier, setCarrier] = useState('');

  useEffect(() => {
    if (!coord) return;
    setDispatchRef(`LR-TN09-${Math.floor(10000 + Math.random() * 89999)}`);
    setCarrier('');
  }, [coord]);

  if (!coord) return null;

  return (
    <DesktopModal
      open={Boolean(coord)}
      title={`Dispatch / LR Reference · ${coord.documentNo}`}
      subtitle="Log lorry receipt (LR) number and carrier or vehicle details."
      onClose={onClose}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!dispatchRef.trim() || !carrier.trim()) return;
          onSave(coord.recordUid, dispatchRef.trim(), carrier.trim());
        }}
        className="space-y-3.5"
      >
        <div>
          <label className={LABEL_CLS}>LR / Dispatch Reference *</label>
          <input
            type="text"
            required
            value={dispatchRef}
            onChange={(e) => setDispatchRef(e.target.value)}
            className={`${INPUT_CLS} font-mono`}
          />
        </div>
        <div>
          <label className={LABEL_CLS}>Vehicle / Courier *</label>
          <input
            type="text"
            required
            value={carrier}
            onChange={(e) => setCarrier(e.target.value)}
            placeholder="e.g., Sri Balaji Cargo · TN-09-CQ-4120"
            className={INPUT_CLS}
          />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className={BTN_CANCEL}>
            Cancel
          </button>
          <button type="submit" className={BTN_PRIMARY}>
            Mark Dispatched
          </button>
        </div>
      </form>
    </DesktopModal>
  );
}

// 12. Rate Supplier Quality
export function QualityScoreModal({
  open,
  suppliers,
  defaultSupplierUid,
  onClose,
  onSave,
}: {
  open: boolean;
  suppliers: SupplierProfile[];
  defaultSupplierUid?: string;
  onClose: () => void;
  onSave: (
    supplierUid: string,
    rating: 1 | 2 | 3 | 4 | 5,
    onTimeDelivery: boolean,
    remarks: string,
  ) => void;
}) {
  const [supplierUid, setSupplierUid] = useState('');
  const [rating, setRating] = useState<1 | 2 | 3 | 4 | 5>(5);
  const [onTime, setOnTime] = useState(true);
  const [remarks, setRemarks] = useState('');

  useEffect(() => {
    if (!open) return;
    setSupplierUid(defaultSupplierUid || suppliers[0]?.partyUid || '');
    setRating(5);
    setOnTime(true);
    setRemarks('');
  }, [open, defaultSupplierUid, suppliers]);

  return (
    <DesktopModal
      open={open}
      title="Rate Supplier Quality"
      subtitle="Log incoming goods inspection score and on-time delivery compliance."
      onClose={onClose}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!supplierUid || !remarks.trim()) return;
          onSave(supplierUid, rating, onTime, remarks.trim());
        }}
        className="space-y-3.5"
      >
        <div>
          <label className={LABEL_CLS}>Supplier *</label>
          <select
            value={supplierUid}
            onChange={(e) => setSupplierUid(e.target.value)}
            className={INPUT_CLS}
          >
            {suppliers.map((s) => (
              <option key={s.partyUid} value={s.partyUid}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className={LABEL_CLS}>Quality Rating (1–5) *</label>
          <div className="flex items-center gap-1.5">
            {([1, 2, 3, 4, 5] as const).map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setRating(n)}
                className={`flex-1 py-2 rounded-lg text-xs font-mono font-bold border transition-colors ${
                  rating === n
                    ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-400 text-amber-700 dark:text-amber-300'
                    : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-500'
                }`}
              >
                {n} ★
              </button>
            ))}
          </div>
        </div>
        <label className="flex items-center justify-between px-3 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 cursor-pointer">
          <span className="text-xs font-medium text-slate-800 dark:text-slate-200">
            Delivered On Time (within committed slot)
          </span>
          <input
            type="checkbox"
            checked={onTime}
            onChange={(e) => setOnTime(e.target.checked)}
            className="h-4 w-4 rounded accent-blue-700"
          />
        </label>
        <div>
          <label className={LABEL_CLS}>Inspection Remarks *</label>
          <textarea
            rows={2}
            required
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
            placeholder="Batch quality, temperature check, packaging seal integrity..."
            className={INPUT_CLS}
          />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className={BTN_CANCEL}>
            Cancel
          </button>
          <button type="submit" className={BTN_PRIMARY}>
            Log Quality Rating
          </button>
        </div>
      </form>
    </DesktopModal>
  );
}

// 13. B2B Supplier Connection Request
export function ConnectionRequestModal({
  open,
  suppliers,
  defaultSupplierUid,
  onClose,
  onSave,
}: {
  open: boolean;
  suppliers: SupplierProfile[];
  defaultSupplierUid?: string;
  onClose: () => void;
  onSave: (supplierUid: string, connectHandle: string, note: string) => void;
}) {
  const [supplierUid, setSupplierUid] = useState('');
  const [handle, setHandle] = useState('');
  const [note, setNote] = useState('');

  useEffect(() => {
    if (!open) return;
    const def = suppliers.find((s) => s.partyUid === defaultSupplierUid) || suppliers[0];
    setSupplierUid(def?.partyUid || '');
    setHandle(def?.phone || '');
    setNote('Enable live rate feed, PO acknowledgements, and shipment slot alerts.');
  }, [open, defaultSupplierUid, suppliers]);

  return (
    <DesktopModal
      open={open}
      title="B2B Supplier Connection"
      subtitle="Link supplier for direct digital catalog updates and shipment proposals."
      onClose={onClose}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!supplierUid || !handle.trim() || !note.trim()) return;
          onSave(supplierUid, handle.trim(), note.trim());
        }}
        className="space-y-3.5"
      >
        <div>
          <label className={LABEL_CLS}>Supplier *</label>
          <select
            value={supplierUid}
            onChange={(e) => setSupplierUid(e.target.value)}
            className={INPUT_CLS}
          >
            {suppliers.map((s) => (
              <option key={s.partyUid} value={s.partyUid}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className={LABEL_CLS}>Connect ID / Phone *</label>
          <input
            type="text"
            required
            value={handle}
            onChange={(e) => setHandle(e.target.value)}
            placeholder="kallah://vendor-id or +91 ..."
            className={`${INPUT_CLS} font-mono`}
          />
        </div>
        <div>
          <label className={LABEL_CLS}>Connection Note *</label>
          <textarea
            rows={2}
            required
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className={INPUT_CLS}
          />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className={BTN_CANCEL}>
            Cancel
          </button>
          <button type="submit" className={BTN_PRIMARY}>
            Establish Connection
          </button>
        </div>
      </form>
    </DesktopModal>
  );
}

// 14. Log Shipment Proposal
export function ShipmentProposalModal({
  open,
  suppliers,
  defaultSupplierUid,
  onClose,
  onSave,
}: {
  open: boolean;
  suppliers: SupplierProfile[];
  defaultSupplierUid?: string;
  onClose: () => void;
  onSave: (supplierUid: string, details: string) => void;
}) {
  const [supplierUid, setSupplierUid] = useState('');
  const [details, setDetails] = useState('');

  useEffect(() => {
    if (!open) return;
    setSupplierUid(defaultSupplierUid || suppliers[0]?.partyUid || '');
    setDetails('');
  }, [open, defaultSupplierUid, suppliers]);

  return (
    <DesktopModal
      open={open}
      title="Log Shipment Proposal"
      subtitle="Record a supplier's proposed delivery batch or dock arrival slot."
      onClose={onClose}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!supplierUid || !details.trim()) return;
          onSave(supplierUid, details.trim());
        }}
        className="space-y-3.5"
      >
        <div>
          <label className={LABEL_CLS}>Supplier *</label>
          <select
            value={supplierUid}
            onChange={(e) => setSupplierUid(e.target.value)}
            className={INPUT_CLS}
          >
            {suppliers.map((s) => (
              <option key={s.partyUid} value={s.partyUid}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className={LABEL_CLS}>Shipment Details *</label>
          <textarea
            rows={3}
            required
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            placeholder="Delivery window, lot breakdown, PO reference, driver/vehicle details..."
            className={INPUT_CLS}
          />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className={BTN_CANCEL}>
            Cancel
          </button>
          <button type="submit" className={BTN_PRIMARY}>
            Log Shipment Proposal
          </button>
        </div>
      </form>
    </DesktopModal>
  );
}

// 15. Accept / Decline Shipment Proposal
export function DecideShipmentModal({
  proposal,
  accept,
  onClose,
  onConfirm,
}: {
  proposal: ShipmentProposal | null;
  accept: boolean;
  onClose: () => void;
  onConfirm: (proposalUid: string, accept: boolean, note: string) => void;
}) {
  const [note, setNote] = useState('');
  useEffect(() => {
    if (proposal) {
      setNote(
        accept
          ? 'Dock Bay 1 reserved; storekeeper ready for receiving & probe check.'
          : 'Slot conflicts with morning dispatch; please propose afternoon window.',
      );
    }
  }, [proposal, accept]);

  if (!proposal) return null;

  return (
    <DesktopModal
      open={Boolean(proposal)}
      title={`${accept ? 'Accept' : 'Decline'} Shipment · ${proposal.documentNo}`}
      subtitle={proposal.details}
      onClose={onClose}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!note.trim()) return;
          onConfirm(proposal.recordUid, accept, note.trim());
        }}
        className="space-y-3.5"
      >
        <div>
          <label className={LABEL_CLS}>Dock / Receiving Note *</label>
          <textarea
            rows={2}
            required
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className={INPUT_CLS}
          />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className={BTN_CANCEL}>
            Cancel
          </button>
          <button
            type="submit"
            className={`px-4 py-2 rounded-lg text-xs font-semibold text-white ${
              accept ? 'bg-emerald-700 hover:bg-emerald-800' : 'bg-red-600 hover:bg-red-700'
            }`}
          >
            {accept ? 'Accept Shipment' : 'Decline Proposal'}
          </button>
        </div>
      </form>
    </DesktopModal>
  );
}
