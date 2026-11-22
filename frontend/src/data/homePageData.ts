import type { LucideIcon } from 'lucide-react';
import {
  CalendarDays,
  Home,
  Info,
  Mail,
  MapPin,
  Users
} from 'lucide-react';

export interface HomeNavItem {
  label: string;
  to: string;
  icon: LucideIcon;
  section?: string;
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
