import { CalendarCheck, Truck, UserRound, type LucideIcon } from 'lucide-react';

export interface AppNotification {
  id: string;
  title: string;
  detail: string;
  time: string;
  category: string;
  read: boolean;
  icon: LucideIcon;
}

export const notifications: AppNotification[] = [
  {
    id: 'route-completed',
    title: 'Collection route completed',
    detail: 'Central Zone · 12 stops',
    time: '2m ago',
    category: 'Collections',
    read: false,
    icon: CalendarCheck
  },
  {
    id: 'truck-available',
    title: 'Truck PWCS-008 available',
    detail: 'Fleet status updated',
    time: '18m ago',
    category: 'Fleet',
    read: false,
    icon: Truck
  },
  {
    id: 'resident-registered',
    title: 'New resident registered',
    detail: 'Kigali · Gasabo district',
    time: '1h ago',
    category: 'Residents',
    read: false,
    icon: UserRound
  }
];
