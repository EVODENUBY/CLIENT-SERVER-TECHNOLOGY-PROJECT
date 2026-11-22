import {
  Activity,
  AlertCircle,
  Archive,
  ArrowUpDown,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  List,
  MapPin,
  MapPinned,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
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
import { useAdminZones, useZoneAdmin } from '../../hooks/useZones';
import { errorMessage } from '../../lib/api';
import { cn } from '../../lib/cn';
import { formatCount, formatDate } from '../../lib/format';
import type { Zone } from '../../types/api';
import { ZoneFormDialog } from './ZoneFormDialog';

type ZoneFilter = 'all' | 'active' | 'inactive';
type ZoneSort = 'name-asc' | 'name-desc' | 'newest' | 'oldest';
type ZoneView = 'table' | 'grid';

const sortLabels: Record<ZoneSort, string> = {
  'name-asc': 'name A–Z',
  'name-desc': 'name Z–A',
  newest: 'newest first',
  oldest: 'oldest first'
};

function zoneInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

function getStoredView(): ZoneView {
  try {
    return localStorage.getItem('pwcs-zones-view') === 'grid' ? 'grid' : 'table';
  } catch {
    return 'table';
  }
}

function ZoneStatus({ active }: { active: boolean }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-[10px] font-bold ring-1 ring-inset',
        active ? 'bg-green-50 text-green-800 ring-green-200' : 'bg-slate-100 text-slate-600 ring-slate-200'
      )}
    >
      <i className={cn('h-1.5 w-1.5 rounded-full', active ? 'bg-green-500' : 'bg-slate-400')} />
      {active ? 'Active' : 'Inactive'}
    </span>
  );
}

export function ZonesPage() {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(8);
  const [filter, setFilter] = useState<ZoneFilter>('all');
  const [sort, setSort] = useState<ZoneSort>('name-asc');
  const [view, setView] = useState<ZoneView>(getStoredView);
  const [formTarget, setFormTarget] = useState<Zone | 'new' | null>(null);
  const [deactivateTarget, setDeactivateTarget] = useState<Zone | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const query = useDebouncedValue(search.trim());
  const zones = useAdminZones({
    q: query || undefined,
    page,
    limit,
    isActive: filter === 'all' ? undefined : filter === 'active' ? 'true' : 'false'
  });
  const allZones = useAdminZones({ limit: 1 });
  const activeZones = useAdminZones({ limit: 1, isActive: 'true' });
  const inactiveZones = useAdminZones({ limit: 1, isActive: 'false' });
  const { deactivate } = useZoneAdmin();

  useEffect(() => {
    try {
      localStorage.setItem('pwcs-zones-view', view);
    } catch {
      void 0;
    }
  }, [view]);

  useEffect(() => {
    const totalPages = zones.data?.meta.totalPages ?? 0;
    if (totalPages > 0 && page > totalPages) setPage(totalPages);
  }, [page, zones.data?.meta.totalPages]);

  const sortedZones = useMemo(() => {
    const items = [...(zones.data?.items ?? [])];

    items.sort((a, b) => {
      if (sort === 'name-asc') return a.name.localeCompare(b.name);
      if (sort === 'name-desc') return b.name.localeCompare(a.name);
      if (sort === 'newest') return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    });

    return items;
  }, [sort, zones.data?.items]);

  const total = allZones.data?.meta.total ?? 0;
  const activeTotal = activeZones.data?.meta.total ?? 0;
  const inactiveTotal = inactiveZones.data?.meta.total ?? 0;
  const activeRate = total ? Math.round((activeTotal / total) * 100) : 0;
  const statsPending = allZones.isPending || activeZones.isPending || inactiveZones.isPending;
  const statsUnavailable = allZones.isError || activeZones.isError || inactiveZones.isError;
  const refetching = zones.isFetching || allZones.isFetching || activeZones.isFetching || inactiveZones.isFetching;
  const meta = zones.data?.meta;
  const start = meta && meta.total > 0 ? (meta.page - 1) * meta.limit + 1 : 0;
  const end = meta ? Math.min(meta.page * meta.limit, meta.total) : 0;
  const hasFilters = Boolean(query) || filter !== 'all';

  const filterOptions: Array<{ id: ZoneFilter; label: string; count: number }> = [
    { id: 'all', label: 'All zones', count: total },
    { id: 'active', label: 'Active', count: activeTotal },
    { id: 'inactive', label: 'Inactive', count: inactiveTotal }
  ];

  const handleSearch = (value: string) => {
    setSearch(value);
    setPage(1);
  };

  const handleFilter = (value: ZoneFilter) => {
    setFilter(value);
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
      setNotice(`${deactivateTarget.name} has been deactivated.`);
      setActionError(null);
      setDeactivateTarget(null);
      if (zones.data?.items.length === 1 && page > 1) setPage((value) => value - 1);
    } catch (error) {
      setActionError(errorMessage(error));
    }
  };

  const refresh = () => {
    void zones.refetch();
    void allZones.refetch();
    void activeZones.refetch();
    void inactiveZones.refetch();
  };

  return (
    <div className="space-y-5 pb-8">
      <PageTopPanel
        kicker="Operations"
        title="Zone management"
        description="Organize service areas, monitor directory health, and keep public coverage current."
        actions={
          <>
            <Button variant="secondary" onClick={refresh} disabled={refetching}>
              <RefreshCw className={cn('h-4 w-4', refetching && 'animate-spin')} />
              Refresh
            </Button>
            <Button onClick={() => setFormTarget('new')}>
              <Plus className="h-4 w-4" />
              New zone
            </Button>
          </>
        }
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-4">
          <Card>
            <CardBody padded={false} className="flex items-start gap-3 p-4">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-700">
                <MapPinned className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="text-[10px] font-extrabold uppercase tracking-[.12em] text-ink-muted">Total zones</p>
                <p className="mt-1 text-2xl font-black tracking-tight text-ink">{statsPending || statsUnavailable ? '—' : formatCount(total)}</p>
                <p className="mt-0.5 text-xs text-ink-muted">All service areas</p>
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardBody padded={false} className="flex items-start gap-3 p-4">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-green-50 text-green-800">
                <CheckCircle2 className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="text-[10px] font-extrabold uppercase tracking-[.12em] text-ink-muted">Active zones</p>
                <p className="mt-1 text-2xl font-black tracking-tight text-ink">{statsPending || statsUnavailable ? '—' : formatCount(activeTotal)}</p>
                <p className="mt-0.5 text-xs text-ink-muted">{statsPending || statsUnavailable ? 'Loading directory' : `${activeRate}% of directory`}</p>
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardBody padded={false} className="flex items-start gap-3 p-4">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-700">
                <Archive className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <p className="text-[10px] font-extrabold uppercase tracking-[.12em] text-ink-muted">Inactive zones</p>
                <p className="mt-1 text-2xl font-black tracking-tight text-ink">{statsPending || statsUnavailable ? '—' : formatCount(inactiveTotal)}</p>
                <p className="mt-0.5 text-xs text-ink-muted">Hidden from public view</p>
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
                  <p className="text-[10px] font-extrabold uppercase tracking-[.12em] text-ink-muted">Coverage health</p>
                  <p className="mt-1 text-2xl font-black tracking-tight text-ink">{statsPending || statsUnavailable ? '—' : `${activeRate}%`}</p>
                  <p className="mt-0.5 text-xs text-ink-muted">{statsPending || statsUnavailable ? 'Loading coverage' : `${activeTotal} active of ${total}`}</p>
                </div>
              </div>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100">
                <div className="h-full rounded-full bg-emerald-500 transition-all duration-500" style={{ width: `${statsPending || statsUnavailable ? 0 : activeRate}%` }} />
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
            <div role="group" aria-label="Filter zones" className="inline-flex flex-wrap gap-1 rounded-xl border border-line bg-canvas p-1">
              {filterOptions.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={filter === option.id}
                  onClick={() => handleFilter(option.id)}
                  className={cn(
                    'inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition',
                    filter === option.id ? 'bg-surface text-emerald-800 shadow-sm ring-1 ring-line' : 'text-ink-muted hover:text-ink'
                  )}
                >
                  {option.label}
                  <span className={cn('rounded-full px-1.5 py-0.5 text-[9px] font-extrabold', filter === option.id ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500')}>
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
                placeholder="Search zones..."
                aria-label="Search zones"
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
            <div className="w-[132px]">
              <Select aria-label="Sort zones" value={sort} onChange={(event) => setSort(event.target.value as ZoneSort)} className="py-2 text-xs">
                <option value="name-asc">Name A–Z</option>
                <option value="name-desc">Name Z–A</option>
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
              </Select>
            </div>
            <div role="group" aria-label="Zone view" className="inline-flex rounded-xl border border-line bg-canvas p-1">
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

        {zones.isPending ? (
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
        ) : zones.isError ? (
          <ErrorState message={errorMessage(zones.error)} onRetry={() => void zones.refetch()} />
        ) : sortedZones.length === 0 ? (
          <EmptyState
            title={hasFilters ? 'No zones match these filters' : 'No zones yet'}
            description={hasFilters ? 'Try a different search term or filter.' : 'Create your first collection zone to get started.'}
            action={
              hasFilters ? (
                <Button size="sm" variant="secondary" onClick={() => { setSearch(''); setFilter('all'); setPage(1); }}>
                  Clear filters
                </Button>
              ) : (
                <Button size="sm" onClick={() => setFormTarget('new')}>Create zone</Button>
              )
            }
          />
        ) : view === 'table' ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[840px] text-left text-sm">
              <thead className="bg-canvas text-[10px] uppercase tracking-[.12em] text-ink-muted">
                <tr>
                  <th className="px-5 py-3 font-semibold">Zone</th>
                  <th className="px-5 py-3 font-semibold">Address</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 font-semibold">Created / updated</th>
                  <th className="px-5 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {sortedZones.map((zone) => (
                  <tr key={zone.id} className="group transition hover:bg-slate-50/60">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <span
                          className={cn(
                            'grid h-9 w-9 shrink-0 place-items-center rounded-xl text-[10px] font-black ring-1 ring-inset',
                            zone.isActive ? 'bg-emerald-50 text-emerald-700 ring-green-200' : 'bg-slate-100 text-slate-500 ring-slate-200'
                          )}
                        >
                          {zoneInitials(zone.name)}
                        </span>
                        <div className="min-w-0">
                          <p className="font-semibold text-ink">{zone.name}</p>
                          <p className="mt-0.5 max-w-xs truncate text-xs text-ink-muted">{zone.description ?? 'No description'}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-ink-muted">
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 shrink-0" />
                        {zone.addressLabel ?? '—'}
                      </span>
                    </td>
                    <td className="px-5 py-3.5">
                      <ZoneStatus active={zone.isActive} />
                    </td>
                    <td className="px-5 py-3.5">
                      <p className="text-xs font-semibold text-ink">{formatDate(zone.createdAt)}</p>
                      <p className="mt-0.5 text-[10px] text-ink-muted">Updated {formatDate(zone.updatedAt)}</p>
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="sm" aria-label={`Edit ${zone.name}`} title={`Edit ${zone.name}`} onClick={() => setFormTarget(zone)}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-state-red hover:bg-red-50 hover:text-state-red"
                          aria-label={`Deactivate ${zone.name}`}
                          title={zone.isActive ? `Deactivate ${zone.name}` : 'Zone is inactive'}
                          disabled={!zone.isActive}
                          onClick={() => setDeactivateTarget(zone)}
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
            {sortedZones.map((zone) => (
              <article
                key={zone.id}
                className="group relative overflow-hidden rounded-xl border border-line bg-surface p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-md"
              >
                <span className={cn('absolute inset-x-0 top-0 h-1', zone.isActive ? 'bg-emerald-500' : 'bg-slate-300')} />
                <div className="flex items-start justify-between gap-3">
                  <span
                    className={cn(
                      'grid h-10 w-10 shrink-0 place-items-center rounded-xl text-xs font-black ring-1 ring-inset',
                      zone.isActive ? 'bg-emerald-50 text-emerald-700 ring-green-200' : 'bg-slate-100 text-slate-500 ring-slate-200'
                    )}
                  >
                    {zoneInitials(zone.name)}
                  </span>
                  <ZoneStatus active={zone.isActive} />
                </div>
                <h3 className="mt-3 text-sm font-extrabold text-ink">{zone.name}</h3>
                <p className="mt-1 line-clamp-2 min-h-8 text-xs leading-4 text-ink-muted">{zone.description ?? 'No description'}</p>
                <div className="mt-3 space-y-1.5 text-xs text-ink-muted">
                  <p className="flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{zone.addressLabel ?? 'No address label'}</span>
                  </p>
                  <p className="flex items-center gap-1.5">
                    <CalendarDays className="h-3.5 w-3.5 shrink-0" />
                    Created {formatDate(zone.createdAt)}
                  </p>
                </div>
                <div className="mt-4 flex items-center justify-between gap-2 border-t border-line pt-3">
                  <span className="text-[10px] font-semibold text-ink-muted">Updated {formatDate(zone.updatedAt)}</span>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="sm" aria-label={`Edit ${zone.name}`} title={`Edit ${zone.name}`} onClick={() => setFormTarget(zone)}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-state-red hover:bg-red-50 hover:text-state-red"
                      aria-label={`Deactivate ${zone.name}`}
                      title={zone.isActive ? `Deactivate ${zone.name}` : 'Zone is inactive'}
                      disabled={!zone.isActive}
                      onClick={() => setDeactivateTarget(zone)}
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
        <ZoneFormDialog
          key={formTarget === 'new' ? 'new' : formTarget.id}
          zone={formTarget === 'new' ? null : formTarget}
          onClose={() => setFormTarget(null)}
          onSuccess={setNotice}
        />
      )}

      <Dialog
        open={deactivateTarget !== null}
        title="Deactivate zone"
        description={`${deactivateTarget?.name ?? 'This zone'} will no longer appear in the public directory.`}
        onClose={() => setDeactivateTarget(null)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setDeactivateTarget(null)}>Cancel</Button>
            <Button variant="danger" loading={deactivate.isPending} onClick={() => void handleDeactivate()}>Deactivate</Button>
          </>
        }
      >
        <p className="text-sm text-ink-muted">This action hides the zone from public visitors. Existing records remain in the system.</p>
      </Dialog>
    </div>
  );
}
