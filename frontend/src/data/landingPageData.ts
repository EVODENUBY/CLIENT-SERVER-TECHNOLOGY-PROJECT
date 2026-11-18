import type { LucideIcon } from 'lucide-react';
import {
  Bell,
  CalendarDays,
  CheckCircle2,
  Leaf,
  MapPin,
  Recycle,
  Sprout,
  Truck,
  Users
} from 'lucide-react';

export interface HeroIndicator {
  icon: LucideIcon;
  label: string;
}

export interface ServiceStat {
  id: string;
  icon: LucideIcon;
  value: string;
  label: string;
  detail: string;
  tone: 'green' | 'teal' | 'fresh' | 'amber';
}

export interface HowItWorksStep {
  id: string;
  number: string;
  icon: LucideIcon;
  title: string;
  description: string;
  illustration: 'zone' | 'schedule' | 'bins' | 'notify';
  tone: 'green' | 'teal';
}

export interface SampleSchedule {
  id: string;
  zone: string;
  day: string;
  time: string;
  truck: string;
  status: 'Scheduled' | 'Confirmed';
  nextPickup: string;
  areas: string;
}

export interface Benefit {
  id: string;
  icon: LucideIcon;
  title: string;
  description: string;
}

export interface ImpactMetric {
  id: string;
  icon: LucideIcon;
  title: string;
  description: string;
  tone: 'green' | 'teal' | 'fresh' | 'amber';
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface FooterLinkGroup {
  title: string;
  links: { label: string; to: string }[];
}

export const heroIndicators: HeroIndicator[] = [
  { icon: CheckCircle2, label: 'Reliable collection schedules' },
  { icon: Users, label: 'Community participation' },
  { icon: Sprout, label: 'Cleaner neighbourhoods' }
];

export const serviceStats: ServiceStat[] = [
  { id: 'zones', icon: MapPin, value: '24', label: 'Registered zones', detail: 'Across the service area', tone: 'green' },
  { id: 'days', icon: CalendarDays, value: '120', label: 'Scheduled collection days', detail: 'Planned each season', tone: 'teal' },
  { id: 'trucks', icon: Truck, value: '12', label: 'Active collection trucks', detail: 'Coordinated fleet', tone: 'fresh' },
  { id: 'communities', icon: Users, value: '18', label: 'Communities served', detail: 'Working together', tone: 'amber' }
];

export const howItWorksSteps: HowItWorksStep[] = [
  {
    id: 'zone',
    number: '01',
    icon: MapPin,
    title: 'Find Your Zone',
    description: 'Find your residential zone and access the collection information associated with your community.',
    illustration: 'zone',
    tone: 'green'
  },
  {
    id: 'schedule',
    number: '02',
    icon: CalendarDays,
    title: 'View Your Schedule',
    description: 'Check your scheduled collection day and upcoming pickup information in one clear place.',
    illustration: 'schedule',
    tone: 'teal'
  },
  {
    id: 'prepare',
    number: '03',
    icon: Recycle,
    title: 'Prepare Your Waste',
    description: 'Prepare and separate waste according to your community’s collection guidance.',
    illustration: 'bins',
    tone: 'green'
  },
  {
    id: 'notify',
    number: '04',
    icon: Bell,
    title: 'Stay Informed',
    description: 'Stay updated about collection schedules and service information for your area.',
    illustration: 'notify',
    tone: 'teal'
  }
];

export const sampleSchedules: SampleSchedule[] = [
  {
    id: 'central',
    zone: 'Central Zone',
    day: 'Monday',
    time: '08:00 AM',
    truck: 'PWCS-01',
    status: 'Scheduled',
    nextPickup: 'Mon, 24 Nov 2026',
    areas: 'Civic Centre · Market Street · Garden Avenue'
  },
  {
    id: 'northern',
    zone: 'Northern Zone',
    day: 'Tuesday',
    time: '09:00 AM',
    truck: 'PWCS-04',
    status: 'Confirmed',
    nextPickup: 'Tue, 25 Nov 2026',
    areas: 'Northridge · Park View · Maple Close'
  },
  {
    id: 'eastern',
    zone: 'Eastern Zone',
    day: 'Wednesday',
    time: '08:30 AM',
    truck: 'PWCS-07',
    status: 'Scheduled',
    nextPickup: 'Wed, 26 Nov 2026',
    areas: 'Eastfield · Lake Road · Sunrise Estate'
  },
  {
    id: 'southern',
    zone: 'Southern Zone',
    day: 'Thursday',
    time: '09:00 AM',
    truck: 'PWCS-09',
    status: 'Confirmed',
    nextPickup: 'Thu, 27 Nov 2026',
    areas: 'Southbank · Willow Lane · Riverside'
  }
];

export const environmentalBenefits: Benefit[] = [
  {
    id: 'organized',
    icon: Truck,
    title: 'Organized collection',
    description: 'Clear routes and published days make collection easier to plan for everyone.'
  },
  {
    id: 'separation',
    icon: Recycle,
    title: 'Better separation',
    description: 'Simple guidance helps residents sort materials before collection day.'
  },
  {
    id: 'participation',
    icon: Users,
    title: 'Shared responsibility',
    description: 'Informed residents and collection teams keep neighbourhoods tidy together.'
  }
];

export const impactMetrics: ImpactMetric[] = [
  {
    id: 'neighbourhoods',
    icon: Sprout,
    title: 'Cleaner neighbourhoods',
    description: 'Predictable collection helps keep streets and public spaces tidy.',
    tone: 'green'
  },
  {
    id: 'organization',
    icon: CalendarDays,
    title: 'Better waste organization',
    description: 'One clear schedule reduces confusion and missed pickups.',
    tone: 'teal'
  },
  {
    id: 'recycling',
    icon: Recycle,
    title: 'Responsible recycling',
    description: 'Sorting guidance supports more careful handling of materials.',
    tone: 'fresh'
  },
  {
    id: 'awareness',
    icon: Leaf,
    title: 'Community awareness',
    description: 'Shared information makes environmental action a daily habit.',
    tone: 'amber'
  }
];

export const faqItems: FaqItem[] = [
  {
    id: 'find-zone',
    question: 'How do I find my residential collection zone?',
    answer: 'Use the schedule finder on this page to search by zone name or area. If you are unsure which zone applies to your address, contact your local administration for confirmation before collection day.'
  },
  {
    id: 'next-date',
    question: 'How can I check my next collection date?',
    answer: 'Select your zone in the schedule preview to see its collection weekday, time and next pickup date. Registered residents can also view their personalised schedule after signing in.'
  },
  {
    id: 'missed-pickup',
    question: 'What should I do if my waste was not collected?',
    answer: 'First check the published schedule and status for your zone. If the collection appears complete but your waste remains, contact your local administration with your zone name and the collection date.'
  },
  {
    id: 'changes',
    question: 'Can collection schedules change?',
    answer: 'Yes. Schedules can change because of public holidays, operational needs or service updates. Always check the latest published information before preparing your waste for collection.'
  },
  {
    id: 'register',
    question: 'How can I register as a resident?',
    answer: 'Choose Create Resident Account to start registration. You will be asked to provide your details and zone information so your collection schedule can be associated with your account.'
  },
  {
    id: 'contact',
    question: 'How do I contact the administration?',
    answer: 'Use the support links in the FAQ section or contact your local municipal administration directly. Public schedule information is always available without signing in.'
  }
];

export const footerLinkGroups: FooterLinkGroup[] = [
  {
    title: 'Quick Links',
    links: [
      { label: 'Home', to: '/#home' },
      { label: 'About Us', to: '/#about' },
      { label: 'How It Works', to: '/#how-it-works' },
      { label: 'Collection Schedules', to: '/#schedule' }
    ]
  },
  {
    title: 'Services',
    links: [
      { label: 'Zone Search', to: '/#schedule' },
      { label: 'Resident Registration', to: '/register' },
      { label: 'Collection Information', to: '/#schedule' },
      { label: 'Community Awareness', to: '/#community' }
    ]
  },
  {
    title: 'Support',
    links: [
      { label: 'FAQs', to: '/#faq' },
      { label: 'Contact', to: '/#faq' },
      { label: 'Help Centre', to: '/#faq' },
      { label: 'Privacy Policy', to: '/#faq' }
    ]
  }
];
