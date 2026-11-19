import {
  CalendarDays,
  CheckCircle2,
  Clock3,
  FileEdit,
  LayoutGrid,
  List,
  MapPinned,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Truck,
  X
} from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { PageTopPanel } from '../../components/layout/PageTopPanel';
import { Button } from '../../components/ui/Button';
import { Card, CardBody } from '../../components/ui/Card';
import { Dialog } from '../../components/ui/Dialog';
import { Field, Input, Select, Textarea } from '../../components/ui/Field';
import { useToast } from '../../components/ui/Toast';
import { EmptyState } from '../../components/ui/Feedback';
import { sampleSchedules } from '../../data/landingPageData';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { cn } from '../../lib/cn';

type ScheduleStatus = 'Scheduled' | 'Confirmed' | 'Draft';
type ScheduleFilter = 'all' | 'published' | ScheduleStatus;
type ScheduleSort = 'day-asc' | 'date-asc' | 'zone-asc' | 'time-asc' | 'status-asc';
type ScheduleView = 'table' | 'board';

interface ScheduleRow {
  id: string;
  zone: string;
  day: string;
  time: string;
  truck: string;
  status: ScheduleStatus;
  date: string;
  areas: string;
}

const dayOrder = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

const statusRank: Record<ScheduleStatus, number> = {
  Draft: 0,
  Scheduled: 1,
  Confirmed: 2
};

const statusStyles: Record<ScheduleStatus, string> = {
  Confirmed: 'bg-green-50 text-green-800 ring-green-200',
  Scheduled: 'bg-emerald-50 text-emerald-700 ring-green-200',
  Draft: 'bg-amber-50 text-amber-700 ring-amber-200'
};

const statusDots: Record<ScheduleStatus, string> = {
  Confirmed: 'bg-green-500',
  Scheduled: 'bg-emerald-500',
  Draft: 'bg-amber-500'
};

const secondaryLinkClass = 'inline-flex items-center justify-center gap-2 rounded-lg border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-ink transition hover:bg-canvas';
const primaryLinkClass = 'inline-flex items-center justify-center gap-2 rounded-lg border border-brand-900 bg-brand-900 px-3 py-1.5 text-sm font-semibold text-white transition hover:bg-brand-950';

const initialRows: ScheduleRow[] = [
  ...sampleSchedules.map(({ nextPickup, ...row }) => ({ ...row, status: row.status as ScheduleStatus, date: toDateInputValue(nextPickup) })),
  {
    id: 'draft-west',
    zone: 'Western Zone',
    day: 'Friday',
    time: '08:00 AM',
    truck: 'PWCS-02',
    status: 'Draft',
    date: '',
    areas: 'Westgate · Hillview · Cedar Park'
  },
  {
    id: 'draft-central',
    zone: 'Central Zone',
    day: 'Saturday',
    time: '10:00 AM',
    truck: 'PWCS-01',
    status: 'Draft',
    date: '',
    areas: 'Civic Centre · Market Street'
  }
];

const emptyForm = {
  zone: '',
  day: 'Monday',
  date: '',
  time: '',
  truck: '',
  areas: '',
  status: 'Draft' as ScheduleStatus
};

function getStoredView(): ScheduleView {
  try {
    return localStorage.getItem('pwcs-schedules-view') === 'board' ? 'board' : 'table';
  } catch {
    return 'table';
  }
}

function timeToMinutes(value: string) {
  const match = value.match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i);
  if (!match) return 0;

  let hour = Number(match[1]) % 12;
  if (match[3].toUpperCase() === 'PM') hour += 12;
  return hour * 60 + Number(match[2]);
}

function toDateInputValue(value: string) {
  if (!value || value === '—') return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;

  const match = value.match(/(\d{1,2})\s+([A-Za-z]{3})\s+(\d{4})/);
  if (!match) return '';

  const months: Record<string, string> = {
    Jan: '01', Feb: '02', Mar: '03', Apr: '04', May: '05', Jun: '06',
    Jul: '07', Aug: '08', Sep: '09', Oct: '10', Nov: '11', Dec: '12'
  };

  const month = months[match[2]];
  if (!month) return '';
  return `${match[3]}-${month}-${match[1].padStart(2, '0')}`;
}

function formatSlotDate(value: string) {
  if (!value || value === '—') return '—';
  const parsed = new Date(value.includes('T') ? value : `${value}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return value;
  return new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }).format(parsed);
}

function ScheduleStatusPill({ status }: { status: ScheduleStatus }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-[10px] font-bold ring-1 ring-inset', statusStyles[status])}>
      <i className={cn('h-1.5 w-1.5 rounded-full', statusDots[status])} />
      {status}
    </span>
  );
}

export function ScheduleManagementPage() {
  const [rows, setRows] = useState<ScheduleRow[]>(initialRows);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<ScheduleFilter>('all');
  const [day, setDay] = useState('ALL');
  const [sort, setSort] = useState<ScheduleSort>('day-asc');
  const [view, setView] = useState<ScheduleView>(getStoredView);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ScheduleRow | null>(null);
  const { showToast } = useToast();
  const query = useDebouncedValue(search.trim());

  useEffect(() => {
    try {
      localStorage.setItem('pwcs-schedules-view', view);
    } catch {
      void 0;
    }
  }, [view]);

  const publishedCount = rows.filter((row) => row.status !== 'Draft').length;
  const draftCount = rows.filter((row) => row.status === 'Draft').length;
  const zoneCount = new Set(rows.map((row) => row.zone)).size;
  const truckCount = new Set(rows.map((row) => row.truck)).size;

  const filterOptions: Array<{ id: ScheduleFilter; label: string; count: number }> = [
    { id: 'all', label: 'All slots', count: rows.length },
    { id: 'published', label: 'Published', count: publishedCount },
    { id: 'Draft', label: 'Draft', count: draftCount },
    { id: 'Scheduled', label: 'Scheduled', count: rows.filter((row) => row.status === 'Scheduled').length },
    { id: 'Confirmed', label: 'Confirmed', count: rows.filter((row) => row.status === 'Confirmed').length }
  ];

  const filteredRows = useMemo(() => {
    const needle = query.toLowerCase();

    return rows.filter((row) => {
      const matchesQuery = !needle || [row.zone, row.truck, row.areas, row.day, formatSlotDate(row.date)].some((value) => value.toLowerCase().includes(needle));
      const matchesStatus = filter === 'all' || (filter === 'published' ? row.status !== 'Draft' : row.status === filter);
      const matchesDay = day === 'ALL' || row.day === day;
      return matchesQuery && matchesStatus && matchesDay;
    });
  }, [day, filter, query, rows]);

  const sortedRows = useMemo(() => {
    return [...filteredRows].sort((a, b) => {
      if (sort === 'date-asc') return a.date.localeCompare(b.date) || timeToMinutes(a.time) - timeToMinutes(b.time);
      if (sort === 'zone-asc') return a.zone.localeCompare(b.zone);
      if (sort === 'time-asc') return timeToMinutes(a.time) - timeToMinutes(b.time);
      if (sort === 'status-asc') return statusRank[a.status] - statusRank[b.status];
      return dayOrder.indexOf(a.day) - dayOrder.indexOf(b.day) || timeToMinutes(a.time) - timeToMinutes(b.time);
    });
  }, [filteredRows, sort]);

  const groupedRows = dayOrder
    .map((groupDay) => ({ day: groupDay, rows: sortedRows.filter((row) => row.day === groupDay) }))
    .filter((group) => group.rows.length > 0);

  const hasFilters = Boolean(query) || filter !== 'all' || day !== 'ALL';

  const clearFilters = () => {
    setSearch('');
    setFilter('all');
    setDay('ALL');
  };

  const advanceStatus = (id: string) => {
    const current = rows.find((row) => row.id === id);
    if (!current || current.status === 'Confirmed') return;

    const next: ScheduleStatus = current.status === 'Draft' ? 'Scheduled' : 'Confirmed';
    setRows((previous) => previous.map((row) => (row.id === id ? { ...row, status: next } : row)));
    showToast(`${current.zone} slot is now ${next.toLowerCase()}.`, 'success');
  };

  const resetWeek = () => {
    setRows(initialRows.map((row) => ({ ...row })));
    clearFilters();
    setEditingId(null);
    setDeleteTarget(null);
    setForm(emptyForm);
    showToast('Weekly schedule reset.', 'info');
  };

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm);
    setFormOpen(true);
  };

  const openEdit = (row: ScheduleRow) => {
    setEditingId(row.id);
    setForm({
      zone: row.zone,
      day: row.day,
      date: row.date,
      time: row.time === '—' ? '' : row.time,
      truck: row.truck,
      areas: row.areas,
      status: row.status
    });
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditingId(null);
    setForm(emptyForm);
  };

  const saveSlot = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const zone = form.zone.trim();
    const truck = form.truck.trim();
    const date = form.date.trim();
    if (!zone || !truck || !date) {
      showToast('Zone, collection date, and truck are required.', 'danger');
      return;
    }

    const values = {
      zone,
      day: form.day,
      date,
      time: form.time.trim() || '—',
      truck,
      status: form.status,
      areas: form.areas.trim() || 'No coverage areas'
    };

    if (editingId) {
      setRows((previous) => previous.map((row) => (row.id === editingId ? { ...row, ...values } : row)));
      showToast(`${zone} slot updated.`, 'success');
    } else {
      setRows((previous) => [...previous, { id: `slot-${Date.now()}`, ...values }]);
      showToast(`${zone} slot added to the weekly schedule.`, 'success');
    }

    closeForm();
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    setRows((previous) => previous.filter((row) => row.id !== deleteTarget.id));
    showToast(`${deleteTarget.zone} slot removed.`, 'danger');
    setDeleteTarget(null);
  };

  return (
    <div className="space-y-5 pb-8">
      <PageTopPanel
        kicker="Planning"
        title="Schedule management"
        description="Plan weekly zone pickups, review drafts, and keep the collection fleet in sync."
        actions={
          <>
            <Link to="/admin/zones" className={secondaryLinkClass}>
              <MapPinned className="h-4 w-4" />
              Zones
            </Link>
            <Link to="/admin/trucks" className={primaryLinkClass}>
              <Truck className="h-4 w-4" />
              Fleet
            </Link>
            <Button variant="secondary" onClick={resetWeek}>
              <RotateCcw className="h-4 w-4" />
              Reset
            </Button>
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" />
              Add slot
            </Button>
          </>
        }
      >
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Card>
            <CardBody padded={false} className="flex items-start gap-3 p-4">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-green-50 text-green-800">
                <CheckCircle2 className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="text-[10px] font-extrabold uppercase tracking-[.12em] text-ink-muted">Published slots</p>
                <p className="mt-1 text-2xl font-black tracking-tight text-ink">{publishedCount}</p>
                <p className="mt-0.5 text-xs text-ink-muted">Visible to residents</p>
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardBody padded={false} className="flex items-start gap-3 p-4">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-700">
                <FileEdit className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="text-[10px] font-extrabold uppercase tracking-[.12em] text-ink-muted">Draft slots</p>
                <p className="mt-1 text-2xl font-black tracking-tight text-ink">{draftCount}</p>
                <p className="mt-0.5 text-xs text-ink-muted">Awaiting review</p>
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardBody padded={false} className="flex items-start gap-3 p-4">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-700">
                <MapPinned className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="text-[10px] font-extrabold uppercase tracking-[.12em] text-ink-muted">Zones covered</p>
                <p className="mt-1 text-2xl font-black tracking-tight text-ink">{zoneCount}</p>
                <p className="mt-0.5 text-xs text-ink-muted">Across the service area</p>
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardBody padded={false} className="flex items-start gap-3 p-4">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-700">
                <Truck className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="text-[10px] font-extrabold uppercase tracking-[.12em] text-ink-muted">Trucks assigned</p>
                <p className="mt-1 text-2xl font-black tracking-tight text-ink">{truckCount}</p>
                <p className="mt-0.5 text-xs text-ink-muted">Fleet allocation</p>
              </div>
            </CardBody>
          </Card>
        </div>
      </PageTopPanel>

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-line p-4 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <div role="group" aria-label="Filter schedule" className="inline-flex flex-wrap gap-1 rounded-xl border border-line bg-canvas p-1">
              {filterOptions.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={filter === option.id}
                  onClick={() => setFilter(option.id)}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition',
                    filter === option.id ? 'bg-surface text-emerald-800 shadow-sm ring-1 ring-line' : 'text-ink-muted hover:text-ink'
                  )}
                >
                  {option.label}
                  <span className={cn('rounded-full px-1.5 py-0.5 text-[9px] font-extrabold', filter === option.id ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500')}>
                    {option.count}
                  </span>
                </button>
              ))}
            </div>
            <span className="hidden items-center gap-1.5 text-[11px] font-semibold text-ink-muted sm:inline-flex">
              <CalendarDays className="h-3.5 w-3.5" />
              Week 48 · 24–30 Nov 2026
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-0 flex-1 sm:w-60">
              <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
              <Input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search zone, truck, area..."
                aria-label="Search schedule"
                className="pl-9 pr-9"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded-md text-ink-muted transition hover:bg-canvas hover:text-ink"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
            <div className="w-[126px]">
              <Select aria-label="Filter by day" value={day} onChange={(event) => setDay(event.target.value)} className="py-2 text-xs">
                <option value="ALL">All days</option>
                {dayOrder.map((item) => <option key={item} value={item}>{item}</option>)}
              </Select>
            </div>
            <div className="w-[136px]">
              <Select aria-label="Sort schedule" value={sort} onChange={(event) => setSort(event.target.value as ScheduleSort)} className="py-2 text-xs">
                <option value="day-asc">Day order</option>
                <option value="date-asc">Collection date</option>
                <option value="zone-asc">Zone A–Z</option>
                <option value="time-asc">Time order</option>
                <option value="status-asc">Status order</option>
              </Select>
            </div>
            <div role="group" aria-label="Schedule view" className="inline-flex rounded-xl border border-line bg-canvas p-1">
              <button
                type="button"
                aria-label="Table view"
                aria-pressed={view === 'table'}
                onClick={() => setView('table')}
                className={cn('grid h-8 w-8 place-items-center rounded-lg transition', view === 'table' ? 'bg-surface text-emerald-800 shadow-sm ring-1 ring-line' : 'text-ink-muted hover:text-ink')}
              >
                <List className="h-4 w-4" />
              </button>
              <button
                type="button"
                aria-label="Board view"
                aria-pressed={view === 'board'}
                onClick={() => setView('board')}
                className={cn('grid h-8 w-8 place-items-center rounded-lg transition', view === 'board' ? 'bg-surface text-emerald-800 shadow-sm ring-1 ring-line' : 'text-ink-muted hover:text-ink')}
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {sortedRows.length === 0 ? (
          <EmptyState
            title="No slots match these filters"
            description="Try a different search term, status, or pickup day."
            action={
              hasFilters ? (
                <Button size="sm" variant="secondary" onClick={clearFilters}>Clear filters</Button>
              ) : (
                <Button size="sm" onClick={openCreate}>Add slot</Button>
              )
            }
          />
        ) : view === 'table' ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[840px] text-left text-xs">
              <thead className="bg-canvas text-[9px] uppercase tracking-[.12em] text-ink-muted">
                <tr>
                  <th className="px-3 py-2 font-bold">Zone</th>
                  <th className="px-3 py-2 font-bold">Schedule</th>
                  <th className="px-3 py-2 font-bold">Truck</th>
                  <th className="px-3 py-2 font-bold">Status</th>
                  <th className="px-3 py-2 font-bold">Coverage</th>
                  <th className="px-3 py-2 text-right font-bold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {sortedRows.map((row) => (
                  <tr key={row.id} className="transition hover:bg-slate-50/60">
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-2">
                        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-emerald-50 text-emerald-700">
                          <MapPinned className="h-3.5 w-3.5" />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-bold text-ink">{row.zone}</p>
                          <p className="mt-0.5 text-[9px] text-ink-muted">Weekly collection</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-2.5">
                      <p className="font-bold text-ink">{row.day}</p>
                      <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[9px] text-ink-muted">
                        <span className="inline-flex items-center gap-1"><CalendarDays className="h-3 w-3" />{formatSlotDate(row.date)}</span>
                        <span className="inline-flex items-center gap-1"><Clock3 className="h-3 w-3" />{row.time}</span>
                      </p>
                    </td>
                    <td className="px-3 py-2.5">
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">{row.truck}</span>
                    </td>
                    <td className="px-3 py-2.5"><ScheduleStatusPill status={row.status} /></td>
                    <td className="max-w-[220px] px-3 py-2.5">
                      <span className="block truncate text-[10px] text-ink-muted" title={row.areas}>{row.areas}</span>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center justify-end gap-0.5">
                        <Button variant="ghost" size="sm" className="px-1.5 py-1" aria-label={`Edit ${row.zone}`} title={`Edit ${row.zone}`} onClick={() => openEdit(row)}>
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="px-1.5 py-1 text-state-red hover:bg-red-50 hover:text-state-red"
                          aria-label={`Delete ${row.zone}`}
                          title={`Delete ${row.zone}`}
                          onClick={() => setDeleteTarget(row)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                        {row.status === 'Confirmed' ? (
                          <span className="ml-1 inline-flex items-center gap-1 text-[9px] font-bold text-emerald-700">
                            <CheckCircle2 className="h-3 w-3" />
                            Live
                          </span>
                        ) : (
                          <Button
                            size="sm"
                            className="ml-1 px-2 py-1 text-[10px]"
                            variant={row.status === 'Draft' ? 'secondary' : 'primary'}
                            aria-label={`${row.status === 'Draft' ? 'Publish' : 'Confirm'} ${row.zone}`}
                            onClick={() => advanceStatus(row.id)}
                          >
                            {row.status === 'Draft' ? 'Publish' : 'Confirm'}
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="grid gap-3 p-4 lg:grid-cols-2 2xl:grid-cols-3">
            {groupedRows.map((group) => (
              <section key={group.day} className="rounded-xl border border-line bg-canvas p-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-extrabold text-ink">{group.day}</h3>
                  <span className="rounded-full bg-surface px-2 py-0.5 text-[9px] font-bold text-ink-muted ring-1 ring-line">{group.rows.length} slots</span>
                </div>
                <div className="mt-3 space-y-2">
                  {group.rows.map((row) => (
                    <article key={row.id} className="rounded-xl border border-line bg-surface p-3 transition hover:border-emerald-200 hover:shadow-sm">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-[10px] font-black text-ink-muted">{row.time}</p>
                          <p className="mt-0.5 inline-flex items-center gap-1 text-[9px] font-semibold text-ink-muted"><CalendarDays className="h-3 w-3" />{formatSlotDate(row.date)}</p>
                          <h4 className="mt-0.5 truncate text-sm font-extrabold text-ink">{row.zone}</h4>
                        </div>
                        <ScheduleStatusPill status={row.status} />
                      </div>
                      <p className="mt-2 line-clamp-2 min-h-8 text-[10px] leading-4 text-ink-muted">{row.areas}</p>
                      <div className="mt-3 flex items-center justify-between gap-2 border-t border-line pt-2.5">
                        <div className="flex min-w-0 items-center gap-1">
                          <span className="truncate rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">{row.truck}</span>
                          <Button variant="ghost" size="sm" className="px-1.5 py-1" aria-label={`Edit ${row.zone}`} title={`Edit ${row.zone}`} onClick={() => openEdit(row)}>
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="px-1.5 py-1 text-state-red hover:bg-red-50 hover:text-state-red"
                            aria-label={`Delete ${row.zone}`}
                            title={`Delete ${row.zone}`}
                            onClick={() => setDeleteTarget(row)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                        {row.status === 'Confirmed' ? (
                          <span className="inline-flex items-center gap-1 text-[9px] font-bold text-emerald-700"><CheckCircle2 className="h-3 w-3" />Live</span>
                        ) : (
                          <Button
                            size="sm"
                            className="px-2 py-1 text-[10px]"
                            variant={row.status === 'Draft' ? 'secondary' : 'primary'}
                            aria-label={`${row.status === 'Draft' ? 'Publish' : 'Confirm'} ${row.zone}`}
                            onClick={() => advanceStatus(row.id)}
                          >
                            {row.status === 'Draft' ? 'Publish' : 'Confirm'}
                          </Button>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}

        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-4 py-3 text-[11px] text-ink-muted">
          <span>Schedule changes are local in this preview.</span>
          <span className="font-semibold text-emerald-700">{zoneCount} zones · {draftCount} drafts</span>
        </footer>
      </Card>

      <Dialog
        open={formOpen}
        title={editingId ? 'Edit collection slot' : 'Add collection slot'}
        description={editingId ? 'Update the slot details below.' : 'Create a weekly pickup slot for the schedule board.'}
        onClose={closeForm}
        footer={
          <>
            <Button variant="secondary" onClick={closeForm}>Cancel</Button>
            <Button type="submit" form="schedule-form">{editingId ? 'Save changes' : 'Add slot'}</Button>
          </>
        }
      >
        <form id="schedule-form" onSubmit={saveSlot} className="grid gap-4 sm:grid-cols-2">
          <Field label="Zone" htmlFor="slot-zone">
            <Input id="slot-zone" required value={form.zone} onChange={(event) => setForm((previous) => ({ ...previous, zone: event.target.value }))} />
          </Field>
          <Field label="Pickup day" htmlFor="slot-day">
            <Select id="slot-day" value={form.day} onChange={(event) => setForm((previous) => ({ ...previous, day: event.target.value }))}>
              {dayOrder.map((item) => <option key={item} value={item}>{item}</option>)}
            </Select>
          </Field>
          <Field label="Collection date" htmlFor="slot-date">
            <Input id="slot-date" type="date" required value={form.date} onChange={(event) => setForm((previous) => ({ ...previous, date: event.target.value }))} />
          </Field>
          <Field label="Time" htmlFor="slot-time">
            <Input id="slot-time" required placeholder="08:00 AM" value={form.time} onChange={(event) => setForm((previous) => ({ ...previous, time: event.target.value }))} />
          </Field>
          <Field label="Truck" htmlFor="slot-truck">
            <Input id="slot-truck" required value={form.truck} onChange={(event) => setForm((previous) => ({ ...previous, truck: event.target.value }))} />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Coverage areas" htmlFor="slot-areas">
              <Textarea id="slot-areas" value={form.areas} onChange={(event) => setForm((previous) => ({ ...previous, areas: event.target.value }))} />
            </Field>
          </div>
          <Field label="Status" htmlFor="slot-status">
            <Select id="slot-status" value={form.status} onChange={(event) => setForm((previous) => ({ ...previous, status: event.target.value as ScheduleStatus }))}>
              <option value="Draft">Draft</option>
              <option value="Scheduled">Scheduled</option>
              <option value="Confirmed">Confirmed</option>
            </Select>
          </Field>
        </form>
      </Dialog>

      <Dialog
        open={deleteTarget !== null}
        title="Delete collection slot"
        description={`Remove the ${deleteTarget?.zone ?? 'selected'} slot from the weekly schedule? This cannot be undone.`}
        onClose={() => setDeleteTarget(null)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setDeleteTarget(null)}>Cancel</Button>
            <Button variant="danger" onClick={handleDelete}>Delete slot</Button>
          </>
        }
      >
        <p className="text-sm leading-6 text-ink-muted">
          The slot will be removed from both the table and board views. You can add it again later if needed.
        </p>
      </Dialog>
    </div>
  );
}
