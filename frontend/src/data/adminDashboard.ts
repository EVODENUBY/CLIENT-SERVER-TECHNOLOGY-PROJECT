import {
  BellRing,
  CalendarCheck,
  CalendarDays,
  CheckCircle2,
  CircleAlert,
  MapPinned,
  Truck,
  UserRoundCheck,
  type LucideIcon
} from 'lucide-react';

export type CollectionRange = 'week' | 'month' | 'quarter';

export interface CollectionPoint {
  label: string;
  completed: number;
  pending: number;
  missed: number;
}

export interface UpcomingPickup {
  id: string;
  zone: string;
  area: string;
  time: string;
  truck: string;
  status: 'Confirmed' | 'Scheduled' | 'Pending';
}

export interface ActivityItem {
  id: string;
  title: string;
  detail: string;
  time: string;
  icon: LucideIcon;
  tone: 'tone-mint' | 'tone-teal' | 'tone-blue' | 'tone-gold' | 'tone-red';
}

export interface QuickAction {
  label: string;
  description: string;
  to: string;
  icon: LucideIcon;
  tone: 'tone-mint' | 'tone-teal' | 'tone-blue' | 'tone-gold';
}

export const collectionRanges: { id: CollectionRange; label: string }[] = [
  { id: 'week', label: 'This week' },
  { id: 'month', label: 'This month' },
  { id: 'quarter', label: 'This quarter' }
];

export const collectionOverview: Record<CollectionRange, CollectionPoint[]> = {
  week: [
    { label: 'Mon', completed: 46, pending: 4, missed: 2 },
    { label: 'Tue', completed: 52, pending: 3, missed: 1 },
    { label: 'Wed', completed: 44, pending: 5, missed: 2 },
    { label: 'Thu', completed: 58, pending: 2, missed: 1 },
    { label: 'Fri', completed: 49, pending: 4, missed: 1 },
    { label: 'Sat', completed: 37, pending: 2, missed: 1 },
    { label: 'Sun', completed: 24, pending: 2, missed: 0 }
  ],
  month: [
    { label: 'Week 1', completed: 248, pending: 14, missed: 6 },
    { label: 'Week 2', completed: 272, pending: 10, missed: 4 },
    { label: 'Week 3', completed: 256, pending: 18, missed: 7 },
    { label: 'Week 4', completed: 288, pending: 12, missed: 3 }
  ],
  quarter: [
    { label: 'Sep', completed: 1032, pending: 48, missed: 21 },
    { label: 'Oct', completed: 1108, pending: 39, missed: 16 },
    { label: 'Nov', completed: 1064, pending: 44, missed: 18 }
  ]
};

export const upcomingPickups: UpcomingPickup[] = [
  { id: 'central', zone: 'Central Zone', area: 'Civic Centre · Market Street', time: '08:00 AM', truck: 'PWCS-01', status: 'Confirmed' },
  { id: 'northern', zone: 'Northern Zone', area: 'Northridge · Park View', time: '09:00 AM', truck: 'PWCS-04', status: 'Scheduled' },
  { id: 'eastern', zone: 'Eastern Zone', area: 'Eastfield · Lake Road', time: '10:30 AM', truck: 'PWCS-07', status: 'Scheduled' },
  { id: 'riverside', zone: 'Riverside Zone', area: 'Riverside · Willow Lane', time: '11:30 AM', truck: 'PWCS-05', status: 'Pending' }
];

export const recentActivity: ActivityItem[] = [
  {
    id: 'route-completed',
    title: 'Central Zone route completed',
    detail: '12 stops collected · Team A',
    time: '2 min ago',
    icon: CheckCircle2,
    tone: 'tone-mint'
  },
  {
    id: 'truck-ready',
    title: 'Truck PWCS-008 marked available',
    detail: 'Fleet readiness updated',
    time: '18 min ago',
    icon: Truck,
    tone: 'tone-teal'
  },
  {
    id: 'resident-registered',
    title: 'New resident registered',
    detail: 'Aline Mukamana · Central Zone',
    time: '1 hr ago',
    icon: UserRoundCheck,
    tone: 'tone-blue'
  },
  {
    id: 'pickup-missed',
    title: 'Missed pickup reported',
    detail: 'Lakeview Zone · 11:30 AM route',
    time: '2 hrs ago',
    icon: CircleAlert,
    tone: 'tone-red'
  },
  {
    id: 'schedule-published',
    title: 'Next week schedule published',
    detail: '8 zones · 24 scheduled pickups',
    time: '4 hrs ago',
    icon: CalendarCheck,
    tone: 'tone-gold'
  }
];

export const quickActions: QuickAction[] = [
  { label: 'Add zone', description: 'Create a service area', to: '/admin/zones', icon: MapPinned, tone: 'tone-mint' },
  { label: 'Register truck', description: 'Update fleet inventory', to: '/admin/trucks', icon: Truck, tone: 'tone-teal' },
  { label: 'View schedule', description: 'Plan collection routes', to: '/admin/schedules', icon: CalendarDays, tone: 'tone-blue' },
  { label: 'Send notification', description: 'Reach residents quickly', to: '/admin/notifications', icon: BellRing, tone: 'tone-gold' }
];
