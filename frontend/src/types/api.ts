export type Role = 'ADMIN' | 'RESIDENT';

export type District = string;

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface User {
  id: string;
  fullName: string;
  email: string;
  role: Role;
  accountStatus: 'ACTIVE' | 'SUSPENDED';
  createdAt: string;
  updatedAt: string;
}

export interface Zone {
  id: string;
  name: string;
  description: string | null;
  addressLabel: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export type TruckStatus = 'AVAILABLE' | 'MAINTENANCE' | 'INACTIVE';

export interface Truck {
  id: string;
  fleetCode: string;
  registrationNumber: string;
  displayName: string | null;
  status: TruckStatus;
  capacity: number | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AuthData {
  user: User;
}

export interface ZoneInput {
  name: string;
  description?: string | null;
  addressLabel?: string | null;
}

export interface TruckInput {
  fleetCode: string;
  registrationNumber: string;
  displayName?: string | null;
  status?: TruckStatus;
  capacity?: number | null;
  notes?: string | null;
}

export type Weekday = 'MONDAY' | 'TUESDAY' | 'WEDNESDAY' | 'THURSDAY' | 'FRIDAY' | 'SATURDAY' | 'SUNDAY';
export type ScheduleStatus = 'DRAFT' | 'PUBLISHED' | 'CANCELLED';
export type VerificationStatus = 'PENDING' | 'VERIFIED' | 'REJECTED';
export type PickupStatus = 'PENDING' | 'COMPLETED' | 'MISSED' | 'CANCELLED';
export type NotificationCategory = 'COLLECTIONS' | 'FLEET' | 'RESIDENTS' | 'SYSTEM';

export interface Schedule {
  id: string;
  zoneId: string;
  zoneName: string;
  truckId: string;
  truckCode: string;
  truckRegistrationNumber: string | null;
  truckName: string | null;
  weekday: Weekday;
  startTime: string | null;
  endTime: string | null;
  status: ScheduleStatus;
  createdBy: string;
  updatedBy: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ScheduleInput {
  zoneId: string;
  truckId: string;
  weekday: Weekday;
  startTime: string;
  endTime: string;
}

export interface Resident {
  id: string;
  userId: string;
  fullName: string;
  email: string;
  accountStatus: 'ACTIVE' | 'SUSPENDED';
  district: District | null;
  sector: string | null;
  cell: string | null;
  street: string | null;
  landmark: string | null;
  requestedZoneId: string | null;
  requestedZoneName: string | null;
  verifiedZoneId: string | null;
  verifiedZoneName: string | null;
  zoneName: string;
  verificationStatus: VerificationStatus;
  verificationNote: string | null;
  verifiedBy: string | null;
  verifiedAt: string | null;
  joined: string;
  createdAt: string;
  updatedAt: string;
}

export interface Pickup {
  id: string;
  scheduleId: string;
  zoneId: string;
  zoneName: string;
  truckId: string;
  truckCode: string;
  truckRegistrationNumber: string | null;
  truckName: string | null;
  scheduledDate: string;
  startTime: string | null;
  endTime: string | null;
  expectedDeadline: string | null;
  weekday: Weekday | null;
  status: PickupStatus;
  completedAt: string | null;
  statusReason: string | null;
  recordedBy: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AppNotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  category: NotificationCategory;
  read: boolean;
  readAt: string | null;
  entityType: string | null;
  entityId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminNotification extends AppNotification {
  recipientName: string;
  recipientEmail: string;
  recipientRole: Role | null;
}

export interface NextPickup {
  zoneId: string;
  zoneName: string;
  nextPickupDate: string;
  weekday: Weekday;
  startTime: string | null;
  endTime: string | null;
  expectedDeadline: string | null;
  truckCode: string | null;
  truckRegistrationNumber: string | null;
  truckName: string;
  scheduleId: string | null;
  status: 'scheduled' | 'today' | 'ended' | 'completed' | 'missed' | 'cancelled';
}

export interface PublicZoneSummary extends Zone {
  nextPickup: NextPickup | null;
}

export interface PublicOverviewData {
  stats: {
    activeZones: number;
    publishedSchedules: number;
    activeTrucks: number;
    scheduledPickups: number;
    registeredResidents: number;
  };
  zones: PublicZoneSummary[];
  nextPickup: NextPickup | null;
}

export interface AnalyticsSummaryData {
  range: { from: string; to: string };
  totals: {
    total: number;
    completed: number;
    missed: number;
    pending: number;
    cancelled: number;
    missedRate: number;
    previousMissedRate: number;
    trend: number;
  };
  chart: Array<{ label: string; completed: number; missed: number; pending: number }>;
  zones: Array<{
    id: string;
    name: string;
    total: number;
    completed: number;
    missed: number;
    pending: number;
    rate: number;
    trend: number;
  }>;
}

export interface MissedPickupsData {
  range: { from: string; to: string };
  totals: {
    total: number;
    missed: number;
    missedRate: number;
    previousMissedRate: number;
    trend: number;
  };
  byZone: Array<{ zoneId: string; zoneName: string; missed: number; total: number; rate: number }>;
  byDate: Array<{ date: string; missed: number; completed: number }>;
}

export interface AuditLog {
  id: string;
  actorUserId: string;
  actorName: string;
  actorEmail: string | null;
  action: string;
  entityType: string;
  entityId: string;
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
  createdAt: string;
}
