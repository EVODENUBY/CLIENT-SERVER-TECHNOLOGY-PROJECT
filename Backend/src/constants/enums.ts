export const USER_ROLES = ['ADMIN', 'RESIDENT'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const ACCOUNT_STATUSES = ['ACTIVE', 'SUSPENDED'] as const;
export type AccountStatus = (typeof ACCOUNT_STATUSES)[number];

export const VERIFICATION_STATUSES = ['PENDING', 'VERIFIED', 'REJECTED'] as const;
export type VerificationStatus = (typeof VERIFICATION_STATUSES)[number];

export const TRUCK_STATUSES = ['AVAILABLE', 'MAINTENANCE', 'INACTIVE'] as const;
export type TruckStatus = (typeof TRUCK_STATUSES)[number];

export const SCHEDULE_STATUSES = ['DRAFT', 'PUBLISHED', 'CANCELLED'] as const;
export type ScheduleStatus = (typeof SCHEDULE_STATUSES)[number];

export const ACTIVE_SCHEDULE_STATUSES = ['DRAFT', 'PUBLISHED'] as const;

export const WEEKDAYS = [
  'MONDAY',
  'TUESDAY',
  'WEDNESDAY',
  'THURSDAY',
  'FRIDAY',
  'SATURDAY',
  'SUNDAY'
] as const;
export type Weekday = (typeof WEEKDAYS)[number];

export const PICKUP_STATUSES = ['PENDING', 'COMPLETED', 'MISSED', 'CANCELLED'] as const;
export type PickupStatus = (typeof PICKUP_STATUSES)[number];
