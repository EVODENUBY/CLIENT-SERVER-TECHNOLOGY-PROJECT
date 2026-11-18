import {
  ArrowRight,
  BellRing,
  CalendarCheck,
  CalendarDays,
  MapPinned,
  TrendingUp,
  Truck,
  Users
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
import { ErrorState } from '../../components/ui/Feedback';
import {
  collectionOverview,
  collectionRanges,
  quickActions,
  recentActivity,
  upcomingPickups,
  type CollectionRange,
  type UpcomingPickup
} from '../../data/adminDashboard';
import { useAuth } from '../../hooks/useAuth';
import { useTrucks } from '../../hooks/useTrucks';
import { usePublicZones } from '../../hooks/useZones';
import { errorMessage } from '../../lib/api';

function pickupTone(status: UpcomingPickup['status']) {
  if (status === 'Confirmed') return 'success' as const;
  if (status === 'Scheduled') return 'info' as const;
  return 'warning' as const;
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
  const { user } = useAuth();
  const zones = usePublicZones({ limit: 100 });
  const trucks = useTrucks({ limit: 100 });
  const [range, setRange] = useState<CollectionRange>('week');
  const [reminderSent, setReminderSent] = useState(false);

  const firstName = user?.fullName?.trim().split(' ')[0] || 'Admin';
  const zoneCount = zones.data?.meta.total ?? 0;
  const truckCount = trucks.data?.meta.total ?? 0;
  const available = trucks.data?.items.filter((truck) => truck.status === 'AVAILABLE').length ?? 0;
  const fleetReadiness = truckCount ? Math.round((available / truckCount) * 100) : 0;
  const chartData = collectionOverview[range];
  const averageCompleted = Math.round(chartData.reduce((sum, point) => sum + point.completed, 0) / chartData.length);
  const routeWindow = upcomingPickups.length
    ? `${upcomingPickups[0].time.split(' ')[0]}–${upcomingPickups[upcomingPickups.length - 1].time.split(' ')[0]}`
    : '';
  const now = new Date();
  const today = now.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
  const hour = now.getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  const stats = [
    {
      label: 'Collection zones',
      value: zones.isPending ? '—' : zoneCount.toLocaleString(),
      detail: 'Active service areas',
      icon: MapPinned
    },
    {
      label: 'Collection trucks',
      value: trucks.isPending ? '—' : truckCount.toLocaleString(),
      detail: `${trucks.isPending ? 'Loading fleet' : `${available} ready today`}`,
      icon: Truck
    },
    {
      label: 'Scheduled pickups',
      value: '24',
      detail: 'Across 8 service zones',
      icon: CalendarCheck
    },
    {
      label: 'Registered residents',
      value: '1,248',
      detail: '1,186 verified accounts',
      icon: Users
    }
  ];

  const analytics = [
    { label: 'Collection completion', value: 94, detail: '310 of 330 routes', color: '#22c55e' },
    {
      label: 'Fleet readiness',
      value: fleetReadiness,
      detail: trucks.isPending ? 'Loading fleet data' : `${available} of ${truckCount} trucks`,
      color: '#6CF527'
    },
    { label: 'Resident verification', value: 95, detail: '1,186 of 1,248 residents', color: '#14b8a6' }
  ];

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

          <div className="mt-auto grid grid-cols-2 gap-2.5 pt-6 lg:grid-cols-4">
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

      {zones.isError || trucks.isError ? (
        <Card>
          <ErrorState
            message={errorMessage(zones.error ?? trucks.error)}
            onRetry={() => {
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
                {collectionRanges.map(({ id, label }) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={range === id}
                    onClick={() => setRange(id)}
                    className={`rounded-full px-2 py-0.5 text-[8px] font-bold transition xl:px-2.5 xl:py-1 xl:text-[9px] ${
                      range === id ? 'bg-emerald-700 text-white' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                    }`}
                  >
                    <span className="xl:hidden">{label.replace('This ', '')}</span>
                    <span className="hidden xl:inline">{label}</span>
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
                  <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: 'currentColor', fontSize: 10 }} dy={8} />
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
              <span className="text-[9px] font-bold text-slate-500">{upcomingPickups.length} stops · {routeWindow}</span>
            </div>
            <div className="flex-1 divide-y divide-slate-100">
              {upcomingPickups.map((pickup) => {
                const [clock, meridiem] = pickup.time.split(' ');
                return (
                  <div key={pickup.id} className="flex items-center gap-2.5 px-4 py-2.5 transition hover:bg-slate-50/60">
                    <div className="w-11 shrink-0">
                      <p className="text-[9px] font-black leading-tight text-slate-800">{clock}</p>
                      <p className="text-[8px] font-bold uppercase tracking-wide text-slate-400">{meridiem}</p>
                    </div>
                    <span className="h-2 w-2 shrink-0 rounded-full bg-[#6CF527] ring-4 ring-[#6CF527]/15" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-[10px] font-extrabold leading-tight text-slate-800">{pickup.zone}</p>
                        <Badge tone={pickupTone(pickup.status)} compact className="shrink-0">{pickup.status}</Badge>
                      </div>
                      <p className="mt-0.5 truncate text-[8px] leading-tight text-slate-400">{pickup.area}</p>
                    </div>
                    <span className="hidden shrink-0 items-center gap-1 text-[8px] font-semibold text-slate-400 xl:flex">
                      <Truck size={10} />{pickup.truck}
                    </span>
                  </div>
                );
              })}
            </div>
            <div className="mt-auto border-t border-slate-100 p-2.5">
              <Button size="sm" className="w-full" onClick={() => setReminderSent(true)} disabled={reminderSent}>
                <BellRing size={13} />
                {reminderSent ? 'Reminders queued' : 'Send reminder'}
              </Button>
              {reminderSent ? (
                <p className="mt-1.5 text-center text-[8px] font-semibold text-emerald-700" role="status">
                  Reminder queued for {upcomingPickups.length} upcoming pickups.
                </p>
              ) : null}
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
              {recentActivity.map(({ id, title, detail, time, icon: Icon, tone }) => (
                <div key={id} className="flex gap-2.5 px-4 py-2.5">
                  <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full ${tone}`}>
                    <Icon size={14} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[11px] font-bold leading-tight text-slate-800">{title}</p>
                    <p className="mt-0.5 text-[10px] leading-tight text-slate-500">{detail}</p>
                  </div>
                  <span className="shrink-0 text-[9px] leading-tight text-slate-500">{time}</span>
                </div>
              ))}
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
              {analytics.map((item) => (
                <MiniDonut key={item.label} {...item} />
              ))}
            </div>
            <div className="mt-auto pt-3">
              <div className="flex items-center gap-2 rounded-xl bg-emerald-50 px-2.5 py-2 text-[10px] font-semibold leading-tight text-emerald-800">
                <TrendingUp size={13} />
                Collection completion is trending upward this month.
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
