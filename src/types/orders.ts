export type OrdersSubModuleId = 'overview' | 'new_live' | 'tables_kitchen' | 'history';

export type NewLiveSection = 'live' | 'new_order';
export type TablesKitchenSection = 'tables' | 'kitchen';

export type OrderServiceMode = 'DINE_IN' | 'TAKEAWAY' | 'DELIVERY';
export type OrderStatus = 'OPEN' | 'SENT_TO_BILLING' | 'POSTED' | 'CANCELLED';
export type KotStage = 'QUEUED' | 'PREPARING' | 'READY' | 'SERVED';
export type KitchenStation = 'BAKERY_OVEN' | 'HOT_COUNTER' | 'BEVERAGE_BAR' | 'CAKE_STUDIO';
export type ReservationStatus = 'CONFIRMED' | 'SEATED' | 'CANCELLED';

export interface DiningTable {
  uid: string;
  code: string;
  name: string;
  zone: 'Main Café' | 'Garden Terrace' | 'VIP Family';
  capacity: number;
  isActive: boolean;
  qrEnrolled: boolean;
}

export interface TableReservation {
  uid: string;
  bookingCode: string;
  tableUid: string;
  guestName: string;
  guestPhone: string;
  partySize: number;
  slotLabel: string;
  note: string;
  status: ReservationStatus;
  createdAtMs: number;
}

export interface OrderLineItem {
  uid: string;
  productUid: string;
  sku: string;
  name: string;
  unitCode: string;
  qty: number;
  unitPricePaise: number;
  gstPct: number;
  instructions: string;
  station: KitchenStation;
}

export interface OrderTimelineEvent {
  uid: string;
  label: string;
  actor: string;
  atMs: number;
}

export interface OrderRecord {
  uid: string;
  orderNo: string;
  serviceMode: OrderServiceMode;
  tableUid: string | null;
  customerUid: string | null;
  customerName: string;
  customerPhone: string;
  deliveryAddress?: string;
  waiterName: string;
  items: OrderLineItem[];
  subtotalPaise: number;
  taxPaise: number;
  totalPaise: number;
  status: OrderStatus;
  kotVersion: number;
  kotNumber?: string;
  kotStage: KotStage;
  isRush: boolean;
  prepHold: boolean;
  note: string;
  cancelReason?: string;
  linkedHoldCode?: string;
  linkedBillNo?: string;
  createdAtMs: number;
  updatedAtMs: number;
  timeline: OrderTimelineEvent[];
}
