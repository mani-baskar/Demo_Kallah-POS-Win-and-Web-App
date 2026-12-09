export type BranchesSubModuleId =
  | 'overview'
  | 'profile_devices_staff'
  | 'config_transfers'
  | 'performance_audit';

export type BranchProfileSection = 'profile' | 'devices' | 'staff';
export type BranchConfigSection = 'config' | 'transfers';

export interface BranchDeviceRecord {
  uid: string;
  deviceCode: string;
  deviceName: string;
  platform: 'WINDOWS_DESKTOP' | 'ANDROID_POS' | 'KDS_TABLET';
  status: 'ACTIVE' | 'OFFLINE' | 'REVOKED';
  assignedUser: string;
  assignedRole: 'Owner' | 'Supervisor' | 'Cashier' | 'Kitchen';
  activationHealth: 'VERIFIED' | 'SYNC_DUE' | 'REACTIVATE_REQUIRED';
  lastSeenLabel: string;
  reassignmentStatus: 'NONE' | 'REQUESTED' | 'APPROVED';
  appVersion: string;
}

export interface TemporaryStaffTransferNotice {
  uid: string;
  staffName: string;
  empCode: string;
  direction: 'INBOUND' | 'OUTBOUND';
  peerBranchLabel: string;
  dateRange: string;
  status: 'APPROVED' | 'PENDING_HQ' | 'COMPLETED';
  note: string;
}

export interface StockTransferLine {
  productUid: string;
  sku: string;
  productName: string;
  requestedQty: number;
  dispatchedQty: number;
  receivedQty: number;
  unit: string;
}

export interface BranchStockTransfer {
  uid: string;
  transferNo: string;
  direction: 'OUTBOUND' | 'INBOUND';
  peerBranchCode: string;
  peerBranchLabel: string;
  state: 'DRAFT' | 'DISPATCHED' | 'IN_TRANSIT' | 'RECEIVED' | 'DISCREPANCY';
  createdAtMs: number;
  dispatchedAtMs?: number;
  receivedAtMs?: number;
  createdBy: string;
  discrepancyNote?: string;
  lines: StockTransferLine[];
}

export interface BranchTransferNotice {
  uid: string;
  noticeCode: string;
  fromBranchLabel: string;
  title: string;
  detail: string;
  severity: 'INFO' | 'ACTION_REQUIRED';
  createdAtMs: number;
  acknowledged: boolean;
}

export interface BranchAuditEvent {
  uid: string;
  category: 'DEVICE' | 'TRANSFER' | 'READINESS' | 'POLICY';
  refCode: string;
  action: string;
  detail: string;
  actorName: string;
  eventMs: number;
}
