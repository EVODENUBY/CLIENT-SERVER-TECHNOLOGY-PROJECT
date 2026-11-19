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
import { EmptyState } from '../../components/ui/Feedback';
import { useToast } from '../../components/ui/Toast';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { cn } from '../../lib/cn';

type CollectionStatus = 'Completed' | 'In progress' | 'Pending' | 'Missed';
type StatusFilter = CollectionStatus | 'all';
type CollectionSort = 'time-asc' | 'time-desc' | 'zone-asc' | 'status-asc' | 'updated-desc';
type CollectionView = 'table' | 'board';

interface CollectionRow {
  id: string;
  zone: string;
  truck: string;
  time: string;
  status: CollectionStatus;
  updated: string;
  crew: string;
  note: string;
}

const statusOrder: CollectionStatus[] = ['In progress', 'Pending', 'Completed', 'Missed'];

const statusRank: Record<CollectionStatus, number> = {
  'In progress': 0,
  Pending: 1,
  Completed: 2,
  Missed: 3
};

const statusPillStyles: Record<CollectionStatus, string> = {
  Completed: 'bg-green-50 text-green-800 ring-green-200',
  'In progress': 'bg-blue-50 text-blue-700 ring-blue-200',
  Pending: 'bg-amber-50 text-amber-700 ring-amber-200',
  Missed: 'bg-red-50 text-red-700 ring-red-200'
};

const statusDotStyles: Record<CollectionStatus, string> = {
  Completed: 'bg-green-500',
  'In progress': 'bg-blue-500',
  Pending: 'bg-amber-500',
  Missed: 'bg-red-500'
};

const initialRows: CollectionRow[] = [
  { id: 'col-01', zone: 'Central Zone', truck: 'PWCS-01', time: '08:00 AM', status: 'Completed', updated: '09:12 AM', crew: 'Team A', note: 'Route cleared on schedule.' },
  { id: 'col-02', zone: 'Northern Zone', truck: 'PWCS-04', time: '09:00 AM', status: 'Completed', updated: '10:04 AM', crew: 'Team B', note: 'All containers collected.' },
  { id: 'col-03', zone: 'Eastern Zone', truck: 'PWCS-07', time: '08:30 AM', status: 'Completed', updated: '09:48 AM', crew: 'Team C', note: 'No access issues reported.' },
  { id: 'col-04', zone: 'Southern Zone', truck: 'PWCS-09', time: '09:00 AM', status: 'Completed', updated: '10:21 AM', crew: 'Team A', note: 'Collection confirmed by crew.' },
  { id: 'col-05', zone: 'Western Zone', truck: 'PWCS-02', time: '10:00 AM', status: 'In progress', updated: '10:36 AM', crew: 'Team D', note: 'Crew currently on route.' },
  { id: 'col-06', zone: 'Riverside Zone', truck: 'PWCS-05', time: '10:30 AM', status: 'In progress', updated: '10:42 AM', crew: 'Team B', note: 'Two stops remaining.' },
  { id: 'col-07', zone: 'Hillview Zone', truck: 'PWCS-03', time: '11:00 AM', status: 'Pending', updated: 'Not started', crew: 'Team C', note: 'Awaiting dispatch window.' },
  { id: 'col-08', zone: 'Lakeview Zone', truck: 'PWCS-08', time: '11:30 AM', status: 'Missed', updated: '10:15 AM', crew: 'Team D', note: 'Truck unavailable at dispatch.' }
];

const emptyEditForm = {
  truck: '',
  crew: '',
  status: 'Pending' as CollectionStatus,
  note: ''
};

function timeToMinutes(value: string) {
  const match = value.match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i);
  if (!match) return 0;

  let hour = Number(match[1]) % 12;
  if (match[3].toUpperCase() === 'PM') hour += 12;
  return hour * 60 + Number(match[2]);
}

function nowLabel() {
  return new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: true }).format(new Date());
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
      {status}
    </span>
  );
}

export function CollectionMonitoringPage() {
  const [rows, setRows] = useState<CollectionRow[]>(initialRows);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<StatusFilter>('all');
  const [sort, setSort] = useState<CollectionSort>('time-asc');
  const [view, setView] = useState<CollectionView>(getStoredView);
  const [editTarget, setEditTarget] = useState<CollectionRow | null>(null);
  const [editForm, setEditForm] = useState(emptyEditForm);
  const [refreshedAt, setRefreshedAt] = useState<string | null>(null);
  const { showToast } = useToast();
  const query = useDebouncedValue(search.trim());

  useEffect(() => {
    try {
      localStorage.setItem('pwcs-collections-view', view);
    } catch {
      void 0;
    }
  }, [view]);

  const counts = useMemo(() => ({
    all: rows.length,
    Completed: rows.filter((row) => row.status === 'Completed').length,
    'In progress': rows.filter((row) => row.status === 'In progress').length,
    Pending: rows.filter((row) => row.status === 'Pending').length,
    Missed: rows.filter((row) => row.status === 'Missed').length
  }), [rows]);

  const progress = rows.length ? Math.round((counts.Completed / rows.length) * 100) : 0;
  const exceptions = rows.filter((row) => row.status === 'Missed');

  const filteredRows = useMemo(() => {
    const needle = query.toLowerCase();

    return rows.filter((row) => {
      const matchesQuery = !needle || [row.zone, row.truck, row.crew, row.status, row.time, row.note].some((value) => value.toLowerCase().includes(needle));
      const matchesStatus = filter === 'all' || row.status === filter;
      return matchesQuery && matchesStatus;
    });
  }, [filter, query, rows]);

  const sortedRows = useMemo(() => {
    return [...filteredRows].sort((a, b) => {
      if (sort === 'time-desc') return timeToMinutes(b.time) - timeToMinutes(a.time);
      if (sort === 'zone-asc') return a.zone.localeCompare(b.zone);
      if (sort === 'status-asc') return statusRank[a.status] - statusRank[b.status];
      if (sort === 'updated-desc') return b.updated.localeCompare(a.updated);
      return timeToMinutes(a.time) - timeToMinutes(b.time);
    });
  }, [filteredRows, sort]);

  const groupedRows = statusOrder
    .map((status) => ({ status, rows: sortedRows.filter((row) => row.status === status) }))
    .filter((group) => group.rows.length > 0);

  const hasFilters = Boolean(query) || filter !== 'all';

  const clearFilters = () => {
    setSearch('');
    setFilter('all');
  };

  const applyStatus = (row: CollectionRow, status: CollectionStatus, message: string, tone: 'success' | 'info' | 'danger' = 'success') => {
    setRows((previous) => previous.map((item) => (
      item.id === row.id ? { ...item, status, updated: nowLabel() } : item
    )));
    showToast(message, tone);
  };

  const advanceStatus = (row: CollectionRow) => {
    if (row.status === 'Completed') return;

    if (row.status === 'Missed') {
      applyStatus(row, 'In progress', `${row.zone} recovered and back on route.`, 'info');
      return;
    }

    const next: CollectionStatus = row.status === 'Pending' ? 'In progress' : 'Completed';
    applyStatus(row, next, `${row.zone} marked ${next.toLowerCase()}.`);
  };

  const markMissed = (row: CollectionRow) => {
    applyStatus(row, 'Missed', `${row.zone} flagged as missed.`, 'danger');
  };

  const refreshBoard = () => {
    const stamp = nowLabel();
    setRefreshedAt(stamp);
    showToast('Live collection board refreshed.', 'info');
  };

  const resetBoard = () => {
    setRows(initialRows.map((row) => ({ ...row })));
    setRefreshedAt(null);
    setEditTarget(null);
    clearFilters();
    showToast('Collection board reset to today’s baseline.', 'info');
  };

  const openEdit = (row: CollectionRow) => {
    setEditTarget(row);
    setEditForm({ truck: row.truck, crew: row.crew, status: row.status, note: row.note });
  };

  const closeEdit = () => {
    setEditTarget(null);
    setEditForm(emptyEditForm);
  };

  const saveEdit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editTarget) return;

    const truck = editForm.truck.trim();
    const crew = editForm.crew.trim();
    if (!truck || !crew) {
      showToast('Truck and crew are required.', 'danger');
      return;
    }

    setRows((previous) => previous.map((row) => (
      row.id === editTarget.id
        ? { ...row, truck, crew, status: editForm.status, note: editForm.note.trim() || 'Field update recorded.', updated: nowLabel() }
        : row
    )));
    showToast(`${editTarget.zone} update saved.`, 'success');
    closeEdit();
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
            <Button size="sm" variant="secondary" onClick={refreshBoard}>
              <RefreshCw size={14} />
              Refresh
            </Button>
            <Button size="sm" variant="ghost" onClick={resetBoard}>
              <RotateCcw size={14} />
              Reset
            </Button>
            <Link to="/admin/schedules" className={secondaryLinkClass}><Clock3 size={14} /> Schedules</Link>
            <Link to="/admin/trucks" className={primaryLinkClass}><Truck size={14} /> Fleet</Link>
          </>
        }
      >
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Card>
            <CardBody padded={false} className="flex items-start gap-3 p-4">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-green-50 text-green-800 ring-1 ring-green-200"><CheckCircle2 className="h-5 w-5" /></span>
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[.12em] text-ink-muted">Completed</p>
                <p className="mt-1 text-2xl font-extrabold text-ink">{counts.Completed}</p>
                <p className="mt-0.5 text-[10px] text-ink-muted">Routes cleared today</p>
              </div>
            </CardBody>
          </Card>
          <Card>
            <CardBody padded={false} className="flex items-start gap-3 p-4">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-700 ring-1 ring-blue-200"><Activity className="h-5 w-5" /></span>
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[.12em] text-ink-muted">In progress</p>
                <p className="mt-1 text-2xl font-extrabold text-ink">{counts['In progress']}</p>
                <p className="mt-0.5 text-[10px] text-ink-muted">Crews currently active</p>
              </div>
            </CardBody>
          </Card>
          <Card>
            <CardBody padded={false} className="flex items-start gap-3 p-4">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-700 ring-1 ring-amber-200"><Clock3 className="h-5 w-5" /></span>
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[.12em] text-ink-muted">Pending</p>
                <p className="mt-1 text-2xl font-extrabold text-ink">{counts.Pending}</p>
                <p className="mt-0.5 text-[10px] text-ink-muted">Awaiting dispatch</p>
              </div>
            </CardBody>
          </Card>
          <Card>
            <CardBody padded={false} className="flex items-start gap-3 p-4">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-red-50 text-red-700 ring-1 ring-red-200"><AlertCircle className="h-5 w-5" /></span>
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[.12em] text-ink-muted">Missed</p>
                <p className="mt-1 text-2xl font-extrabold text-ink">{counts.Missed}</p>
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
            description={`Route status and latest field updates${refreshedAt ? ` · refreshed ${refreshedAt}` : ''}`}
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
                  {item === 'all' ? 'All routes' : item}
                  <span className={cn('rounded px-1.5 py-0.5 text-[9px]', filter === item ? 'bg-white/20' : 'bg-surface')}>{counts[item]}</span>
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
            {sortedRows.length === 0 ? (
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
                              <p className="truncate font-bold text-ink">{row.zone}</p>
                              <p className="mt-0.5 max-w-[180px] truncate text-[9px] text-ink-muted" title={row.note}>{row.note}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-2.5">
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">{row.truck}</span>
                          <p className="mt-0.5 text-[9px] text-ink-muted">{row.crew}</p>
                        </td>
                        <td className="px-3 py-2.5 font-semibold text-ink">{row.time}</td>
                        <td className="px-3 py-2.5"><CollectionStatusPill status={row.status} /></td>
                        <td className="px-3 py-2.5 text-[10px] text-ink-muted">{row.updated}</td>
                        <td className="px-3 py-2.5">
                          <div className="flex items-center justify-end gap-0.5">
                            <Button variant="ghost" size="sm" className="px-1.5 py-1" aria-label={`Update ${row.zone}`} title={`Update ${row.zone}`} onClick={() => openEdit(row)}>
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            {row.status !== 'Completed' && (
                              <Button
                                variant="ghost"
                                size="sm"
                                className="px-1.5 py-1 text-emerald-700 hover:bg-green-50 hover:text-emerald-800"
                                aria-label={`${row.status === 'Missed' ? 'Recover' : 'Advance'} ${row.zone}`}
                                title={row.status === 'Missed' ? 'Recover route' : 'Advance status'}
                                onClick={() => advanceStatus(row)}
                              >
                                <ArrowRight className="h-3.5 w-3.5" />
                              </Button>
                            )}
                            {(row.status === 'Pending' || row.status === 'In progress') && (
                              <Button
                                variant="ghost"
                                size="sm"
                                className="px-1.5 py-1 text-red-600 hover:bg-red-50 hover:text-red-700"
                                aria-label={`Mark ${row.zone} missed`}
                                title="Mark missed"
                                onClick={() => markMissed(row)}
                              >
                                <AlertCircle className="h-3.5 w-3.5" />
                              </Button>
                            )}
                            {row.status === 'Completed' && <span className="ml-1 text-[9px] font-bold text-emerald-700">Done</span>}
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
                              <p className="text-[10px] font-black text-ink-muted">{row.time}</p>
                              <h4 className="mt-0.5 truncate text-sm font-extrabold text-ink">{row.zone}</h4>
                            </div>
                            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">{row.truck}</span>
                          </div>
                          <p className="mt-2 line-clamp-2 min-h-8 text-[10px] leading-4 text-ink-muted">{row.note}</p>
                          <div className="mt-3 flex items-center justify-between gap-2 border-t border-line pt-2.5">
                            <span className="text-[9px] font-semibold text-ink-muted">{row.crew} · {row.updated}</span>
                            <div className="flex items-center gap-0.5">
                              <Button variant="ghost" size="sm" className="px-1.5 py-1" aria-label={`Update ${row.zone}`} title={`Update ${row.zone}`} onClick={() => openEdit(row)}>
                                <Pencil className="h-3.5 w-3.5" />
                              </Button>
                              {row.status !== 'Completed' && (
                                <Button variant="ghost" size="sm" className="px-1.5 py-1 text-emerald-700 hover:bg-green-50 hover:text-emerald-800" aria-label={`${row.status === 'Missed' ? 'Recover' : 'Advance'} ${row.zone}`} title="Advance route" onClick={() => advanceStatus(row)}>
                                  <ArrowRight className="h-3.5 w-3.5" />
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
                <p className="text-4xl font-extrabold tracking-tight text-ink">{progress}%</p>
                <span className="rounded-full bg-green-50 px-3 py-1.5 text-[10px] font-bold text-green-800 ring-1 ring-green-200">{counts.Completed} of {rows.length}</span>
              </div>
              <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-canvas">
                <div className="h-full rounded-full bg-gradient-to-r from-emerald-600 to-teal-500" style={{ width: `${progress}%` }} />
              </div>
              <div className="mt-5 grid gap-3">
                {statusOrder.map((status) => (
                  <div key={status} className="flex items-center justify-between text-xs">
                    <span className="text-ink-muted">{status}</span>
                    <b className="text-ink">{counts[status]}</b>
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
                  <p className="mt-3 text-sm font-semibold">{exceptions[0].zone} needs attention</p>
                  <p className="mt-1 text-xs leading-5 text-emerald-50/65">{exceptions[0].note} Reported at {exceptions[0].updated} by {exceptions[0].crew}.</p>
                  <Button size="sm" variant="secondary" className="mt-4" onClick={() => advanceStatus(exceptions[0])}>Recover route</Button>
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
        description={editTarget ? `Record a field update for ${editTarget.zone}.` : undefined}
        onClose={closeEdit}
        footer={
          <>
            <Button variant="secondary" onClick={closeEdit}>Cancel</Button>
            <Button type="submit" form="collection-update-form">Save update</Button>
          </>
        }
      >
        <form id="collection-update-form" onSubmit={saveEdit} className="grid gap-4 sm:grid-cols-2">
          <Field label="Truck" htmlFor="collection-truck">
            <Input id="collection-truck" required value={editForm.truck} onChange={(event) => setEditForm((previous) => ({ ...previous, truck: event.target.value }))} />
          </Field>
          <Field label="Crew" htmlFor="collection-crew">
            <Input id="collection-crew" required value={editForm.crew} onChange={(event) => setEditForm((previous) => ({ ...previous, crew: event.target.value }))} />
          </Field>
          <Field label="Status" htmlFor="collection-status">
            <Select id="collection-status" value={editForm.status} onChange={(event) => setEditForm((previous) => ({ ...previous, status: event.target.value as CollectionStatus }))}>
              {statusOrder.map((status) => <option key={status} value={status}>{status}</option>)}
            </Select>
          </Field>
          <div className="sm:col-span-2">
            <Field label="Route note" htmlFor="collection-note">
              <Textarea id="collection-note" value={editForm.note} onChange={(event) => setEditForm((previous) => ({ ...previous, note: event.target.value }))} />
            </Field>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
