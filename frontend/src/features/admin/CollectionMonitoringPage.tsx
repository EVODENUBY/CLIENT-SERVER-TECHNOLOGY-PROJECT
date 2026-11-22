import {
  Activity,
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Clock3,
  LayoutGrid,
  List,
  MapPinned,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Truck,
  X
} from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { PageTopPanel } from '../../components/layout/PageTopPanel';
import { Button } from '../../components/ui/Button';
import { Card, CardBody, CardHeader } from '../../components/ui/Card';
import { Dialog } from '../../components/ui/Dialog';
import { Field, Input, Select, Textarea } from '../../components/ui/Field';
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/Feedback';
import { useToast } from '../../components/ui/Toast';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { usePickupAdmin, usePickups } from '../../hooks/usePickups';
import { errorMessage } from '../../lib/api';
import { cn } from '../../lib/cn';
import type { Pickup, PickupStatus } from '../../types/api';

type CollectionStatus = PickupStatus;
type StatusFilter = CollectionStatus | 'all';
type CollectionSort = 'time-asc' | 'time-desc' | 'zone-asc' | 'status-asc' | 'updated-desc';
type CollectionView = 'table' | 'board';

const statusLabels: Record<CollectionStatus, string> = {
  PENDING: 'Pending',
  COMPLETED: 'Completed',
  MISSED: 'Missed',
  CANCELLED: 'Cancelled'
};

const statusOrder: CollectionStatus[] = ['PENDING', 'COMPLETED', 'MISSED', 'CANCELLED'];

const statusRank: Record<CollectionStatus, number> = {
  PENDING: 0,
  COMPLETED: 1,
  MISSED: 2,
  CANCELLED: 3
};

const statusPillStyles: Record<CollectionStatus, string> = {
  PENDING: 'bg-amber-50 text-amber-700 ring-amber-200',
  COMPLETED: 'bg-green-50 text-green-800 ring-green-200',
  MISSED: 'bg-red-50 text-red-700 ring-red-200',
  CANCELLED: 'bg-slate-100 text-slate-600 ring-slate-200'
};

const statusDotStyles: Record<CollectionStatus, string> = {
  PENDING: 'bg-amber-500',
  COMPLETED: 'bg-green-500',
  MISSED: 'bg-red-500',
  CANCELLED: 'bg-slate-400'
};

const emptyEditForm = {
  status: 'PENDING' as CollectionStatus,
  reason: ''
};

function timeToMinutes(value: string | null | undefined) {
  if (!value) return Number.MAX_SAFE_INTEGER;
  const match = value.match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
  if (!match) return Number.MAX_SAFE_INTEGER;

  const meridiem = match[3]?.toUpperCase();
  let hour = Number(match[1]);
  if (meridiem === 'AM') hour = hour % 12;
  if (meridiem === 'PM') hour = (hour % 12) + 12;
  return hour * 60 + Number(match[2]);
}

function formatTime(value: string | null | undefined) {
  if (!value) return '—';
  const match = value.match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return value;

  const hour = Number(match[1]);
  return `${String(hour % 12 || 12).padStart(2, '0')}:${match[2]} ${hour >= 12 ? 'PM' : 'AM'}`;
}

function formatWindow(startTime: string | null | undefined, endTime: string | null | undefined) {
  if (!startTime && !endTime) return '—';
  if (!startTime || !endTime) return formatTime(startTime ?? endTime);
  return `${formatTime(startTime)}–${formatTime(endTime)}`;
}

function formatUpdate(value: string | null) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: true }).format(date);
}

function getStoredView(): CollectionView {
  try {
    return localStorage.getItem('pwcs-collections-view') === 'board' ? 'board' : 'table';
  } catch {
    return 'table';
  }
}

function CollectionStatusPill({ status }: { status: CollectionStatus }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-[10px] font-bold ring-1 ring-inset', statusPillStyles[status])}>
      <i className={cn('h-1.5 w-1.5 rounded-full', statusDotStyles[status])} />
      {statusLabels[status]}
    </span>
  );
}

export function CollectionMonitoringPage() {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<StatusFilter>('all');
  const [sort, setSort] = useState<CollectionSort>('time-asc');
  const [view, setView] = useState<CollectionView>(getStoredView);
  const [editTarget, setEditTarget] = useState<Pickup | null>(null);
  const [editForm, setEditForm] = useState(emptyEditForm);
  const { showToast } = useToast();
  const query = useDebouncedValue(search.trim());
  const today = new Date().toISOString().slice(0, 10);

  const pickups = usePickups({
    q: query || undefined,
    status: filter === 'all' ? undefined : filter,
    from: today,
    to: today,
    limit: 100
  });
  const allPickups = usePickups({ q: query || undefined, from: today, to: today, limit: 1 });
  const pendingPickups = usePickups({ q: query || undefined, status: 'PENDING', from: today, to: today, limit: 1 });
  const completedPickups = usePickups({ q: query || undefined, status: 'COMPLETED', from: today, to: today, limit: 1 });
  const missedPickups = usePickups({ q: query || undefined, status: 'MISSED', from: today, to: today, limit: 3 });
  const cancelledPickups = usePickups({ q: query || undefined, status: 'CANCELLED', from: today, to: today, limit: 1 });
  const { updateStatus, generate } = usePickupAdmin();

  useEffect(() => {
    try {
      localStorage.setItem('pwcs-collections-view', view);
    } catch {
      void 0;
    }
  }, [view]);

  const rows = pickups.data?.items ?? [];
  const exceptions = missedPickups.data?.items ?? [];
  const counts = {
    all: allPickups.data?.meta.total ?? 0,
    PENDING: pendingPickups.data?.meta.total ?? 0,
    COMPLETED: completedPickups.data?.meta.total ?? 0,
    MISSED: missedPickups.data?.meta.total ?? 0,
    CANCELLED: cancelledPickups.data?.meta.total ?? 0
  };
  const statsPending = allPickups.isPending || pendingPickups.isPending || completedPickups.isPending || missedPickups.isPending || cancelledPickups.isPending;
  const statsError = allPickups.isError || pendingPickups.isError || completedPickups.isError || missedPickups.isError || cancelledPickups.isError;
  const showStats = !statsPending && !statsError;
  const progress = counts.all ? Math.round((counts.COMPLETED / counts.all) * 100) : 0;
  const refetching = pickups.isFetching || allPickups.isFetching || pendingPickups.isFetching || completedPickups.isFetching || missedPickups.isFetching || cancelledPickups.isFetching;

  const sortedRows = useMemo(() => {
    return [...rows].sort((a, b) => {
      if (sort === 'time-desc') return timeToMinutes(b.startTime) - timeToMinutes(a.startTime);
      if (sort === 'zone-asc') return a.zoneName.localeCompare(b.zoneName);
      if (sort === 'status-asc') return statusRank[a.status] - statusRank[b.status];
      if (sort === 'updated-desc') return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      return timeToMinutes(a.startTime) - timeToMinutes(b.startTime);
    });
  }, [rows, sort]);

  const groupedRows = statusOrder
    .map((status) => ({ status, rows: sortedRows.filter((row) => row.status === status) }))
    .filter((group) => group.rows.length > 0);

  const hasFilters = Boolean(query) || filter !== 'all';

  const clearFilters = () => {
    setSearch('');
    setFilter('all');
  };

  const updatePickupStatus = (pickup: Pickup, status: CollectionStatus) => {
    updateStatus.mutate(
      { id: pickup.id, status },
      {
        onSuccess: () => showToast(`${pickup.zoneName} marked ${statusLabels[status].toLowerCase()}.`, 'success'),
        onError: (error) => showToast(errorMessage(error), 'danger')
      }
    );
  };

  const refresh = () => {
    void pickups.refetch();
    void allPickups.refetch();
    void pendingPickups.refetch();
    void completedPickups.refetch();
    void missedPickups.refetch();
    void cancelledPickups.refetch();
  };

  const handleGenerate = () => {
    generate.mutate(undefined, {
      onSuccess: (result) => showToast(`${result.data.generated} pickup${result.data.generated === 1 ? '' : 's'} generated.`, 'success'),
      onError: (error) => showToast(errorMessage(error), 'danger')
    });
  };

  const openEdit = (pickup: Pickup) => {
    setEditTarget(pickup);
    setEditForm({ status: pickup.status, reason: pickup.statusReason ?? '' });
  };

  const closeEdit = () => {
    setEditTarget(null);
    setEditForm(emptyEditForm);
  };

  const saveEdit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editTarget) return;

    const reason = editForm.reason.trim();
    updateStatus.mutate(
      { id: editTarget.id, status: editForm.status, reason: reason || null },
      {
        onSuccess: () => {
          showToast(`${editTarget.zoneName} update saved.`, 'success');
          closeEdit();
        },
        onError: (error) => showToast(errorMessage(error), 'danger')
      }
    );
  };

  const secondaryLinkClass = 'inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface px-3 py-2 text-xs font-bold text-ink-muted transition hover:border-emerald-200 hover:text-emerald-800';
  const primaryLinkClass = 'inline-flex items-center gap-1.5 rounded-xl bg-emerald-700 px-3 py-2 text-xs font-bold text-white transition hover:bg-emerald-800';

  return (
    <div className="space-y-5 pb-8">
      <PageTopPanel
        kicker="Live operations"
        title="Collection monitoring"
        description="Track today's pickups, exceptions, and route completion in real time."
        actions={
          <>
            <Button size="sm" variant="secondary" onClick={refresh} disabled={refetching}>
              <RefreshCw size={14} className={cn(refetching && 'animate-spin')} />
              Refresh
            </Button>
            <Button size="sm" onClick={handleGenerate} loading={generate.isPending}>
              <Plus size={14} />
              Generate pickups
            </Button>
            <Link to="/admin/schedules" className={secondaryLinkClass}><Clock3 size={14} /> Schedules</Link>
            <Link to="/admin/trucks" className={primaryLinkClass}><Truck size={14} /> Fleet</Link>
          </>
        }
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-4">
          <Card>
            <CardBody padded={false} className="flex items-start gap-3 p-4">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-green-50 text-green-800 ring-1 ring-green-200"><CheckCircle2 className="h-5 w-5" /></span>
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[.12em] text-ink-muted">Completed</p>
                <p className="mt-1 text-2xl font-extrabold text-ink">{showStats ? counts.COMPLETED : '—'}</p>
                <p className="mt-0.5 text-[10px] text-ink-muted">Routes cleared today</p>
              </div>
            </CardBody>
          </Card>
          <Card>
            <CardBody padded={false} className="flex items-start gap-3 p-4">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-600 ring-1 ring-slate-200"><X className="h-5 w-5" /></span>
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[.12em] text-ink-muted">Cancelled</p>
                <p className="mt-1 text-2xl font-extrabold text-ink">{showStats ? counts.CANCELLED : '—'}</p>
                <p className="mt-0.5 text-[10px] text-ink-muted">Routes called off</p>
              </div>
            </CardBody>
          </Card>
          <Card>
            <CardBody padded={false} className="flex items-start gap-3 p-4">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-700 ring-1 ring-amber-200"><Clock3 className="h-5 w-5" /></span>
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[.12em] text-ink-muted">Pending</p>
                <p className="mt-1 text-2xl font-extrabold text-ink">{showStats ? counts.PENDING : '—'}</p>
                <p className="mt-0.5 text-[10px] text-ink-muted">Awaiting dispatch</p>
              </div>
            </CardBody>
          </Card>
          <Card>
            <CardBody padded={false} className="flex items-start gap-3 p-4">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-red-50 text-red-700 ring-1 ring-red-200"><AlertCircle className="h-5 w-5" /></span>
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[.12em] text-ink-muted">Missed</p>
                <p className="mt-1 text-2xl font-extrabold text-ink">{showStats ? counts.MISSED : '—'}</p>
                <p className="mt-0.5 text-[10px] text-ink-muted">Needs attention</p>
              </div>
            </CardBody>
          </Card>
        </div>
      </PageTopPanel>

      <div className="grid gap-5 xl:grid-cols-[1.5fr_.72fr]">
        <Card className="overflow-hidden">
          <CardHeader
            title="Today's pickups"
            description="Route status and latest field updates"
            action={<span className="inline-flex items-center gap-2 rounded-full bg-green-50 px-3 py-1.5 text-[10px] font-bold text-green-800 ring-1 ring-green-200"><Activity size={13} /> Live board</span>}
          />

          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
            <div className="flex flex-wrap gap-1.5">
              {(['all', ...statusOrder] as StatusFilter[]).map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setFilter(item)}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[10px] font-bold transition',
                    filter === item ? 'bg-emerald-700 text-white' : 'bg-canvas text-ink-muted ring-1 ring-line hover:text-ink'
                  )}
                >
                  {item === 'all' ? 'All routes' : statusLabels[item]}
                  <span className={cn('rounded px-1.5 py-0.5 text-[9px]', filter === item ? 'bg-white/20' : 'bg-surface')}>{showStats ? counts[item] : '—'}</span>
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
                <Input
                  aria-label="Search collections"
                  className="w-[190px] py-2 pl-8 pr-8 text-xs"
                  placeholder="Search routes..."
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
                {search && (
                  <button type="button" aria-label="Clear search" className="absolute right-2 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink" onClick={() => setSearch('')}>
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
              <Select aria-label="Sort collections" className="w-[132px] py-2 text-xs" value={sort} onChange={(event) => setSort(event.target.value as CollectionSort)}>
                <option value="time-asc">Time order</option>
                <option value="time-desc">Latest window</option>
                <option value="zone-asc">Zone A–Z</option>
                <option value="status-asc">Status order</option>
                <option value="updated-desc">Recent update</option>
              </Select>
              <div role="group" aria-label="Collection view" className="inline-flex rounded-xl border border-line bg-canvas p-1">
                <button type="button" aria-label="Table view" aria-pressed={view === 'table'} className={cn('grid h-7 w-7 place-items-center rounded-lg transition', view === 'table' ? 'bg-surface text-emerald-700 shadow-sm' : 'text-ink-muted hover:text-ink')} onClick={() => setView('table')}>
                  <List className="h-3.5 w-3.5" />
                </button>
                <button type="button" aria-label="Board view" aria-pressed={view === 'board'} className={cn('grid h-7 w-7 place-items-center rounded-lg transition', view === 'board' ? 'bg-surface text-emerald-700 shadow-sm' : 'text-ink-muted hover:text-ink')} onClick={() => setView('board')}>
                  <LayoutGrid className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>

          <CardBody className="p-0">
            {pickups.isPending ? (
              <div className="p-4">
                {view === 'table' ? (
                  <div className="space-y-3">
                    {Array.from({ length: 5 }).map((_, index) => <Skeleton key={index} className="h-12 w-full" />)}
                  </div>
                ) : (
                  <div className="grid gap-3 lg:grid-cols-2">
                    {Array.from({ length: 4 }).map((_, index) => <Skeleton key={index} className="h-32 w-full" />)}
                  </div>
                )}
              </div>
            ) : pickups.isError ? (
              <ErrorState message={errorMessage(pickups.error)} onRetry={() => void pickups.refetch()} />
            ) : sortedRows.length === 0 ? (
              <EmptyState
                title="No routes match"
                description="Try a different status, search term, or clear the filters."
                action={hasFilters ? <Button size="sm" onClick={clearFilters}>Clear filters</Button> : undefined}
              />
            ) : view === 'table' ? (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[840px] text-left text-xs">
                  <thead className="bg-canvas text-[9px] uppercase tracking-[.12em] text-ink-muted">
                    <tr>
                      <th className="px-3 py-2 font-bold">Zone</th>
                      <th className="px-3 py-2 font-bold">Route</th>
                      <th className="px-3 py-2 font-bold">Window</th>
                      <th className="px-3 py-2 font-bold">Status</th>
                      <th className="px-3 py-2 font-bold">Last update</th>
                      <th className="px-3 py-2 text-right font-bold">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {sortedRows.map((row) => (
                      <tr key={row.id} className="transition hover:bg-slate-50/60">
                        <td className="px-3 py-2.5">
                          <div className="flex items-center gap-2">
                            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-emerald-50 text-emerald-700"><MapPinned className="h-3.5 w-3.5" /></span>
                            <div className="min-w-0">
                              <p className="truncate font-bold text-ink">{row.zoneName}</p>
                              <p className="mt-0.5 max-w-[180px] truncate text-[9px] text-ink-muted" title={row.statusReason ?? ''}>{row.statusReason ?? 'No status reason recorded.'}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-2.5">
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">{row.truckCode}</span>
                          <p className="mt-0.5 text-[9px] text-ink-muted">{row.truckName ?? 'Fleet vehicle'}</p>
                        </td>
                        <td className="px-3 py-2.5 font-semibold text-ink">{formatWindow(row.startTime, row.endTime)}</td>
                        <td className="px-3 py-2.5"><CollectionStatusPill status={row.status} /></td>
                        <td className="px-3 py-2.5 text-[10px] text-ink-muted">{formatUpdate(row.updatedAt)}</td>
                        <td className="px-3 py-2.5">
                          <div className="flex items-center justify-end gap-0.5">
                            <Button variant="ghost" size="sm" className="px-1.5 py-1" aria-label={`Update ${row.zoneName}`} title={`Update ${row.zoneName}`} onClick={() => openEdit(row)}>
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            {row.status === 'PENDING' ? (
                              <>
                                <Button variant="ghost" size="sm" className="px-1.5 py-1 text-emerald-700 hover:bg-green-50 hover:text-emerald-800" aria-label={`Complete ${row.zoneName}`} title="Complete" disabled={updateStatus.isPending} onClick={() => updatePickupStatus(row, 'COMPLETED')}>
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                </Button>
                                <Button variant="ghost" size="sm" className="px-1.5 py-1 text-red-600 hover:bg-red-50 hover:text-red-700" aria-label={`Mark ${row.zoneName} missed`} title="Mark missed" disabled={updateStatus.isPending} onClick={() => updatePickupStatus(row, 'MISSED')}>
                                  <AlertCircle className="h-3.5 w-3.5" />
                                </Button>
                                <Button variant="ghost" size="sm" className="px-1.5 py-1 text-slate-500 hover:bg-slate-100 hover:text-slate-700" aria-label={`Cancel ${row.zoneName}`} title="Cancel" disabled={updateStatus.isPending} onClick={() => updatePickupStatus(row, 'CANCELLED')}>
                                  <X className="h-3.5 w-3.5" />
                                </Button>
                              </>
                            ) : (
                              <Button variant="ghost" size="sm" className="px-1.5 py-1 text-emerald-700 hover:bg-green-50 hover:text-emerald-800" aria-label={`Reopen ${row.zoneName}`} title="Reopen" disabled={updateStatus.isPending} onClick={() => updatePickupStatus(row, 'PENDING')}>
                                <RotateCcw className="h-3.5 w-3.5" />
                              </Button>
                            )}
                            {row.status === 'COMPLETED' && <span className="ml-1 text-[9px] font-bold text-emerald-700">Done</span>}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="grid gap-3 p-4 lg:grid-cols-2">
                {groupedRows.map((group) => (
                  <section key={group.status} className="rounded-xl border border-line bg-canvas p-3">
                    <div className="flex items-center justify-between gap-2">
                      <CollectionStatusPill status={group.status} />
                      <span className="rounded-full bg-surface px-2 py-0.5 text-[9px] font-bold text-ink-muted ring-1 ring-line">{group.rows.length} routes</span>
                    </div>
                    <div className="mt-3 space-y-2">
                      {group.rows.map((row) => (
                        <article key={row.id} className="rounded-xl border border-line bg-surface p-3 transition hover:border-emerald-200 hover:shadow-sm">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-[10px] font-black text-ink-muted">{formatWindow(row.startTime, row.endTime)}</p>
                              <h4 className="mt-0.5 truncate text-sm font-extrabold text-ink">{row.zoneName}</h4>
                            </div>
                            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">{row.truckCode}</span>
                          </div>
                          <p className="mt-2 line-clamp-2 min-h-8 text-[10px] leading-4 text-ink-muted">{row.statusReason ?? 'No status reason recorded.'}</p>
                          <div className="mt-3 flex items-center justify-between gap-2 border-t border-line pt-2.5">
                            <span className="truncate text-[9px] font-semibold text-ink-muted">{row.truckCode} · {row.truckName ?? 'Fleet vehicle'} · {formatUpdate(row.updatedAt)}</span>
                            <div className="flex items-center gap-0.5">
                              <Button variant="ghost" size="sm" className="px-1.5 py-1" aria-label={`Update ${row.zoneName}`} title={`Update ${row.zoneName}`} onClick={() => openEdit(row)}>
                                <Pencil className="h-3.5 w-3.5" />
                              </Button>
                              {row.status === 'PENDING' ? (
                                <>
                                  <Button variant="ghost" size="sm" className="px-1.5 py-1 text-emerald-700 hover:bg-green-50 hover:text-emerald-800" aria-label={`Complete ${row.zoneName}`} title="Complete" disabled={updateStatus.isPending} onClick={() => updatePickupStatus(row, 'COMPLETED')}>
                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                  </Button>
                                  <Button variant="ghost" size="sm" className="px-1.5 py-1 text-red-600 hover:bg-red-50 hover:text-red-700" aria-label={`Mark ${row.zoneName} missed`} title="Mark missed" disabled={updateStatus.isPending} onClick={() => updatePickupStatus(row, 'MISSED')}>
                                    <AlertCircle className="h-3.5 w-3.5" />
                                  </Button>
                                  <Button variant="ghost" size="sm" className="px-1.5 py-1 text-slate-500 hover:bg-slate-100 hover:text-slate-700" aria-label={`Cancel ${row.zoneName}`} title="Cancel" disabled={updateStatus.isPending} onClick={() => updatePickupStatus(row, 'CANCELLED')}>
                                    <X className="h-3.5 w-3.5" />
                                  </Button>
                                </>
                              ) : (
                                <Button variant="ghost" size="sm" className="px-1.5 py-1 text-emerald-700 hover:bg-green-50 hover:text-emerald-800" aria-label={`Reopen ${row.zoneName}`} title="Reopen" disabled={updateStatus.isPending} onClick={() => updatePickupStatus(row, 'PENDING')}>
                                  <RotateCcw className="h-3.5 w-3.5" />
                                </Button>
                              )}
                            </div>
                          </div>
                        </article>
                      ))}
                    </div>
                  </section>
                ))}
              </div>
            )}
          </CardBody>
        </Card>

        <div className="space-y-5">
          <Card>
            <CardHeader title="Route progress" description="Completed pickups across today's board" />
            <CardBody>
              <div className="flex items-end justify-between">
                <p className="text-4xl font-extrabold tracking-tight text-ink">{showStats ? `${progress}%` : '—'}</p>
                <span className="rounded-full bg-green-50 px-3 py-1.5 text-[10px] font-bold text-green-800 ring-1 ring-green-200">{showStats ? `${counts.COMPLETED} of ${counts.all}` : 'Loading pickups'}</span>
              </div>
              <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-canvas">
                <div className="h-full rounded-full bg-gradient-to-r from-emerald-600 to-teal-500" style={{ width: `${showStats ? progress : 0}%` }} />
              </div>
              <div className="mt-5 grid gap-3">
                {statusOrder.map((status) => (
                  <div key={status} className="flex items-center justify-between text-xs">
                    <span className="text-ink-muted">{statusLabels[status]}</span>
                    <b className="text-ink">{showStats ? counts[status] : '—'}</b>
                  </div>
                ))}
              </div>
            </CardBody>
          </Card>

          <Card className="bg-[#0b3d26] text-white">
            <CardBody>
              <div className="flex items-center gap-2 text-emerald-200"><AlertCircle size={16} /><span className="text-xs font-bold">Exception watch</span></div>
              {exceptions.length === 0 ? (
                <>
                  <p className="mt-3 text-sm font-semibold">No missed pickups</p>
                  <p className="mt-1 text-xs leading-5 text-emerald-50/65">All active routes are on track. New exceptions will appear here automatically.</p>
                </>
              ) : (
                <>
                  <p className="mt-3 text-sm font-semibold">{exceptions[0].zoneName} needs attention</p>
                  <p className="mt-1 text-xs leading-5 text-emerald-50/65">{exceptions[0].statusReason ?? 'No reason recorded.'} Reported at {formatUpdate(exceptions[0].completedAt ?? exceptions[0].updatedAt)} by {exceptions[0].recordedBy ?? 'field team'}.</p>
                  <Button size="sm" variant="secondary" className="mt-4" disabled={updateStatus.isPending} onClick={() => updatePickupStatus(exceptions[0], 'PENDING')}>Reopen route</Button>
                </>
              )}
              <Link to="/admin/trucks" className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-emerald-200">Open fleet <ArrowRight size={13} /></Link>
            </CardBody>
          </Card>
        </div>
      </div>

      <Dialog
        open={editTarget !== null}
        title="Update collection route"
        description={editTarget ? `Record a field update for ${editTarget.zoneName}.` : undefined}
        onClose={closeEdit}
        footer={
          <>
            <Button variant="secondary" onClick={closeEdit}>Cancel</Button>
            <Button type="submit" form="collection-update-form" loading={updateStatus.isPending}>Save update</Button>
          </>
        }
      >
        <form id="collection-update-form" onSubmit={saveEdit} className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Field label="Truck" htmlFor="collection-truck">
              <Input id="collection-truck" readOnly value={editTarget ? `${editTarget.truckCode}${editTarget.truckName ? ` · ${editTarget.truckName}` : ''}${editTarget.truckRegistrationNumber ? ` · ${editTarget.truckRegistrationNumber}` : ''}` : ''} />
            </Field>
          </div>
          <Field label="Status" htmlFor="collection-status">
            <Select id="collection-status" value={editForm.status} onChange={(event) => setEditForm((previous) => ({ ...previous, status: event.target.value as CollectionStatus }))}>
              {statusOrder.map((status) => <option key={status} value={status}>{statusLabels[status]}</option>)}
            </Select>
          </Field>
          <div className="sm:col-span-2">
            <Field label="Reason" htmlFor="collection-reason">
              <Textarea id="collection-reason" value={editForm.reason} onChange={(event) => setEditForm((previous) => ({ ...previous, reason: event.target.value }))} />
            </Field>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
