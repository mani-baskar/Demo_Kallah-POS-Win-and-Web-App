import { CustomerGroup, CustomerProfile, GroupMember } from '../types/customers';

export function formatRupeesFromPaise(paise: number): string {
  const rupees = Math.round(paise / 100);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(rupees);
}

export function formatRupees(rupees: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(rupees);
}

export function formatDateShort(ms: number): string {
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(ms));
}

export function formatDateTime(ms: number): string {
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(new Date(ms));
}

export function formatRelativeDays(ms: number): string {
  const diffDays = Math.floor((Date.now() - ms) / 86_400_000);
  if (diffDays <= 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 30) return `${diffDays}d ago`;
  const months = Math.floor(diffDays / 30);
  return `${months}mo ago`;
}

export function computeOfferEligibility(
  partyUid: string,
  points: number,
  groups: CustomerGroup[],
  groupMembers: GroupMember[],
): { label: string; tier: 'VIP' | 'WHOLESALE' | 'LOYALTY' | 'STANDARD' } {
  const memberGroupUids = new Set(
    groupMembers.filter((m) => m.partyUid === partyUid).map((m) => m.groupUid),
  );
  const kinds = new Set(
    groups
      .filter((g) => memberGroupUids.has(g.recordUid))
      .map((g) => g.groupKind.toUpperCase()),
  );

  if (kinds.has('VIP')) {
    return { label: 'VIP Tier Offer (10% Off)', tier: 'VIP' };
  }
  if (kinds.has('WHOLESALE')) {
    return { label: 'Wholesale Slab Eligible', tier: 'WHOLESALE' };
  }
  if (points >= 25) {
    return { label: `Loyalty Offer Unlocked (${points} pts)`, tier: 'LOYALTY' };
  }
  return { label: 'Standard Retail', tier: 'STANDARD' };
}

export function getInitials(name: string): string {
  const parts = name
    .replace(/·.*$/, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'C';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function exportCustomersCsv(
  customers: CustomerProfile[],
  pointsByParty: Record<string, number>,
  groupsByParty: Record<string, string[]>,
  duesByParty: Record<string, number>,
): void {
  const headers = [
    'Customer ID',
    'Name',
    'Phone',
    'GSTIN',
    'Address',
    'Status',
    'Groups',
    'Visits',
    'Loyalty Points',
    'Open Credit (INR)',
    'Preferences',
  ];
  const rows = customers.map((c) => [
    c.partyUid,
    c.name,
    c.phone,
    c.taxNumber || '',
    c.address || '',
    c.isActive ? 'Active' : 'Inactive',
    (groupsByParty[c.partyUid] || []).join('; '),
    String(c.visitCount),
    String(pointsByParty[c.partyUid] || 0),
    String(Math.round((duesByParty[c.partyUid] || 0) / 100)),
    c.preferences || '',
  ]);
  const csv = [headers, ...rows]
    .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    .join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `kallah-pos-customers-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function formatPaiseShort(paise: number): string {
  const rupees = paise / 100;
  if (Math.abs(rupees) >= 100_000) {
    return `₹${(rupees / 100_000).toFixed(2)}L`;
  }
  if (Math.abs(rupees) >= 10_000) {
    return `₹${(rupees / 1_000).toFixed(1)}k`;
  }
  return formatRupeesFromPaise(paise);
}

export function formatDate(ms: number): string {
  return formatDateShort(ms);
}

export function exportCsv(filename: string, headers: string[], rows: string[][]): void {
  const csv = [headers, ...rows]
    .map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
    .join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

