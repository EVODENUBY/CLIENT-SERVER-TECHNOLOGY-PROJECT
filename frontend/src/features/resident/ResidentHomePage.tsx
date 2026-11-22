import { ArrowRight, Bell, CalendarDays, CheckCircle2, Clock3, Leaf, MapPin, Truck } from 'lucide-react';
import { motion } from 'framer-motion';
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { PageTopPanel } from '../../components/layout/PageTopPanel';
import { Badge } from '../../components/ui/Badge';
import { Card, CardBody, CardHeader } from '../../components/ui/Card';
import { useAuth } from '../../hooks/useAuth';
import { useNextPickup } from '../../hooks/useNextPickup';
import { useNotifications } from '../../hooks/useNotifications';
import { useMyPickups } from '../../hooks/usePickups';
import { usePublishedSchedules } from '../../hooks/useSchedules';
import { useOwnResident } from '../../hooks/useResidents';
import { formatTimeWindow, formatTruckIdentity } from '../../lib/format';
import type { Pickup } from '../../types/api';

function formatDate(value: string | null | undefined) {
  if (!value) return 'No pickup scheduled';
  return new Intl.DateTimeFormat('en-RW', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(value));
}

function isEndedPickup(pickup: Pickup) {
  if (pickup.status !== 'PENDING') return true;
  if (!pickup.expectedDeadline) return false;
  return new Date(pickup.expectedDeadline).getTime() <= Date.now();
}

function pickupStatusLabel(pickup: Pickup) {
  return pickup.status.charAt(0) + pickup.status.slice(1).toLowerCase();
}

export function ResidentHomePage() {
  const { user } = useAuth();
  const residentQuery = useOwnResident();
  const resident = residentQuery.data;
  const zoneId = resident?.verifiedZoneId ?? '';
  const scheduleZoneId = resident?.verifiedZoneId ?? resident?.requestedZoneId ?? '';
  const nextPickupQuery = useNextPickup(zoneId);
  const pickupsQuery = useMyPickups({ limit: 5 });
  const schedulesQuery = usePublishedSchedules({ zoneId: scheduleZoneId || undefined, status: 'PUBLISHED', limit: 5 });
  const unreadQuery = useNotifications({ unreadOnly: 'true', limit: 1 });

  const firstName = user?.fullName?.trim().split(' ')[0] || 'Resident';
  const verified = resident?.verificationStatus === 'VERIFIED';
  const zoneName = resident?.zoneName && resident.zoneName !== 'Unassigned' ? resident.zoneName : null;
  const zoneTitle = residentQuery.isPending ? 'Loading zone...' : zoneName ?? 'Zone not assigned';
  const zoneHeading = verified
    ? 'Coverage confirmed'
    : resident?.verificationStatus === 'REJECTED'
      ? 'Request needs attention'
      : 'Awaiting address verification';
  const districtLabel = resident?.district ? `${resident.district}, Kigali` : 'Kigali';
  const statusLabel = verified ? 'Verified' : resident?.verificationStatus === 'REJECTED' ? 'Rejected' : 'Pending';
  const statusTone = verified ? 'success' : resident?.verificationStatus === 'REJECTED' ? 'danger' : 'warning';

  const upcoming = useMemo(
    () => (pickupsQuery.data?.items ?? []).filter((pickup) => !isEndedPickup(pickup)).slice(0, 3),
    [pickupsQuery.data?.items]
  );

  const lastEnded = useMemo(
    () => (pickupsQuery.data?.items ?? []).find(isEndedPickup) ?? null,
    [pickupsQuery.data?.items]
  );

  const nextPickup = nextPickupQuery.data;

  return (
    <div className="resident-dashboard-scale space-y-4 pb-6">
      <PageTopPanel
        compact
        kicker="Resident portal"
        title={`Welcome back, ${firstName}!`}
        description="Together for a cleaner and greener Rwanda"
        actions={
          <Link to="/notifications" aria-label="Notifications" className="relative rounded-full bg-white p-3 text-slate-700 shadow-sm transition hover:bg-emerald-50">
            <Bell size={19} />
            {(unreadQuery.data?.items.length ?? 0) > 0 && <i className="absolute right-2 top-2 h-2 w-2 rounded-full bg-red-500" />}
          </Link>
        }
      />

      <section className="grid grid-cols-1 gap-3 md:grid-cols-[.84fr_1.5fr]">
        <Card className="min-h-[170px] min-w-0">
          <CardHeader compact title="Your residential zone" description="Coverage linked to your verified address." />
          <CardBody className="px-4 py-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-full bg-emerald-100 text-emerald-700"><MapPin size={22} /></span><b className="text-sm text-ink">{zoneTitle}</b></div>
              <Badge tone={statusTone}>{statusLabel}</Badge>
            </div>
            <p className="mt-4 text-2xl font-black text-ink">{zoneHeading}</p>
            <p className="mt-1 text-xs text-ink-muted">
              {verified ? `Verified zone · ${districtLabel}` : `Your district is ${districtLabel}.`}
            </p>
            {resident?.verificationNote && resident.verificationStatus === 'REJECTED' && (
              <p className="mt-2 text-[11px] font-semibold text-red-700">{resident.verificationNote}</p>
            )}
            <Link to="/resident/zone" className="mt-4 inline-flex items-center gap-2 rounded-full bg-brand-900 px-4 py-2 text-xs font-extrabold text-white transition hover:bg-brand-950">View my zone <ArrowRight size={14} /></Link>
          </CardBody>
        </Card>

        <section className="relative min-h-[170px] min-w-0 overflow-hidden rounded-xl border border-line shadow-sm">
          <img src="/banner.png" alt="" aria-hidden="true" className="absolute inset-0 h-full w-full object-cover object-center" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#064e32]/90 via-[#087346]/75 to-[#39a65f]/30" />
          <div className="relative z-10 flex h-full flex-col justify-center px-5 py-5 text-white sm:px-7">
            <div className="flex items-center gap-2 text-sm font-extrabold"><CalendarDays size={20} /> Next pickup</div>
            <h2 className="mt-3 text-2xl font-black leading-tight sm:text-3xl">{formatDate(nextPickup?.nextPickupDate)}</h2>
            <p className="mt-2 flex items-center gap-2 text-sm font-semibold text-emerald-50">
              <Clock3 size={17} /> {formatTimeWindow(nextPickup?.startTime, nextPickup?.endTime)}
            </p>
            <p className="mt-1 flex items-center gap-2 text-xs font-semibold text-emerald-50/90">
              <Truck size={15} /> {nextPickup ? formatTruckIdentity(nextPickup.truckName, nextPickup.truckRegistrationNumber) : 'Truck assignment pending'}
            </p>
            {lastEnded && (
              <p className="mt-2 text-[11px] font-semibold text-emerald-50/80">
                Last collection: {formatDate(lastEnded.scheduledDate)} · {pickupStatusLabel(lastEnded)}
              </p>
            )}
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <Badge tone={nextPickup ? 'success' : 'neutral'} className="bg-white/90 text-emerald-900 ring-white/60">{nextPickup ? 'Scheduled' : 'Unavailable'}</Badge>
              <Link to="/resident/pickups" className="inline-flex items-center gap-2 text-xs font-extrabold text-white hover:text-emerald-100">View pickup details <ArrowRight size={14} /></Link>
            </div>
          </div>
        </section>
      </section>

      <section className="grid grid-cols-1 gap-3 md:grid-cols-[1.12fr_1fr_.76fr]">
        <Card className="min-w-0">
          <CardHeader compact title="Your collection schedule" description="Published windows for your zone" />
          <CardBody className="px-4 py-4">
            <div className="space-y-2">
              {(schedulesQuery.data?.items ?? []).length ? (schedulesQuery.data?.items ?? []).map((schedule) => (
                <div key={schedule.id} className="flex items-center justify-between gap-3 rounded-lg bg-canvas px-3 py-2">
                  <p className="text-xs font-bold text-ink">{schedule.weekday.charAt(0) + schedule.weekday.slice(1).toLowerCase()}</p>
                  <p className="text-[10px] font-semibold text-ink-muted">{formatTimeWindow(schedule.startTime, schedule.endTime)} · {schedule.truckName ?? schedule.truckCode}</p>
                </div>
              )) : (
                <p className="rounded-lg bg-canvas px-3 py-3 text-[11px] font-semibold text-ink-muted">No published schedule for your zone yet.</p>
              )}
            </div>
            <Link to="/resident/schedules" className="mt-4 inline-flex items-center gap-2 text-xs font-extrabold text-emerald-700 hover:text-emerald-800">Full schedule <ArrowRight size={14} /></Link>
          </CardBody>
        </Card>

        <Card className="min-w-0">
          <CardHeader
            compact
            title="Upcoming pickups"
            description="Your next collection stops"
            action={<Link to="/resident/pickups" className="text-xs font-extrabold text-emerald-700 hover:text-emerald-800">View all <ArrowRight className="ml-1 inline" size={13} /></Link>}
          />
          <CardBody className="divide-y divide-line px-4 py-4">
            {upcoming.length ? upcoming.map((pickup) => (
              <div key={pickup.id} className="flex items-center gap-2.5 py-2.5 first:pt-0 last:pb-0">
                <CheckCircle2 size={17} className="shrink-0 text-emerald-600" />
                <div className="min-w-0 flex-1"><p className="truncate text-xs font-bold text-ink">{formatDate(pickup.scheduledDate)}</p><p className="mt-1 text-[10px] text-ink-muted">{formatTimeWindow(pickup.startTime, pickup.endTime)} · {pickup.truckName ?? pickup.truckCode}</p></div>
                <Badge tone="info">Scheduled</Badge>
              </div>
            )) : (
              <p className="py-4 text-[11px] font-semibold text-ink-muted">No upcoming pickups recorded for your zone.</p>
            )}
          </CardBody>
        </Card>

        <Card className="min-w-0 bg-green-50">
          <CardBody className="px-4 py-4 text-center">
            <Leaf className="mx-auto text-emerald-700" size={26} />
            <h2 className="mt-3 text-xl font-black leading-tight text-emerald-950">Keep our city<br />clean & green!</h2>
            <p className="mt-2 text-xs leading-5 text-emerald-950/75">Separate recyclable materials and help build a healthier community.</p>
            <Link to="/resident/zone" className="mt-4 inline-flex rounded-full bg-brand-900 px-4 py-2 text-[10px] font-extrabold text-white">Be a responsible citizen</Link>
          </CardBody>
        </Card>
      </section>

      <motion.section initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="relative flex min-h-[140px] w-full items-center overflow-hidden rounded-xl border border-line bg-surface shadow-sm">
        <img src="/dashbaordfooterbanner.png" alt="" aria-hidden="true" className="absolute inset-0 h-full w-full object-cover object-center" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#061a12]/90 via-[#061a12]/60 to-transparent" />
        <div className="relative z-10 max-w-[520px] px-6 py-5 text-white sm:px-9">
          <p className="text-[10px] font-extrabold uppercase tracking-[.18em] text-emerald-200">PWCS commitment</p>
          <h2 className="mt-2 text-2xl font-black leading-tight sm:text-3xl">A cleaner city<br className="sm:hidden" /> starts with you</h2>
          <p className="mt-2 text-xs font-semibold text-emerald-50">Reduce · Reuse · Recycle</p>
          <Link to="/resident/schedules" className="mt-4 inline-flex items-center gap-2 rounded-full bg-white/95 px-4 py-2 text-xs font-extrabold text-emerald-900 transition hover:bg-white">See your schedule <ArrowRight size={14} /></Link>
        </div>
      </motion.section>
    </div>
  );
}
