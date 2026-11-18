import type { LucideIcon } from 'lucide-react';
import {
  CalendarDays,
  Home,
  Info,
  Mail,
  MapPin,
  Truck,
  Users
} from 'lucide-react';

export interface HomeNavItem {
  label: string;
  to: string;
  icon: LucideIcon;
  section?: string;
}

export interface HomeStat {
  id: string;
  icon: LucideIcon;
  value: string;
  label: string;
  detail: string;
  tone: 'green' | 'teal' | 'blue' | 'amber';
}

export interface NextCollection {
  label: string;
  date: string;
  zone: string;
  truck: string;
}

export interface FooterLink {
  label: string;
  to: string;
  icon: LucideIcon;
}

export const homeNavItems: HomeNavItem[] = [
  { label: 'Home', to: '/#home', icon: Home, section: 'home' },
  { label: 'Schedules', to: '/schedule', icon: CalendarDays },
  { label: 'Zones', to: '/#zones', icon: MapPin, section: 'zones' },
  { label: 'About', to: '/#about', icon: Info, section: 'about' },
  { label: 'Contact', to: '/#contact', icon: Mail, section: 'contact' }
];

export const homeStats: HomeStat[] = [
  {
    id: 'zones',
    icon: MapPin,
    value: '24',
    label: 'Collection zones',
    detail: 'Well-organized zones',
    tone: 'green'
  },
  {
    id: 'trucks',
    icon: Truck,
    value: '12',
    label: 'Collection trucks',
    detail: 'Efficient fleet',
    tone: 'teal'
  },
  {
    id: 'pickups',
    icon: CalendarDays,
    value: '120',
    label: 'Scheduled pickups',
    detail: 'Planned this month',
    tone: 'blue'
  },
  {
    id: 'residents',
    icon: Users,
    value: '18K',
    label: 'Registered residents',
    detail: 'Engaged communities',
    tone: 'amber'
  }
];

export const nextCollection: NextCollection = {
  label: 'Next collection',
  date: 'Monday, 24 Nov',
  zone: 'Central Zone',
  truck: 'PWCS-01'
};

export const footerQuickLinks: FooterLink[] = [
  { label: 'Home', to: '/#home', icon: Home },
  { label: 'Schedules', to: '/schedule', icon: CalendarDays },
  { label: 'Zones', to: '/#zones', icon: MapPin },
  { label: 'About', to: '/#about', icon: Info },
  { label: 'Contact', to: '/#contact', icon: Mail }
];

export const footerSupportLinks: FooterLink[] = [
  { label: 'FAQs', to: '/#about', icon: Info },
  { label: 'Help Center', to: '/#about', icon: Users },
  { label: 'Contact Us', to: '/#contact', icon: Mail }
];
