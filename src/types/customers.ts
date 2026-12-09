export type SubModuleId =
  | 'overview'
  | 'customers_groups'
  | 'loyalty_credit'
  | 'engagement_feedback';

export type LoyaltyCreditSection = 'loyalty' | 'credit';
export type EngagementFeedbackSection = 'feedback' | 'engagement';

export type GroupKind = 'VIP' | 'WHOLESALE' | 'RETAIL' | 'SEGMENT';

export type RewardEntryKind = 'EARN' | 'REDEEM' | 'ADJUSTMENT' | 'REVERSAL';

export type ConsentChannel = 'WHATSAPP' | 'SMS' | 'PHONE';

export type EngagementChannel = 'WHATSAPP' | 'SMS' | 'PHONE' | 'IN_PERSON';

export type ComplaintSeverity = 'LOW' | 'MEDIUM' | 'HIGH';

export type ComplaintState = 'OPEN' | 'RESOLVED';

export type ObligationState = 'OPEN' | 'OVERDUE' | 'PARTIAL';

export type ActorRole = 'SUPERVISOR' | 'CASHIER';

export interface CustomerProfile {
  partyUid: string;
  partyId: number;
  name: string;
  phone: string;
  taxNumber: string;
  address: string;
  isActive: boolean;
  joinedAtMs: number;
  lastVisitMs: number;
  visitCount: number;
  lifetimeSpendPaise: number;
  preferences: string;
  avatarUrl?: string;
  mergedIntoUid?: string;
}

export interface CustomerGroup {
  recordUid: string;
  groupCode: string;
  name: string;
  groupKind: GroupKind;
  state: 'ACTIVE' | 'ARCHIVED';
  description: string;
  createdAtMs: number;
}

export interface GroupMember {
  recordUid: string;
  groupUid: string;
  partyUid: string;
  startMs: number;
}

export interface LoyaltyRule {
  pointsPerHundredRupees: number;
  pointValueRupees: number;
  summary: string;
  updatedAtMs: number;
  updatedBy: string;
}

export interface RewardEntry {
  recordUid: string;
  partyUid: string;
  entryKind: RewardEntryKind;
  pointsDelta: number;
  documentNo: string;
  note: string;
  eventMs: number;
  reversalOf?: string;
}

export interface CreditObligation {
  recordUid: string;
  partyUid: string;
  documentNo: string;
  issuedAtMs: number;
  dueAtMs: number;
  originalPaise: number;
  outstandingPaise: number;
  state: ObligationState;
}

export interface GreetingTemplate {
  recordUid: string;
  documentNo: string;
  title: string;
  body: string;
  category: 'Birthday' | 'Festival' | 'Order Ready' | 'VIP Offer' | 'General';
  createdAtMs: number;
}

export interface ConsentRecord {
  recordUid: string;
  partyUid: string;
  channel: ConsentChannel;
  state: 'GRANTED' | 'REVOKED';
  note: string;
  eventMs: number;
  actorName: string;
}

export interface EngagementLog {
  recordUid: string;
  partyUid: string;
  channel: EngagementChannel;
  summary: string;
  templateCode?: string;
  eventMs: number;
  actorName: string;
}

export interface FeedbackRecord {
  recordUid: string;
  partyUid: string;
  score: 1 | 2 | 3 | 4 | 5;
  note: string;
  eventMs: number;
  actorName: string;
}

export interface ComplaintRecord {
  recordUid: string;
  partyUid: string;
  subject: string;
  details: string;
  severity: ComplaintSeverity;
  state: ComplaintState;
  resolution?: string;
  eventMs: number;
  resolvedAtMs?: number;
  actorName: string;
}

export interface WeeklyTrendPoint {
  week: string;
  visits: number;
  repeatBuyers: number;
  newProfiles: number;
  pointsEarned: number;
}

export interface ToastNotice {
  id: string;
  message: string;
  tone: 'success' | 'info' | 'warning' | 'error';
}
