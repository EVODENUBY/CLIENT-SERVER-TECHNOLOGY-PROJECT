import {
  CheckCircle2,
  LayoutGrid,
  List,
  Mail,
  MapPinned,
  RefreshCw,
  Search,
  ShieldCheck,
  UserRoundCheck,
  UserRoundX,
  Users,
  X
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { PageTopPanel } from '../../components/layout/PageTopPanel';
import { Button } from '../../components/ui/Button';
import { Card, CardBody, CardHeader } from '../../components/ui/Card';
import { Input, Select } from '../../components/ui/Field';
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/Feedback';
import { useToast } from '../../components/ui/Toast';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { useAdminResidents, useResidentAdmin } from '../../hooks/useResidents';
import { useAdminZones } from '../../hooks/useZones';
import { errorMessage } from '../../lib/api';
import { cn } from '../../lib/cn';
import type { Resident, VerificationStatus } from '../../types/api';

type ResidentStatus = 'Verified' | 'Pending' | 'Rejected' | 'Suspended';
type StatusFilter = ResidentStatus | 'all';
type ResidentSort = 'name-asc' | 'name-desc' | 'newest' | 'oldest' | 'status';
type ResidentView = 'table' | 'board';

interface ResidentRow {
  record: Resident;
  id: string;
  name: string;
  email: string;
  address: string;
  zone: string;
  status: ResidentStatus;
  joined: string;
}

const statusOrder: ResidentStatus[] = ['Pending', 'Verified', 'Rejected', 'Suspended'];

const statusRank: Record<ResidentStatus, number> = {
  Pending: 0,
  Verified: 1,
  Rejected: 2,
  Suspended: 3
};

const statusPillStyles: Record<ResidentStatus, string> = {
  Verified: 'bg-green-50 text-green-800 ring-green-200',
  Pending: 'bg-amber-50 text-amber-700 ring-amber-200',
  Rejected: 'bg-slate-100 text-slate-600 ring-slate-200',
  Suspended: 'bg-red-50 text-red-700 ring-red-200'
};

const statusDotStyles: Record<ResidentStatus, string> = {
  Verified: 'bg-green-500',
  Pending: 'bg-amber-500',
  Rejected: 'bg-slate-400',
  Suspended: 'bg-red-500'
};

function getResidentStatus(resident: Resident): ResidentStatus {
  if (resident.accountStatus === 'SUSPENDED') return 'Suspended';
  if (resident.verificationStatus === 'VERIFIED') return 'Verified';
  if (resident.verificationStatus === 'PENDING') return 'Pending';
  return 'Rejected';
}

function filterToVerificationStatus(filter: StatusFilter): VerificationStatus | undefined {
  if (filter === 'Verified') return 'VERIFIED';
  if (filter === 'Pending') return 'PENDING';
  if (filter === 'Rejected') return 'REJECTED';
  return undefined;
}

function filterToAccountStatus(filter: StatusFilter): 'ACTIVE' | 'SUSPENDED' | undefined {
  if (filter === 'Suspended') return 'SUSPENDED';
  return undefined;
}

function formatJoined(value: string) {
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return value || '—';
  return new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).format(parsed);
}

function addressLabel(resident: Resident): string {
  return [resident.district, resident.sector, resident.cell, resident.street]
    .filter(Boolean)
    .join(' · ');
}

function toResidentRow(resident: Resident): ResidentRow {
  return {
    record: resident,
    id: resident.id,
    name: resident.fullName,
    email: resident.email,
    address: addressLabel(resident) || 'No address submitted',
    zone: resident.zoneName || resident.verifiedZoneName || resident.requestedZoneName || 'Unassigned',
    status: getResidentStatus(resident),
    joined: formatJoined(resident.joined)
  };
}

function initials(name: string) {
  return name.trim().split(/\s+/).map((part) => part[0]).slice(0, 2).join('').toUpperCase();
}

function getStoredView(): ResidentView {
  try {
    return localStorage.getItem('pwcs-residents-view') === 'board' ? 'board' : 'table';
  } catch {
    return 'table';
  }
}

function ResidentStatusPill({ status }: { status: ResidentStatus }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-[10px] font-bold ring-1 ring-inset', statusPillStyles[status])}>
      <i className={cn('h-1.5 w-1.5 rounded-full', statusDotStyles[status])} />
      {status}
    </span>
  );
}

export function ResidentManagementPage() {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<StatusFilter>('all');
  const [zoneFilter, setZoneFilter] = useState('all');
  const [sort, setSort] = useState<ResidentSort>('name-asc');
  const [view, setView] = useState<ResidentView>(getStoredView);
  const { showToast } = useToast();
  const query = useDebouncedValue(search.trim());

  const residents = useAdminResidents({
    q: query || undefined,
    status: filterToVerificationStatus(filter),
    accountStatus: filterToAccountStatus(filter),
    zoneId: zoneFilter === 'all' ? undefined : zoneFilter,
    limit: 100
  });
  const pending = useAdminResidents({ status: 'PENDING', limit: 100 });
  const overview = useAdminResidents({ limit: 1 });
  const verifiedSummary = useAdminResidents({ status: 'VERIFIED', limit: 1 });
  const rejectedSummary = useAdminResidents({ status: 'REJECTED', limit: 1 });
  const suspendedSummary = useAdminResidents({ accountStatus: 'SUSPENDED', limit: 1 });
  const zones = useAdminZones({ limit: 100 });
  const { verify, updateStatus } = useResidentAdmin();

  useEffect(() => {
    try {
      localStorage.setItem('pwcs-residents-view', view);
    } catch {
      void 0;
    }
  }, [view]);

  const rows = useMemo(() => (residents.data?.items ?? []).map(toResidentRow), [residents.data?.items]);
  const pendingRows = useMemo(
    () => (pending.data?.items ?? []).filter((resident) => resident.verificationStatus === 'PENDING').map(toResidentRow),
    [pending.data?.items]
  );

  const filteredRows = useMemo(() => rows.filter((row) => filter === 'all' || row.status === filter), [filter, rows]);

  const sortedRows = useMemo(() => {
    return [...filteredRows].sort((a, b) => {
      if (sort === 'name-desc') return b.name.localeCompare(a.name);
      if (sort === 'newest') return new Date(b.record.joined).getTime() - new Date(a.record.joined).getTime();
      if (sort === 'oldest') return new Date(a.record.joined).getTime() - new Date(b.record.joined).getTime();
      if (sort === 'status') return statusRank[a.status] - statusRank[b.status];
      return a.name.localeCompare(b.name);
    });
  }, [filteredRows, sort]);

  const groupedRows = statusOrder
    .map((status) => ({ status, rows: sortedRows.filter((row) => row.status === status) }))
    .filter((group) => group.rows.length > 0);

  const counts: Record<StatusFilter, number> = {
    all: overview.data?.meta.total ?? 0,
    Verified: verifiedSummary.data?.meta.total ?? 0,
    Pending: pending.data?.meta.total ?? 0,
    Rejected: rejectedSummary.data?.meta.total ?? 0,
    Suspended: suspendedSummary.data?.meta.total ?? 0
  };

  const zoneCount = zones.data?.meta.total ?? zones.data?.items.length ?? 0;
  const statsPending = overview.isPending || verifiedSummary.isPending || pending.isPending || rejectedSummary.isPending || suspendedSummary.isPending;
  const statsError = overview.isError || verifiedSummary.isError || pending.isError || rejectedSummary.isError || suspendedSummary.isError;
  const statsUnavailable = statsPending || statsError;
  const actionPending = verify.isPending || updateStatus.isPending;
  const refreshing = residents.isFetching || pending.isFetching || overview.isFetching || verifiedSummary.isFetching || rejectedSummary.isFetching || suspendedSummary.isFetching || zones.isFetching;
  const hasFilters = Boolean(query) || filter !== 'all' || zoneFilter !== 'all';

  const clearFilters = () => {
    setSearch('');
    setFilter('all');
    setZoneFilter('all');
  };

  const refresh = () => {
    void residents.refetch();
    void pending.refetch();
    void overview.refetch();
    void verifiedSummary.refetch();
    void rejectedSummary.refetch();
    void suspendedSummary.refetch();
    void zones.refetch();
  };

  const runAction = async (action: () => Promise<unknown>, message: string, tone: 'success' | 'info' | 'danger' = 'success') => {
    try {
      await action();
      showToast(message, tone);
    } catch (error) {
      showToast(errorMessage(error), 'danger');
    }
  };

  const approve = (row: ResidentRow) => runAction(
    () => verify.mutateAsync({
      id: row.id,
      status: 'VERIFIED',
      ...(row.record.requestedZoneId ? { zoneId: row.record.requestedZoneId } : {})
    }),
    `${row.name} is now verified.`
  );

  const reject = (row: ResidentRow) => runAction(
    () => verify.mutateAsync({ id: row.id, status: 'REJECTED' }),
    `${row.name} verification rejected.`,
    'info'
  );

  const suspend = (row: ResidentRow) => runAction(
    () => updateStatus.mutateAsync({ id: row.id, accountStatus: 'SUSPENDED' }),
    `${row.name} access suspended.`,
    'danger'
  );

  const restore = (row: ResidentRow) => runAction(
    () => updateStatus.mutateAsync({ id: row.id, accountStatus: 'ACTIVE' }),
    `${row.name} access restored.`
  );

  const secondaryLinkClass = 'inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface px-3 py-2 text-xs font-bold text-ink-muted transition hover:border-emerald-200 hover:text-emerald-800';

  return (
    <div className="space-y-5 pb-8">
      <PageTopPanel
        kicker="Community access"
        title="Resident management"
        description="Review verification requests and keep zone assignments accurate."
        actions={
          <>
            <Button size="sm" variant="secondary" onClick={refresh} disabled={refreshing}>
              <RefreshCw className={cn('h-3.5 w-3.5', refreshing && 'animate-spin')} />
              Refresh
            </Button>
            <Link to="/admin/zones" className={secondaryLinkClass}><MapPinned size={14} /> Zone directory</Link>
          </>
        }
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-4">
          <Card>
            <CardBody padded={false} className="flex items-start gap-3 p-4">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-green-50 text-green-800 ring-1 ring-green-200"><Users className="h-5 w-5" /></span>
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[.12em] text-ink-muted">Registered</p>
                <p className="mt-1 text-2xl font-extrabold text-ink">{statsUnavailable ? '—' : counts.all}</p>
                <p className="mt-0.5 text-[10px] text-ink-muted">{zones.isPending || zones.isError ? 'Loading service zones' : `Across ${zoneCount} service zones`}</p>
              </div>
            </CardBody>
          </Card>
          <Card>
            <CardBody padded={false} className="flex items-start gap-3 p-4">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-teal-50 text-teal-700 ring-1 ring-teal-200"><UserRoundCheck className="h-5 w-5" /></span>
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[.12em] text-ink-muted">Verified</p>
                <p className="mt-1 text-2xl font-extrabold text-ink">{statsUnavailable ? '—' : counts.Verified}</p>
                <p className="mt-0.5 text-[10px] text-ink-muted">Zone access confirmed</p>
              </div>
            </CardBody>
          </Card>
          <Card>
            <CardBody padded={false} className="flex items-start gap-3 p-4">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-700 ring-1 ring-amber-200"><ShieldCheck className="h-5 w-5" /></span>
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[.12em] text-ink-muted">Pending review</p>
                <p className="mt-1 text-2xl font-extrabold text-ink">{statsUnavailable ? '—' : counts.Pending}</p>
                <p className="mt-0.5 text-[10px] text-ink-muted">Awaiting verification</p>
              </div>
            </CardBody>
          </Card>
          <Card>
            <CardBody padded={false} className="flex items-start gap-3 p-4">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-red-50 text-red-700 ring-1 ring-red-200"><UserRoundX className="h-5 w-5" /></span>
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[.12em] text-ink-muted">Suspended</p>
                <p className="mt-1 text-2xl font-extrabold text-ink">{statsUnavailable ? '—' : counts.Suspended}</p>
                <p className="mt-0.5 text-[10px] text-ink-muted">Access restricted</p>
              </div>
            </CardBody>
          </Card>
        </div>
      </PageTopPanel>

      <div className="grid gap-5 xl:grid-cols-[1.5fr_.72fr]">
        <Card className="overflow-hidden">
          <CardHeader title="Resident directory" description="Verified, pending, and suspended resident accounts" />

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
                  {item === 'all' ? 'All residents' : item}
                  <span className={cn('rounded px-1.5 py-0.5 text-[9px]', filter === item ? 'bg-white/20' : 'bg-surface')}>{statsUnavailable ? '—' : counts[item]}</span>
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
                <Input
                  aria-label="Search residents"
                  className="w-[190px] py-2 pl-8 pr-8 text-xs"
                  placeholder="Search residents..."
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                />
                {search && (
                  <button type="button" aria-label="Clear search" className="absolute right-2 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink" onClick={() => setSearch('')}>
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
              <Select aria-label="Filter by zone" className="w-[132px] py-2 text-xs" value={zoneFilter} onChange={(event) => setZoneFilter(event.target.value)}>
                <option value="all">All zones</option>
                {zones.data?.items.map((zone) => <option key={zone.id} value={zone.id}>{zone.name}</option>)}
              </Select>
              <Select aria-label="Sort residents" className="w-[132px] py-2 text-xs" value={sort} onChange={(event) => setSort(event.target.value as ResidentSort)}>
                <option value="name-asc">Name A–Z</option>
                <option value="name-desc">Name Z–A</option>
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
                <option value="status">Status order</option>
              </Select>
              <div role="group" aria-label="Resident view" className="inline-flex rounded-xl border border-line bg-canvas p-1">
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
            {residents.isPending ? (
              <div className="p-4">
                {view === 'table' ? (
                  <div className="space-y-3">{Array.from({ length: 5 }).map((_, index) => <Skeleton key={index} className="h-12 w-full" />)}</div>
                ) : (
                  <div className="grid gap-3 lg:grid-cols-2">{Array.from({ length: 4 }).map((_, index) => <Skeleton key={index} className="h-28 w-full" />)}</div>
                )}
              </div>
            ) : residents.isError ? (
              <ErrorState message={errorMessage(residents.error)} onRetry={() => void residents.refetch()} />
            ) : sortedRows.length === 0 ? (
              <EmptyState
                title="No residents match"
                description="Try a different status, search term, or clear the filters."
                action={hasFilters ? <Button size="sm" onClick={clearFilters}>Clear filters</Button> : undefined}
              />
            ) : view === 'table' ? (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[760px] text-left text-xs">
                  <thead className="bg-canvas text-[9px] uppercase tracking-[.12em] text-ink-muted">
                    <tr>
                      <th className="px-3 py-2 font-bold">Resident</th>
                      <th className="px-3 py-2 font-bold">Zone</th>
                      <th className="px-3 py-2 font-bold">Status</th>
                      <th className="px-3 py-2 font-bold">Joined</th>
                      <th className="px-3 py-2 text-right font-bold">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {sortedRows.map((row) => (
                      <tr key={row.id} className="transition hover:bg-slate-50/60">
                        <td className="px-3 py-2.5">
                          <div className="flex items-center gap-2">
                            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-emerald-100 text-[9px] font-extrabold text-emerald-800">{initials(row.name)}</span>
                            <div className="min-w-0">
                              <p className="truncate font-bold text-ink">{row.name}</p>
                              <p className="mt-0.5 flex items-center gap-1 text-[9px] text-ink-muted"><Mail className="h-2.5 w-2.5" />{row.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-2.5 text-[11px] text-ink-muted">
                          <p className="font-semibold text-ink">{row.zone}</p>
                          <p className="mt-0.5 text-[9px] text-ink-muted">{row.address}</p>
                        </td>
                        <td className="px-3 py-2.5"><ResidentStatusPill status={row.status} /></td>
                        <td className="px-3 py-2.5 text-[10px] text-ink-muted">{row.joined}</td>
                        <td className="px-3 py-2.5">
                          <div className="flex items-center justify-end gap-0.5">
                            {row.status === 'Pending' && (
                              <>
                                <Button variant="ghost" size="sm" className="px-1.5 py-1 text-emerald-700 hover:bg-green-50 hover:text-emerald-800" aria-label={`Verify ${row.name}`} title="Verify resident" onClick={() => approve(row)} disabled={actionPending}>
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                </Button>
                                <Button variant="ghost" size="sm" className="px-1.5 py-1 text-red-600 hover:bg-red-50 hover:text-red-700" aria-label={`Reject ${row.name}`} title="Reject verification" onClick={() => reject(row)} disabled={actionPending}>
                                  <X className="h-3.5 w-3.5" />
                                </Button>
                              </>
                            )}
                            {row.status === 'Suspended' ? (
                              <Button variant="ghost" size="sm" className="px-1.5 py-1 text-blue-600 hover:bg-blue-50 hover:text-blue-700" aria-label={`Restore ${row.name}`} title="Restore access" onClick={() => restore(row)} disabled={actionPending}>
                                <UserRoundCheck className="h-3.5 w-3.5" />
                              </Button>
                            ) : (
                              <Button variant="ghost" size="sm" className="px-1.5 py-1 text-red-600 hover:bg-red-50 hover:text-red-700" aria-label={`Suspend ${row.name}`} title="Suspend access" onClick={() => suspend(row)} disabled={actionPending}>
                                <UserRoundX className="h-3.5 w-3.5" />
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
              <div className="grid gap-3 p-4 lg:grid-cols-2">
                {groupedRows.map((group) => (
                  <section key={group.status} className="rounded-xl border border-line bg-canvas p-3">
                    <div className="flex items-center justify-between gap-2">
                      <ResidentStatusPill status={group.status} />
                      <span className="rounded-full bg-surface px-2 py-0.5 text-[9px] font-bold text-ink-muted ring-1 ring-line">{group.rows.length} residents</span>
                    </div>
                    <div className="mt-3 space-y-2">
                      {group.rows.map((row) => (
                        <article key={row.id} className="rounded-xl border border-line bg-surface p-3 transition hover:border-emerald-200 hover:shadow-sm">
                          <div className="flex items-start gap-2">
                            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-emerald-100 text-[10px] font-extrabold text-emerald-800">{initials(row.name)}</span>
                            <div className="min-w-0">
                              <h4 className="truncate text-sm font-extrabold text-ink">{row.name}</h4>
                              <p className="mt-0.5 flex items-center gap-1 truncate text-[10px] text-ink-muted"><Mail className="h-3 w-3" />{row.email}</p>
                            </div>
                          </div>
                          <div className="mt-3 flex items-center justify-between gap-2 border-t border-line pt-2.5">
                            <span className="truncate text-[9px] font-semibold text-ink-muted">{row.zone} · {row.joined}</span>
                            <div className="flex items-center gap-0.5">
                              {row.status === 'Pending' && (
                                <>
                                  <Button variant="ghost" size="sm" className="px-1.5 py-1 text-emerald-700 hover:bg-green-50 hover:text-emerald-800" aria-label={`Verify ${row.name}`} title="Verify resident" onClick={() => approve(row)} disabled={actionPending}>
                                    <CheckCircle2 className="h-3.5 w-3.5" />
                                  </Button>
                                  <Button variant="ghost" size="sm" className="px-1.5 py-1 text-red-600 hover:bg-red-50 hover:text-red-700" aria-label={`Reject ${row.name}`} title="Reject verification" onClick={() => reject(row)} disabled={actionPending}>
                                    <X className="h-3.5 w-3.5" />
                                  </Button>
                                </>
                              )}
                              {row.status === 'Suspended' ? (
                                <Button variant="ghost" size="sm" className="px-1.5 py-1 text-blue-600 hover:bg-blue-50 hover:text-blue-700" aria-label={`Restore ${row.name}`} title="Restore access" onClick={() => restore(row)} disabled={actionPending}>
                                  <UserRoundCheck className="h-3.5 w-3.5" />
                                </Button>
                              ) : (
                                <Button variant="ghost" size="sm" className="px-1.5 py-1 text-red-600 hover:bg-red-50 hover:text-red-700" aria-label={`Suspend ${row.name}`} title="Suspend access" onClick={() => suspend(row)} disabled={actionPending}>
                                  <UserRoundX className="h-3.5 w-3.5" />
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

        <Card>
          <CardHeader title="Verification queue" description="Residents waiting for zone approval" />
          <CardBody>
            <div className="flex items-end justify-between">
              <p className="text-4xl font-extrabold tracking-tight text-ink">{statsUnavailable ? '—' : counts.Pending}</p>
              <span className="rounded-full bg-amber-50 px-3 py-1.5 text-[10px] font-bold text-amber-700 ring-1 ring-amber-200">Needs review</span>
            </div>
            <div className="mt-5 space-y-3">
              {pending.isPending ? (
                <div className="space-y-3">{Array.from({ length: 3 }).map((_, index) => <Skeleton key={index} className="h-12 w-full" />)}</div>
              ) : pending.isError ? (
                <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-3">
                  <p className="text-[11px] font-semibold text-red-700">{errorMessage(pending.error)}</p>
                  <Button size="sm" variant="secondary" className="mt-2" onClick={() => void pending.refetch()}>Retry</Button>
                </div>
              ) : pendingRows.length === 0 ? (
                <p className="rounded-xl border border-line bg-canvas px-3 py-4 text-xs text-ink-muted">No residents are waiting for verification.</p>
              ) : pendingRows.map((row) => (
                <div key={row.id} className="flex items-center gap-3 rounded-xl border border-line bg-canvas px-3 py-2.5">
                  <span className="grid h-8 w-8 place-items-center rounded-full bg-surface text-[10px] font-extrabold text-emerald-800 shadow-sm">{initials(row.name)}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-ink">{row.name}</p>
                    <p className="truncate text-[10px] font-semibold text-ink-muted">{row.address}</p>
                    <p className="truncate text-[10px] text-ink-muted">{row.zone}</p>
                  </div>
                  <Button size="sm" variant="secondary" className="px-2 py-1 text-[10px]" onClick={() => approve(row)} disabled={actionPending}>Approve</Button>
                  <Button size="sm" variant="ghost" className="px-1.5 py-1 text-[10px] text-red-600 hover:bg-red-50 hover:text-red-700" aria-label={`Reject ${row.name}`} title="Reject verification" onClick={() => reject(row)} disabled={actionPending}>
                    <X className="h-3 w-3" />
                  </Button>
                </div>
              ))}
            </div>
            <Button size="sm" variant="secondary" className="mt-4 w-full" onClick={() => setFilter('Pending')}>Review pending</Button>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
