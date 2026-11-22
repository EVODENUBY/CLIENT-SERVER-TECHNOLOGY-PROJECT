import {
  ArrowRight,
  BellRing,
  CalendarCheck,
  CalendarDays,
  CheckCircle2,
  CircleAlert,
  MapPinned,
  TrendingUp,
  Truck,
  Users,
  type LucideIcon
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  type TooltipProps
} from 'recharts';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card, CardBody, CardHeader } from '../../components/ui/Card';
import { EmptyState, ErrorState, Spinner } from '../../components/ui/Feedback';
import { useToast } from '../../components/ui/Toast';
import { useAnalyticsSummary } from '../../hooks/useAnalytics';
import { useAuditLog } from '../../hooks/useAudit';
import { useAuth } from '../../hooks/useAuth';
import { useNotificationMutations } from '../../hooks/useNotifications';
import { usePickups } from '../../hooks/usePickups';
import { useTrucks } from '../../hooks/useTrucks';
import { usePublicZones } from '../../hooks/useZones';
import { errorMessage } from '../../lib/api';
import type { AuditLog, Pickup, PickupStatus } from '../../types/api';

type CollectionRange = '7d' | '30d' | '90d';

interface QuickAction {
  label: string;
  description: string;
  to: string;
  icon: LucideIcon;
  tone: string;
}

const rangeOptions: { id: CollectionRange; label: string; shortLabel: string }[] = [
  { id: '7d', label: 'Last 7 days', shortLabel: '7d' },
  { id: '30d', label: 'Last 30 days', shortLabel: '30d' },
  { id: '90d', label: 'Last 90 days', shortLabel: '90d' }
];

const quickActions: QuickAction[] = [
  { label: 'Add zone', description: 'Create a service area', to: '/admin/zones', icon: MapPinned, tone: 'tone-mint' },
  { label: 'Register truck', description: 'Update fleet inventory', to: '/admin/trucks', icon: Truck, tone: 'tone-teal' },
  { label: 'View schedule', description: 'Plan collection routes', to: '/admin/schedules', icon: CalendarDays, tone: 'tone-blue' },
  { label: 'Send notification', description: 'Reach residents quickly', to: '/admin/notifications', icon: BellRing, tone: 'tone-gold' }
];

function pickupTone(status: PickupStatus) {
  if (status === 'COMPLETED') return 'success' as const;
  if (status === 'PENDING') return 'warning' as const;
  if (status === 'MISSED') return 'danger' as const;
  return 'neutral' as const;
}

function pickupLabel(status: PickupStatus) {
  if (status === 'COMPLETED') return 'Completed';
  if (status === 'PENDING') return 'Pending';
  if (status === 'MISSED') return 'Missed';
  return 'Cancelled';
}

function toUtcDateParam(value: Date) {
  return value.toISOString().slice(0, 10);
}

function formatClock(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return { clock: '—', meridiem: '' };

  const parts = new Intl.DateTimeFormat('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  }).formatToParts(date);

  const hour = parts.find((part) => part.type === 'hour')?.value ?? '';
  const minute = parts.find((part) => part.type === 'minute')?.value ?? '';
  const meridiem = parts.find((part) => part.type === 'dayPeriod')?.value.toUpperCase() ?? '';

  return { clock: `${hour}:${minute}`, meridiem };
}

function formatShortDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
}

function formatRelativeTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';

  const minutes = Math.max(0, Math.floor((Date.now() - date.getTime()) / 60000));
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes} min ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hr${hours === 1 ? '' : 's'} ago`;

  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} day${days === 1 ? '' : 's'} ago`;

  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

function humanize(value: string) {
  return value
    .replace(/[._-]+/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .split(' ')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

function activityPresentation(log: AuditLog): { icon: LucideIcon; tone: string } {
  const normalized = `${log.action} ${log.entityType}`.toLowerCase();
  const entity = log.entityType.toLowerCase();

  if (/cancel|deactivat|miss|reject|fail|delete|remove/.test(normalized)) {
    return { icon: CircleAlert, tone: 'tone-red' };
  }
  if (entity === 'pickup') return { icon: CheckCircle2, tone: 'tone-mint' };
  if (entity === 'truck') return { icon: Truck, tone: 'tone-teal' };
  if (entity === 'resident' || entity === 'user') return { icon: Users, tone: 'tone-blue' };
  if (entity === 'schedule') return { icon: CalendarCheck, tone: 'tone-gold' };
  if (entity === 'zone') return { icon: MapPinned, tone: 'tone-mint' };
  return { icon: CircleAlert, tone: 'tone-red' };
}

const collectionColors: Record<string, string> = {
  completed: '#6CF527',
  pending: '#FFE600',
  missed: '#ef4444'
};

function CollectionTooltip({ active, payload, label }: TooltipProps<number, string>) {
  if (!active || !payload?.length) return null;

  return (
    <div className="rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-xl">
      <p className="text-[10px] font-extrabold text-slate-700">{label}</p>
      <div className="mt-1.5 space-y-1">
        {payload.map((item) => {
          const key = String(item.dataKey ?? '');
          return (
            <div key={key} className="flex items-center justify-between gap-4 text-[10px]">
              <span className="flex items-center gap-1.5 font-semibold text-slate-500">
                <i className="h-2 w-2 rounded-full" style={{ background: collectionColors[key] ?? item.color }} />
                {item.name}
              </span>
              <span className="font-black text-slate-800">{item.value}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function MiniDonut({ label, value, detail, color }: { label: string; value: number; detail: string; color: string }) {
  const radius = 24;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div className="flex flex-col items-center text-center">
      <div className="relative grid h-[54px] w-[54px] place-items-center xl:h-16 xl:w-16">
        <svg viewBox="0 0 64 64" className="h-full w-full -rotate-90" role="img" aria-label={`${label}: ${clamped}%`}>
          <circle cx="32" cy="32" r={radius} fill="none" strokeWidth="7" className="dashboard-donut-track" />
          <circle
            cx="32"
            cy="32"
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth="7"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={circumference - (circumference * clamped) / 100}
          />
        </svg>
        <span className="absolute text-xs font-black text-slate-900 xl:text-sm">{clamped}%</span>
      </div>
      <p className="mt-1.5 text-[10px] font-extrabold leading-tight text-slate-800">{label}</p>
      <p className="mt-0.5 text-[9px] leading-tight text-slate-500">{detail}</p>
    </div>
  );
}

export function AdminDashboardPage() {
  const [range, setRange] = useState<CollectionRange>('30d');
  const { user } = useAuth();
  const zones = usePublicZones({ limit: 100 });
  const trucks = useTrucks({ limit: 100 });
  const availableTrucks = useTrucks({ status: 'AVAILABLE', limit: 1 });
  const analyticsSummary = useAnalyticsSummary({ period: range });
  const pickups = usePickups({
    status: 'PENDING',
    from: toUtcDateParam(new Date()),
    to: toUtcDateParam(new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)),
    limit: 6
  });
  const audit = useAuditLog({ limit: 6 });
  const { showToast } = useToast();
  const { create: createNotification } = useNotificationMutations();

  const firstName = user?.fullName?.trim().split(' ')[0] || 'Admin';
  const zoneCount = zones.data?.meta.total ?? 0;
  const truckCount = trucks.data?.meta.total ?? 0;
  const available = availableTrucks.data?.meta.total ?? 0;
  const fleetReadiness = truckCount ? Math.round((available / truckCount) * 100) : 0;

  const totals = analyticsSummary.data?.totals;
  const totalPickups = totals?.total ?? 0;
  const completedPickups = totals?.completed ?? 0;
  const pendingPickups = totals?.pending ?? 0;
  const missedPickups = totals?.missed ?? 0;
  const completionRate = totalPickups ? Math.round((completedPickups / totalPickups) * 100) : 0;
  const collectionSuccess = totalPickups ? Math.round(((totalPickups - missedPickups) / totalPickups) * 100) : 0;

  const chartData = (analyticsSummary.data?.chart ?? []).map((point) => {
    const date = new Date(`${point.label}T00:00:00`);
    const label = Number.isNaN(date.getTime())
      ? point.label
      : date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
    return { ...point, label };
  });
  const averageCompleted = chartData.length
    ? Math.round(chartData.reduce((sum, point) => sum + point.completed, 0) / chartData.length)
    : 0;

  const pickupItems: Pickup[] = pickups.data ? pickups.data.items : [];
  const routePickups = [...pickupItems].sort(
    (left, right) => new Date(left.scheduledDate).getTime() - new Date(right.scheduledDate).getTime()
  );
  const routeWindow = routePickups.length
    ? `${formatShortDate(routePickups[0].scheduledDate)}–${formatShortDate(routePickups[routePickups.length - 1].scheduledDate)}`
    : '—';

  const sendReminder = () => {
    const reminderZones = Array.from(new Set(routePickups.map((pickup) => pickup.zoneName).filter(Boolean)));
    const message = reminderZones.length
      ? `Upcoming collections: ${reminderZones.join(', ')}. Please place your bins out on time.`
      : 'Upcoming collections are scheduled. Please place your bins out on time.';

    createNotification.mutate(
      {
        title: 'Collection reminder',
        message,
        category: 'COLLECTIONS',
        role: 'RESIDENT'
      },
      {
        onSuccess: () => showToast('Collection reminder sent to residents.', 'success'),
        onError: (error) => showToast(errorMessage(error), 'danger')
      }
    );
  };

  const activityLogs: AuditLog[] = audit.data ? audit.data.items : [];
  const trend = totals?.trend ?? 0;
  const trendCopy = analyticsSummary.isPending
    ? 'Loading collection trends...'
    : analyticsSummary.isError
      ? 'Collection trends are currently unavailable.'
      : !analyticsSummary.data
        ? 'No collection trend data yet.'
        : trend < 0
          ? `Missed rate down ${Math.abs(trend).toFixed(1)} pts vs previous period.`
          : trend > 0
            ? `Missed rate up ${trend.toFixed(1)} pts vs previous period.`
            : 'Missed rate unchanged vs previous period.';

  const now = new Date();
  const today = now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
  const hour = now.getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  const stats = [
    {
      label: 'Collection zones',
      value: zones.isPending ? '—' : zoneCount.toLocaleString(),
      detail: zones.isError ? 'Unable to load zones' : 'Active service areas',
      icon: MapPinned
    },
    {
      label: 'Collection trucks',
      value: trucks.isPending ? '—' : truckCount.toLocaleString(),
      detail: trucks.isPending ? 'Loading fleet' : trucks.isError ? 'Unable to load fleet' : `${available} ready today`,
      icon: Truck
    },
    {
      label: 'Scheduled pickups',
      value: analyticsSummary.isPending ? '—' : totalPickups.toLocaleString(),
      detail: analyticsSummary.isError ? 'Unable to load analytics' : `${pendingPickups} pending · last 30 days`,
      icon: CalendarCheck
    },
    {
      label: 'Completed pickups',
      value: analyticsSummary.isPending ? '—' : completedPickups.toLocaleString(),
      detail: analyticsSummary.isError ? 'Unable to load analytics' : `${completionRate}% completion rate`,
      icon: CheckCircle2
    }
  ];

  const analytics = [
    {
      label: 'Collection completion',
      value: completionRate,
      detail: analyticsSummary.isPending ? 'Loading analytics' : analyticsSummary.isError ? 'Analytics unavailable' : `${completedPickups} of ${totalPickups} pickups`,
      color: '#22c55e'
    },
    {
      label: 'Fleet readiness',
      value: fleetReadiness,
      detail: trucks.isPending ? 'Loading fleet data' : trucks.isError ? 'Fleet data unavailable' : `${available} of ${truckCount} trucks`,
      color: '#6CF527'
    },
    {
      label: 'Collection success',
      value: collectionSuccess,
      detail: analyticsSummary.isPending ? 'Loading analytics' : analyticsSummary.isError ? 'Analytics unavailable' : `${missedPickups} missed pickups`,
      color: '#14b8a6'
    }
  ];

  const queryError = analyticsSummary.error ?? pickups.error ?? audit.error ?? zones.error ?? trucks.error;

  return (
    <div className="space-y-6 pb-8">
      <section className="relative -mx-5 -mt-[104px] overflow-hidden rounded-b-[28px] bg-[#e8f2ea] shadow-[0_24px_50px_-42px_rgba(15,23,42,.4)] sm:-mx-7 lg:-mx-9 lg:-mt-[112px]">
        <img src="/banner.png" alt="" aria-hidden="true" className="absolute inset-0 h-full w-full object-cover object-center" />
        <div className="absolute inset-0 bg-gradient-to-r from-white/35 via-white/10 to-transparent" />
        <div className="relative flex min-h-[430px] flex-col px-5 pb-3 pt-[104px] sm:min-h-[410px] sm:px-7 lg:min-h-[360px] lg:px-9 lg:pb-3 lg:pt-[112px]">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="max-w-2xl">
              <h1 className="text-2xl font-black tracking-tight text-[#0b3d26] sm:text-3xl lg:text-[2rem]">
                {greeting}, {firstName} <span className="inline-block">👋</span>
              </h1>
              <p className="mt-1.5 text-sm font-semibold text-[#14532d]/75">Here&apos;s what&apos;s happening in your dashboard today.</p>
            </div>
            <span className="inline-flex items-center gap-2 rounded-full border border-emerald-900/10 bg-[#e6f7e7]/95 px-3 py-1.5 text-[10px] font-extrabold text-emerald-900 shadow-sm backdrop-blur-md">
              <CalendarDays size={13} className="text-emerald-700" />
              {today}
            </span>
          </div>

          <div className="mt-auto grid grid-cols-2 gap-2.5 pt-6 md:grid-cols-4">
            {stats.map(({ label, value, detail, icon: Icon }) => (
              <article key={label} className="dashboard-hero-stat flex items-center gap-2 rounded-xl p-2.5 sm:gap-2.5 sm:p-3">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-[#6CF527] text-[#063b24] shadow-[0_8px_18px_-10px_rgba(108,245,39,.9)] sm:h-9 sm:w-9">
                  <Icon size={15} />
                </span>
                <div className="min-w-0">
                  <p className="text-base font-black leading-none tracking-tight text-[#0f172a] sm:text-xl">{value}</p>
                  <p className="mt-0.5 text-[8px] font-extrabold uppercase tracking-[.08em] text-[#166534] sm:text-[9px]">{label}</p>
                  <p className="mt-0.5 text-[8px] text-[#64748b] sm:text-[9px]">{detail}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {queryError ? (
        <Card>
          <ErrorState
            message={errorMessage(queryError)}
            onRetry={() => {
              void analyticsSummary.refetch();
              void pickups.refetch();
              void audit.refetch();
              void zones.refetch();
              void trucks.refetch();
            }}
          />
        </Card>
      ) : null}

      <div className="grid gap-5 md:grid-cols-[1.5fr_.9fr]">
        <Card className="flex h-full flex-col overflow-hidden">
          <CardHeader
            compact
            title="Collection overview"
            description="Completed, pending, and missed pickups"
            action={
              <div className="flex flex-wrap gap-1 xl:gap-1.5" role="group" aria-label="Collection range">
                {rangeOptions.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={range === item.id}
                    onClick={() => setRange(item.id)}
                    className={`rounded-full px-2 py-0.5 text-[8px] font-bold transition xl:px-2.5 xl:py-1 xl:text-[9px] ${
                      range === item.id ? 'bg-emerald-700 text-white' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                    }`}
                  >
                    <span className="xl:hidden">{item.shortLabel}</span>
                    <span className="hidden xl:inline">{item.label}</span>
                  </button>
                ))}
              </div>
            }
          />
          <CardBody padded={false} className="flex flex-1 flex-col p-4">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[10px] font-semibold text-slate-500">
              <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm bg-[#6CF527]" />Completed</span>
              <span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm bg-[#FFE600]" />Pending</span>
              <span className="flex items-center gap-1.5"><i className="h-0.5 w-4 rounded-full bg-[#ef4444]" />Missed</span>
            </div>
            {analyticsSummary.isPending ? (
              <div className="mt-4 flex h-[220px] flex-col items-center justify-center gap-2 text-[11px] font-semibold text-slate-500">
                <Spinner className="h-5 w-5" />
                Loading collection data...
              </div>
            ) : analyticsSummary.isError ? (
              <div className="mt-4 grid h-[220px] place-items-center text-center text-[11px] font-semibold text-red-600">
                Collection data unavailable. Use Retry above.
              </div>
            ) : chartData.length === 0 ? (
              <div className="mt-4 h-[220px]">
                <EmptyState title="No collection data" description="No pickups were recorded for this period." />
              </div>
            ) : (
              <div className="mt-4 h-[220px] text-slate-500">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={chartData} barGap={6} barCategoryGap="22%" margin={{ top: 8, right: 4, left: -12, bottom: 0 }}>
                    <defs>
                      <linearGradient id="completedBars" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#6CF527" stopOpacity={1} />
                        <stop offset="100%" stopColor="#6CF527" stopOpacity={0.55} />
                      </linearGradient>
                      <linearGradient id="pendingBars" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#FFE600" stopOpacity={1} />
                        <stop offset="100%" stopColor="#FFE600" stopOpacity={0.55} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid vertical={false} strokeDasharray="4 6" className="dashboard-chart-grid" />
                    <XAxis
                      dataKey="label"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: 'currentColor', fontSize: 10 }}
                      dy={8}
                      minTickGap={16}
                      interval="preserveStartEnd"
                    />
                    <YAxis axisLine={false} tickLine={false} tick={{ fill: 'currentColor', fontSize: 10 }} width={36} />
                    <Tooltip
                      content={<CollectionTooltip />}
                      cursor={{ fill: 'rgba(108,245,39,.08)' }}
                      wrapperStyle={{ outline: 'none' }}
                    />
                    <ReferenceLine
                      y={averageCompleted}
                      stroke="#94a3b8"
                      strokeDasharray="4 4"
                      strokeOpacity={0.7}
                      label={{ value: `Avg ${averageCompleted}`, position: 'insideTopRight', fill: '#94a3b8', fontSize: 9 }}
                    />
                    <Bar
                      dataKey="completed"
                      name="Completed"
                      fill="url(#completedBars)"
                      radius={[4, 4, 0, 0]}
                      maxBarSize={16}
                      animationDuration={700}
                    />
                    <Bar
                      dataKey="pending"
                      name="Pending"
                      fill="url(#pendingBars)"
                      radius={[4, 4, 0, 0]}
                      maxBarSize={16}
                      animationDuration={700}
                    />
                    <Line
                      type="monotone"
                      dataKey="missed"
                      name="Missed"
                      stroke="#ef4444"
                      strokeWidth={2.5}
                      strokeLinecap="round"
                      dot={{ r: 2.5, fill: '#fff', stroke: '#ef4444', strokeWidth: 2 }}
                      activeDot={{ r: 4.5, fill: '#ef4444', stroke: '#fff', strokeWidth: 2 }}
                      animationDuration={700}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardBody>
        </Card>

        <Card className="flex h-full flex-col overflow-hidden">
          <CardHeader
            compact
            title="Upcoming pickups"
            description="Next collections on today's route"
            action={
              <Link
                to="/admin/schedules"
                aria-label="View schedule"
                className="inline-flex items-center gap-1 text-[9px] font-extrabold text-emerald-700"
              >
                <span className="hidden xl:inline">View schedule</span>
                <ArrowRight size={12} />
              </Link>
            }
          />
          <CardBody padded={false} className="flex flex-1 flex-col">
            <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/60 px-4 py-2">
              <span className="text-[9px] font-bold uppercase tracking-[0.16em] text-slate-400">Today&apos;s route</span>
              <span className="text-[9px] font-bold text-slate-500">
                {pickups.isPending
                  ? 'Loading pickups'
                  : pickups.isError
                    ? 'Pickups unavailable'
                    : `${routePickups.length} stops · ${routeWindow}`}
              </span>
            </div>
            <div className="flex-1 divide-y divide-slate-100">
              {pickups.isPending ? (
                <div className="flex h-full items-center justify-center gap-2 py-8 text-[10px] font-semibold text-slate-500">
                  <Spinner className="h-4 w-4" />
                  Loading pickups...
                </div>
              ) : pickups.isError ? (
                <p className="px-4 py-8 text-center text-[10px] font-semibold text-red-600">
                  Unable to load pickups. Use Retry above.
                </p>
              ) : routePickups.length === 0 ? (
                <EmptyState title="No upcoming pickups" description="Scheduled collections will appear here." />
              ) : (
                routePickups.map((pickup) => {
                  const { clock, meridiem } = formatClock(pickup.scheduledDate);
                  return (
                    <div key={pickup.id} className="flex items-center gap-2.5 px-4 py-2.5 transition hover:bg-slate-50/60">
                      <div className="w-11 shrink-0">
                        <p className="text-[9px] font-black leading-tight text-slate-800">{clock}</p>
                        <p className="text-[8px] font-bold uppercase tracking-wide text-slate-400">{meridiem}</p>
                      </div>
                      <span className="h-2 w-2 shrink-0 rounded-full bg-[#6CF527] ring-4 ring-[#6CF527]/15" />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="truncate text-[10px] font-extrabold leading-tight text-slate-800">{pickup.zoneName}</p>
                          <Badge tone={pickupTone(pickup.status)} compact className="shrink-0">{pickupLabel(pickup.status)}</Badge>
                        </div>
                        <p className="mt-0.5 truncate text-[8px] leading-tight text-slate-400">
                          {formatShortDate(pickup.scheduledDate)} · {pickup.truckCode || 'Unassigned truck'}
                        </p>
                      </div>
                      <span className="hidden shrink-0 items-center gap-1 text-[8px] font-semibold text-slate-400 xl:flex">
                        <Truck size={10} />{pickup.truckCode || '—'}
                      </span>
                    </div>
                  );
                })
              )}
            </div>
            <div className="mt-auto border-t border-slate-100 p-2.5">
              <Button
                size="sm"
                className="w-full"
                onClick={sendReminder}
                loading={createNotification.isPending}
                disabled={routePickups.length === 0 || pickups.isPending || pickups.isError}
              >
                <BellRing size={13} />
                Send reminder
              </Button>
            </div>
          </CardBody>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-[1.3fr_.9fr_.9fr]">
        <Card className="flex h-[290px] flex-col overflow-hidden">
          <CardHeader
            compact
            title="Recent activity"
            description="Latest updates from your operation"
            action={
              <Link to="/admin/notifications" className="inline-flex items-center gap-1 text-[9px] font-extrabold text-emerald-700">
                View all <ArrowRight size={12} />
              </Link>
            }
          />
          <CardBody padded={false} className="dashboard-activity-scroll min-h-0 flex-1 overflow-y-auto overscroll-contain">
            <div className="divide-y divide-slate-100">
              {audit.isPending ? (
                <div className="flex items-center justify-center gap-2 py-12 text-[10px] font-semibold text-slate-500">
                  <Spinner className="h-4 w-4" />
                  Loading activity...
                </div>
              ) : audit.isError ? (
                <p className="px-4 py-12 text-center text-[10px] font-semibold text-red-600">
                  Unable to load activity. Use Retry above.
                </p>
              ) : activityLogs.length === 0 ? (
                <EmptyState title="No recent activity" description="Operational updates will appear here." />
              ) : (
                activityLogs.map((log) => {
                  const { icon: Icon, tone } = activityPresentation(log);
                  return (
                    <div key={log.id} className="flex gap-2.5 px-4 py-2.5">
                      <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full ${tone}`}>
                        <Icon size={14} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[11px] font-bold leading-tight text-slate-800">
                          {humanize(log.action)} {humanize(log.entityType)}
                        </p>
                        <p className="mt-0.5 truncate text-[10px] leading-tight text-slate-500">
                          {log.actorName} · {log.entityType}
                        </p>
                      </div>
                      <span className="shrink-0 text-[9px] leading-tight text-slate-500">{formatRelativeTime(log.createdAt)}</span>
                    </div>
                  );
                })
              )}
            </div>
          </CardBody>
        </Card>

        <Card className="flex h-[290px] flex-col">
          <CardHeader
            compact
            title="Analytics summary"
            description="Operational health at a glance"
            action={<span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[8px] font-bold text-emerald-700">Live</span>}
          />
          <CardBody padded={false} className="flex flex-1 flex-col p-3 xl:p-4">
            <div className="grid grid-cols-3 gap-1 xl:gap-2">
              {analyticsSummary.isPending ? (
                <div className="col-span-3 flex h-16 items-center justify-center gap-2 text-[10px] font-semibold text-slate-500">
                  <Spinner className="h-4 w-4" />
                  Loading analytics...
                </div>
              ) : analyticsSummary.isError ? (
                <div className="col-span-3 flex h-16 items-center justify-center text-center text-[10px] font-semibold text-red-600">
                  Analytics unavailable.
                </div>
              ) : (
                analytics.map((item) => (
                  <MiniDonut key={item.label} {...item} />
                ))
              )}
            </div>
            <div className="mt-auto pt-3">
              <div className="flex items-center gap-2 rounded-xl bg-emerald-50 px-2.5 py-2 text-[10px] font-semibold leading-tight text-emerald-800">
                <TrendingUp size={13} />
                {trendCopy}
              </div>
            </div>
          </CardBody>
        </Card>

        <Card className="flex h-[290px] flex-col">
          <CardHeader compact title="Quick links" description="Jump to common tasks" />
          <CardBody padded={false} className="grid flex-1 content-start grid-cols-1 gap-1.5 p-2.5 2xl:grid-cols-2">
            {quickActions.map(({ label, description, to, icon: Icon, tone }) => (
              <Link
                key={label}
                to={to}
                className="group flex items-center gap-2 rounded-xl border border-slate-100 bg-slate-50/60 p-2 transition hover:border-emerald-200 hover:bg-emerald-50"
              >
                <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg ${tone}`}>
                  <Icon size={13} />
                </span>
                <span className="min-w-0">
                  <b className="block truncate text-[10px] font-extrabold leading-tight text-slate-800 group-hover:text-emerald-800">{label}</b>
                  <small className="block truncate text-[9px] leading-tight text-slate-500">{description}</small>
                </span>
              </Link>
            ))}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
