import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ChevronRight,
  Download,
  Edit3,
  Gift,
  GitMerge,
  Layers,
  MapPin,
  MessageSquare,
  Phone,
  Plus,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Star,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { useDeviceClass } from '../context/DeviceViewportContext';
import {
  ActorRole,
  ComplaintRecord,
  ConsentRecord,
  CreditObligation,
  CustomerGroup,
  CustomerProfile,
  EngagementLog,
  FeedbackRecord,
  GroupKind,
  GroupMember,
  LoyaltyRule,
  RewardEntry,
} from '../types/customers';
import {
  computeOfferEligibility,
  exportCustomersCsv,
  formatDateShort,
  formatDateTime,
  formatRupees,
  formatRupeesFromPaise,
} from '../utils/formatters';
import { CustomerAvatar } from './CustomerAvatar';

interface CustomersGroupsViewProps {
  customers: CustomerProfile[];
  groups: CustomerGroup[];
  groupMembers: GroupMember[];
  rewards: RewardEntry[];
  loyaltyRule: LoyaltyRule;
  obligations: CreditObligation[];
  consents: ConsentRecord[];
  engagements: EngagementLog[];
  feedbacks: FeedbackRecord[];
  complaints: ComplaintRecord[];
  pointsByParty: Record<string, number>;
  selectedPartyUid: string | null;
  role: ActorRole;
  onSelectParty: (partyUid: string) => void;
  onOpenAddCustomer: () => void;
  onOpenEditCustomer: (customer: CustomerProfile) => void;
  onOpenPreferences: (customer: CustomerProfile) => void;
  onOpenMerge: () => void;
  onOpenCreateGroup: () => void;
  onOpenAssignGroup: (partyUid?: string, groupUid?: string) => void;
  onRemoveGroupMember: (memberRecordUid: string, customerName: string, groupName: string) => void;
  onOpenAwardPoints: (partyUid?: string) => void;
  onOpenConsent: (partyUid?: string) => void;
  onOpenFeedback: (partyUid?: string) => void;
}

type SmartScope = 'ALL' | 'ACTIVE' | 'VIP_WHOLESALE' | 'DUES' | 'INACTIVE';
type SortKey = 'NAME' | 'VISITS' | 'POINTS' | 'SPEND';

const KIND_LABELS: Record<GroupKind, string> = {
  VIP: 'VIP Tier (10% Off)',
  WHOLESALE: 'Wholesale Slab',
  RETAIL: 'Retail',
  SEGMENT: 'Segment',
};

export function CustomersGroupsView({
  customers,
  groups,
  groupMembers,
  rewards,
  loyaltyRule,
  obligations,
  consents,
  engagements,
  feedbacks,
  complaints,
  pointsByParty,
  selectedPartyUid,
  role,
  onSelectParty,
  onOpenAddCustomer,
  onOpenEditCustomer,
  onOpenPreferences,
  onOpenMerge,
  onOpenCreateGroup,
  onOpenAssignGroup,
  onRemoveGroupMember,
  onOpenAwardPoints,
  onOpenConsent,
  onOpenFeedback,
}: CustomersGroupsViewProps) {
  const [search, setSearch] = useState('');
  const [smartScope, setSmartScope] = useState<SmartScope>('ALL');
  const [selectedGroupUid, setSelectedGroupUid] = useState<string | null>(null);
  const [groupKindFilter, setGroupKindFilter] = useState<'ALL' | GroupKind>('ALL');
  const [sortBy, setSortBy] = useState<SortKey>('NAME');
  const [mobileShowDetail, setMobileShowDetail] = useState(false);

  const device = useDeviceClass();
  const isMobile = device === 'mobile';
  const isTablet = device === 'tablet';
  const isDesktop = device === 'desktop';

  const visibleCustomers = useMemo(
    () => customers.filter((c) => !c.mergedIntoUid),
    [customers],
  );

  const groupsByParty = useMemo(() => {
    const map: Record<string, string[]> = {};
    const groupNameById = new Map(groups.map((g) => [g.recordUid, g.name]));
    for (const m of groupMembers) {
      const name = groupNameById.get(m.groupUid);
      if (!name) continue;
      map[m.partyUid] = map[m.partyUid] ? [...map[m.partyUid], name] : [name];
    }
    return map;
  }, [groups, groupMembers]);

  const duesByParty = useMemo(() => {
    const map: Record<string, number> = {};
    for (const ob of obligations) {
      map[ob.partyUid] = (map[ob.partyUid] || 0) + ob.outstandingPaise;
    }
    return map;
  }, [obligations]);

  const latestConsentByParty = useMemo(() => {
    const map: Record<string, ConsentRecord> = {};
    for (const c of consents) {
      if (!map[c.partyUid] || c.eventMs > map[c.partyUid].eventMs) {
        map[c.partyUid] = c;
      }
    }
    return map;
  }, [consents]);

  const activeGroup = useMemo(
    () => (selectedGroupUid ? groups.find((g) => g.recordUid === selectedGroupUid) || null : null),
    [groups, selectedGroupUid],
  );

  const activeGroupMembershipByParty = useMemo(() => {
    const map = new Map<string, GroupMember>();
    if (!activeGroup) return map;
    for (const m of groupMembers) {
      if (m.groupUid === activeGroup.recordUid) {
        map.set(m.partyUid, m);
      }
    }
    return map;
  }, [activeGroup, groupMembers]);

  const retailGroupCount = groups.filter((g) => g.groupKind === 'RETAIL').length;
  const wholesaleGroupCount = groups.filter((g) => g.groupKind === 'WHOLESALE').length;

  const displayedGroups = useMemo(
    () =>
      groupKindFilter === 'ALL'
        ? groups
        : groups.filter((g) => g.groupKind === groupKindFilter),
    [groups, groupKindFilter],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = visibleCustomers.filter((c) => {
      if (activeGroup && !activeGroupMembershipByParty.has(c.partyUid)) {
        return false;
      }
      if (q) {
        const hay = `${c.name} ${c.phone} ${c.taxNumber} ${c.address}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (!activeGroup) {
        if (smartScope === 'ACTIVE' && !c.isActive) return false;
        if (smartScope === 'INACTIVE' && c.isActive) return false;
        if (smartScope === 'DUES' && (duesByParty[c.partyUid] || 0) <= 0) return false;
        if (smartScope === 'VIP_WHOLESALE') {
          const elig = computeOfferEligibility(
            c.partyUid,
            pointsByParty[c.partyUid] || 0,
            groups,
            groupMembers,
          );
          if (elig.tier !== 'VIP' && elig.tier !== 'WHOLESALE') return false;
        }
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'VISITS') return b.visitCount - a.visitCount;
      if (sortBy === 'POINTS')
        return (pointsByParty[b.partyUid] || 0) - (pointsByParty[a.partyUid] || 0);
      if (sortBy === 'SPEND') return b.lifetimeSpendPaise - a.lifetimeSpendPaise;
      return a.name.localeCompare(b.name);
    });
  }, [
    visibleCustomers,
    activeGroup,
    activeGroupMembershipByParty,
    search,
    smartScope,
    sortBy,
    duesByParty,
    pointsByParty,
    groups,
    groupMembers,
  ]);

  const activeCustomer = useMemo(() => {
    if (selectedPartyUid) {
      const inFiltered = filtered.find((c) => c.partyUid === selectedPartyUid);
      if (inFiltered) return inFiltered;
      const inAll = visibleCustomers.find((c) => c.partyUid === selectedPartyUid);
      if (inAll && !activeGroup) return inAll;
    }
    return filtered[0] || visibleCustomers[0] || null;
  }, [selectedPartyUid, filtered, visibleCustomers, activeGroup]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      if (filtered.length === 0) return;
      e.preventDefault();
      const idx = activeCustomer
        ? filtered.findIndex((c) => c.partyUid === activeCustomer.partyUid)
        : -1;
      const nextIdx =
        e.key === 'ArrowDown'
          ? Math.min(filtered.length - 1, idx + 1)
          : Math.max(0, idx - 1);
      onSelectParty(filtered[nextIdx].partyUid);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [filtered, activeCustomer, onSelectParty]);

  const inspectorTimeline = useMemo(() => {
    if (!activeCustomer) return [];
    const uid = activeCustomer.partyUid;
    const events: {
      id: string;
      kind: string;
      title: string;
      detail: string;
      ms: number;
      tone: string;
    }[] = [];

    for (const r of rewards.filter((x) => x.partyUid === uid).slice(0, 4)) {
      events.push({
        id: r.recordUid,
        kind: r.entryKind,
        title: `${r.pointsDelta >= 0 ? `+${r.pointsDelta}` : r.pointsDelta} pts · ${r.documentNo}`,
        detail: r.note,
        ms: r.eventMs,
        tone:
          r.pointsDelta >= 0
            ? 'text-emerald-700 dark:text-emerald-400'
            : 'text-amber-700 dark:text-amber-400',
      });
    }
    for (const e of engagements.filter((x) => x.partyUid === uid).slice(0, 4)) {
      events.push({
        id: e.recordUid,
        kind: e.channel,
        title: `${e.channel} Outreach`,
        detail: e.summary,
        ms: e.eventMs,
        tone: 'text-blue-700 dark:text-blue-400',
      });
    }
    for (const f of feedbacks.filter((x) => x.partyUid === uid).slice(0, 3)) {
      events.push({
        id: f.recordUid,
        kind: 'FEEDBACK',
        title: `Rated ${f.score} / 5 ★`,
        detail: f.note,
        ms: f.eventMs,
        tone: 'text-amber-700 dark:text-amber-400',
      });
    }
    for (const cmp of complaints.filter((x) => x.partyUid === uid).slice(0, 3)) {
      events.push({
        id: cmp.recordUid,
        kind: `COMPLAINT · ${cmp.state}`,
        title: cmp.subject,
        detail: cmp.resolution ? `Resolved: ${cmp.resolution}` : cmp.details,
        ms: cmp.eventMs,
        tone:
          cmp.state === 'OPEN'
            ? 'text-red-600 dark:text-red-400'
            : 'text-emerald-700 dark:text-emerald-400',
      });
    }
    return events.sort((a, b) => b.ms - a.ms).slice(0, 8);
  }, [activeCustomer, rewards, engagements, feedbacks, complaints]);

  const activeElig = activeCustomer
    ? computeOfferEligibility(
        activeCustomer.partyUid,
        pointsByParty[activeCustomer.partyUid] || 0,
        groups,
        groupMembers,
      )
    : null;

  const activePartyUidSet = useMemo(
    () => new Set(visibleCustomers.map((c) => c.partyUid)),
    [visibleCustomers],
  );

  return (
    <div className="h-full flex min-h-0 overflow-hidden">
      {/* Pane 1: Left Smart Views & Customer Groups Rail (Desktop only; Tablet/Mobile use compact horizontal bar) */}
      {isDesktop && (
      <aside className="w-[232px] shrink-0 border-r border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#0D1424] flex flex-col min-h-0">
        <div className="p-3 space-y-1 border-b border-slate-200 dark:border-slate-800">
          <div className="px-2 pb-1 text-[11px] font-semibold text-slate-400 dark:text-slate-500">
            Directory Views
          </div>
          {(
            [
              { id: 'ALL', label: 'All Customers', count: visibleCustomers.length },
              {
                id: 'ACTIVE',
                label: 'Active Profiles',
                count: visibleCustomers.filter((c) => c.isActive).length,
              },
              {
                id: 'VIP_WHOLESALE',
                label: 'VIP & Wholesale',
                count: visibleCustomers.filter((c) => {
                  const t = computeOfferEligibility(
                    c.partyUid,
                    pointsByParty[c.partyUid] || 0,
                    groups,
                    groupMembers,
                  ).tier;
                  return t === 'VIP' || t === 'WHOLESALE';
                }).length,
              },
              {
                id: 'DUES',
                label: 'With Open Dues',
                count: visibleCustomers.filter((c) => (duesByParty[c.partyUid] || 0) > 0).length,
              },
              {
                id: 'INACTIVE',
                label: 'Inactive',
                count: visibleCustomers.filter((c) => !c.isActive).length,
              },
            ] as { id: SmartScope; label: string; count: number }[]
          ).map((item) => {
            const isActive = !selectedGroupUid && smartScope === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSelectedGroupUid(null);
                  setSmartScope(item.id);
                }}
                className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition-colors ${
                  isActive
                    ? 'bg-white dark:bg-slate-800 text-blue-800 dark:text-blue-200 font-semibold shadow-xs border border-slate-200/80 dark:border-slate-700'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/50 dark:hover:bg-slate-800/50 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <span className="truncate">{item.label}</span>
                <span className="font-mono text-[11px] tabular-nums text-slate-400 dark:text-slate-500">
                  {item.count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Customer Groups Section (Classification + Groups List) */}
        <div className="flex-1 flex flex-col min-h-0 p-3">
          <div className="flex items-center justify-between px-2 mb-1.5">
            <span className="text-[11px] font-semibold text-slate-400 dark:text-slate-500 flex items-center gap-1">
              <Layers className="w-3 h-3" />
              Groups ({groups.length})
            </span>
            <button
              type="button"
              onClick={onOpenCreateGroup}
              title="Create Customer Group"
              className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-blue-700 dark:text-blue-400 hover:underline"
            >
              <Plus className="w-3 h-3" />
              New
            </button>
          </div>

          {/* Retail vs Wholesale Classification Summary */}
          <div className="px-2 pb-2 text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-2 tabular-nums">
            <span>Retail: {retailGroupCount}</span>
            <span aria-hidden="true">·</span>
            <span>Wholesale: {wholesaleGroupCount}</span>
          </div>

          {/* Classification Mini-Filter */}
          <div className="grid grid-cols-5 gap-0.5 p-0.5 bg-slate-200/60 dark:bg-slate-900 rounded-lg mb-2">
            {(['ALL', 'VIP', 'WHOLESALE', 'RETAIL', 'SEGMENT'] as const).map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setGroupKindFilter(k)}
                className={`py-1 text-[10px] font-medium rounded-md transition-colors ${
                  groupKindFilter === k
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {k === 'ALL' ? 'All' : k === 'WHOLESALE' ? 'Whls' : k === 'SEGMENT' ? 'Seg' : k}
              </button>
            ))}
          </div>

          {/* Group List */}
          <div className="flex-1 overflow-y-auto space-y-1">
            {displayedGroups.map((g) => {
              const memberCount = groupMembers.filter(
                (m) => m.groupUid === g.recordUid && activePartyUidSet.has(m.partyUid),
              ).length;
              const isSelected = selectedGroupUid === g.recordUid;
              return (
                <button
                  key={g.recordUid}
                  type="button"
                  onClick={() => setSelectedGroupUid(g.recordUid)}
                  className={`w-full text-left px-2.5 py-2 rounded-lg transition-colors ${
                    isSelected
                      ? 'bg-white dark:bg-slate-800 text-blue-800 dark:text-blue-200 shadow-xs border border-slate-200/80 dark:border-slate-700'
                      : 'text-slate-700 dark:text-slate-300 hover:bg-slate-200/50 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="text-xs font-medium truncate">{g.name}</span>
                    <span className="text-[11px] font-mono tabular-nums text-slate-400 shrink-0">
                      {memberCount}
                    </span>
                  </div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5 flex items-center gap-1">
                    <span className="font-mono">{g.groupCode}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-blue-700 dark:text-blue-400">
                      {g.groupKind}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => onOpenAssignGroup(undefined, activeGroup?.recordUid)}
            className="mt-2.5 w-full inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <UserPlus className="w-3.5 h-3.5" />
            Assign Customer
          </button>
        </div>
      </aside>
      )}

      {/* Pane 2: Center High-Density Customer / Group Member Grid */}
      {(!isMobile || !mobileShowDetail) && (
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Compact Smart Views & Groups Horizontal Bar for Mobile & Tablet */}
        {!isDesktop && (
          <div className="px-3 py-2 bg-slate-50 dark:bg-[#0D1424] border-b border-slate-200 dark:border-slate-800 flex items-center gap-1.5 overflow-x-auto shrink-0">
            {(
              [
                { id: 'ALL', label: `All (${visibleCustomers.length})` },
                { id: 'ACTIVE', label: 'Active' },
                { id: 'VIP_WHOLESALE', label: 'VIP/Whls' },
                { id: 'DUES', label: 'Open Dues' },
              ] as { id: SmartScope; label: string }[]
            ).map((item) => {
              const active = !selectedGroupUid && smartScope === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSelectedGroupUid(null);
                    setSmartScope(item.id);
                  }}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-medium whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-blue-700 text-white'
                      : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
            <span className="h-4 w-px bg-slate-300 dark:bg-slate-700 shrink-0 mx-0.5" />
            {groups.map((g) => {
              const sel = selectedGroupUid === g.recordUid;
              return (
                <button
                  key={g.recordUid}
                  type="button"
                  onClick={() => setSelectedGroupUid(sel ? null : g.recordUid)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-medium whitespace-nowrap transition-colors ${
                    sel
                      ? 'bg-slate-900 dark:bg-blue-600 text-white'
                      : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {g.name}
                </button>
              );
            })}
            <button
              type="button"
              onClick={onOpenCreateGroup}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold text-blue-700 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/50 whitespace-nowrap shrink-0"
            >
              <Plus className="w-3 h-3" />
              Group
            </button>
          </div>
        )}
        {/* Group Context Banner when a specific group is selected */}
        {activeGroup && (
          <div className="px-5 py-3 bg-blue-50/70 dark:bg-blue-950/30 border-b border-blue-200/70 dark:border-blue-900/60 flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs">
                <span className="font-display font-bold text-slate-900 dark:text-slate-100">
                  {activeGroup.name}
                </span>
                <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                  {activeGroup.groupCode}
                </span>
                <span aria-hidden="true" className="text-slate-400">
                  ·
                </span>
                <span className="text-[11px] font-semibold text-blue-700 dark:text-blue-400">
                  {KIND_LABELS[activeGroup.groupKind]}
                </span>
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5 truncate">
                {activeGroup.description}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onOpenAssignGroup(undefined, activeGroup.recordUid)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white transition-colors whitespace-nowrap"
              >
                <UserPlus className="w-3.5 h-3.5" />
                Add Member
              </button>
              <button
                type="button"
                onClick={() => setSelectedGroupUid(null)}
                className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-800 transition-colors"
              >
                All Customers
              </button>
            </div>
          </div>
        )}

        {/* Toolbar */}
        <div className="px-4 py-3 bg-white dark:bg-[#111827] border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2.5">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                activeGroup
                  ? `Search inside ${activeGroup.name}...`
                  : 'Search name, phone, GSTIN, area...'
              }
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/30 focus:border-blue-600"
            />
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              aria-label="Sort customers"
              className="px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200 focus:outline-none"
            >
              <option value="NAME">Sort: Name</option>
              <option value="SPEND">Sort: Spend</option>
              <option value="VISITS">Sort: Visits</option>
              <option value="POINTS">Sort: Points</option>
            </select>

            <button
              type="button"
              onClick={onOpenMerge}
              disabled={role !== 'SUPERVISOR' || visibleCustomers.length < 2}
              title={
                role !== 'SUPERVISOR'
                  ? 'Supervisor authority required for reviewed profile merge'
                  : 'Merge duplicate customer profiles'
              }
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
            >
              <GitMerge className="w-3.5 h-3.5" />
              Merge
            </button>

            <button
              type="button"
              onClick={() =>
                exportCustomersCsv(filtered, pointsByParty, groupsByParty, duesByParty)
              }
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              CSV
            </button>

            <button
              type="button"
              onClick={onOpenAddCustomer}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white transition-colors whitespace-nowrap shrink-0"
            >
              <UserPlus className="w-3.5 h-3.5" />
              Add
            </button>
          </div>
        </div>

        {/* High-Density Table */}
        <div className="flex-1 overflow-auto bg-white dark:bg-[#0F172A]">
          {filtered.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center p-10 text-center">
              <Users className="w-8 h-8 text-slate-300 dark:text-slate-700 mb-3" />
              <div className="text-sm font-medium text-slate-800 dark:text-slate-200">
                {activeGroup
                  ? `No matching members in ${activeGroup.name}`
                  : 'No matching customer profiles'}
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-xs">
                {activeGroup
                  ? 'Assign a customer to this group or clear your search filter.'
                  : 'Try resetting your search filter or create a new customer profile.'}
              </p>
              <div className="mt-4 flex items-center gap-2">
                {activeGroup ? (
                  <button
                    type="button"
                    onClick={() => onOpenAssignGroup(undefined, activeGroup.recordUid)}
                    className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white"
                  >
                    Assign Customer
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setSearch('');
                      setSmartScope('ALL');
                    }}
                    className="px-3.5 py-2 rounded-lg text-xs font-medium bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200"
                  >
                    Reset Filters
                  </button>
                )}
              </div>
            </div>
          ) : isMobile ? (
            <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {filtered.map((c) => {
                const isSelected = activeCustomer?.partyUid === c.partyUid;
                const pts = pointsByParty[c.partyUid] || 0;
                const grps = groupsByParty[c.partyUid] || [];
                const due = duesByParty[c.partyUid] || 0;
                return (
                  <button
                    key={c.partyUid}
                    type="button"
                    onClick={() => {
                      onSelectParty(c.partyUid);
                      setMobileShowDetail(true);
                    }}
                    className={`w-full text-left px-3.5 py-3 flex items-center justify-between gap-2.5 transition-colors ${
                      isSelected
                        ? 'bg-blue-50/80 dark:bg-blue-950/35'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <CustomerAvatar name={c.name} avatarUrl={c.avatarUrl} size="sm" />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {c.name}
                      </div>
                      <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate">
                        {c.phone || 'No phone'} · {c.visitCount} visits
                      </div>
                      {grps.length > 0 && (
                        <div className="text-[10px] text-blue-700 dark:text-blue-400 truncate mt-0.5">
                          {grps.join(' · ')}
                        </div>
                      )}
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-mono tabular-nums text-xs font-semibold">
                        {due > 0 ? (
                          <span className="text-red-600 dark:text-red-400">
                            {formatRupeesFromPaise(due)}
                          </span>
                        ) : (
                          <span className="text-emerald-700 dark:text-emerald-400">Settled</span>
                        )}
                      </div>
                      <div className="font-mono tabular-nums text-[11px] text-amber-700 dark:text-amber-400">
                        {pts} pts
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                  </button>
                );
              })}
            </div>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 z-10 bg-slate-50 dark:bg-[#111827] border-b border-slate-200 dark:border-slate-800 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="py-2.5 pl-4 pr-2.5">Customer</th>
                  <th className="py-2.5 px-2.5">Phone &amp; GSTIN</th>
                  <th className="py-2.5 px-2.5 text-right">Visits</th>
                  <th className="py-2.5 px-2.5 text-right">Points</th>
                  <th className="py-2.5 px-2.5 text-right">Due</th>
                  <th className="py-2.5 pl-2.5 pr-4 text-right">
                    {activeGroup ? 'Member' : 'Status'}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs">
                {filtered.map((c) => {
                  const isSelected = activeCustomer?.partyUid === c.partyUid;
                  const pts = pointsByParty[c.partyUid] || 0;
                  const grps = groupsByParty[c.partyUid] || [];
                  const due = duesByParty[c.partyUid] || 0;
                  const membership = activeGroup
                    ? activeGroupMembershipByParty.get(c.partyUid)
                    : undefined;
                  return (
                    <tr
                      key={c.partyUid}
                      onClick={() => onSelectParty(c.partyUid)}
                      className={`cursor-pointer transition-colors ${
                        isSelected
                          ? 'bg-blue-50/90 dark:bg-blue-950/40'
                          : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                      }`}
                    >
                      <td className="py-2.5 pl-4 pr-2.5">
                        <div className="flex items-center gap-2.5">
                          <CustomerAvatar name={c.name} avatarUrl={c.avatarUrl} size="sm" />
                          <div className="min-w-0">
                            <div
                              className={`font-medium truncate max-w-[200px] ${
                                isSelected
                                  ? 'text-blue-900 dark:text-blue-200'
                                  : 'text-slate-900 dark:text-slate-100'
                              }`}
                            >
                              {c.name}
                            </div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[200px]">
                              {grps.length > 0 ? grps.join(' · ') : c.address || 'No group'}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5 px-2.5">
                        <div className="font-mono tabular-nums text-slate-700 dark:text-slate-200 whitespace-nowrap">
                          {c.phone || 'No phone'}
                        </div>
                        {c.taxNumber && (
                          <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                            {c.taxNumber}
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-2.5 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300">
                        {c.visitCount}
                      </td>
                      <td className="py-2.5 px-2.5 text-right font-mono tabular-nums font-medium text-amber-700 dark:text-amber-400">
                        {pts}
                      </td>
                      <td className="py-2.5 px-2.5 text-right font-mono tabular-nums whitespace-nowrap">
                        {due > 0 ? (
                          <span className="font-semibold text-red-600 dark:text-red-400">
                            {formatRupeesFromPaise(due)}
                          </span>
                        ) : (
                          <span className="text-slate-400 dark:text-slate-600">₹0</span>
                        )}
                      </td>
                      <td className="py-2.5 pl-2.5 pr-4 text-right whitespace-nowrap">
                        {activeGroup && membership ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onRemoveGroupMember(membership.recordUid, c.name, activeGroup.name);
                            }}
                            title={`Remove ${c.name} from ${activeGroup.name}`}
                            className="inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-red-600 dark:text-slate-400 dark:hover:text-red-400"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Remove
                          </button>
                        ) : (
                          <span
                            className={`text-[11px] font-medium ${
                              c.isActive
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-slate-400 dark:text-slate-500'
                            }`}
                          >
                            {c.isActive ? 'Active' : 'Inactive'}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
      )}

      {/* Pane 3: Right Persistent Customer 360 Inspector (Full-screen drill-down on Mobile) */}
      {(!isMobile || mobileShowDetail) && (
      <aside
        className={`${
          isMobile
            ? 'flex-1 w-full'
            : isTablet
              ? 'w-[300px] shrink-0 border-l border-slate-200 dark:border-slate-800'
              : 'w-[350px] xl:w-[390px] shrink-0 border-l border-slate-200 dark:border-slate-800'
        } bg-white dark:bg-[#111827] flex flex-col min-h-0`}
      >
        {isMobile && (
          <div className="px-3.5 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 shrink-0">
            <button
              type="button"
              onClick={() => setMobileShowDetail(false)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back to Customers ({filtered.length})
            </button>
          </div>
        )}
        {!activeCustomer ? (
          <div className="h-full flex items-center justify-center p-8 text-xs text-slate-500 dark:text-slate-400 text-center">
            Select a customer row to inspect their complete 360° profile.
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto divide-y divide-slate-200 dark:divide-slate-800">
            {/* Identity Header */}
            <div className="p-5">
              <div className="flex items-start gap-3">
                <CustomerAvatar
                  name={activeCustomer.name}
                  avatarUrl={activeCustomer.avatarUrl}
                  size="lg"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-sm font-display font-bold text-slate-900 dark:text-slate-100 leading-snug truncate">
                      {activeCustomer.name}
                    </h2>
                    <span
                      className={`text-[11px] font-semibold shrink-0 ${
                        activeCustomer.isActive
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {activeCustomer.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  <div className="text-xs font-mono text-slate-600 dark:text-slate-400 mt-0.5 flex items-center gap-1.5">
                    <Phone className="w-3 h-3" />
                    <span>{activeCustomer.phone || 'No phone recorded'}</span>
                  </div>
                  {activeElig && (
                    <div className="text-xs font-medium text-blue-700 dark:text-blue-400 mt-1">
                      {activeElig.label}
                    </div>
                  )}
                </div>
              </div>

              {/* Action Strip */}
              <div className="mt-4 grid grid-cols-5 gap-1.5">
                <button
                  type="button"
                  onClick={() => onOpenEditCustomer(activeCustomer)}
                  className="flex flex-col items-center justify-center gap-1 py-2 px-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-[11px] font-medium text-slate-700 dark:text-slate-200 transition-colors"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenPreferences(activeCustomer)}
                  className="flex flex-col items-center justify-center gap-1 py-2 px-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-[11px] font-medium text-slate-700 dark:text-slate-200 transition-colors"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>Prefs</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAwardPoints(activeCustomer.partyUid)}
                  className="flex flex-col items-center justify-center gap-1 py-2 px-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-[11px] font-medium text-slate-700 dark:text-slate-200 transition-colors"
                >
                  <Gift className="w-3.5 h-3.5" />
                  <span>Points</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenConsent(activeCustomer.partyUid)}
                  className="flex flex-col items-center justify-center gap-1 py-2 px-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-[11px] font-medium text-slate-700 dark:text-slate-200 transition-colors"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Consent</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenFeedback(activeCustomer.partyUid)}
                  className="flex flex-col items-center justify-center gap-1 py-2 px-1 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-[11px] font-medium text-slate-700 dark:text-slate-200 transition-colors"
                >
                  <Star className="w-3.5 h-3.5" />
                  <span>Rate</span>
                </button>
              </div>
            </div>

            {/* Numeric Snapshot */}
            <div className="grid grid-cols-3 divide-x divide-slate-200 dark:divide-slate-800 bg-slate-50/70 dark:bg-slate-900/40">
              <div className="px-3.5 py-3">
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Loyalty</div>
                <div className="text-sm font-mono font-bold tabular-nums text-amber-700 dark:text-amber-400 mt-0.5">
                  {pointsByParty[activeCustomer.partyUid] || 0} pts
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                  {formatRupees(
                    (pointsByParty[activeCustomer.partyUid] || 0) * loyaltyRule.pointValueRupees,
                  )}
                </div>
              </div>
              <div className="px-3.5 py-3">
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Visits</div>
                <div className="text-sm font-mono font-bold tabular-nums text-slate-900 dark:text-slate-100 mt-0.5">
                  {activeCustomer.visitCount}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                  {formatRupeesFromPaise(activeCustomer.lifetimeSpendPaise)}
                </div>
              </div>
              <div className="px-3.5 py-3">
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Credit Due</div>
                <div
                  className={`text-sm font-mono font-bold tabular-nums mt-0.5 ${
                    (duesByParty[activeCustomer.partyUid] || 0) > 0
                      ? 'text-red-600 dark:text-red-400'
                      : 'text-emerald-700 dark:text-emerald-400'
                  }`}
                >
                  {formatRupeesFromPaise(duesByParty[activeCustomer.partyUid] || 0)}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">Receivable</div>
              </div>
            </div>

            {/* Structured Profile Details */}
            <div className="p-5 space-y-3 text-xs">
              <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                Profile Properties
              </div>
              <dl className="space-y-2.5">
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-slate-500 dark:text-slate-400 shrink-0">Tax / GSTIN</dt>
                  <dd className="font-mono text-slate-800 dark:text-slate-200 text-right">
                    {activeCustomer.taxNumber || 'Not provided'}
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-slate-500 dark:text-slate-400 shrink-0 flex items-center gap-1">
                    <MapPin className="w-3 h-3" />
                    Address
                  </dt>
                  <dd className="text-slate-800 dark:text-slate-200 text-right leading-relaxed">
                    {activeCustomer.address || 'Not provided'}
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-slate-500 dark:text-slate-400 shrink-0">Groups</dt>
                  <dd className="text-right">
                    <div className="text-slate-800 dark:text-slate-200">
                      {(groupsByParty[activeCustomer.partyUid] || []).length > 0
                        ? (groupsByParty[activeCustomer.partyUid] || []).join(' · ')
                        : 'None'}
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenAssignGroup(activeCustomer.partyUid)}
                      className="text-[11px] font-medium text-blue-700 dark:text-blue-400 hover:underline mt-0.5"
                    >
                      + Assign to group
                    </button>
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-slate-500 dark:text-slate-400 shrink-0">Comm. Consent</dt>
                  <dd className="text-right">
                    {latestConsentByParty[activeCustomer.partyUid] ? (
                      <span
                        className={
                          latestConsentByParty[activeCustomer.partyUid].state === 'GRANTED'
                            ? 'font-medium text-emerald-700 dark:text-emerald-400'
                            : 'font-medium text-red-600 dark:text-red-400'
                        }
                      >
                        {latestConsentByParty[activeCustomer.partyUid].state} ·{' '}
                        {latestConsentByParty[activeCustomer.partyUid].channel}
                      </span>
                    ) : (
                      <span className="text-slate-500 dark:text-slate-400">Not recorded</span>
                    )}
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-slate-500 dark:text-slate-400 shrink-0">Joined</dt>
                  <dd className="text-slate-800 dark:text-slate-200 text-right tabular-nums">
                    {formatDateShort(activeCustomer.joinedAtMs)}
                  </dd>
                </div>
              </dl>

              <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-slate-500 dark:text-slate-400 font-medium">
                    Preferences
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpenPreferences(activeCustomer)}
                    className="text-[11px] font-medium text-blue-700 dark:text-blue-400 hover:underline"
                  >
                    Edit
                  </button>
                </div>
                <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                  {activeCustomer.preferences || 'No special ordering or billing preferences saved.'}
                </p>
              </div>
            </div>

            {/* Unified Activity Timeline */}
            <div className="p-5">
              <div className="flex items-center justify-between mb-3">
                <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  Recent Activity ({inspectorTimeline.length})
                </span>
                <MessageSquare className="w-3.5 h-3.5 text-slate-400" />
              </div>

              {inspectorTimeline.length === 0 ? (
                <div className="text-xs text-slate-500 dark:text-slate-400 py-3">
                  No loyalty, WhatsApp, or feedback logs recorded yet.
                </div>
              ) : (
                <div className="space-y-3">
                  {inspectorTimeline.map((item) => (
                    <div
                      key={item.id}
                      className="pb-3 border-b border-slate-100 dark:border-slate-800/80 last:border-0 last:pb-0"
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className={`font-semibold ${item.tone}`}>{item.kind}</span>
                        <span className="text-slate-400 dark:text-slate-500 tabular-nums">
                          {formatDateTime(item.ms)}
                        </span>
                      </div>
                      <div className="text-xs font-medium text-slate-900 dark:text-slate-100 mt-0.5">
                        {item.title}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">
                        {item.detail}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </aside>
      )}
    </div>
  );
}
