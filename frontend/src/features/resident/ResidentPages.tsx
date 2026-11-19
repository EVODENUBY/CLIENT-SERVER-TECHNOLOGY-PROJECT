import { Bell, BellRing, CalendarDays, CheckCircle2, ClipboardList, Download, History, MapPin, RotateCcw, Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { PageTopPanel } from '../../components/layout/PageTopPanel';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card, CardBody, CardHeader } from '../../components/ui/Card';
import { Dialog } from '../../components/ui/Dialog';
import { Field, Input, Select } from '../../components/ui/Field';
import { EmptyState } from '../../components/ui/Feedback';
import { useToast } from '../../components/ui/Toast';
import { cn } from '../../lib/cn';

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

const zoneCatalog = [
  { id: 'central', name: 'Central Zone', day: 'Friday', window: '7:00 AM – 10:00 AM', truck: 'PWCS-008', areas: ['Civic Centre', 'Market Street', 'Kigali Heights'] },
  { id: 'kacyiru', name: 'Kacyiru Zone', day: 'Monday', window: '8:00 AM – 11:00 AM', truck: 'PWCS-004', areas: ['Kacyiru Hospital', 'UMUTARA', 'Green Hills'] },
  { id: 'remere', name: 'Remera Zone', day: 'Wednesday', window: '9:00 AM – 12:00 PM', truck: 'PWCS-011', areas: ['Amahoro Stadium', 'Remera Taxi Park', 'Giporoso'] }
] as const;

type ZoneId = (typeof zoneCatalog)[number]['id'];
type VerificationStatus = 'in-review' | 'verified';

interface ZoneDraft {
  sector: string;
  cell: string;
  street: string;
  landmark: string;
  zoneId: ZoneId;
}

const zoneBaseline: ZoneDraft = { sector: 'Gasabo', cell: 'Kacyiru', street: '', landmark: '', zoneId: 'central' };

function loadZoneState(): { draft: ZoneDraft; status: VerificationStatus } {
  try {
    const raw = localStorage.getItem('pwcs.resident.zone');
    if (raw) {
      const parsed = JSON.parse(raw) as { draft?: ZoneDraft; status?: VerificationStatus };
      if (parsed.draft && (parsed.status === 'in-review' || parsed.status === 'verified')) return { draft: parsed.draft, status: parsed.status };
    }
  } catch {
    return { draft: zoneBaseline, status: 'in-review' };
  }
  return { draft: zoneBaseline, status: 'in-review' };
}

export function ResidentZonePage() {
  const { showToast } = useToast();
  const [{ draft, status }, setZoneState] = useState(loadZoneState);
  const [errors, setErrors] = useState<Partial<Record<keyof ZoneDraft, string>>>({});

  useEffect(() => {
    try {
      localStorage.setItem('pwcs.resident.zone', JSON.stringify({ draft, status }));
    } catch {
      return;
    }
  }, [draft, status]);

  const selectedZone = zoneCatalog.find((zone) => zone.id === draft.zoneId) ?? zoneCatalog[0];
  const statusLabel = status === 'verified' ? 'Zone assigned' : 'In review';
  const statusTone = status === 'verified' ? 'success' : 'warning';

  const update = (field: keyof ZoneDraft, value: string) => {
    setZoneState((previous) => ({ ...previous, draft: { ...previous.draft, [field]: value } }));
    setErrors((previous) => ({ ...previous, [field]: undefined }));
  };

  const submit = () => {
    const nextErrors: Partial<Record<keyof ZoneDraft, string>> = {};
    if (!draft.sector.trim()) nextErrors.sector = 'Sector is required.';
    if (!draft.cell.trim()) nextErrors.cell = 'Cell is required.';
    if (!draft.street.trim()) nextErrors.street = 'Street or village is required.';
    setErrors(nextErrors);

    if (Object.keys(nextErrors).length) {
      showToast('Complete the required address fields.', 'danger');
      return;
    }

    setZoneState((previous) => ({ ...previous, status: 'in-review' }));
    showToast('Address submitted for PWCS verification.', 'success');
  };

  const markVerified = () => {
    setZoneState((previous) => ({ ...previous, status: 'verified' }));
    showToast(`${selectedZone.name} assigned to your address.`, 'success');
  };

  const reset = () => {
    setZoneState({ draft: zoneBaseline, status: 'in-review' });
    setErrors({});
    showToast('Zone details reset to baseline.', 'info');
  };

  const steps = [
    { label: 'Address submitted', done: true },
    { label: 'PWCS review', done: status !== 'in-review' || Boolean(draft.street.trim()) },
    { label: 'Zone assigned', done: status === 'verified' }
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
            <Button variant="secondary" size="sm" onClick={reset}><RotateCcw size={14} /> Reset</Button>
          </div>
        }
      />

      <div className="grid gap-3 lg:grid-cols-[1.25fr_.75fr]">
        <Card>
          <CardHeader compact title="Address & collection zone" description="Details used to match your address to a pickup zone." />
          <CardBody className="space-y-3 px-4 py-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="District" htmlFor="zone-district" hint="Fixed for this account">
                <Input id="zone-district" value="Gasabo" disabled />
              </Field>
              <Field label="Sector" htmlFor="zone-sector" error={errors.sector}>
                <Input id="zone-sector" value={draft.sector} onChange={(event) => update('sector', event.target.value)} invalid={Boolean(errors.sector)} placeholder="e.g. Kacyiru" />
              </Field>
              <Field label="Cell" htmlFor="zone-cell" error={errors.cell}>
                <Input id="zone-cell" value={draft.cell} onChange={(event) => update('cell', event.target.value)} invalid={Boolean(errors.cell)} placeholder="e.g. Kamataba" />
              </Field>
              <Field label="Street / village" htmlFor="zone-street" error={errors.street}>
                <Input id="zone-street" value={draft.street} onChange={(event) => update('street', event.target.value)} invalid={Boolean(errors.street)} placeholder="e.g. Market Street" />
              </Field>
            </div>
            <Field label="Landmark (optional)" htmlFor="zone-landmark">
              <Input id="zone-landmark" value={draft.landmark} onChange={(event) => update('landmark', event.target.value)} placeholder="Nearby school, market, or junction" />
            </Field>
            <Field label="Collection zone" htmlFor="zone-select" hint="Final assignment is confirmed after PWCS review.">
              <Select id="zone-select" value={draft.zoneId} onChange={(event) => update('zoneId', event.target.value)}>
                {zoneCatalog.map((zone) => <option key={zone.id} value={zone.id}>{zone.name}</option>)}
              </Select>
            </Field>
            <div className="flex flex-wrap gap-2 pt-1">
              <Button size="sm" onClick={submit}><CheckCircle2 size={14} /> Submit for verification</Button>
              {status !== 'verified' && (
                <Button variant="secondary" size="sm" onClick={markVerified}><MapPin size={14} /> Mark as assigned</Button>
              )}
            </div>
          </CardBody>
        </Card>

        <div className="space-y-3">
          <Card>
            <CardHeader compact title="Coverage details" description={selectedZone.name} />
            <CardBody className="space-y-2 px-4 py-4">
              <InfoRow label="Collection day" value={selectedZone.day} />
              <InfoRow label="Window" value={selectedZone.window} />
              <InfoRow label="Assigned truck" value={selectedZone.truck} />
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-ink-muted">Service areas</p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {selectedZone.areas.map((area) => <Badge key={area} tone="neutral">{area}</Badge>)}
                </div>
              </div>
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

interface ScheduleItem {
  id: string;
  month: string;
  dateLabel: string;
  type: string;
  time: string;
  zone: string;
  truck: string;
  status: 'Scheduled' | 'Draft';
  notes: string;
}

const scheduleItems: ScheduleItem[] = [
  { id: 's1', month: '2026-11', dateLabel: 'Fri, 20 Nov', type: 'General waste', time: '7:00 AM – 10:00 AM', zone: 'Central Zone', truck: 'PWCS-008', status: 'Scheduled', notes: 'Place general waste containers at the collection point by 6:30 AM.' },
  { id: 's2', month: '2026-11', dateLabel: 'Mon, 23 Nov', type: 'Recyclables', time: '8:00 AM – 11:00 AM', zone: 'Central Zone', truck: 'Assignment pending', status: 'Scheduled', notes: 'Separate plastics, paper, and glass into clearly labelled containers.' },
  { id: 's3', month: '2026-11', dateLabel: 'Fri, 27 Nov', type: 'General waste', time: '7:00 AM – 10:00 AM', zone: 'Central Zone', truck: 'PWCS-004', status: 'Scheduled', notes: 'Secure lids before the collection window opens.' },
  { id: 's4', month: '2026-11', dateLabel: 'Mon, 30 Nov', type: 'Organic waste', time: '9:00 AM – 12:00 PM', zone: 'Central Zone', truck: 'PWCS-011', status: 'Draft', notes: 'Draft window is awaiting PWCS confirmation.' },
  { id: 's5', month: '2026-12', dateLabel: 'Tue, 08 Dec', type: 'General waste', time: '7:00 AM – 10:00 AM', zone: 'Central Zone', truck: 'PWCS-008', status: 'Scheduled', notes: 'Holiday week collection runs on the normal schedule.' },
  { id: 's6', month: '2026-12', dateLabel: 'Fri, 18 Dec', type: 'Recyclables', time: '8:00 AM – 11:00 AM', zone: 'Central Zone', truck: 'PWCS-004', status: 'Scheduled', notes: 'Flatten cardboard before placing it in the recycling container.' },
  { id: 's7', month: '2027-01', dateLabel: 'Mon, 11 Jan', type: 'General waste', time: '7:00 AM – 10:00 AM', zone: 'Central Zone', truck: 'PWCS-008', status: 'Scheduled', notes: 'New year collection resumes on the standard route.' },
  { id: 's8', month: '2027-01', dateLabel: 'Fri, 22 Jan', type: 'Organic waste', time: '9:00 AM – 12:00 PM', zone: 'Central Zone', truck: 'PWCS-011', status: 'Draft', notes: 'Draft window is awaiting PWCS confirmation.' }
];

const months = [
  { value: '2026-11', label: 'November 2026' },
  { value: '2026-12', label: 'December 2026' },
  { value: '2027-01', label: 'January 2027' }
];

const categories = ['General waste', 'Recyclables', 'Organic waste'];

export function CollectionSchedulesPage() {
  const { showToast } = useToast();
  const [month, setMonth] = useState('2026-11');
  const [category, setCategory] = useState('all');
  const [status, setStatus] = useState<'all' | 'Scheduled' | 'Draft'>('all');
  const [query, setQuery] = useState('');
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [selected, setSelected] = useState<ScheduleItem | null>(null);
  const [reminders, setReminders] = useState<Record<string, boolean>>(() => {
    try {
      return JSON.parse(localStorage.getItem('pwcs.resident.schedule.reminders') ?? '{}') as Record<string, boolean>;
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('pwcs.resident.schedule.reminders', JSON.stringify(reminders));
    } catch {
      return;
    }
  }, [reminders]);

  useEffect(() => {
    setSelectedDate(null);
  }, [month]);

  const monthItems = useMemo(() => scheduleItems.filter((item) => item.month === month), [month]);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return monthItems.filter((item) => {
      if (category !== 'all' && item.type !== category) return false;
      if (status !== 'all' && item.status !== status) return false;
      if (selectedDate && item.dateLabel !== selectedDate) return false;
      return !needle || `${item.dateLabel} ${item.type} ${item.zone} ${item.truck} ${item.notes}`.toLowerCase().includes(needle);
    });
  }, [category, monthItems, query, selectedDate, status]);

  const reminderCount = Object.values(reminders).filter(Boolean).length;

  const toggleReminder = (item: ScheduleItem) => {
    const next = !reminders[item.id];
    setReminders((previous) => ({ ...previous, [item.id]: next }));
    showToast(next ? `Reminder set for ${item.dateLabel}.` : `Reminder removed for ${item.dateLabel}.`, next ? 'success' : 'info');
  };

  const resetFilters = () => {
    setMonth('2026-11');
    setCategory('all');
    setStatus('all');
    setQuery('');
    setSelectedDate(null);
    showToast('Schedule filters reset.', 'info');
  };

  const exportCsv = () => {
    if (!visible.length) {
      showToast('No schedules to export.', 'danger');
      return;
    }
    const rows = [['Date', 'Type', 'Time', 'Zone', 'Truck', 'Status'], ...visible.map((item) => [item.dateLabel, item.type, item.time, item.zone, item.truck, item.status])];
    downloadCsv(`pwcs-schedule-${month}.csv`, rows);
    showToast('Schedule exported as CSV.', 'success');
  };

  return (
    <div className="space-y-4 pb-6">
      <PageTopPanel
        compact
        kicker="Resident portal"
        title="Collection schedules"
        description="Published pickup windows for your zone."
      />

      <div className="grid gap-2 sm:grid-cols-3">
        <InfoRow label="Published" value={`${monthItems.length} pickups`} />
        <InfoRow label="Next pickup" value={monthItems[0]?.dateLabel ?? '—'} />
        <InfoRow label="Reminders" value={`${reminderCount} active`} />
      </div>

      <Card>
        <CardHeader
          compact
          title="Upcoming schedule"
          description="Filter by month, category, status, or date."
          action={
            <div className="flex flex-wrap items-center gap-2">
              <Select aria-label="Schedule month" className="w-auto py-1.5 text-xs" value={month} onChange={(event) => setMonth(event.target.value)}>
                {months.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </Select>
              <Select aria-label="Schedule category" className="w-auto py-1.5 text-xs" value={category} onChange={(event) => setCategory(event.target.value)}>
                <option value="all">All categories</option>
                {categories.map((option) => <option key={option} value={option}>{option}</option>)}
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

        <div className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-2.5">
          <div className="flex rounded-lg border border-line bg-canvas p-1">
            {(['all', 'Scheduled', 'Draft'] as const).map((value) => (
              <button key={value} type="button" onClick={() => setStatus(value)} className={cn('rounded-md px-2.5 py-1 text-[10px] font-bold capitalize transition', status === value ? 'bg-surface text-emerald-700 shadow-sm' : 'text-ink-muted hover:text-ink')}>{value}</button>
            ))}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {monthItems.map((item) => (
              <button key={item.id} type="button" onClick={() => setSelectedDate((previous) => previous === item.dateLabel ? null : item.dateLabel)} className={cn('rounded-lg px-2.5 py-1 text-[10px] font-bold transition', selectedDate === item.dateLabel ? 'bg-brand-900 text-white' : 'bg-canvas text-ink-muted ring-1 ring-line hover:text-ink')}>
                {item.dateLabel.split(', ')[1]}
              </button>
            ))}
          </div>
          {selectedDate && <button type="button" onClick={() => setSelectedDate(null)} className="text-[10px] font-bold text-emerald-700 hover:text-emerald-800">Clear date</button>}
        </div>

        <CardBody className="space-y-2">
          {visible.length ? visible.map((item) => (
            <div key={item.id} className="flex flex-wrap items-center gap-3 rounded-lg border border-line bg-canvas px-3 py-2.5">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-emerald-50 text-emerald-700"><CalendarDays size={18} /></div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-extrabold text-ink">{item.type}</p>
                <p className="mt-0.5 truncate text-[10px] text-ink-muted">{item.dateLabel} · {item.time} · {item.zone} · {item.truck}</p>
              </div>
              <Badge tone={item.status === 'Scheduled' ? 'success' : 'neutral'}>{item.status}</Badge>
              <Button variant="ghost" size="sm" className="px-2 py-1" aria-label={`Toggle reminder for ${item.type} on ${item.dateLabel}`} aria-pressed={Boolean(reminders[item.id])} onClick={() => toggleReminder(item)}>
                <Bell size={14} className={reminders[item.id] ? 'text-emerald-600' : 'text-ink-muted'} />
              </Button>
              <Button variant="secondary" size="sm" className="px-2 py-1" onClick={() => setSelected(item)}>Details</Button>
            </div>
          )) : <EmptyState title="No schedules found" description="Try another month, category, status, date, or search term." />}
        </CardBody>
      </Card>

      <Dialog
        open={Boolean(selected)}
        title={selected?.type ?? 'Schedule details'}
        description={selected?.dateLabel}
        onClose={() => setSelected(null)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setSelected(null)}>Close</Button>
            {selected && <Button onClick={() => toggleReminder(selected)}><Bell size={14} /> {reminders[selected.id] ? 'Remove reminder' : 'Add reminder'}</Button>}
          </>
        }
      >
        {selected && (
          <div className="space-y-2">
            <InfoRow label="Time" value={selected.time} />
            <InfoRow label="Zone" value={selected.zone} />
            <InfoRow label="Truck" value={selected.truck} />
            <InfoRow label="Status" value={selected.status} />
            <p className="rounded-lg bg-green-50 px-3 py-2 text-[11px] font-semibold text-emerald-900">{selected.notes}</p>
          </div>
        )}
      </Dialog>
    </div>
  );
}

interface PickupItem {
  id: string;
  day: string;
  date: string;
  month: string;
  dateLabel: string;
  title: string;
  type: string;
  time: string;
  truck: string;
  zone: string;
  status: 'Scheduled' | 'Confirmed';
  notes: string;
}

const pickupItems: PickupItem[] = [
  { id: 'p1', day: 'FRI', date: '20', month: 'NOV', dateLabel: 'Fri, 20 Nov 2026', title: 'General waste collection', type: 'General waste', time: '7:00 AM – 10:00 AM', truck: 'PWCS-008', zone: 'Central Zone', status: 'Scheduled', notes: 'Place general waste containers at the collection point by 6:30 AM.' },
  { id: 'p2', day: 'MON', date: '23', month: 'NOV', dateLabel: 'Mon, 23 Nov 2026', title: 'Recyclables collection', type: 'Recyclables', time: '8:00 AM – 11:00 AM', truck: 'Assignment pending', zone: 'Central Zone', status: 'Scheduled', notes: 'Separate plastics, paper, and glass into labelled containers.' },
  { id: 'p3', day: 'FRI', date: '27', month: 'NOV', dateLabel: 'Fri, 27 Nov 2026', title: 'General waste collection', type: 'General waste', time: '7:00 AM – 10:00 AM', truck: 'PWCS-004', zone: 'Central Zone', status: 'Confirmed', notes: 'PWCS-004 has been assigned. Secure lids before the truck arrives.' },
  { id: 'p4', day: 'MON', date: '30', month: 'NOV', dateLabel: 'Mon, 30 Nov 2026', title: 'Organic waste collection', type: 'Organic waste', time: '9:00 AM – 12:00 PM', truck: 'PWCS-011', zone: 'Central Zone', status: 'Confirmed', notes: 'Use sealed organic bins and keep the collection path clear.' },
  { id: 'p5', day: 'TUE', date: '08', month: 'DEC', dateLabel: 'Tue, 08 Dec 2026', title: 'General waste collection', type: 'General waste', time: '7:00 AM – 10:00 AM', truck: 'PWCS-008', zone: 'Central Zone', status: 'Scheduled', notes: 'Holiday week runs on the normal collection schedule.' }
];

const pickupTypes = ['General waste', 'Recyclables', 'Organic waste'];

export function UpcomingPickupsPage() {
  const { showToast } = useToast();
  const [status, setStatus] = useState<'all' | 'Scheduled' | 'Confirmed'>('all');
  const [type, setType] = useState('all');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<PickupItem | null>(null);
  const [ready, setReady] = useState<Record<string, boolean>>(() => {
    try {
      return JSON.parse(localStorage.getItem('pwcs.resident.pickup.ready') ?? '{}') as Record<string, boolean>;
    } catch {
      return {};
    }
  });
  const [reminders, setReminders] = useState<Record<string, boolean>>(() => {
    try {
      return JSON.parse(localStorage.getItem('pwcs.resident.pickup.reminders') ?? '{}') as Record<string, boolean>;
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('pwcs.resident.pickup.ready', JSON.stringify(ready));
    } catch {
      return;
    }
  }, [ready]);

  useEffect(() => {
    try {
      localStorage.setItem('pwcs.resident.pickup.reminders', JSON.stringify(reminders));
    } catch {
      return;
    }
  }, [reminders]);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return pickupItems.filter((item) => {
      if (status !== 'all' && item.status !== status) return false;
      if (type !== 'all' && item.type !== type) return false;
      return !needle || `${item.title} ${item.type} ${item.dateLabel} ${item.truck} ${item.zone}`.toLowerCase().includes(needle);
    });
  }, [query, status, type]);

  const readyCount = Object.values(ready).filter(Boolean).length;
  const reminderCount = Object.values(reminders).filter(Boolean).length;

  const toggleReady = (item: PickupItem) => {
    const next = !ready[item.id];
    setReady((previous) => ({ ...previous, [item.id]: next }));
    showToast(next ? `${item.title} marked ready.` : `${item.title} readiness cleared.`, next ? 'success' : 'info');
  };

  const toggleReminder = (item: PickupItem) => {
    const next = !reminders[item.id];
    setReminders((previous) => ({ ...previous, [item.id]: next }));
    showToast(next ? `Reminder set for ${item.dateLabel}.` : `Reminder removed for ${item.dateLabel}.`, next ? 'success' : 'info');
  };

  const markAllReady = () => {
    if (!visible.length) {
      showToast('No pickups to mark ready.', 'danger');
      return;
    }
    setReady((previous) => ({ ...previous, ...Object.fromEntries(visible.map((item) => [item.id, true])) as Record<string, boolean> }));
    showToast(`${visible.length} pickups marked ready.`, 'success');
  };

  const resetFilters = () => {
    setStatus('all');
    setType('all');
    setQuery('');
    showToast('Pickup filters reset.', 'info');
  };

  const exportCsv = () => {
    if (!visible.length) {
      showToast('No pickups to export.', 'danger');
      return;
    }
    const rows = [['Date', 'Title', 'Type', 'Time', 'Truck', 'Zone', 'Status', 'Ready'], ...visible.map((item) => [item.dateLabel, item.title, item.type, item.time, item.truck, item.zone, item.status, ready[item.id] ? 'Yes' : 'No'])];
    downloadCsv('pwcs-upcoming-pickups.csv', rows);
    showToast('Upcoming pickups exported as CSV.', 'success');
  };

  return (
    <div className="space-y-4 pb-6">
      <PageTopPanel
        compact
        kicker="Resident portal"
        title="Upcoming pickups"
        description="Your next collection stops and truck assignments."
        actions={
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" onClick={markAllReady}><CheckCircle2 size={14} /> Mark visible ready</Button>
            <Button variant="ghost" size="sm" onClick={resetFilters}><RotateCcw size={14} /> Reset</Button>
          </div>
        }
      />

      <div className="grid gap-2 sm:grid-cols-4">
        <InfoRow label="Next stop" value={pickupItems[0]?.dateLabel ?? '—'} />
        <InfoRow label="Confirmed" value={`${pickupItems.filter((item) => item.status === 'Confirmed').length} trucks`} />
        <InfoRow label="Ready" value={`${readyCount} of ${pickupItems.length}`} />
        <InfoRow label="Reminders" value={`${reminderCount} active`} />
      </div>

      <div className="flex items-center gap-2 rounded-lg bg-green-50 px-3 py-2 text-[11px] font-bold text-emerald-900"><BellRing size={14} /> Set bins out by 6:30 AM on collection day.</div>

      <Card>
        <CardHeader
          compact
          title="Pickup timeline"
          description="Stop details for your address."
          action={
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex rounded-lg border border-line bg-canvas p-1">
                {(['all', 'Scheduled', 'Confirmed'] as const).map((value) => (
                  <button key={value} type="button" onClick={() => setStatus(value)} className={cn('rounded-md px-2.5 py-1 text-[10px] font-bold capitalize transition', status === value ? 'bg-surface text-emerald-700 shadow-sm' : 'text-ink-muted hover:text-ink')}>{value}</button>
                ))}
              </div>
              <Select aria-label="Pickup type" className="w-auto py-1.5 text-xs" value={type} onChange={(event) => setType(event.target.value)}>
                <option value="all">All types</option>
                {pickupTypes.map((option) => <option key={option} value={option}>{option}</option>)}
              </Select>
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
                <Input aria-label="Search pickups" className="w-[170px] py-1.5 pl-8 text-xs" placeholder="Search pickups..." value={query} onChange={(event) => setQuery(event.target.value)} />
              </div>
              <Button variant="secondary" size="sm" onClick={exportCsv}><Download size={14} /> Export</Button>
            </div>
          }
        />
        <CardBody className="space-y-2">
          {visible.length ? visible.map((item) => (
            <div key={item.id} className="flex flex-wrap items-center gap-3 rounded-lg border border-line bg-canvas px-3 py-2.5">
              <div className="grid h-12 w-12 shrink-0 place-items-center rounded-lg bg-emerald-50 text-center text-emerald-700"><div><p className="text-[8px] font-extrabold">{item.day}</p><p className="text-base font-black leading-none">{item.date}</p><p className="text-[8px] font-bold">{item.month}</p></div></div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-extrabold text-ink">{item.title}</p>
                <p className="mt-0.5 truncate text-[10px] text-ink-muted">{item.time} · {item.truck} · {item.zone}</p>
              </div>
              <Badge tone={item.status === 'Confirmed' ? 'success' : 'info'}>{item.status}</Badge>
              {ready[item.id] && <Badge tone="success">Ready</Badge>}
              <Button variant="ghost" size="sm" className="px-2 py-1" aria-label={`Mark ${item.title} ready`} aria-pressed={Boolean(ready[item.id])} onClick={() => toggleReady(item)}>
                <CheckCircle2 size={14} className={ready[item.id] ? 'text-emerald-600' : 'text-ink-muted'} />
              </Button>
              <Button variant="ghost" size="sm" className="px-2 py-1" aria-label={`Toggle reminder for ${item.title}`} aria-pressed={Boolean(reminders[item.id])} onClick={() => toggleReminder(item)}>
                <Bell size={14} className={reminders[item.id] ? 'text-emerald-600' : 'text-ink-muted'} />
              </Button>
              <Button variant="secondary" size="sm" className="px-2 py-1" onClick={() => setSelected(item)}>Details</Button>
            </div>
          )) : <EmptyState title="No pickups found" description="Try another status, type, or search term." action={<Button size="sm" onClick={resetFilters}>Clear filters</Button>} />}
        </CardBody>
      </Card>

      <Dialog
        open={Boolean(selected)}
        title={selected?.title ?? 'Pickup details'}
        description={selected?.dateLabel}
        onClose={() => setSelected(null)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setSelected(null)}>Close</Button>
            {selected && <Button onClick={() => toggleReady(selected)}><CheckCircle2 size={14} /> {ready[selected.id] ? 'Clear readiness' : 'Mark ready'}</Button>}
          </>
        }
      >
        {selected && (
          <div className="space-y-2">
            <InfoRow label="Time" value={selected.time} />
            <InfoRow label="Truck" value={selected.truck} />
            <InfoRow label="Zone" value={selected.zone} />
            <InfoRow label="Status" value={selected.status} />
            <p className="rounded-lg bg-green-50 px-3 py-2 text-[11px] font-semibold text-emerald-900">{selected.notes}</p>
          </div>
        )}
      </Dialog>
    </div>
  );
}

interface HistoryItem {
  id: string;
  dateLabel: string;
  month: string;
  type: string;
  zone: string;
  truck: string;
  driver: string;
  status: 'Completed' | 'Missed' | 'Delayed';
  notes: string;
}

const historyItems: HistoryItem[] = [
  { id: 'h1', dateLabel: '13 Nov 2026', month: '2026-11', type: 'General waste', zone: 'Central Zone', truck: 'PWCS-008', driver: 'Team A', status: 'Completed', notes: 'Collected on schedule with no exceptions.' },
  { id: 'h2', dateLabel: '06 Nov 2026', month: '2026-11', type: 'Recyclables', zone: 'Central Zone', truck: 'PWCS-004', driver: 'Team B', status: 'Completed', notes: 'Recyclables sorted and collected successfully.' },
  { id: 'h3', dateLabel: '30 Oct 2026', month: '2026-10', type: 'Organic waste', zone: 'Central Zone', truck: 'PWCS-011', driver: 'Team C', status: 'Missed', notes: 'Access was blocked at the collection point. Driver logged the exception.' },
  { id: 'h4', dateLabel: '23 Oct 2026', month: '2026-10', type: 'General waste', zone: 'Central Zone', truck: 'PWCS-008', driver: 'Team A', status: 'Completed', notes: 'Completed within the published window.' },
  { id: 'h5', dateLabel: '16 Oct 2026', month: '2026-10', type: 'Recyclables', zone: 'Central Zone', truck: 'PWCS-004', driver: 'Team B', status: 'Delayed', notes: 'Arrived 35 minutes late due to route congestion.' },
  { id: 'h6', dateLabel: '09 Oct 2026', month: '2026-10', type: 'General waste', zone: 'Central Zone', truck: 'PWCS-008', driver: 'Team A', status: 'Completed', notes: 'Completed within the published window.' }
];

const historyTypes = ['General waste', 'Recyclables', 'Organic waste'];

export function CollectionHistoryPage() {
  const { showToast } = useToast();
  const [status, setStatus] = useState<'all' | 'Completed' | 'Missed' | 'Delayed'>('all');
  const [type, setType] = useState('all');
  const [month, setMonth] = useState('all');
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState('10');
  const [selected, setSelected] = useState<HistoryItem | null>(null);
  const [reported, setReported] = useState<Record<string, boolean>>(() => {
    try {
      return JSON.parse(localStorage.getItem('pwcs.resident.history.reported') ?? '{}') as Record<string, boolean>;
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('pwcs.resident.history.reported', JSON.stringify(reported));
    } catch {
      return;
    }
  }, [reported]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return historyItems.filter((item) => {
      if (status !== 'all' && item.status !== status) return false;
      if (type !== 'all' && item.type !== type) return false;
      if (month !== 'all' && item.month !== month) return false;
      return !needle || `${item.dateLabel} ${item.type} ${item.zone} ${item.truck} ${item.driver} ${item.notes}`.toLowerCase().includes(needle);
    });
  }, [month, query, status, type]);

  const visible = limit === 'all' ? filtered : filtered.slice(0, Number(limit));
  const completedCount = historyItems.filter((item) => item.status === 'Completed').length;
  const exceptionCount = historyItems.length - completedCount;
  const onTimeRate = Math.round((completedCount / historyItems.length) * 100);
  const reportedCount = Object.values(reported).filter(Boolean).length;

  const reportIssue = () => {
    if (!selected) return;
    if (reported[selected.id]) {
      showToast('This issue has already been reported.', 'info');
      return;
    }
    setReported((previous) => ({ ...previous, [selected.id]: true }));
    showToast(`Issue reported for ${selected.dateLabel}.`, 'success');
  };

  const resetFilters = () => {
    setStatus('all');
    setType('all');
    setMonth('all');
    setQuery('');
    setLimit('10');
    showToast('History filters reset.', 'info');
  };

  const exportCsv = () => {
    if (!visible.length) {
      showToast('No history records to export.', 'danger');
      return;
    }
    const rows = [['Date', 'Type', 'Zone', 'Truck', 'Driver', 'Status', 'Reported'], ...visible.map((item) => [item.dateLabel, item.type, item.zone, item.truck, item.driver, item.status, reported[item.id] ? 'Yes' : 'No'])];
    downloadCsv('pwcs-collection-history.csv', rows);
    showToast('Collection history exported as CSV.', 'success');
  };

  return (
    <div className="space-y-4 pb-6">
      <PageTopPanel
        compact
        kicker="Resident portal"
        title="Collection history"
        description="Past pickups, exceptions, and service records."
        actions={<Button variant="ghost" size="sm" onClick={resetFilters}><RotateCcw size={14} /> Reset</Button>}
      />

      <div className="grid gap-2 sm:grid-cols-4">
        <InfoRow label="Records" value={`${historyItems.length} total`} />
        <InfoRow label="On-time rate" value={`${onTimeRate}%`} />
        <InfoRow label="Exceptions" value={`${exceptionCount} logged`} />
        <InfoRow label="Reported" value={`${reportedCount} issues`} />
      </div>

      <div className="flex items-center gap-2 rounded-lg bg-green-50 px-3 py-2 text-[11px] font-bold text-emerald-900"><ClipboardList size={14} /> Reported issues are reviewed by PWCS within 24 hours.</div>

      <Card>
        <CardHeader
          compact
          title="Service records"
          description="A chronological log of your collection activity."
          action={
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex rounded-lg border border-line bg-canvas p-1">
                {(['all', 'Completed', 'Missed', 'Delayed'] as const).map((value) => (
                  <button key={value} type="button" onClick={() => setStatus(value)} className={cn('rounded-md px-2.5 py-1 text-[10px] font-bold capitalize transition', status === value ? 'bg-surface text-emerald-700 shadow-sm' : 'text-ink-muted hover:text-ink')}>{value}</button>
                ))}
              </div>
              <Select aria-label="History month" className="w-auto py-1.5 text-xs" value={month} onChange={(event) => setMonth(event.target.value)}>
                <option value="all">All months</option>
                <option value="2026-11">November 2026</option>
                <option value="2026-10">October 2026</option>
              </Select>
              <Select aria-label="History type" className="w-auto py-1.5 text-xs" value={type} onChange={(event) => setType(event.target.value)}>
                <option value="all">All types</option>
                {historyTypes.map((option) => <option key={option} value={option}>{option}</option>)}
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
          {visible.length ? visible.map((item) => (
            <div key={item.id} className="flex flex-wrap items-center gap-3 rounded-lg border border-line bg-canvas px-3 py-2.5">
              <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-emerald-50 text-emerald-700"><History size={16} /></div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-extrabold text-ink">{item.type}</p>
                <p className="mt-0.5 truncate text-[10px] text-ink-muted">{item.dateLabel} · {item.zone} · {item.truck} · {item.driver}</p>
              </div>
              <Badge tone={item.status === 'Completed' ? 'success' : item.status === 'Missed' ? 'danger' : 'warning'}>{item.status}</Badge>
              {reported[item.id] && <Badge tone="warning">Reported</Badge>}
              <Button variant="secondary" size="sm" className="px-2 py-1" onClick={() => setSelected(item)}>Details</Button>
            </div>
          )) : <EmptyState title="No history found" description="Try another status, month, type, row count, or search term." action={<Button size="sm" onClick={resetFilters}>Clear filters</Button>} />}
        </CardBody>
      </Card>

      <Dialog
        open={Boolean(selected)}
        title={selected?.type ?? 'History details'}
        description={selected?.dateLabel}
        onClose={() => setSelected(null)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setSelected(null)}>Close</Button>
            <Button variant="secondary" disabled={Boolean(selected && reported[selected.id])} onClick={reportIssue}>
              <ClipboardList size={14} /> {selected && reported[selected.id] ? 'Issue reported' : 'Report issue'}
            </Button>
          </>
        }
      >
        {selected && (
          <div className="space-y-2">
            <InfoRow label="Zone" value={selected.zone} />
            <InfoRow label="Truck" value={selected.truck} />
            <InfoRow label="Driver" value={selected.driver} />
            <InfoRow label="Status" value={selected.status} />
            <p className="rounded-lg bg-green-50 px-3 py-2 text-[11px] font-semibold text-emerald-900">{selected.notes}</p>
          </div>
        )}
      </Dialog>
    </div>
  );
}
