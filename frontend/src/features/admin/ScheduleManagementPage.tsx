import {
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  FileEdit,
  LayoutGrid,
  List,
  MapPinned,
  Pencil,
  Plus,
  RefreshCw,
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
import { Field, Input, Select } from '../../components/ui/Field';
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/Feedback';
import { useToast } from '../../components/ui/Toast';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { usePickupAdmin } from '../../hooks/usePickups';
import { useAdminSchedules, useScheduleAdmin } from '../../hooks/useSchedules';
import { useTrucks } from '../../hooks/useTrucks';
import { useAdminZones } from '../../hooks/useZones';
import { errorMessage } from '../../lib/api';
import { cn } from '../../lib/cn';
import { formatCount, formatDate } from '../../lib/format';
import type { Schedule, ScheduleStatus, Weekday } from '../../types/api';

type StatusFilter = ScheduleStatus | 'ALL';
type ScheduleSort = 'day-asc' | 'newest' | 'zone-asc' | 'time-asc' | 'status-asc';
type ScheduleView = 'table' | 'board';

const weekdays: Weekday[] = ['MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY', 'SUNDAY'];

const weekdayLabels: Record<Weekday, string> = {
  MONDAY: 'Monday',
  TUESDAY: 'Tuesday',
  WEDNESDAY: 'Wednesday',
  THURSDAY: 'Thursday',
  FRIDAY: 'Friday',
  SATURDAY: 'Saturday',
  SUNDAY: 'Sunday'
};

const statusLabels: Record<ScheduleStatus, string> = {
  DRAFT: 'Draft',
  PUBLISHED: 'Published',
  CANCELLED: 'Cancelled'
};

const statusRank: Record<ScheduleStatus, number> = {
  DRAFT: 0,
  PUBLISHED: 1,
  CANCELLED: 2
};

const statusStyles: Record<ScheduleStatus, string> = {
  PUBLISHED: 'bg-green-50 text-green-800 ring-green-200',
  DRAFT: 'bg-amber-50 text-amber-700 ring-amber-200',
  CANCELLED: 'bg-slate-100 text-slate-600 ring-slate-200'
};

const statusDots: Record<ScheduleStatus, string> = {
  PUBLISHED: 'bg-green-500',
  DRAFT: 'bg-amber-500',
  CANCELLED: 'bg-slate-400'
};

const secondaryLinkClass = 'inline-flex items-center justify-center gap-2 rounded-lg border border-line bg-surface px-3 py-1.5 text-sm font-semibold text-ink transition hover:bg-canvas';
const primaryLinkClass = 'inline-flex items-center justify-center gap-2 rounded-lg border border-brand-900 bg-brand-900 px-3 py-1.5 text-sm font-semibold text-white transition hover:bg-brand-950';

const emptyForm = {
  zoneId: '',
  truckId: '',
  weekday: 'MONDAY' as Weekday,
  startTime: '',
  endTime: ''
};

function getStoredView(): ScheduleView {
  try {
    return localStorage.getItem('pwcs-schedules-view') === 'board' ? 'board' : 'table';
  } catch {
    return 'table';
  }
}

function timeToMinutes(value: string | null) {
  if (!value) return 0;
  const match = value.match(/^(\d{1,2}):(\d{2})/);
  if (!match) return 0;
  return Number(match[1]) * 60 + Number(match[2]);
}

function formatTime12(value: string | null | undefined) {
  if (!value) return '—';
  const minutes = timeToMinutes(value);
  const hour24 = Math.floor(minutes / 60);
  const minute = String(minutes % 60).padStart(2, '0');
  const hour12 = hour24 % 12 || 12;
  return `${String(hour12).padStart(2, '0')}:${minute} ${hour24 >= 12 ? 'PM' : 'AM'}`;
}

function formatCollectionWindow(startTime: string | null | undefined, endTime: string | null | undefined) {
  if (!startTime && !endTime) return '—';
  if (!startTime || !endTime) return formatTime12(startTime ?? endTime);
  return `${formatTime12(startTime)}–${formatTime12(endTime)}`;
}

function dateInputValue(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function nextDateForWeekday(weekday: Weekday) {
  const target = weekdays.indexOf(weekday);
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  const delta = (target - ((date.getDay() + 6) % 7) + 7) % 7;
  date.setDate(date.getDate() + delta);
  return dateInputValue(date);
}

function weekdayFromDateInput(value: string): Weekday | null {
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  if (Number.isNaN(date.getTime())) return null;
  return weekdays[(date.getDay() + 6) % 7];
}

function ScheduleStatusPill({ status }: { status: ScheduleStatus }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-[10px] font-bold ring-1 ring-inset', statusStyles[status])}>
      <i className={cn('h-1.5 w-1.5 rounded-full', statusDots[status])} />
      {statusLabels[status]}
    </span>
  );
}

export function ScheduleManagementPage() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<StatusFilter>('ALL');
  const [weekday, setWeekday] = useState<Weekday | 'ALL'>('ALL');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(8);
  const [sort, setSort] = useState<ScheduleSort>('day-asc');
  const [view, setView] = useState<ScheduleView>(getStoredView);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Schedule | null>(null);
  const [pickupDateOpen, setPickupDateOpen] = useState(false);
  const [pickupDateForm, setPickupDateForm] = useState({ scheduleId: '', scheduledDate: '' });
  const { showToast } = useToast();
  const query = useDebouncedValue(search.trim());

  const schedules = useAdminSchedules({
    q: query || undefined,
    status: status === 'ALL' ? undefined : status,
    weekday: weekday === 'ALL' ? undefined : weekday,
    page,
    limit
  });
  const allSchedules = useAdminSchedules({ limit: 1 });
  const publishedSchedules = useAdminSchedules({ limit: 1, status: 'PUBLISHED' });
  const draftSchedules = useAdminSchedules({ limit: 1, status: 'DRAFT' });
  const cancelledSchedules = useAdminSchedules({ limit: 1, status: 'CANCELLED' });
  const publishedSlotOptions = useAdminSchedules({ limit: 100, status: 'PUBLISHED' });
  const zones = useAdminZones({ limit: 100 });
  const trucks = useTrucks({ limit: 100 });
  const { create, update, publish, cancel } = useScheduleAdmin();
  const { createPickup } = usePickupAdmin();

  useEffect(() => {
    try {
      localStorage.setItem('pwcs-schedules-view', view);
    } catch {
      void 0;
    }
  }, [view]);

  useEffect(() => {
    const totalPages = schedules.data?.meta.totalPages ?? 0;
    if (totalPages > 0 && page > totalPages) setPage(totalPages);
  }, [page, schedules.data?.meta.totalPages]);

  const items = schedules.data?.items;
  const meta = schedules.data?.meta;
  const sortedRows = useMemo(() => {
    return [...(items ?? [])].sort((a, b) => {
      if (sort === 'newest') return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      if (sort === 'zone-asc') return a.zoneName.localeCompare(b.zoneName);
      if (sort === 'time-asc') return timeToMinutes(a.startTime) - timeToMinutes(b.startTime);
      if (sort === 'status-asc') return statusRank[a.status] - statusRank[b.status];
      return weekdays.indexOf(a.weekday) - weekdays.indexOf(b.weekday) || timeToMinutes(a.startTime) - timeToMinutes(b.startTime);
    });
  }, [items, sort]);

  const total = allSchedules.data?.meta.total ?? 0;
  const publishedCount = publishedSchedules.data?.meta.total ?? 0;
  const draftCount = draftSchedules.data?.meta.total ?? 0;
  const cancelledCount = cancelledSchedules.data?.meta.total ?? 0;
  const zoneCount = zones.data?.meta.total ?? zones.data?.items.length ?? 0;
  const truckCount = trucks.data?.meta.total ?? trucks.data?.items.length ?? 0;
  const statsPending = allSchedules.isPending || publishedSchedules.isPending || draftSchedules.isPending || cancelledSchedules.isPending || zones.isPending || trucks.isPending;
  const statsUnavailable = allSchedules.isError || publishedSchedules.isError || draftSchedules.isError || cancelledSchedules.isError || zones.isError || trucks.isError;
  const refetching = schedules.isFetching || allSchedules.isFetching || publishedSchedules.isFetching || draftSchedules.isFetching || cancelledSchedules.isFetching;
  const start = meta && meta.total > 0 ? (meta.page - 1) * meta.limit + 1 : 0;
  const end = meta ? Math.min(meta.page * meta.limit, meta.total) : 0;
  const hasFilters = Boolean(query) || status !== 'ALL' || weekday !== 'ALL';

  const filterOptions: Array<{ id: StatusFilter; label: string; count: number }> = [
    { id: 'ALL', label: 'All slots', count: total },
    { id: 'PUBLISHED', label: 'Published', count: publishedCount },
    { id: 'DRAFT', label: 'Draft', count: draftCount },
    { id: 'CANCELLED', label: 'Cancelled', count: cancelledCount }
  ];

  const groupedRows = weekdays
    .map((groupWeekday) => ({ weekday: groupWeekday, rows: sortedRows.filter((row) => row.weekday === groupWeekday) }))
    .filter((group) => group.rows.length > 0);

  const handleSearch = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  const handleStatusChange = (value: StatusFilter) => {
    setStatus(value);
    setPage(1);
  };

  const handleWeekdayChange = (value: Weekday | 'ALL') => {
    setWeekday(value);
    setPage(1);
  };

  const handleLimit = (value: string) => {
    setLimit(Number(value));
    setPage(1);
  };

  const clearFilters = () => {
    setSearch('');
    setStatus('ALL');
    setWeekday('ALL');
    setPage(1);
  };

  const refresh = () => {
    void schedules.refetch();
    void allSchedules.refetch();
    void publishedSchedules.refetch();
    void draftSchedules.refetch();
    void cancelledSchedules.refetch();
    void zones.refetch();
    void trucks.refetch();
  };

  const openCreate = () => {
    setEditingId(null);
    setForm(emptyForm);
    setFormOpen(true);
  };

  const openEdit = (row: Schedule) => {
    setEditingId(row.id);
    setForm({
      zoneId: row.zoneId,
      truckId: row.truckId,
      weekday: row.weekday,
      startTime: row.startTime ?? '',
      endTime: row.endTime ?? ''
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
    if (!form.zoneId || !form.truckId) {
      showToast('Zone and truck are required.', 'danger');
      return;
    }
    if (!form.startTime || !form.endTime || timeToMinutes(form.endTime) <= timeToMinutes(form.startTime)) {
      showToast('End time must be after start time.', 'danger');
      return;
    }

    const input = {
      zoneId: form.zoneId,
      truckId: form.truckId,
      weekday: form.weekday,
      startTime: form.startTime,
      endTime: form.endTime
    };

    if (editingId) {
      update.mutate(
        { id: editingId, input },
        {
          onSuccess: () => {
            showToast('Schedule slot updated.', 'success');
            closeForm();
          },
          onError: (error) => showToast(errorMessage(error), 'danger')
        }
      );
      return;
    }

    create.mutate(input, {
      onSuccess: () => {
        showToast('Schedule slot created.', 'success');
        closeForm();
      },
      onError: (error) => showToast(errorMessage(error), 'danger')
    });
  };

  const pickupSlotOptions = publishedSlotOptions.data?.items ?? [];

  const openPickupDate = () => {
    const first = pickupSlotOptions[0];
    setPickupDateForm({
      scheduleId: first?.id ?? '',
      scheduledDate: first ? nextDateForWeekday(first.weekday) : ''
    });
    setPickupDateOpen(true);
  };

  const closePickupDate = () => {
    setPickupDateOpen(false);
    setPickupDateForm({ scheduleId: '', scheduledDate: '' });
  };

  const selectPickupSlot = (scheduleId: string) => {
    const slot = pickupSlotOptions.find((row) => row.id === scheduleId);
    setPickupDateForm((previous) => ({
      scheduleId,
      scheduledDate: slot ? nextDateForWeekday(slot.weekday) : previous.scheduledDate
    }));
  };

  const savePickupDate = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const slot = pickupSlotOptions.find((row) => row.id === pickupDateForm.scheduleId);

    if (!slot) {
      showToast('Select a published schedule slot.', 'danger');
      return;
    }

    const weekday = weekdayFromDateInput(pickupDateForm.scheduledDate);
    if (!weekday) {
      showToast('Choose a valid pickup date.', 'danger');
      return;
    }
    if (weekday !== slot.weekday) {
      showToast(`The date must fall on ${weekdayLabels[slot.weekday]}.`, 'danger');
      return;
    }

    createPickup.mutate(
      { scheduleId: slot.id, scheduledDate: pickupDateForm.scheduledDate },
      {
        onSuccess: () => {
          showToast(`Pickup scheduled for ${slot.zoneName} on ${pickupDateForm.scheduledDate}.`, 'success');
          closePickupDate();
        },
        onError: (error) => showToast(errorMessage(error), 'danger')
      }
    );
  };

  const handlePublish = (row: Schedule) => {
    publish.mutate(row.id, {
      onSuccess: () => showToast(`${row.zoneName} slot published.`, 'success'),
      onError: (error) => showToast(errorMessage(error), 'danger')
    });
  };

  const handleCancel = () => {
    if (!cancelTarget) return;
    cancel.mutate(cancelTarget.id, {
      onSuccess: () => {
        showToast(`${cancelTarget.zoneName} slot cancelled.`, 'info');
        setCancelTarget(null);
        if (sortedRows.length === 1 && page > 1) setPage((value) => value - 1);
      },
      onError: (error) => showToast(errorMessage(error), 'danger')
    });
  };

  return (
    <div className="space-y-5 pb-8">
      <PageTopPanel
        kicker="Planning"
        title="Schedule management"
        description="Create weekly zone slots, publish them, and schedule exact pickup dates."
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
            <Button variant="secondary" onClick={refresh} disabled={refetching}>
              <RefreshCw className={cn('h-4 w-4', refetching && 'animate-spin')} />
              Refresh
            </Button>
            <Button variant="secondary" onClick={openPickupDate}>
              <CalendarDays className="h-4 w-4" />
              Add pickup date
            </Button>
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" />
              Add slot
            </Button>
          </>
        }
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-4">
          <Card>
            <CardBody padded={false} className="flex items-start gap-3 p-4">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-green-50 text-green-800">
                <CheckCircle2 className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="text-[10px] font-extrabold uppercase tracking-[.12em] text-ink-muted">Published slots</p>
                <p className="mt-1 text-2xl font-black tracking-tight text-ink">{statsPending || statsUnavailable ? '—' : formatCount(publishedCount)}</p>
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
                <p className="mt-1 text-2xl font-black tracking-tight text-ink">{statsPending || statsUnavailable ? '—' : formatCount(draftCount)}</p>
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
                <p className="mt-1 text-2xl font-black tracking-tight text-ink">{statsPending || statsUnavailable ? '—' : zoneCount}</p>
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
                <p className="mt-1 text-2xl font-black tracking-tight text-ink">{statsPending || statsUnavailable ? '—' : truckCount}</p>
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
                  aria-pressed={status === option.id}
                  onClick={() => handleStatusChange(option.id)}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition',
                    status === option.id ? 'bg-surface text-emerald-800 shadow-sm ring-1 ring-line' : 'text-ink-muted hover:text-ink'
                  )}
                >
                  {option.label}
                  <span className={cn('rounded-full px-1.5 py-0.5 text-[9px] font-extrabold', status === option.id ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500')}>
                    {statsPending || statsUnavailable ? '—' : formatCount(option.count)}
                  </span>
                </button>
              ))}
            </div>
            <span className="hidden items-center gap-1.5 text-[11px] font-semibold text-ink-muted sm:inline-flex">
              <CalendarDays className="h-3.5 w-3.5" />
              Recurring weekly schedule
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-0 flex-1 sm:w-60">
              <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
              <Input
                type="search"
                value={search}
                onChange={(event) => handleSearch(event.target.value)}
                placeholder="Search zone, truck, weekday..."
                aria-label="Search schedule"
                className="pl-9 pr-9"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => handleSearch('')}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 grid h-6 w-6 -translate-y-1/2 place-items-center rounded-md text-ink-muted transition hover:bg-canvas hover:text-ink"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
            <div className="w-[126px]">
              <Select aria-label="Filter by weekday" value={weekday} onChange={(event) => handleWeekdayChange(event.target.value as Weekday | 'ALL')} className="py-2 text-xs">
                <option value="ALL">All days</option>
                {weekdays.map((item) => <option key={item} value={item}>{weekdayLabels[item]}</option>)}
              </Select>
            </div>
            <div className="w-[136px]">
              <Select aria-label="Sort schedule" value={sort} onChange={(event) => setSort(event.target.value as ScheduleSort)} className="py-2 text-xs">
                <option value="day-asc">Weekday order</option>
                <option value="newest">Newest first</option>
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

        {schedules.isPending ? (
          <div className="p-4">
            {view === 'table' ? (
              <div className="space-y-3">
                {Array.from({ length: 5 }).map((_, index) => <Skeleton key={index} className="h-12 w-full" />)}
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-3">
                {Array.from({ length: 6 }).map((_, index) => <Skeleton key={index} className="h-44 w-full" />)}
              </div>
            )}
          </div>
        ) : schedules.isError ? (
          <ErrorState message={errorMessage(schedules.error)} onRetry={() => void schedules.refetch()} />
        ) : sortedRows.length === 0 ? (
          <EmptyState
            title={hasFilters ? 'No slots match these filters' : 'No slots yet'}
            description={hasFilters ? 'Try a different search term, status, or pickup weekday.' : 'Create a recurring pickup slot to start planning collections.'}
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
                  <th className="px-3 py-2 font-bold">Updated</th>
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
                          <p className="truncate font-bold text-ink">{row.zoneName}</p>
                          <p className="mt-0.5 text-[9px] text-ink-muted">Weekly collection</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-2.5">
                      <p className="font-bold text-ink">{weekdayLabels[row.weekday]}</p>
                      <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[9px] text-ink-muted">
                        <span className="inline-flex items-center gap-1"><Clock3 className="h-3 w-3" />{formatCollectionWindow(row.startTime, row.endTime)}</span>
                      </p>
                    </td>
                    <td className="px-3 py-2.5">
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600" title={row.truckName ?? row.truckCode}>{row.truckCode}</span>
                    </td>
                    <td className="px-3 py-2.5"><ScheduleStatusPill status={row.status} /></td>
                    <td className="max-w-[220px] px-3 py-2.5">
                      <span className="block truncate text-[10px] text-ink-muted" title={row.createdAt}>Updated {formatDate(row.updatedAt)}</span>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center justify-end gap-0.5">
                        <Button variant="ghost" size="sm" className="px-1.5 py-1" aria-label={`Edit ${row.zoneName}`} title={row.status === 'CANCELLED' ? 'Cancelled slots cannot be edited' : `Edit ${row.zoneName}`} disabled={row.status === 'CANCELLED'} onClick={() => openEdit(row)}>
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="px-1.5 py-1 text-state-red hover:bg-red-50 hover:text-state-red"
                          aria-label={`Cancel ${row.zoneName}`}
                          title={row.status === 'CANCELLED' ? 'Slot is cancelled' : `Cancel ${row.zoneName}`}
                          disabled={row.status === 'CANCELLED'}
                          onClick={() => setCancelTarget(row)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                        {row.status === 'PUBLISHED' ? (
                          <span className="ml-1 inline-flex items-center gap-1 text-[9px] font-bold text-emerald-700">
                            <CheckCircle2 className="h-3 w-3" />
                            Live
                          </span>
                        ) : row.status === 'DRAFT' ? (
                          <Button
                            size="sm"
                            className="ml-1 px-2 py-1 text-[10px]"
                            variant="secondary"
                            loading={publish.isPending && publish.variables === row.id}
                            aria-label={`Publish ${row.zoneName}`}
                            onClick={() => handlePublish(row)}
                          >
                            Publish
                          </Button>
                        ) : (
                          <span className="ml-1 text-[9px] font-bold text-slate-400">Cancelled</span>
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
              <section key={group.weekday} className="rounded-xl border border-line bg-canvas p-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-extrabold text-ink">{weekdayLabels[group.weekday]}</h3>
                  <span className="rounded-full bg-surface px-2 py-0.5 text-[9px] font-bold text-ink-muted ring-1 ring-line">{group.rows.length} slots</span>
                </div>
                <div className="mt-3 space-y-2">
                  {group.rows.map((row) => (
                    <article key={row.id} className="rounded-xl border border-line bg-surface p-3 transition hover:border-emerald-200 hover:shadow-sm">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-[10px] font-black text-ink-muted">{formatCollectionWindow(row.startTime, row.endTime)}</p>
                          <p className="mt-0.5 inline-flex items-center gap-1 text-[9px] font-semibold text-ink-muted"><CalendarDays className="h-3 w-3" />{weekdayLabels[row.weekday]}</p>
                          <h4 className="mt-0.5 truncate text-sm font-extrabold text-ink">{row.zoneName}</h4>
                        </div>
                        <ScheduleStatusPill status={row.status} />
                      </div>
                      <p className="mt-2 line-clamp-2 min-h-8 text-[10px] leading-4 text-ink-muted">Updated {formatDate(row.updatedAt)}</p>
                      <div className="mt-3 flex items-center justify-between gap-2 border-t border-line pt-2.5">
                        <div className="flex min-w-0 items-center gap-1">
                          <span className="truncate rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600" title={row.truckName ?? row.truckCode}>{row.truckCode}</span>
                          <Button variant="ghost" size="sm" className="px-1.5 py-1" aria-label={`Edit ${row.zoneName}`} title={row.status === 'CANCELLED' ? 'Cancelled slots cannot be edited' : `Edit ${row.zoneName}`} disabled={row.status === 'CANCELLED'} onClick={() => openEdit(row)}>
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="px-1.5 py-1 text-state-red hover:bg-red-50 hover:text-state-red"
                            aria-label={`Cancel ${row.zoneName}`}
                            title={row.status === 'CANCELLED' ? 'Slot is cancelled' : `Cancel ${row.zoneName}`}
                            disabled={row.status === 'CANCELLED'}
                            onClick={() => setCancelTarget(row)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                        {row.status === 'PUBLISHED' ? (
                          <span className="inline-flex items-center gap-1 text-[9px] font-bold text-emerald-700"><CheckCircle2 className="h-3 w-3" />Live</span>
                        ) : row.status === 'DRAFT' ? (
                          <Button
                            size="sm"
                            className="px-2 py-1 text-[10px]"
                            variant="secondary"
                            loading={publish.isPending && publish.variables === row.id}
                            aria-label={`Publish ${row.zoneName}`}
                            onClick={() => handlePublish(row)}
                          >
                            Publish
                          </Button>
                        ) : (
                          <span className="text-[9px] font-bold text-slate-400">Cancelled</span>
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
          <span>Published slots power exact pickup dates on resident dashboards.</span>
          <span className="font-semibold text-emerald-700">{zoneCount} zones · {draftCount} drafts</span>
        </footer>

        {meta && meta.total > 0 && (
          <footer className="flex flex-col gap-3 border-t border-line px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
              <span>Rows per page</span>
              <div className="w-[76px]">
                <Select aria-label="Rows per page" value={String(limit)} onChange={(event) => handleLimit(event.target.value)} className="py-1.5 text-xs">
                  <option value="8">8</option>
                  <option value="16">16</option>
                  <option value="32">32</option>
                </Select>
              </div>
              <span>Showing {start}–{end} of {formatCount(meta.total)}</span>
            </div>
            <div className="flex items-center justify-between gap-2 sm:justify-end">
              <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))}>
                <ChevronLeft className="h-4 w-4" />
                Prev
              </Button>
              <span className="text-xs font-bold text-ink">Page {meta.page} of {meta.totalPages}</span>
              <Button variant="secondary" size="sm" disabled={page >= meta.totalPages} onClick={() => setPage((value) => value + 1)}>
                Next
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </footer>
        )}
      </Card>

      <Dialog
        open={formOpen}
        title={editingId ? 'Edit collection slot' : 'Add collection slot'}
        description={editingId ? 'Update the recurring slot details below.' : 'Create a recurring weekly pickup slot for the schedule board.'}
        onClose={closeForm}
        footer={
          <>
            <Button variant="secondary" onClick={closeForm}>Cancel</Button>
            <Button type="submit" form="schedule-form" loading={create.isPending || update.isPending}>{editingId ? 'Save changes' : 'Add slot'}</Button>
          </>
        }
      >
        <form id="schedule-form" onSubmit={saveSlot} className="grid gap-4 sm:grid-cols-2">
          <Field label="Zone" htmlFor="slot-zone" hint={zones.isError ? 'Unable to load zones.' : undefined}>
            <Select id="slot-zone" required value={form.zoneId} onChange={(event) => setForm((previous) => ({ ...previous, zoneId: event.target.value }))}>
              <option value="" disabled>{zones.isPending ? 'Loading zones...' : 'Select a zone'}</option>
              {(zones.data?.items ?? []).map((zone) => <option key={zone.id} value={zone.id}>{zone.name}</option>)}
            </Select>
          </Field>
          <Field label="Pickup weekday" htmlFor="slot-weekday">
            <Select id="slot-weekday" value={form.weekday} onChange={(event) => setForm((previous) => ({ ...previous, weekday: event.target.value as Weekday }))}>
              {weekdays.map((item) => <option key={item} value={item}>{weekdayLabels[item]}</option>)}
            </Select>
          </Field>
          <Field label="Start time" htmlFor="slot-start-time" hint="HH:mm">
            <Input id="slot-start-time" type="time" required value={form.startTime} onChange={(event) => setForm((previous) => ({ ...previous, startTime: event.target.value }))} />
          </Field>
          <Field label="End time" htmlFor="slot-end-time" hint="Must be after start time">
            <Input id="slot-end-time" type="time" required value={form.endTime} onChange={(event) => setForm((previous) => ({ ...previous, endTime: event.target.value }))} />
          </Field>
          <Field label="Truck" htmlFor="slot-truck" hint={trucks.isError ? 'Unable to load trucks.' : undefined}>
            <Select id="slot-truck" required value={form.truckId} onChange={(event) => setForm((previous) => ({ ...previous, truckId: event.target.value }))}>
              <option value="" disabled>{trucks.isPending ? 'Loading trucks...' : 'Select a truck'}</option>
              {(trucks.data?.items ?? []).map((truck) => <option key={truck.id} value={truck.id}>{truck.fleetCode}{truck.displayName ? ` · ${truck.displayName}` : ''}</option>)}
            </Select>
          </Field>
        </form>
      </Dialog>

      <Dialog
        open={pickupDateOpen}
        title="Schedule an exact pickup date"
        description="Published slots generate the pickup dates residents see on their dashboard."
        onClose={closePickupDate}
        footer={
          <>
            <Button variant="secondary" onClick={closePickupDate}>Cancel</Button>
            <Button type="submit" form="pickup-date-form" loading={createPickup.isPending} disabled={pickupSlotOptions.length === 0}>Schedule pickup</Button>
          </>
        }
      >
        {pickupSlotOptions.length === 0 ? (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-900">
            Publish a weekly slot first. Only published zone slots can generate exact pickup dates.
          </div>
        ) : (
          <form id="pickup-date-form" onSubmit={savePickupDate} className="grid gap-4">
            <Field label="Published zone slot" htmlFor="pickup-slot">
              <Select id="pickup-slot" required value={pickupDateForm.scheduleId} onChange={(event) => selectPickupSlot(event.target.value)}>
                <option value="" disabled>Select a published slot</option>
                {pickupSlotOptions.map((row) => (
                  <option key={row.id} value={row.id}>
                    {row.zoneName} · {weekdayLabels[row.weekday]} · {formatCollectionWindow(row.startTime, row.endTime)} · {row.truckCode}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Pickup date" htmlFor="pickup-scheduled-date" hint="The date must match the slot weekday.">
              <Input id="pickup-scheduled-date" type="date" required min={dateInputValue(new Date())} value={pickupDateForm.scheduledDate} onChange={(event) => setPickupDateForm((previous) => ({ ...previous, scheduledDate: event.target.value }))} />
            </Field>
            {pickupDateForm.scheduleId && (
              <div className="rounded-xl bg-canvas px-4 py-3 text-xs text-ink-muted">
                <p className="font-bold text-ink">Residents will see this exact date and time.</p>
                <p className="mt-1">
                  {pickupSlotOptions.find((row) => row.id === pickupDateForm.scheduleId)?.zoneName} ·{' '}
                  {formatCollectionWindow(
                    pickupSlotOptions.find((row) => row.id === pickupDateForm.scheduleId)?.startTime,
                    pickupSlotOptions.find((row) => row.id === pickupDateForm.scheduleId)?.endTime
                  )}
                </p>
              </div>
            )}
          </form>
        )}
      </Dialog>

      <Dialog
        open={cancelTarget !== null}
        title="Cancel collection slot"
        description={`Cancel the ${cancelTarget ? weekdayLabels[cancelTarget.weekday].toLowerCase() : ''} pickup for ${cancelTarget?.zoneName ?? 'the selected zone'}? This cannot be undone.`}
        onClose={() => setCancelTarget(null)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setCancelTarget(null)}>Keep slot</Button>
            <Button variant="danger" loading={cancel.isPending} onClick={handleCancel}>Cancel slot</Button>
          </>
        }
      >
        <p className="text-sm leading-6 text-ink-muted">
          The slot will be removed from both the table and board views. You can create it again later if needed.
        </p>
      </Dialog>
    </div>
  );
}
