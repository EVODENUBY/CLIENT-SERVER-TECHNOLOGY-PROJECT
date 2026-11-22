import {
  Activity,
  AlertCircle,
  ArrowUpDown,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  List,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Truck,
  Wrench,
  X
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { PageTopPanel } from '../../components/layout/PageTopPanel';
import { Button } from '../../components/ui/Button';
import { Card, CardBody } from '../../components/ui/Card';
import { Dialog } from '../../components/ui/Dialog';
import { Input, Select } from '../../components/ui/Field';
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/Feedback';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { useTruckAdmin, useTrucks } from '../../hooks/useTrucks';
import { errorMessage } from '../../lib/api';
import { cn } from '../../lib/cn';
import { formatCount, formatDate } from '../../lib/format';
import type { Truck as TruckRecord, TruckStatus } from '../../types/api';
import { TruckFormDialog } from './TruckFormDialog';

type StatusFilter = TruckStatus | 'ALL';
type TruckSort = 'fleet-asc' | 'fleet-desc' | 'newest' | 'oldest' | 'capacity-high' | 'capacity-low';
type TruckView = 'table' | 'grid';

const statusLabels: Record<TruckStatus, string> = {
  AVAILABLE: 'Available',
  MAINTENANCE: 'Maintenance',
  INACTIVE: 'Inactive'
};

const sortLabels: Record<TruckSort, string> = {
  'fleet-asc': 'fleet code A–Z',
  'fleet-desc': 'fleet code Z–A',
  newest: 'newest first',
  oldest: 'oldest first',
  'capacity-high': 'capacity high to low',
  'capacity-low': 'capacity low to high'
};

const statusBadgeTones: Record<TruckStatus, string> = {
  AVAILABLE: 'bg-green-50 text-green-800 ring-green-200',
  MAINTENANCE: 'bg-amber-50 text-amber-700 ring-amber-200',
  INACTIVE: 'bg-slate-100 text-slate-600 ring-slate-200'
};

const statusDotTones: Record<TruckStatus, string> = {
  AVAILABLE: 'bg-green-500',
  MAINTENANCE: 'bg-amber-500',
  INACTIVE: 'bg-slate-400'
};

const statusIconTones: Record<TruckStatus, string> = {
  AVAILABLE: 'bg-emerald-50 text-emerald-700 ring-green-200',
  MAINTENANCE: 'bg-amber-50 text-amber-700 ring-amber-200',
  INACTIVE: 'bg-slate-100 text-slate-500 ring-slate-200'
};

const statusAccentTones: Record<TruckStatus, string> = {
  AVAILABLE: 'bg-emerald-500',
  MAINTENANCE: 'bg-amber-500',
  INACTIVE: 'bg-slate-300'
};

function getStoredView(): TruckView {
  try {
    return localStorage.getItem('pwcs-trucks-view') === 'grid' ? 'grid' : 'table';
  } catch {
    return 'table';
  }
}

function TruckStatusPill({ status }: { status: TruckStatus }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-[10px] font-bold ring-1 ring-inset', statusBadgeTones[status])}>
      <i className={cn('h-1.5 w-1.5 rounded-full', statusDotTones[status])} />
      {statusLabels[status]}
    </span>
  );
}

export function TrucksPage() {
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<StatusFilter>('ALL');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(8);
  const [sort, setSort] = useState<TruckSort>('fleet-asc');
  const [view, setView] = useState<TruckView>(getStoredView);
  const [formTarget, setFormTarget] = useState<TruckRecord | 'new' | null>(null);
  const [deactivateTarget, setDeactivateTarget] = useState<TruckRecord | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const query = useDebouncedValue(search.trim());
  const trucks = useTrucks({
    q: query || undefined,
    status: status === 'ALL' ? undefined : status,
    page,
    limit
  });
  const allTrucks = useTrucks({ limit: 1 });
  const availableTrucks = useTrucks({ limit: 1, status: 'AVAILABLE' });
  const maintenanceTrucks = useTrucks({ limit: 1, status: 'MAINTENANCE' });
  const inactiveTrucks = useTrucks({ limit: 1, status: 'INACTIVE' });
  const { deactivate } = useTruckAdmin();

  useEffect(() => {
    try {
      localStorage.setItem('pwcs-trucks-view', view);
    } catch {
      void 0;
    }
  }, [view]);

  useEffect(() => {
    const totalPages = trucks.data?.meta.totalPages ?? 0;
    if (totalPages > 0 && page > totalPages) setPage(totalPages);
  }, [page, trucks.data?.meta.totalPages]);

  const sortedTrucks = useMemo(() => {
    const items = [...(trucks.data?.items ?? [])];

    items.sort((a, b) => {
      if (sort === 'fleet-asc') return a.fleetCode.localeCompare(b.fleetCode);
      if (sort === 'fleet-desc') return b.fleetCode.localeCompare(a.fleetCode);
      if (sort === 'newest') return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      if (sort === 'oldest') return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      if (sort === 'capacity-high') return (b.capacity ?? -1) - (a.capacity ?? -1);
      return (a.capacity ?? Number.MAX_SAFE_INTEGER) - (b.capacity ?? Number.MAX_SAFE_INTEGER);
    });

    return items;
  }, [sort, trucks.data?.items]);

  const total = allTrucks.data?.meta.total ?? 0;
  const availableTotal = availableTrucks.data?.meta.total ?? 0;
  const maintenanceTotal = maintenanceTrucks.data?.meta.total ?? 0;
  const inactiveTotal = inactiveTrucks.data?.meta.total ?? 0;
  const readiness = total ? Math.round((availableTotal / total) * 100) : 0;
  const statsPending = allTrucks.isPending || availableTrucks.isPending || maintenanceTrucks.isPending || inactiveTrucks.isPending;
  const statsUnavailable = allTrucks.isError || availableTrucks.isError || maintenanceTrucks.isError || inactiveTrucks.isError;
  const refetching = trucks.isFetching || allTrucks.isFetching || availableTrucks.isFetching || maintenanceTrucks.isFetching || inactiveTrucks.isFetching;
  const meta = trucks.data?.meta;
  const start = meta && meta.total > 0 ? (meta.page - 1) * meta.limit + 1 : 0;
  const end = meta ? Math.min(meta.page * meta.limit, meta.total) : 0;
  const hasFilters = Boolean(query) || status !== 'ALL';

  const filterOptions: Array<{ id: StatusFilter; label: string; count: number }> = [
    { id: 'ALL', label: 'All trucks', count: total },
    { id: 'AVAILABLE', label: 'Available', count: availableTotal },
    { id: 'MAINTENANCE', label: 'Maintenance', count: maintenanceTotal },
    { id: 'INACTIVE', label: 'Inactive', count: inactiveTotal }
  ];

  const handleSearch = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  const handleStatusChange = (value: StatusFilter) => {
    setStatus(value);
    setPage(1);
  };

  const handleLimit = (value: string) => {
    setLimit(Number(value));
    setPage(1);
  };

  const handleDeactivate = async () => {
    if (!deactivateTarget) return;

    try {
      await deactivate.mutateAsync(deactivateTarget.id);
      setNotice(`${deactivateTarget.fleetCode} has been deactivated.`);
      setActionError(null);
      setDeactivateTarget(null);
      if (trucks.data?.items.length === 1 && page > 1) setPage((value) => value - 1);
    } catch (error) {
      setActionError(errorMessage(error));
    }
  };

  const refresh = () => {
    void trucks.refetch();
    void allTrucks.refetch();
    void availableTrucks.refetch();
    void maintenanceTrucks.refetch();
    void inactiveTrucks.refetch();
  };

  return (
    <div className="space-y-5 pb-8">
      <PageTopPanel
        kicker="Operations"
        title="Truck management"
        description="Maintain fleet records, availability, and collection capacity."
        actions={
          <>
            <Button variant="secondary" onClick={refresh} disabled={refetching}>
              <RefreshCw className={cn('h-4 w-4', refetching && 'animate-spin')} />
              Refresh
            </Button>
            <Button onClick={() => setFormTarget('new')}>
              <Plus className="h-4 w-4" />
              Register truck
            </Button>
          </>
        }
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-4">
          <Card>
            <CardBody padded={false} className="flex items-start gap-3 p-4">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-700">
                <Truck className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="text-[10px] font-extrabold uppercase tracking-[.12em] text-ink-muted">Fleet size</p>
                <p className="mt-1 text-2xl font-black tracking-tight text-ink">{statsPending || statsUnavailable ? '—' : formatCount(total)}</p>
                <p className="mt-0.5 text-xs text-ink-muted">Registered vehicles</p>
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardBody padded={false} className="flex items-start gap-3 p-4">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-green-50 text-green-800">
                <CheckCircle2 className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="text-[10px] font-extrabold uppercase tracking-[.12em] text-ink-muted">Available</p>
                <p className="mt-1 text-2xl font-black tracking-tight text-ink">{statsPending || statsUnavailable ? '—' : formatCount(availableTotal)}</p>
                <p className="mt-0.5 text-xs text-ink-muted">{statsPending || statsUnavailable ? 'Loading fleet' : `${readiness}% of fleet`}</p>
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardBody padded={false} className="flex items-start gap-3 p-4">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-700">
                <Wrench className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="text-[10px] font-extrabold uppercase tracking-[.12em] text-ink-muted">Maintenance</p>
                <p className="mt-1 text-2xl font-black tracking-tight text-ink">{statsPending || statsUnavailable ? '—' : formatCount(maintenanceTotal)}</p>
                <p className="mt-0.5 text-xs text-ink-muted">{statsPending || statsUnavailable ? 'Loading fleet' : `${inactiveTotal} inactive`}</p>
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardBody padded={false} className="p-4">
              <div className="flex items-start gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-700">
                  <Activity className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-extrabold uppercase tracking-[.12em] text-ink-muted">Fleet readiness</p>
                  <p className="mt-1 text-2xl font-black tracking-tight text-ink">{statsPending || statsUnavailable ? '—' : `${readiness}%`}</p>
                  <p className="mt-0.5 text-xs text-ink-muted">{statsPending || statsUnavailable ? 'Loading readiness' : `${availableTotal} ready of ${total}`}</p>
                </div>
              </div>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100">
                <div className="h-full rounded-full bg-emerald-500 transition-all duration-500" style={{ width: `${statsPending || statsUnavailable ? 0 : readiness}%` }} />
              </div>
            </CardBody>
          </Card>
        </div>
      </PageTopPanel>

      {notice && (
        <div role="status" className="flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm font-medium text-green-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {notice}
        </div>
      )}
      {actionError && (
        <div role="alert" className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {actionError}
        </div>
      )}

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-line p-4 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <div role="group" aria-label="Filter trucks" className="inline-flex flex-wrap gap-1 rounded-xl border border-line bg-canvas p-1">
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
              <ArrowUpDown className="h-3.5 w-3.5" />
              Sorted by {sortLabels[sort]}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative min-w-0 flex-1 sm:w-64">
              <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
              <Input
                type="search"
                value={search}
                onChange={(event) => handleSearch(event.target.value)}
                placeholder="Search fleet..."
                aria-label="Search trucks"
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
            <div className="w-[154px]">
              <Select aria-label="Sort trucks" value={sort} onChange={(event) => setSort(event.target.value as TruckSort)} className="py-2 text-xs">
                <option value="fleet-asc">Fleet code A–Z</option>
                <option value="fleet-desc">Fleet code Z–A</option>
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
                <option value="capacity-high">Capacity high–low</option>
                <option value="capacity-low">Capacity low–high</option>
              </Select>
            </div>
            <div role="group" aria-label="Truck view" className="inline-flex rounded-xl border border-line bg-canvas p-1">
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
                aria-label="Grid view"
                aria-pressed={view === 'grid'}
                onClick={() => setView('grid')}
                className={cn('grid h-8 w-8 place-items-center rounded-lg transition', view === 'grid' ? 'bg-surface text-emerald-800 shadow-sm ring-1 ring-line' : 'text-ink-muted hover:text-ink')}
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {trucks.isPending ? (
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
        ) : trucks.isError ? (
          <ErrorState message={errorMessage(trucks.error)} onRetry={() => void trucks.refetch()} />
        ) : sortedTrucks.length === 0 ? (
          <EmptyState
            title={hasFilters ? 'No trucks match these filters' : 'No trucks yet'}
            description={hasFilters ? 'Try a different search term or status filter.' : 'Register the first vehicle in the fleet.'}
            action={
              hasFilters ? (
                <Button size="sm" variant="secondary" onClick={() => { setSearch(''); setStatus('ALL'); setPage(1); }}>
                  Clear filters
                </Button>
              ) : (
                <Button size="sm" onClick={() => setFormTarget('new')}>Register truck</Button>
              )
            }
          />
        ) : view === 'table' ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead className="bg-canvas text-[10px] uppercase tracking-[.12em] text-ink-muted">
                <tr>
                  <th className="px-5 py-3 font-semibold">Truck</th>
                  <th className="px-5 py-3 font-semibold">Registration</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 font-semibold">Capacity</th>
                  <th className="px-5 py-3 font-semibold">Registered / updated</th>
                  <th className="px-5 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {sortedTrucks.map((truck) => (
                  <tr key={truck.id} className="group transition hover:bg-slate-50/60">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <span className={cn('grid h-9 w-9 shrink-0 place-items-center rounded-xl text-xs font-black ring-1 ring-inset', statusIconTones[truck.status])}>
                          <Truck className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="font-semibold text-ink">{truck.fleetCode}</p>
                          <p className="mt-0.5 max-w-xs truncate text-xs text-ink-muted">{truck.displayName ?? 'No display name'}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 font-medium text-ink">{truck.registrationNumber}</td>
                    <td className="px-5 py-3.5">
                      <TruckStatusPill status={truck.status} />
                    </td>
                    <td className="px-5 py-3.5 text-ink-muted">
                      {truck.capacity === null ? '—' : `${formatCount(truck.capacity)} L`}
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="text-xs font-semibold text-ink">{formatDate(truck.createdAt)}</p>
                      <p className="mt-0.5 text-[10px] text-ink-muted">Updated {formatDate(truck.updatedAt)}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="sm" aria-label={`Edit ${truck.fleetCode}`} title={`Edit ${truck.fleetCode}`} onClick={() => setFormTarget(truck)}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-state-red hover:bg-red-50 hover:text-state-red"
                          aria-label={`Deactivate ${truck.fleetCode}`}
                          title={truck.status === 'INACTIVE' ? 'Truck is inactive' : `Deactivate ${truck.fleetCode}`}
                          disabled={truck.status === 'INACTIVE'}
                          onClick={() => setDeactivateTarget(truck)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="grid gap-3 p-4 sm:grid-cols-2 2xl:grid-cols-3">
            {sortedTrucks.map((truck) => (
              <article
                key={truck.id}
                className="group relative overflow-hidden rounded-xl border border-line bg-surface p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-md"
              >
                <span className={cn('absolute inset-x-0 top-0 h-1', statusAccentTones[truck.status])} />
                <div className="flex items-start justify-between gap-3">
                  <span className={cn('grid h-10 w-10 shrink-0 place-items-center rounded-xl ring-1 ring-inset', statusIconTones[truck.status])}>
                    <Truck className="h-5 w-5" />
                  </span>
                  <TruckStatusPill status={truck.status} />
                </div>
                <h3 className="mt-3 text-sm font-extrabold text-ink">{truck.fleetCode}</h3>
                <p className="mt-1 line-clamp-2 min-h-8 text-xs leading-4 text-ink-muted">{truck.displayName ?? 'No display name'}</p>
                <div className="mt-3 space-y-1.5 text-xs text-ink-muted">
                  <p className="flex items-center gap-1.5">
                    <Truck className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{truck.registrationNumber}</span>
                  </p>
                  <p className="flex items-center gap-1.5">
                    <Activity className="h-3.5 w-3.5 shrink-0" />
                    Capacity {truck.capacity === null ? 'not set' : `${formatCount(truck.capacity)} L`}
                  </p>
                  <p className="flex items-center gap-1.5">
                    <CalendarDays className="h-3.5 w-3.5 shrink-0" />
                    Registered {formatDate(truck.createdAt)}
                  </p>
                </div>
                <div className="mt-4 flex items-center justify-between gap-2 border-t border-line pt-3">
                  <span className="text-[10px] font-semibold text-ink-muted">Updated {formatDate(truck.updatedAt)}</span>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="sm" aria-label={`Edit ${truck.fleetCode}`} title={`Edit ${truck.fleetCode}`} onClick={() => setFormTarget(truck)}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-state-red hover:bg-red-50 hover:text-state-red"
                      aria-label={`Deactivate ${truck.fleetCode}`}
                      title={truck.status === 'INACTIVE' ? 'Truck is inactive' : `Deactivate ${truck.fleetCode}`}
                      disabled={truck.status === 'INACTIVE'}
                      onClick={() => setDeactivateTarget(truck)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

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

      {formTarget && (
        <TruckFormDialog
          key={formTarget === 'new' ? 'new' : formTarget.id}
          truck={formTarget === 'new' ? null : formTarget}
          onClose={() => setFormTarget(null)}
          onSuccess={setNotice}
        />
      )}

      <Dialog
        open={deactivateTarget !== null}
        title="Deactivate truck"
        description={`${deactivateTarget?.fleetCode ?? 'This truck'} will be marked inactive.`}
        onClose={() => setDeactivateTarget(null)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setDeactivateTarget(null)}>Cancel</Button>
            <Button variant="danger" loading={deactivate.isPending} onClick={() => void handleDeactivate()}>Deactivate</Button>
          </>
        }
      >
        <p className="text-sm text-ink-muted">Inactive trucks remain in the fleet record but are excluded from availability.</p>
      </Dialog>
    </div>
  );
}
