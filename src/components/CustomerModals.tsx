import { useEffect, useState } from 'react';
import {
  ComplaintRecord,
  ComplaintSeverity,
  ConsentChannel,
  CustomerGroup,
  CustomerProfile,
  EngagementChannel,
  GreetingTemplate,
  GroupKind,
  LoyaltyRule,
  RewardEntry,
} from '../types/customers';
import { DesktopModal } from './DesktopModal';

const INPUT_CLASS =
  'w-full px-3 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/30 focus:border-blue-600';

const LABEL_CLASS =
  'block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1';

const BTN_PRIMARY =
  'px-4 py-2 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white transition-colors';

const BTN_SECONDARY =
  'px-4 py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors';

/* 1. Add / Edit Customer Modal */
export function CustomerFormModal({
  open,
  existing,
  onClose,
  onSave,
}: {
  open: boolean;
  existing: CustomerProfile | null;
  onClose: () => void;
  onSave: (data: {
    name: string;
    phone: string;
    taxNumber: string;
    address: string;
    isActive: boolean;
  }) => void;
}) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [taxNumber, setTaxNumber] = useState('');
  const [address, setAddress] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setName(existing?.name || '');
    setPhone(existing?.phone || '');
    setTaxNumber(existing?.taxNumber || '');
    setAddress(existing?.address || '');
    setIsActive(existing ? existing.isActive : true);
    setError(null);
  }, [open, existing]);

  const submit = () => {
    if (!name.trim()) {
      setError('Customer name is required.');
      return;
    }
    onSave({
      name: name.trim(),
      phone: phone.trim(),
      taxNumber: taxNumber.trim().toUpperCase(),
      address: address.trim(),
      isActive,
    });
  };

  return (
    <DesktopModal
      open={open}
      onClose={onClose}
      title={existing ? 'Edit Customer Profile' : 'Add Customer Profile'}
      subtitle="Single-branch customer record scoped to Anna Nagar East Branch"
      footer={
        <>
          <button type="button" onClick={onClose} className={BTN_SECONDARY}>
            Cancel
          </button>
          <button type="button" onClick={submit} className={BTN_PRIMARY}>
            {existing ? 'Save Changes' : 'Create Customer'}
          </button>
        </>
      }
    >
      <div>
        <label className={LABEL_CLASS}>Customer Name *</label>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Rajeshwari Sundaram"
          className={INPUT_CLASS}
          autoFocus
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={LABEL_CLASS}>Phone Number</label>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+91 98400 00000"
            className={INPUT_CLASS}
          />
        </div>
        <div>
          <label className={LABEL_CLASS}>GSTIN / Tax ID (optional)</label>
          <input
            type="text"
            value={taxNumber}
            onChange={(e) => setTaxNumber(e.target.value)}
            placeholder="33AABCP..."
            className={`${INPUT_CLASS} font-mono`}
          />
        </div>
      </div>
      <div>
        <label className={LABEL_CLASS}>Preferred Address (optional)</label>
        <textarea
          rows={2}
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          placeholder="Door no, street, locality, Chennai PIN"
          className={INPUT_CLASS}
        />
      </div>
      <label className="flex items-center justify-between pt-1 cursor-pointer">
        <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
          Profile Active for Counter Billing
        </span>
        <input
          type="checkbox"
          checked={isActive}
          onChange={(e) => setIsActive(e.target.checked)}
          className="h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
        />
      </label>
      {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
    </DesktopModal>
  );
}

/* 2. Customer Preferences Modal */
export function PreferencesModal({
  open,
  customer,
  onClose,
  onSave,
}: {
  open: boolean;
  customer: CustomerProfile | null;
  onClose: () => void;
  onSave: (partyUid: string, preferences: string) => void;
}) {
  const [text, setText] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !customer) return;
    setText(customer.preferences || '');
    setError(null);
  }, [open, customer]);

  if (!customer) return null;

  return (
    <DesktopModal
      open={open}
      onClose={onClose}
      title={`Customer Preferences · ${customer.name}`}
      subtitle="Dietary notes, delivery timing, packaging, or invoicing preferences"
      footer={
        <>
          <button type="button" onClick={onClose} className={BTN_SECONDARY}>
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              if (!text.trim()) {
                setError('Enter at least one preference note.');
                return;
              }
              onSave(customer.partyUid, text.trim());
            }}
            className={BTN_PRIMARY}
          >
            Save Preferences
          </button>
        </>
      }
    >
      <div>
        <label className={LABEL_CLASS}>Customer Preferences *</label>
        <textarea
          rows={4}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="e.g. Eggless cakes only; prefers WhatsApp receipt and morning delivery."
          className={INPUT_CLASS}
          autoFocus
        />
      </div>
      {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
    </DesktopModal>
  );
}

/* 3. Reviewed Profile Merge Modal */
export function MergeProfilesModal({
  open,
  customers,
  onClose,
  onConfirm,
}: {
  open: boolean;
  customers: CustomerProfile[];
  onClose: () => void;
  onConfirm: (primaryUid: string, duplicateUid: string, reason: string) => void;
}) {
  const active = customers.filter((c) => !c.mergedIntoUid);
  const defaultPrimary = active.find((c) => c.partyUid === 'cust-004')?.partyUid || active[0]?.partyUid || '';
  const defaultDup =
    active.find((c) => c.partyUid === 'cust-005')?.partyUid || active[1]?.partyUid || '';

  const [primaryUid, setPrimaryUid] = useState(defaultPrimary);
  const [dupUid, setDupUid] = useState(defaultDup);
  const [reason, setReason] = useState('Same phone number verified with customer at counter');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setPrimaryUid(defaultPrimary);
    setDupUid(defaultDup);
    setError(null);
  }, [open, defaultPrimary, defaultDup]);

  return (
    <DesktopModal
      open={open}
      onClose={onClose}
      title="Merge Duplicate Customer Profiles"
      subtitle="Supervisor-reviewed action: transfers visits, loyalty points, groups, and logs to Primary"
      footer={
        <>
          <button type="button" onClick={onClose} className={BTN_SECONDARY}>
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              if (!primaryUid || !dupUid || primaryUid === dupUid) {
                setError('Select two different customer profiles to merge.');
                return;
              }
              if (!reason.trim()) {
                setError('Review reason is required.');
                return;
              }
              onConfirm(primaryUid, dupUid, reason.trim());
            }}
            className={BTN_PRIMARY}
          >
            Confirm Merge
          </button>
        </>
      }
    >
      <div>
        <label className={LABEL_CLASS}>Keep Primary Profile *</label>
        <select
          value={primaryUid}
          onChange={(e) => setPrimaryUid(e.target.value)}
          className={INPUT_CLASS}
        >
          {active.map((c) => (
            <option key={c.partyUid} value={c.partyUid}>
              {c.name} ({c.phone})
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className={LABEL_CLASS}>Archive Duplicate Profile *</label>
        <select value={dupUid} onChange={(e) => setDupUid(e.target.value)} className={INPUT_CLASS}>
          {active.map((c) => (
            <option key={c.partyUid} value={c.partyUid}>
              {c.name} ({c.phone})
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className={LABEL_CLASS}>Supervisor Review Reason *</label>
        <input
          type="text"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          className={INPUT_CLASS}
        />
      </div>
      {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
    </DesktopModal>
  );
}

/* 4. Create Group Modal */
export function CreateGroupModal({
  open,
  onClose,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  onSave: (name: string, kind: GroupKind, description: string) => void;
}) {
  const [name, setName] = useState('');
  const [kind, setKind] = useState<GroupKind>('VIP');
  const [desc, setDesc] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setName('');
    setKind('VIP');
    setDesc('');
    setError(null);
  }, [open]);

  return (
    <DesktopModal
      open={open}
      onClose={onClose}
      title="Create Customer Group"
      subtitle="Classify retail, wholesale, VIP, or targeted campaign segments"
      footer={
        <>
          <button type="button" onClick={onClose} className={BTN_SECONDARY}>
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              if (!name.trim()) {
                setError('Group name is required.');
                return;
              }
              onSave(
                name.trim(),
                kind,
                desc.trim() || `${kind} classification customer group for Anna Nagar branch.`,
              );
            }}
            className={BTN_PRIMARY}
          >
            Save Group
          </button>
        </>
      }
    >
      <div>
        <label className={LABEL_CLASS}>Group Name *</label>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Festival Hampers VIP"
          className={INPUT_CLASS}
          autoFocus
        />
      </div>
      <div>
        <label className={LABEL_CLASS}>Classification *</label>
        <select
          value={kind}
          onChange={(e) => setKind(e.target.value as GroupKind)}
          className={INPUT_CLASS}
        >
          <option value="VIP">VIP (10% Tier Offer)</option>
          <option value="WHOLESALE">Wholesale (Wholesale Slab Eligible)</option>
          <option value="RETAIL">Retail</option>
          <option value="SEGMENT">Segment</option>
        </select>
      </div>
      <div>
        <label className={LABEL_CLASS}>Description (optional)</label>
        <textarea
          rows={2}
          value={desc}
          onChange={(e) => setDesc(e.target.value)}
          placeholder="Describe eligibility criteria or offer benefits..."
          className={INPUT_CLASS}
        />
      </div>
      {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
    </DesktopModal>
  );
}

/* 5. Assign Customer to Group Modal */
export function AssignGroupModal({
  open,
  groups,
  customers,
  defaultPartyUid,
  defaultGroupUid,
  onClose,
  onAssign,
}: {
  open: boolean;
  groups: CustomerGroup[];
  customers: CustomerProfile[];
  defaultPartyUid?: string;
  defaultGroupUid?: string;
  onClose: () => void;
  onAssign: (groupUid: string, partyUid: string) => void;
}) {
  const active = customers.filter((c) => !c.mergedIntoUid);
  const [groupUid, setGroupUid] = useState(defaultGroupUid || groups[0]?.recordUid || '');
  const [partyUid, setPartyUid] = useState(defaultPartyUid || active[0]?.partyUid || '');

  useEffect(() => {
    if (!open) return;
    setGroupUid(defaultGroupUid || groups[0]?.recordUid || '');
    setPartyUid(defaultPartyUid || active[0]?.partyUid || '');
  }, [open, defaultGroupUid, defaultPartyUid, groups.length, active.length]);

  return (
    <DesktopModal
      open={open}
      onClose={onClose}
      title="Assign Customer to Group"
      subtitle="Updates offer eligibility automatically based on group classification"
      footer={
        <>
          <button type="button" onClick={onClose} className={BTN_SECONDARY}>
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onAssign(groupUid, partyUid)}
            className={BTN_PRIMARY}
          >
            Assign Member
          </button>
        </>
      }
    >
      <div>
        <label className={LABEL_CLASS}>Group *</label>
        <select
          value={groupUid}
          onChange={(e) => setGroupUid(e.target.value)}
          className={INPUT_CLASS}
        >
          {groups.map((g) => (
            <option key={g.recordUid} value={g.recordUid}>
              {g.name} ({g.groupKind})
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className={LABEL_CLASS}>Customer *</label>
        <select
          value={partyUid}
          onChange={(e) => setPartyUid(e.target.value)}
          className={INPUT_CLASS}
        >
          {active.map((c) => (
            <option key={c.partyUid} value={c.partyUid}>
              {c.name} ({c.phone})
            </option>
          ))}
        </select>
      </div>
    </DesktopModal>
  );
}

/* 6. Edit Loyalty Rule Modal */
export function LoyaltyRuleModal({
  open,
  rule,
  onClose,
  onSave,
}: {
  open: boolean;
  rule: LoyaltyRule;
  onClose: () => void;
  onSave: (pointsPer100: number, summary: string) => void;
}) {
  const [pts, setPts] = useState(String(rule.pointsPerHundredRupees));
  const [summary, setSummary] = useState(rule.summary);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setPts(String(rule.pointsPerHundredRupees));
    setSummary(rule.summary);
    setError(null);
  }, [open, rule]);

  return (
    <DesktopModal
      open={open}
      onClose={onClose}
      title="Edit Loyalty Program Rule"
      subtitle="Supervisor configuration · Points earned per ₹100 eligible counter sale"
      footer={
        <>
          <button type="button" onClick={onClose} className={BTN_SECONDARY}>
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              const n = parseInt(pts, 10);
              if (Number.isNaN(n) || n < 1 || n > 50) {
                setError('Points per ₹100 must be between 1 and 50.');
                return;
              }
              if (!summary.trim()) {
                setError('Rule summary is required.');
                return;
              }
              onSave(n, summary.trim());
            }}
            className={BTN_PRIMARY}
          >
            Save Rule
          </button>
        </>
      }
    >
      <div>
        <label className={LABEL_CLASS}>Points per ₹100 (1–50) *</label>
        <input
          type="number"
          min={1}
          max={50}
          value={pts}
          onChange={(e) => setPts(e.target.value)}
          className={`${INPUT_CLASS} font-mono`}
        />
      </div>
      <div>
        <label className={LABEL_CLASS}>Rule Summary *</label>
        <textarea
          rows={2}
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
          className={INPUT_CLASS}
        />
      </div>
      {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
    </DesktopModal>
  );
}

/* 7. Award Sale Loyalty Points Modal */
export function AwardPointsModal({
  open,
  customers,
  pointsPer100,
  defaultPartyUid,
  onClose,
  onAward,
}: {
  open: boolean;
  customers: CustomerProfile[];
  pointsPer100: number;
  defaultPartyUid?: string;
  onClose: () => void;
  onAward: (partyUid: string, billNo: string, amountRupees: number) => void;
}) {
  const active = customers.filter((c) => !c.mergedIntoUid);
  const [partyUid, setPartyUid] = useState(defaultPartyUid || active[0]?.partyUid || '');
  const [billNo, setBillNo] = useState('INV-2026-1055');
  const [amount, setAmount] = useState('1800');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setPartyUid(defaultPartyUid || active[0]?.partyUid || '');
    setBillNo(`INV-2026-${Math.floor(1050 + Math.random() * 400)}`);
    setAmount('1500');
    setError(null);
  }, [open, defaultPartyUid, active.length]);

  const parsedAmt = Math.max(0, Number(amount) || 0);
  const computedPts = Math.floor(parsedAmt / 100) * pointsPer100;

  return (
    <DesktopModal
      open={open}
      onClose={onClose}
      title="Award Sale Loyalty Points"
      subtitle={`Current earning rate: ${pointsPer100} pt per ₹100 eligible sale`}
      footer={
        <>
          <button type="button" onClick={onClose} className={BTN_SECONDARY}>
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              if (!billNo.trim()) {
                setError('Eligible bill number is required.');
                return;
              }
              if (computedPts <= 0) {
                setError('Sale amount must be at least ₹100 to earn points.');
                return;
              }
              onAward(partyUid, billNo.trim(), parsedAmt);
            }}
            className={BTN_PRIMARY}
          >
            Award +{computedPts} pts
          </button>
        </>
      }
    >
      <div>
        <label className={LABEL_CLASS}>Customer *</label>
        <select
          value={partyUid}
          onChange={(e) => setPartyUid(e.target.value)}
          className={INPUT_CLASS}
        >
          {active.map((c) => (
            <option key={c.partyUid} value={c.partyUid}>
              {c.name} ({c.phone})
            </option>
          ))}
        </select>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={LABEL_CLASS}>Eligible Bill No *</label>
          <input
            type="text"
            value={billNo}
            onChange={(e) => setBillNo(e.target.value)}
            className={`${INPUT_CLASS} font-mono`}
          />
        </div>
        <div>
          <label className={LABEL_CLASS}>Eligible Sale Amount (₹) *</label>
          <input
            type="number"
            min={100}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className={`${INPUT_CLASS} font-mono`}
          />
        </div>
      </div>
      <div className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg px-3.5 py-2.5 flex items-center justify-between text-xs">
        <span className="text-slate-600 dark:text-slate-400">Calculated Loyalty Credit</span>
        <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
          +{computedPts} pts
        </span>
      </div>
      {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
    </DesktopModal>
  );
}

/* 8. Redeem / Adjust Loyalty Points Modal */
export function RedeemAdjustModal({
  open,
  customers,
  pointsByParty,
  onClose,
  onPost,
}: {
  open: boolean;
  customers: CustomerProfile[];
  pointsByParty: Record<string, number>;
  onClose: () => void;
  onPost: (partyUid: string, delta: number, reason: string) => void;
}) {
  const active = customers.filter((c) => !c.mergedIntoUid);
  const [partyUid, setPartyUid] = useState(active[0]?.partyUid || '');
  const [delta, setDelta] = useState('-25');
  const [reason, setReason] = useState('Counter redemption discount');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setPartyUid(active[0]?.partyUid || '');
    setDelta('-25');
    setReason('Counter redemption discount');
    setError(null);
  }, [open, active.length]);

  const currentPts = pointsByParty[partyUid] || 0;

  return (
    <DesktopModal
      open={open}
      onClose={onClose}
      title="Loyalty Redeem / Manual Adjustment"
      subtitle="Use negative values (e.g. -25) to redeem points, or positive values for goodwill bonus"
      footer={
        <>
          <button type="button" onClick={onClose} className={BTN_SECONDARY}>
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              const n = parseInt(delta, 10);
              if (Number.isNaN(n) || n === 0) {
                setError('Enter a non-zero integer for points.');
                return;
              }
              if (n < 0 && Math.abs(n) > currentPts) {
                setError(`Cannot redeem more than customer's available balance (${currentPts} pts).`);
                return;
              }
              if (!reason.trim()) {
                setError('Reason is required.');
                return;
              }
              onPost(partyUid, n, reason.trim());
            }}
            className={BTN_PRIMARY}
          >
            Post Adjustment
          </button>
        </>
      }
    >
      <div>
        <label className={LABEL_CLASS}>Customer *</label>
        <select
          value={partyUid}
          onChange={(e) => setPartyUid(e.target.value)}
          className={INPUT_CLASS}
        >
          {active.map((c) => (
            <option key={c.partyUid} value={c.partyUid}>
              {c.name} — {pointsByParty[c.partyUid] || 0} pts available
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className={LABEL_CLASS}>Points (+/-) *</label>
        <input
          type="number"
          value={delta}
          onChange={(e) => setDelta(e.target.value)}
          className={`${INPUT_CLASS} font-mono`}
        />
      </div>
      <div>
        <label className={LABEL_CLASS}>Reason *</label>
        <input
          type="text"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          className={INPUT_CLASS}
        />
      </div>
      {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
    </DesktopModal>
  );
}

/* 9. Reverse Loyalty Entry Modal */
export function ReverseRewardModal({
  open,
  entry,
  customerName,
  onClose,
  onConfirm,
}: {
  open: boolean;
  entry: RewardEntry | null;
  customerName: string;
  onClose: () => void;
  onConfirm: (entryUid: string, reason: string) => void;
}) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setReason('');
    setError(null);
  }, [open]);

  if (!entry) return null;

  return (
    <DesktopModal
      open={open}
      onClose={onClose}
      title={`Reverse +${entry.pointsDelta} pts (${entry.documentNo})`}
      subtitle={`Reversal for ${customerName} · Posts offsetting negative ledger entry`}
      footer={
        <>
          <button type="button" onClick={onClose} className={BTN_SECONDARY}>
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              if (!reason.trim()) {
                setError('Return or void bill reason is required.');
                return;
              }
              onConfirm(entry.recordUid, reason.trim());
            }}
            className="px-4 py-2 rounded-lg text-xs font-semibold bg-red-600 hover:bg-red-700 text-white transition-colors"
          >
            Reverse Points
          </button>
        </>
      }
    >
      <div>
        <label className={LABEL_CLASS}>Return / Void Bill Reason *</label>
        <textarea
          rows={3}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="e.g. Sales return processed on bill INV-2026-1042"
          className={INPUT_CLASS}
          autoFocus
        />
      </div>
      {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
    </DesktopModal>
  );
}

/* 10. Record Communication Consent Modal */
export function ConsentModal({
  open,
  customers,
  defaultPartyUid,
  onClose,
  onSave,
}: {
  open: boolean;
  customers: CustomerProfile[];
  defaultPartyUid?: string;
  onClose: () => void;
  onSave: (partyUid: string, channel: ConsentChannel, granted: boolean, note: string) => void;
}) {
  const active = customers.filter((c) => !c.mergedIntoUid);
  const [partyUid, setPartyUid] = useState(defaultPartyUid || active[0]?.partyUid || '');
  const [channel, setChannel] = useState<ConsentChannel>('WHATSAPP');
  const [granted, setGranted] = useState(true);
  const [note, setNote] = useState('Customer confirmed WhatsApp receipt & festive offers at counter');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setPartyUid(defaultPartyUid || active[0]?.partyUid || '');
    setChannel('WHATSAPP');
    setGranted(true);
    setError(null);
  }, [open, defaultPartyUid, active.length]);

  return (
    <DesktopModal
      open={open}
      onClose={onClose}
      title="Record Communication Consent"
      subtitle="Auditable opt-in / opt-out consent log for WhatsApp, SMS, or Phone"
      footer={
        <>
          <button type="button" onClick={onClose} className={BTN_SECONDARY}>
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              if (!note.trim()) {
                setError('Consent note is required.');
                return;
              }
              onSave(partyUid, channel, granted, note.trim());
            }}
            className={BTN_PRIMARY}
          >
            Save Consent
          </button>
        </>
      }
    >
      <div>
        <label className={LABEL_CLASS}>Customer *</label>
        <select
          value={partyUid}
          onChange={(e) => setPartyUid(e.target.value)}
          className={INPUT_CLASS}
        >
          {active.map((c) => (
            <option key={c.partyUid} value={c.partyUid}>
              {c.name} ({c.phone})
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className={LABEL_CLASS}>Channel</label>
        <select
          value={channel}
          onChange={(e) => setChannel(e.target.value as ConsentChannel)}
          className={INPUT_CLASS}
        >
          <option value="WHATSAPP">WhatsApp</option>
          <option value="SMS">SMS</option>
          <option value="PHONE">Phone Call</option>
        </select>
      </div>
      <label className="flex items-center justify-between pt-1 cursor-pointer">
        <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
          Consent Granted (uncheck to record Revoked)
        </span>
        <input
          type="checkbox"
          checked={granted}
          onChange={(e) => setGranted(e.target.checked)}
          className="h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
        />
      </label>
      <div>
        <label className={LABEL_CLASS}>Consent Note *</label>
        <input
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          className={INPUT_CLASS}
        />
      </div>
      {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
    </DesktopModal>
  );
}

/* 11. Add Greeting Template Modal */
export function TemplateModal({
  open,
  onClose,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  onSave: (title: string, category: GreetingTemplate['category'], body: string) => void;
}) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<GreetingTemplate['category']>('Festival');
  const [body, setBody] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setTitle('');
    setCategory('Festival');
    setBody('');
    setError(null);
  }, [open]);

  return (
    <DesktopModal
      open={open}
      onClose={onClose}
      title="Add Greeting Template"
      subtitle="Reusable message template for manual WhatsApp sharing"
      footer={
        <>
          <button type="button" onClick={onClose} className={BTN_SECONDARY}>
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              if (!title.trim() || !body.trim()) {
                setError('Both template title and message text are required.');
                return;
              }
              onSave(title.trim(), category, body.trim());
            }}
            className={BTN_PRIMARY}
          >
            Save Template
          </button>
        </>
      }
    >
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={LABEL_CLASS}>Template Title *</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Pongal Sweet Box Offer"
            className={INPUT_CLASS}
            autoFocus
          />
        </div>
        <div>
          <label className={LABEL_CLASS}>Category</label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as GreetingTemplate['category'])}
            className={INPUT_CLASS}
          >
            <option value="Birthday">Birthday</option>
            <option value="Festival">Festival</option>
            <option value="Order Ready">Order Ready</option>
            <option value="VIP Offer">VIP Offer</option>
            <option value="General">General</option>
          </select>
        </div>
      </div>
      <div>
        <label className={LABEL_CLASS}>Message Text *</label>
        <textarea
          rows={4}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Write the WhatsApp greeting message..."
          className={INPUT_CLASS}
        />
      </div>
      {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
    </DesktopModal>
  );
}

/* 12. Record Feedback OR Log Engagement Modal */
export function InteractionModal({
  open,
  mode,
  customers,
  defaultPartyUid,
  onClose,
  onSaveFeedback,
  onSaveEngagement,
}: {
  open: boolean;
  mode: 'FEEDBACK' | 'ENGAGEMENT';
  customers: CustomerProfile[];
  defaultPartyUid?: string;
  onClose: () => void;
  onSaveFeedback: (partyUid: string, score: 1 | 2 | 3 | 4 | 5, note: string) => void;
  onSaveEngagement: (partyUid: string, channel: EngagementChannel, summary: string) => void;
}) {
  const active = customers.filter((c) => !c.mergedIntoUid);
  const [partyUid, setPartyUid] = useState(defaultPartyUid || active[0]?.partyUid || '');
  const [rating, setRating] = useState<1 | 2 | 3 | 4 | 5>(5);
  const [channel, setChannel] = useState<EngagementChannel>('WHATSAPP');
  const [summary, setSummary] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setPartyUid(defaultPartyUid || active[0]?.partyUid || '');
    setRating(5);
    setChannel('WHATSAPP');
    setSummary(
      mode === 'FEEDBACK'
        ? 'Fresh puffs and fast counter service'
        : 'Shared festive menu on WhatsApp',
    );
    setError(null);
  }, [open, mode, defaultPartyUid, active.length]);

  return (
    <DesktopModal
      open={open}
      onClose={onClose}
      title={mode === 'FEEDBACK' ? 'Record Customer Feedback' : 'Log Customer Engagement'}
      subtitle={
        mode === 'FEEDBACK'
          ? 'Updates branch average rating and customer profile timeline'
          : 'Records manual WhatsApp, SMS, phone, or in-person interaction'
      }
      footer={
        <>
          <button type="button" onClick={onClose} className={BTN_SECONDARY}>
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              if (!summary.trim()) {
                setError('Summary is required.');
                return;
              }
              if (mode === 'FEEDBACK') {
                onSaveFeedback(partyUid, rating, summary.trim());
              } else {
                onSaveEngagement(partyUid, channel, summary.trim());
              }
            }}
            className={BTN_PRIMARY}
          >
            {mode === 'FEEDBACK' ? 'Save Feedback' : 'Log Engagement'}
          </button>
        </>
      }
    >
      <div>
        <label className={LABEL_CLASS}>Customer *</label>
        <select
          value={partyUid}
          onChange={(e) => setPartyUid(e.target.value)}
          className={INPUT_CLASS}
        >
          {active.map((c) => (
            <option key={c.partyUid} value={c.partyUid}>
              {c.name} ({c.phone})
            </option>
          ))}
        </select>
      </div>
      {mode === 'FEEDBACK' ? (
        <div>
          <label className={LABEL_CLASS}>Rating (1–5 ★) *</label>
          <select
            value={rating}
            onChange={(e) => setRating(Number(e.target.value) as 1 | 2 | 3 | 4 | 5)}
            className={INPUT_CLASS}
          >
            <option value={5}>5 ★ — Excellent</option>
            <option value={4}>4 ★ — Good</option>
            <option value={3}>3 ★ — Average</option>
            <option value={2}>2 ★ — Needs Improvement</option>
            <option value={1}>1 ★ — Poor</option>
          </select>
        </div>
      ) : (
        <div>
          <label className={LABEL_CLASS}>Channel</label>
          <select
            value={channel}
            onChange={(e) => setChannel(e.target.value as EngagementChannel)}
            className={INPUT_CLASS}
          >
            <option value="WHATSAPP">WhatsApp</option>
            <option value="SMS">SMS</option>
            <option value="PHONE">Phone</option>
            <option value="IN_PERSON">In Person</option>
          </select>
        </div>
      )}
      <div>
        <label className={LABEL_CLASS}>Summary *</label>
        <textarea
          rows={3}
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
          className={INPUT_CLASS}
        />
      </div>
      {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
    </DesktopModal>
  );
}

/* 13. Log Customer Complaint Modal */
export function ComplaintModal({
  open,
  customers,
  onClose,
  onSave,
}: {
  open: boolean;
  customers: CustomerProfile[];
  onClose: () => void;
  onSave: (
    partyUid: string,
    severity: ComplaintSeverity,
    subject: string,
    details: string,
  ) => void;
}) {
  const active = customers.filter((c) => !c.mergedIntoUid);
  const [partyUid, setPartyUid] = useState(active[0]?.partyUid || '');
  const [severity, setSeverity] = useState<ComplaintSeverity>('MEDIUM');
  const [subject, setSubject] = useState('');
  const [details, setDetails] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setPartyUid(active[0]?.partyUid || '');
    setSeverity('MEDIUM');
    setSubject('');
    setDetails('');
    setError(null);
  }, [open, active.length]);

  return (
    <DesktopModal
      open={open}
      onClose={onClose}
      title="Log Customer Complaint"
      subtitle="Creates an open ticket tracked in Overview and Feedback & Insights"
      footer={
        <>
          <button type="button" onClick={onClose} className={BTN_SECONDARY}>
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              if (!subject.trim() || !details.trim()) {
                setError('Complaint subject and details are required.');
                return;
              }
              onSave(partyUid, severity, subject.trim(), details.trim());
            }}
            className={BTN_PRIMARY}
          >
            Submit Complaint
          </button>
        </>
      }
    >
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={LABEL_CLASS}>Customer *</label>
          <select
            value={partyUid}
            onChange={(e) => setPartyUid(e.target.value)}
            className={INPUT_CLASS}
          >
            {active.map((c) => (
              <option key={c.partyUid} value={c.partyUid}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className={LABEL_CLASS}>Severity</label>
          <select
            value={severity}
            onChange={(e) => setSeverity(e.target.value as ComplaintSeverity)}
            className={INPUT_CLASS}
          >
            <option value="LOW">Low</option>
            <option value="MEDIUM">Medium</option>
            <option value="HIGH">High</option>
          </select>
        </div>
      </div>
      <div>
        <label className={LABEL_CLASS}>Subject *</label>
        <input
          type="text"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="e.g. Packaging damaged during parcel delivery"
          className={INPUT_CLASS}
          autoFocus
        />
      </div>
      <div>
        <label className={LABEL_CLASS}>Details *</label>
        <textarea
          rows={3}
          value={details}
          onChange={(e) => setDetails(e.target.value)}
          placeholder="Describe what happened and what the customer requested..."
          className={INPUT_CLASS}
        />
      </div>
      {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
    </DesktopModal>
  );
}

/* 14. Resolve Complaint Modal */
export function ResolveComplaintModal({
  open,
  complaint,
  customerName,
  onClose,
  onConfirm,
}: {
  open: boolean;
  complaint: ComplaintRecord | null;
  customerName: string;
  onClose: () => void;
  onConfirm: (complaintUid: string, resolution: string) => void;
}) {
  const [resolution, setResolution] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setResolution('');
    setError(null);
  }, [open]);

  if (!complaint) return null;

  return (
    <DesktopModal
      open={open}
      onClose={onClose}
      title="Resolve Customer Complaint"
      subtitle={`${complaint.subject} · ${customerName}`}
      footer={
        <>
          <button type="button" onClick={onClose} className={BTN_SECONDARY}>
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              if (!resolution.trim()) {
                setError('Resolution action taken is required.');
                return;
              }
              onConfirm(complaint.recordUid, resolution.trim());
            }}
            className="px-4 py-2 rounded-lg text-xs font-semibold bg-emerald-700 hover:bg-emerald-800 text-white transition-colors"
          >
            Mark Resolved
          </button>
        </>
      }
    >
      <div className="bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-3 text-xs text-slate-600 dark:text-slate-300">
        {complaint.details}
      </div>
      <div>
        <label className={LABEL_CLASS}>Resolution Action Taken *</label>
        <textarea
          rows={3}
          value={resolution}
          onChange={(e) => setResolution(e.target.value)}
          placeholder="e.g. Replaced box with reinforced base board and shared revised GST PDF on WhatsApp."
          className={INPUT_CLASS}
          autoFocus
        />
      </div>
      {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
    </DesktopModal>
  );
}
