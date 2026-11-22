import { CalendarDays, CheckCircle2, ClipboardList, Download, History, RotateCcw, Search, Truck } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { PageTopPanel } from '../../components/layout/PageTopPanel';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card, CardBody, CardHeader } from '../../components/ui/Card';
import { Dialog } from '../../components/ui/Dialog';
import { Field, Input, Select } from '../../components/ui/Field';
import { EmptyState, ErrorState } from '../../components/ui/Feedback';
import { useToast } from '../../components/ui/Toast';
import { useMyPickups } from '../../hooks/usePickups';
import { useNextPickup } from '../../hooks/useNextPickup';
import { useOwnResident, useOwnResidentMutations } from '../../hooks/useResidents';
import { usePublishedSchedules } from '../../hooks/useSchedules';
import { usePublicZones } from '../../hooks/useZones';
import { errorMessage } from '../../lib/api';
import { cn } from '../../lib/cn';
import type { District, Pickup, Resident, Schedule } from '../../types/api';

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg bg-canvas px-3 py-2">
      <span className="text-[10px] font-bold uppercase tracking-wider text-ink-muted">{label}</span>
      <span className="text-right text-xs font-bold text-ink">{value}</span>
    </div>
  );
}

function downloadCsv(filename: string, rows: string[][]) {
  const csv = rows.map((row) => row.map((value) => `"${value.replace(/"/g, '""')}"`).join(',')).join('\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

interface ZoneDraft {
  district: District;
  sector: string;
  cell: string;
  street: string;
  landmark: string;
  zoneId: string;
}

const emptyDraft: ZoneDraft = {
  district: '',
  sector: '',
  cell: '',
  street: '',
  landmark: '',
  zoneId: ''
};

function draftFromResident(resident: Resident | null | undefined): ZoneDraft {
  if (!resident) return emptyDraft;

  return {
    district: resident.district ?? '',
    sector: resident.sector ?? '',
    cell: resident.cell ?? '',
    street: resident.street ?? '',
    landmark: resident.landmark ?? '',
    zoneId:
      resident.verificationStatus === 'VERIFIED'
        ? resident.verifiedZoneId ?? resident.requestedZoneId ?? ''
        : resident.requestedZoneId ?? ''
  };
}

function weekdayLabel(value: string) {
  return value.charAt(0) + value.slice(1).toLowerCase();
}

function formatDate(value: string | null | undefined) {
  if (!value) return '—';
  return new Intl.DateTimeFormat('en-RW', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(value));
}

function formatTime(value: string | null | undefined) {
  if (!value) return 'Time TBC';
  const [hour, minute = '00'] = value.split(':');
  return `${hour.padStart(2, '0')}:${minute.slice(0, 2)}`;
}

function formatWindow(startTime: string | null | undefined, endTime: string | null | undefined) {
  if (!startTime && !endTime) return 'Time TBC';
  if (!startTime || !endTime) return formatTime(startTime ?? endTime);
  return `${formatTime(startTime)}–${formatTime(endTime)}`;
}

function isEndedPickup(pickup: Pickup) {
  if (pickup.status !== 'PENDING') return true;
  if (!pickup.expectedDeadline) return false;
  return new Date(pickup.expectedDeadline).getTime() <= Date.now();
}

function pickupStatusLabel(status: Pickup['status']) {
  if (status === 'PENDING') return 'Scheduled';
  return status.charAt(0) + status.slice(1).toLowerCase();
}

function pickupStatusTone(status: Pickup['status']) {
  if (status === 'COMPLETED') return 'success' as const;
  if (status === 'MISSED' || status === 'CANCELLED') return 'danger' as const;
  return 'info' as const;
}

export function ResidentZonePage() {
  const { showToast } = useToast();
  const residentQuery = useOwnResident();
  const zonesQuery = usePublicZones({ isActive: 'true', limit: 100 });
  const { update } = useOwnResidentMutations();
  const resident = residentQuery.data;
  const [draft, setDraft] = useState<ZoneDraft>(() => draftFromResident(residentQuery.data));
  const [errors, setErrors] = useState<Partial<Record<keyof ZoneDraft, string>>>({});

  const persistedSignature = [
    resident?.district ?? '',
    resident?.sector ?? '',
    resident?.cell ?? '',
    resident?.street ?? '',
    resident?.landmark ?? '',
    resident?.requestedZoneId ?? '',
    resident?.verifiedZoneId ?? '',
    resident?.verificationStatus ?? ''
  ].join('|');

  useEffect(() => {
    setDraft(draftFromResident(resident));
    setErrors({});
  }, [persistedSignature]);

  const zones = zonesQuery.data?.items ?? [];
  const selectedZoneId = draft.zoneId || resident?.requestedZoneId || '';
  const selectedZone = zones.find((zone) => zone.id === selectedZoneId) ?? null;
  const schedulesQuery = usePublishedSchedules({ zoneId: selectedZoneId || undefined, status: 'PUBLISHED', limit: 5 });
  const schedules = useMemo(() => schedulesQuery.data?.items ?? [], [schedulesQuery.data?.items]);

  const status = resident?.verificationStatus ?? 'PENDING';
  const statusLabel = status === 'VERIFIED' ? 'Zone assigned' : status === 'REJECTED' ? 'Request rejected' : 'In review';
  const statusTone = status === 'VERIFIED' ? 'success' : status === 'REJECTED' ? 'danger' : 'warning';

  const setField = (field: keyof ZoneDraft, value: string) => {
    setDraft((previous) => ({ ...previous, [field]: value }));
    setErrors((previous) => ({ ...previous, [field]: undefined }));
  };

  const submit = async () => {
    const nextErrors: Partial<Record<keyof ZoneDraft, string>> = {};
    if (!draft.district.trim()) nextErrors.district = 'District is required.';
    if (!draft.sector.trim()) nextErrors.sector = 'Sector is required.';
    if (!draft.cell.trim()) nextErrors.cell = 'Cell is required.';
    if (!draft.street.trim()) nextErrors.street = 'Street or village is required.';
    if (!draft.zoneId) nextErrors.zoneId = 'Select a collection zone.';
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length) {
      showToast('Complete the required address fields.', 'danger');
      return;
    }

    try {
      await update.mutateAsync({
        district: draft.district.trim(),
        sector: draft.sector.trim(),
        cell: draft.cell.trim(),
        street: draft.street.trim(),
        landmark: draft.landmark.trim() || null,
        zoneId: draft.zoneId
      });
      showToast('Address submitted for PWCS verification.', 'success');
    } catch (error) {
      showToast(errorMessage(error), 'danger');
    }
  };

  const reset = () => {
    setDraft(draftFromResident(resident));
    setErrors({});
    showToast('Zone details restored from your saved profile.', 'info');
  };

  const steps = [
    { label: 'Address submitted', done: Boolean(resident?.street || draft.street.trim()) },
    { label: 'PWCS review', done: status !== 'PENDING' },
    { label: 'Zone assigned', done: status === 'VERIFIED' }
  ];

  return (
    <div className="space-y-4 pb-6">
      <PageTopPanel
        compact
        kicker="Resident portal"
        title="My zone"
        description="Confirm your address and collection coverage."
        actions={
          <div className="flex items-center gap-2">
            <Badge tone={statusTone}>{statusLabel}</Badge>
            <Button variant="secondary" size="sm" onClick={reset} disabled={update.isPending}><RotateCcw size={14} /> Reset</Button>
          </div>
        }
      />

      <div className="grid gap-3 lg:grid-cols-[1.25fr_.75fr]">
        <Card>
          <CardHeader compact title="Address & collection zone" description="Details used to match your address to a pickup zone." />
          <CardBody className="space-y-3 px-4 py-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="District" htmlFor="zone-district" error={errors.district}>
                <Input id="zone-district" value={draft.district} onChange={(event) => setField('district', event.target.value)} invalid={Boolean(errors.district)} placeholder="e.g. Gasabo" />
              </Field>
              <Field label="Sector" htmlFor="zone-sector" error={errors.sector}>
                <Input id="zone-sector" value={draft.sector} onChange={(event) => setField('sector', event.target.value)} invalid={Boolean(errors.sector)} placeholder="e.g. Kacyiru" />
              </Field>
              <Field label="Cell" htmlFor="zone-cell" error={errors.cell}>
                <Input id="zone-cell" value={draft.cell} onChange={(event) => setField('cell', event.target.value)} invalid={Boolean(errors.cell)} placeholder="e.g. Kamataba" />
              </Field>
              <Field label="Street / village" htmlFor="zone-street" error={errors.street}>
                <Input id="zone-street" value={draft.street} onChange={(event) => setField('street', event.target.value)} invalid={Boolean(errors.street)} placeholder="e.g. Ubumwe" />
              </Field>
            </div>
            <Field label="Landmark (optional)" htmlFor="zone-landmark">
              <Input id="zone-landmark" value={draft.landmark} onChange={(event) => setField('landmark', event.target.value)} placeholder="Nearby school, market, or junction" />
            </Field>
            <Field label="Collection zone" htmlFor="zone-select" error={errors.zoneId} hint="Final assignment is confirmed after PWCS review.">
              {zonesQuery.isError ? (
                <ErrorState message={errorMessage(zonesQuery.error)} onRetry={() => void zonesQuery.refetch()} />
              ) : (
                <Select id="zone-select" value={draft.zoneId} onChange={(event) => setField('zoneId', event.target.value)} disabled={zonesQuery.isPending || zones.length === 0}>
                  <option value="">{zonesQuery.isPending ? 'Loading zones...' : 'Select a collection zone'}</option>
                  {zones.map((zone) => <option key={zone.id} value={zone.id}>{zone.name}</option>)}
                </Select>
              )}
            </Field>
            {resident?.verificationNote && status === 'REJECTED' && (
              <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-[11px] font-semibold text-red-700">
                Reviewer note: {resident.verificationNote}
              </p>
            )}
            <div className="flex flex-wrap gap-2 pt-1">
              <Button size="sm" loading={update.isPending} disabled={zonesQuery.isPending || zones.length === 0} onClick={() => void submit()}>
                <CheckCircle2 size={14} /> Submit for verification
              </Button>
            </div>
          </CardBody>
        </Card>

        <div className="space-y-3">
          <Card>
            <CardHeader compact title="Coverage details" description={selectedZone?.name ?? 'Select an active zone'} />
            <CardBody className="space-y-2 px-4 py-4">
              <InfoRow label="Zone" value={selectedZone?.name ?? 'Awaiting selection'} />
              <InfoRow label="Coverage note" value={selectedZone?.addressLabel ?? selectedZone?.description ?? 'Not provided'} />
              <div className="space-y-1.5 pt-1">
                <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-ink-muted"><CalendarDays size={12} /> Published collections</p>
                {schedules.length ? schedules.map((schedule) => (
                  <InfoRow
                    key={schedule.id}
                    label={weekdayLabel(schedule.weekday)}
                    value={`${formatWindow(schedule.startTime, schedule.endTime)} · ${schedule.truckName ?? schedule.truckCode}`}
                  />
                )) : (
                  <p className="rounded-lg bg-canvas px-3 py-2 text-[11px] text-ink-muted">No published schedule for this zone yet.</p>
                )}
              </div>
              <div className="flex items-center gap-2 text-[10px] font-semibold text-ink-muted"><Truck size={13} /> Schedules update automatically after PWCS approval.</div>
              <Link to="/resident/schedules" className="inline-flex items-center gap-2 text-xs font-extrabold text-emerald-700 hover:text-emerald-800">View collection schedules →</Link>
            </CardBody>
          </Card>

          <Card>
            <CardHeader compact title="Verification progress" description="Your assignment timeline." />
            <CardBody className="space-y-2.5 px-4 py-4">
              {steps.map((step, index) => (
                <div key={step.label} className="flex items-center gap-2.5">
                  <span className={cn('grid h-6 w-6 shrink-0 place-items-center rounded-full text-[9px] font-extrabold', step.done ? 'bg-emerald-700 text-white' : 'bg-canvas text-ink-muted ring-1 ring-line')}>
                    {step.done ? <CheckCircle2 size={13} /> : index + 1}
                  </span>
                  <span className={cn('text-xs font-bold', step.done ? 'text-ink' : 'text-ink-muted')}>{step.label}</span>
                </div>
              ))}
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}

function scheduleTimeLabel(schedule: Schedule) {
  return `${formatWindow(schedule.startTime, schedule.endTime)} · ${schedule.truckName ?? schedule.truckCode}`;
}

export function CollectionSchedulesPage() {
  const { showToast } = useToast();
  const residentQuery = useOwnResident();
  const resident = residentQuery.data;
  const zoneId = resident?.verifiedZoneId ?? resident?.requestedZoneId ?? '';
  const schedulesQuery = usePublishedSchedules({ zoneId: zoneId || undefined, status: 'PUBLISHED', limit: 100 });
  const nextPickupQuery = useNextPickup(zoneId);
  const [weekday, setWeekday] = useState('all');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<Schedule | null>(null);

  const allSchedules = useMemo(() => schedulesQuery.data?.items ?? [], [schedulesQuery.data?.items]);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return allSchedules.filter((schedule) => {
      if (weekday !== 'all' && schedule.weekday !== weekday) return false;
      return !needle || `${weekdayLabel(schedule.weekday)} ${schedule.zoneName} ${schedule.truckCode} ${schedule.truckName ?? ''} ${schedule.truckRegistrationNumber ?? ''} ${schedule.startTime ?? ''} ${schedule.endTime ?? ''}`.toLowerCase().includes(needle);
    });
  }, [allSchedules, query, weekday]);

  const resetFilters = () => {
    setWeekday('all');
    setQuery('');
    showToast('Schedule filters reset.', 'info');
  };

  const exportCsv = () => {
    if (!visible.length) {
      showToast('No schedules to export.', 'danger');
      return;
    }
    const rows = [['Weekday', 'Collection window', 'Zone', 'Truck', 'Truck registration', 'Status'], ...visible.map((schedule) => [
      weekdayLabel(schedule.weekday),
      formatWindow(schedule.startTime, schedule.endTime),
      schedule.zoneName,
      schedule.truckName ?? schedule.truckCode,
      schedule.truckRegistrationNumber ?? '',
      schedule.status
    ])];
    downloadCsv('pwcs-schedules.csv', rows);
    showToast('Schedules exported as CSV.', 'success');
  };

  return (
    <div className="space-y-4 pb-6">
      <PageTopPanel compact kicker="Resident portal" title="Collection schedules" description="Published pickup windows for your assigned zone." />

      <div className="grid gap-2 sm:grid-cols-3">
        <InfoRow label="Zone" value={resident?.zoneName && resident.zoneName !== 'Unassigned' ? resident.zoneName : 'Awaiting assignment'} />
        <InfoRow label="Published" value={`${allSchedules.length} windows`} />
        <InfoRow label="Next pickup" value={formatDate(nextPickupQuery.data?.nextPickupDate)} />
      </div>

      <Card>
        <CardHeader
          compact
          title="Weekly collection windows"
          description="Published by PWCS for your verified zone."
          action={
            <div className="flex flex-wrap items-center gap-2">
              <Select aria-label="Schedule weekday" className="w-auto py-1.5 text-xs" value={weekday} onChange={(event) => setWeekday(event.target.value)}>
                <option value="all">All weekdays</option>
                {['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'].map((value) => (
                  <option key={value} value={value}>{weekdayLabel(value)}</option>
                ))}
              </Select>
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
                <Input aria-label="Search schedules" className="w-[170px] py-1.5 pl-8 text-xs" placeholder="Search schedules..." value={query} onChange={(event) => setQuery(event.target.value)} />
              </div>
              <Button variant="secondary" size="sm" onClick={exportCsv}><Download size={14} /> Export</Button>
              <Button variant="ghost" size="sm" onClick={resetFilters}><RotateCcw size={14} /> Reset</Button>
            </div>
          }
        />
        <CardBody className="space-y-2">
          {schedulesQuery.isPending ? (
            <p className="py-6 text-center text-xs font-semibold text-ink-muted">Loading schedules...</p>
          ) : schedulesQuery.isError ? (
            <ErrorState message={errorMessage(schedulesQuery.error)} onRetry={() => void schedulesQuery.refetch()} />
          ) : visible.length ? visible.map((schedule) => (
            <div key={schedule.id} className="flex flex-wrap items-center gap-3 rounded-lg border border-line bg-canvas px-3 py-2.5">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-emerald-50 text-emerald-700"><CalendarDays size={18} /></div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-extrabold text-ink">{weekdayLabel(schedule.weekday)} collection</p>
                <p className="mt-0.5 truncate text-[10px] text-ink-muted">{scheduleTimeLabel(schedule)} · {schedule.zoneName}</p>
              </div>
              <Badge tone="success">Published</Badge>
              <Button variant="secondary" size="sm" className="px-2 py-1" onClick={() => setSelected(schedule)}>Details</Button>
            </div>
          )) : (
            <EmptyState title="No schedules found" description="No published collection windows match your zone and filters." />
          )}
        </CardBody>
      </Card>

      <Dialog
        open={Boolean(selected)}
        title={selected ? `${weekdayLabel(selected.weekday)} collection` : 'Schedule details'}
        description={selected?.zoneName}
        onClose={() => setSelected(null)}
        footer={<Button variant="secondary" onClick={() => setSelected(null)}>Close</Button>}
      >
        {selected && (
          <div className="space-y-2">
            <InfoRow label="Collection window" value={formatWindow(selected.startTime, selected.endTime)} />
            <InfoRow label="Zone" value={selected.zoneName} />
            <InfoRow label="Truck" value={selected.truckName ?? 'Not assigned'} />
            <InfoRow label="Registration number" value={selected.truckRegistrationNumber ?? 'Not assigned'} />
            <InfoRow label="Status" value={selected.status} />
          </div>
        )}
      </Dialog>
    </div>
  );
}

export function UpcomingPickupsPage() {
  const { showToast } = useToast();
  const residentQuery = useOwnResident();
  const resident = residentQuery.data;
  const zoneId = resident?.verifiedZoneId ?? '';
  const pickupsQuery = useMyPickups({ limit: 100 });
  const nextPickupQuery = useNextPickup(zoneId);
  const [status, setStatus] = useState<'all' | Pickup['status']>('all');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<Pickup | null>(null);

  const allPickups = useMemo(() => pickupsQuery.data?.items ?? [], [pickupsQuery.data?.items]);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();

    return allPickups.filter((pickup) => {
      if (isEndedPickup(pickup)) return false;
      if (status !== 'all' && pickup.status !== status) return false;
      return !needle || `${pickup.zoneName} ${pickup.truckCode} ${pickup.truckName ?? ''} ${pickup.truckRegistrationNumber ?? ''} ${pickup.startTime ?? ''} ${pickup.endTime ?? ''}`.toLowerCase().includes(needle);
    });
  }, [allPickups, query, status]);

  const resetFilters = () => {
    setStatus('all');
    setQuery('');
    showToast('Pickup filters reset.', 'info');
  };

  const exportCsv = () => {
    if (!visible.length) {
      showToast('No pickups to export.', 'danger');
      return;
    }
    const rows = [['Date', 'Collection window', 'Status', 'Truck', 'Registration number', 'Zone', 'Reason'], ...visible.map((pickup) => [
      formatDate(pickup.scheduledDate),
      formatWindow(pickup.startTime, pickup.endTime),
      pickupStatusLabel(pickup.status),
      pickup.truckName ?? pickup.truckCode,
      pickup.truckRegistrationNumber ?? '',
      pickup.zoneName,
      pickup.statusReason ?? ''
    ])];
    downloadCsv('pwcs-upcoming-pickups.csv', rows);
    showToast('Upcoming pickups exported as CSV.', 'success');
  };

  return (
    <div className="space-y-4 pb-6">
      <PageTopPanel compact kicker="Resident portal" title="Upcoming pickups" description="Collection stops linked to your verified zone." />

      <div className="grid gap-2 sm:grid-cols-3">
        <InfoRow label="Next stop" value={formatDate(nextPickupQuery.data?.nextPickupDate)} />
        <InfoRow label="Scheduled" value={`${allPickups.length} occurrences`} />
        <InfoRow label="Zone" value={resident?.zoneName && resident.zoneName !== 'Unassigned' ? resident.zoneName : 'Awaiting assignment'} />
      </div>

      <Card>
        <CardHeader
          compact
          title="Pickup timeline"
          description="Stop details for your verified address."
          action={
            <div className="flex flex-wrap items-center gap-2">
              <Select aria-label="Pickup status" className="w-auto py-1.5 text-xs" value={status} onChange={(event) => setStatus(event.target.value as typeof status)}>
                <option value="all">All statuses</option>
                <option value="PENDING">Scheduled</option>
                <option value="COMPLETED">Completed</option>
                <option value="MISSED">Missed</option>
                <option value="CANCELLED">Cancelled</option>
              </Select>
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
                <Input aria-label="Search pickups" className="w-[170px] py-1.5 pl-8 text-xs" placeholder="Search pickups..." value={query} onChange={(event) => setQuery(event.target.value)} />
              </div>
              <Button variant="secondary" size="sm" onClick={exportCsv}><Download size={14} /> Export</Button>
              <Button variant="ghost" size="sm" onClick={resetFilters}><RotateCcw size={14} /> Reset</Button>
            </div>
          }
        />
        <CardBody className="space-y-2">
          {pickupsQuery.isPending ? (
            <p className="py-6 text-center text-xs font-semibold text-ink-muted">Loading pickups...</p>
          ) : pickupsQuery.isError ? (
            <ErrorState message={errorMessage(pickupsQuery.error)} onRetry={() => void pickupsQuery.refetch()} />
          ) : visible.length ? visible.map((pickup) => (
            <div key={pickup.id} className="flex flex-wrap items-center gap-3 rounded-lg border border-line bg-canvas px-3 py-2.5">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-emerald-50 text-emerald-700"><CalendarDays size={18} /></div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-extrabold text-ink">{formatDate(pickup.scheduledDate)}</p>
                <p className="mt-0.5 truncate text-[10px] text-ink-muted">{formatWindow(pickup.startTime, pickup.endTime)} · {pickup.truckName ?? pickup.truckCode} · {pickup.zoneName}</p>
              </div>
              <Badge tone={pickupStatusTone(pickup.status)}>{pickupStatusLabel(pickup.status)}</Badge>
              <Button variant="secondary" size="sm" className="px-2 py-1" onClick={() => setSelected(pickup)}>Details</Button>
            </div>
          )) : (
            <EmptyState title="No pickups found" description="No collection occurrences match your verified zone and filters." />
          )}
        </CardBody>
      </Card>

      <Dialog
        open={Boolean(selected)}
        title={selected ? formatDate(selected.scheduledDate) : 'Pickup details'}
        description={selected?.zoneName}
        onClose={() => setSelected(null)}
        footer={<Button variant="secondary" onClick={() => setSelected(null)}>Close</Button>}
      >
        {selected && (
          <div className="space-y-2">
            <InfoRow label="Collection window" value={formatWindow(selected.startTime, selected.endTime)} />
            <InfoRow label="Truck" value={selected.truckName ?? 'Not assigned'} />
            <InfoRow label="Registration number" value={selected.truckRegistrationNumber ?? 'Not assigned'} />
            <InfoRow label="Zone" value={selected.zoneName} />
            <InfoRow label="Status" value={pickupStatusLabel(selected.status)} />
            {selected.statusReason && <p className="rounded-lg bg-amber-50 px-3 py-2 text-[11px] font-semibold text-amber-900">{selected.statusReason}</p>}
          </div>
        )}
      </Dialog>
    </div>
  );
}

export function CollectionHistoryPage() {
  const { showToast } = useToast();
  const pickupsQuery = useMyPickups({ limit: 100 });
  const [status, setStatus] = useState<'all' | 'COMPLETED' | 'MISSED' | 'CANCELLED'>('all');
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState('10');
  const [selected, setSelected] = useState<Pickup | null>(null);

  const allPickups = useMemo(() => pickupsQuery.data?.items ?? [], [pickupsQuery.data?.items]);
  const history = useMemo(() => allPickups.filter(isEndedPickup), [allPickups]);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const filtered = history.filter((pickup) => {
      if (status !== 'all' && pickup.status !== status) return false;
      return !needle || `${formatDate(pickup.scheduledDate)} ${pickup.zoneName} ${pickup.truckCode} ${pickup.truckName ?? ''} ${pickup.truckRegistrationNumber ?? ''} ${pickup.statusReason ?? ''}`.toLowerCase().includes(needle);
    });
    return limit === 'all' ? filtered : filtered.slice(0, Number(limit));
  }, [history, limit, query, status]);

  const completedCount = history.filter((pickup) => pickup.status === 'COMPLETED').length;
  const exceptionCount = history.length - completedCount;
  const onTimeRate = history.length ? Math.round((completedCount / history.length) * 100) : 0;

  const resetFilters = () => {
    setStatus('all');
    setQuery('');
    setLimit('10');
    showToast('History filters reset.', 'info');
  };

  const exportCsv = () => {
    if (!visible.length) {
      showToast('No history records to export.', 'danger');
      return;
    }
    const rows = [['Date', 'Collection window', 'Zone', 'Truck', 'Registration number', 'Status', 'Reason'], ...visible.map((pickup) => [
      formatDate(pickup.scheduledDate),
      formatWindow(pickup.startTime, pickup.endTime),
      pickup.zoneName,
      pickup.truckName ?? pickup.truckCode,
      pickup.truckRegistrationNumber ?? '',
      pickupStatusLabel(pickup.status),
      pickup.statusReason ?? ''
    ])];
    downloadCsv('pwcs-collection-history.csv', rows);
    showToast('Collection history exported as CSV.', 'success');
  };

  return (
    <div className="space-y-4 pb-6">
      <PageTopPanel compact kicker="Resident portal" title="Collection history" description="Past collection occurrences recorded for your verified zone." actions={<Button variant="ghost" size="sm" onClick={resetFilters}><RotateCcw size={14} /> Reset</Button>} />

      <div className="grid gap-2 sm:grid-cols-4">
        <InfoRow label="Records" value={`${history.length} total`} />
        <InfoRow label="Completed" value={`${completedCount}`} />
        <InfoRow label="Exceptions" value={`${exceptionCount}`} />
        <InfoRow label="Completion rate" value={`${onTimeRate}%`} />
      </div>

      <Card>
        <CardHeader
          compact
          title="Service records"
          description="A chronological log of real pickup activity."
          action={
            <div className="flex flex-wrap items-center gap-2">
              <Select aria-label="History status" className="w-auto py-1.5 text-xs" value={status} onChange={(event) => setStatus(event.target.value as typeof status)}>
                <option value="all">All statuses</option>
                <option value="COMPLETED">Completed</option>
                <option value="MISSED">Missed</option>
                <option value="CANCELLED">Cancelled</option>
              </Select>
              <Select aria-label="History rows" className="w-auto py-1.5 text-xs" value={limit} onChange={(event) => setLimit(event.target.value)}>
                <option value="5">5 rows</option>
                <option value="10">10 rows</option>
                <option value="all">All rows</option>
              </Select>
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
                <Input aria-label="Search history" className="w-[170px] py-1.5 pl-8 text-xs" placeholder="Search history..." value={query} onChange={(event) => setQuery(event.target.value)} />
              </div>
              <Button variant="secondary" size="sm" onClick={exportCsv}><Download size={14} /> Export</Button>
            </div>
          }
        />
        <CardBody className="space-y-2">
          {pickupsQuery.isPending ? (
            <p className="py-6 text-center text-xs font-semibold text-ink-muted">Loading history...</p>
          ) : pickupsQuery.isError ? (
            <ErrorState message={errorMessage(pickupsQuery.error)} onRetry={() => void pickupsQuery.refetch()} />
          ) : visible.length ? visible.map((pickup) => (
            <div key={pickup.id} className="flex flex-wrap items-center gap-3 rounded-lg border border-line bg-canvas px-3 py-2.5">
              <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-emerald-50 text-emerald-700"><History size={16} /></div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-extrabold text-ink">{formatDate(pickup.scheduledDate)}</p>
                <p className="mt-0.5 truncate text-[10px] text-ink-muted">{pickup.zoneName} · {pickup.truckName ?? pickup.truckCode} · {formatWindow(pickup.startTime, pickup.endTime)}</p>
              </div>
              <Badge tone={pickupStatusTone(pickup.status)}>{pickupStatusLabel(pickup.status)}</Badge>
              <Button variant="secondary" size="sm" className="px-2 py-1" onClick={() => setSelected(pickup)}>Details</Button>
            </div>
          )) : (
            <EmptyState title="No history found" description="No completed or exception pickups are recorded for your zone." />
          )}
        </CardBody>
      </Card>

      <Dialog
        open={Boolean(selected)}
        title={selected ? formatDate(selected.scheduledDate) : 'History details'}
        description={selected?.zoneName}
        onClose={() => setSelected(null)}
        footer={<Button variant="secondary" onClick={() => setSelected(null)}>Close</Button>}
      >
        {selected && (
          <div className="space-y-2">
            <InfoRow label="Collection window" value={formatWindow(selected.startTime, selected.endTime)} />
            <InfoRow label="Truck" value={selected.truckName ?? 'Not assigned'} />
            <InfoRow label="Registration number" value={selected.truckRegistrationNumber ?? 'Not assigned'} />
            <InfoRow label="Zone" value={selected.zoneName} />
            <InfoRow label="Status" value={pickupStatusLabel(selected.status)} />
            <InfoRow label="Completed at" value={formatDate(selected.completedAt)} />
            {selected.statusReason && <p className="rounded-lg bg-amber-50 px-3 py-2 text-[11px] font-semibold text-amber-900"><ClipboardList size={12} className="mr-1 inline" />{selected.statusReason}</p>}
          </div>
        )}
      </Dialog>
    </div>
  );
}
