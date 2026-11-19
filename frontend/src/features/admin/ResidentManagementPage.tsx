import {
  CheckCircle2,
  LayoutGrid,
  List,
  Mail,
  MapPinned,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  Trash2,
  UserRoundCheck,
  UserRoundX,
  Users,
  X
} from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { PageTopPanel } from '../../components/layout/PageTopPanel';
import { Button } from '../../components/ui/Button';
import { Card, CardBody, CardHeader } from '../../components/ui/Card';
import { Dialog } from '../../components/ui/Dialog';
import { Field, Input, Select } from '../../components/ui/Field';
import { EmptyState } from '../../components/ui/Feedback';
import { useToast } from '../../components/ui/Toast';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { cn } from '../../lib/cn';

type ResidentStatus = 'Verified' | 'Pending' | 'Suspended';
type StatusFilter = ResidentStatus | 'all';
type ResidentSort = 'name-asc' | 'name-desc' | 'newest' | 'oldest' | 'status';
type ResidentView = 'table' | 'board';

interface ResidentRow {
  id: string;
  name: string;
  email: string;
  zone: string;
  status: ResidentStatus;
  joined: string;
}

const zoneOptions = [
  'Central Zone',
  'Northern Zone',
  'Eastern Zone',
  'Southern Zone',
  'Western Zone',
  'Riverside Zone',
  'Hillview Zone',
  'Lakeview Zone'
];

const statusOrder: ResidentStatus[] = ['Pending', 'Verified', 'Suspended'];

const statusRank: Record<ResidentStatus, number> = {
  Pending: 0,
  Verified: 1,
  Suspended: 2
};

const statusPillStyles: Record<ResidentStatus, string> = {
  Verified: 'bg-green-50 text-green-800 ring-green-200',
  Pending: 'bg-amber-50 text-amber-700 ring-amber-200',
  Suspended: 'bg-red-50 text-red-700 ring-red-200'
};

const statusDotStyles: Record<ResidentStatus, string> = {
  Verified: 'bg-green-500',
  Pending: 'bg-amber-500',
  Suspended: 'bg-red-500'
};

const initialRows: ResidentRow[] = [
  { id: 'res-01', name: 'Aline Mukamana', email: 'aline.m@example.rw', zone: 'Central Zone', status: 'Verified', joined: '12 Nov 2026' },
  { id: 'res-02', name: 'Eric Niyonsenga', email: 'eric.n@example.rw', zone: 'Northern Zone', status: 'Verified', joined: '10 Nov 2026' },
  { id: 'res-03', name: 'Claudine Uwase', email: 'claudine.u@example.rw', zone: 'Eastern Zone', status: 'Pending', joined: '09 Nov 2026' },
  { id: 'res-04', name: 'Patrick Habimana', email: 'patrick.h@example.rw', zone: 'Southern Zone', status: 'Verified', joined: '07 Nov 2026' },
  { id: 'res-05', name: 'Diane Ingabire', email: 'diane.i@example.rw', zone: 'Western Zone', status: 'Pending', joined: '05 Nov 2026' },
  { id: 'res-06', name: 'Jean Bosco', email: 'jean.b@example.rw', zone: 'Riverside Zone', status: 'Suspended', joined: '02 Nov 2026' },
  { id: 'res-07', name: 'Sandrine Uwera', email: 'sandrine.u@example.rw', zone: 'Central Zone', status: 'Verified', joined: '29 Oct 2026' },
  { id: 'res-08', name: 'Emmanuel Rukundo', email: 'emmanuel.r@example.rw', zone: 'Hillview Zone', status: 'Pending', joined: '27 Oct 2026' }
];

const emptyForm = {
  name: '',
  email: '',
  zone: zoneOptions[0],
  status: 'Pending' as ResidentStatus
};

function initials(name: string) {
  return name.trim().split(/\s+/).map((part) => part[0]).slice(0, 2).join('').toUpperCase();
}

function todayLabel() {
  return new Intl.DateTimeFormat('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date());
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
  const [rows, setRows] = useState<ResidentRow[]>(initialRows);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<StatusFilter>('all');
  const [sort, setSort] = useState<ResidentSort>('name-asc');
  const [view, setView] = useState<ResidentView>(getStoredView);
  const [formTarget, setFormTarget] = useState<ResidentRow | 'new' | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [deleteTarget, setDeleteTarget] = useState<ResidentRow | null>(null);
  const { showToast } = useToast();
  const query = useDebouncedValue(search.trim());

  useEffect(() => {
    try {
      localStorage.setItem('pwcs-residents-view', view);
    } catch {
      void 0;
    }
  }, [view]);

  const counts = useMemo(() => ({
    all: rows.length,
    Verified: rows.filter((row) => row.status === 'Verified').length,
    Pending: rows.filter((row) => row.status === 'Pending').length,
    Suspended: rows.filter((row) => row.status === 'Suspended').length
  }), [rows]);

  const zoneCount = useMemo(() => new Set(rows.map((row) => row.zone)).size, [rows]);

  const filteredRows = useMemo(() => {
    const needle = query.toLowerCase();

    return rows.filter((row) => {
      const matchesQuery = !needle || [row.name, row.email, row.zone, row.status].some((value) => value.toLowerCase().includes(needle));
      const matchesStatus = filter === 'all' || row.status === filter;
      return matchesQuery && matchesStatus;
    });
  }, [filter, query, rows]);

  const sortedRows = useMemo(() => {
    return [...filteredRows].sort((a, b) => {
      if (sort === 'name-desc') return b.name.localeCompare(a.name);
      if (sort === 'newest') return new Date(b.joined).getTime() - new Date(a.joined).getTime();
      if (sort === 'oldest') return new Date(a.joined).getTime() - new Date(b.joined).getTime();
      if (sort === 'status') return statusRank[a.status] - statusRank[b.status];
      return a.name.localeCompare(b.name);
    });
  }, [filteredRows, sort]);

  const groupedRows = statusOrder
    .map((status) => ({ status, rows: sortedRows.filter((row) => row.status === status) }))
    .filter((group) => group.rows.length > 0);

  const pendingRows = rows.filter((row) => row.status === 'Pending');
  const hasFilters = Boolean(query) || filter !== 'all';

  const clearFilters = () => {
    setSearch('');
    setFilter('all');
  };

  const openCreate = () => {
    setFormTarget('new');
    setForm(emptyForm);
  };

  const openEdit = (row: ResidentRow) => {
    setFormTarget(row);
    setForm({ name: row.name, email: row.email, zone: row.zone, status: row.status });
  };

  const closeForm = () => {
    setFormTarget(null);
    setForm(emptyForm);
  };

  const saveResident = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = form.name.trim();
    const email = form.email.trim().toLowerCase();

    if (!name || !email || !form.zone) {
      showToast('Name, email, and zone are required.', 'danger');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      showToast('Enter a valid email address.', 'danger');
      return;
    }

    const duplicate = rows.some((row) => row.email.toLowerCase() === email && row.id !== (formTarget === 'new' ? null : formTarget?.id));
    if (duplicate) {
      showToast('A resident with this email already exists.', 'danger');
      return;
    }

    if (formTarget === 'new') {
      setRows((previous) => [...previous, { id: `res-${Date.now()}`, name, email, zone: form.zone, status: form.status, joined: todayLabel() }]);
      showToast(`${name} added to the resident directory.`, 'success');
    } else if (formTarget) {
      setRows((previous) => previous.map((row) => (row.id === formTarget.id ? { ...row, name, email, zone: form.zone, status: form.status } : row)));
      showToast(`${name} updated.`, 'success');
    }

    closeForm();
  };

  const setStatus = (row: ResidentRow, status: ResidentStatus, message: string, tone: 'success' | 'info' | 'danger' = 'success') => {
    setRows((previous) => previous.map((item) => (item.id === row.id ? { ...item, status } : item)));
    showToast(message, tone);
  };

  const verify = (row: ResidentRow) => setStatus(row, 'Verified', `${row.name} is now verified.`);
  const suspend = (row: ResidentRow) => setStatus(row, 'Suspended', `${row.name} access suspended.`, 'danger');
  const restore = (row: ResidentRow) => setStatus(row, 'Verified', `${row.name} access restored.`, 'info');

  const handleDelete = () => {
    if (!deleteTarget) return;
    setRows((previous) => previous.filter((row) => row.id !== deleteTarget.id));
    showToast(`${deleteTarget.name} removed from the directory.`, 'danger');
    setDeleteTarget(null);
  };

  const resetDirectory = () => {
    setRows(initialRows.map((row) => ({ ...row })));
    setFormTarget(null);
    setDeleteTarget(null);
    clearFilters();
    showToast('Resident directory reset to baseline.', 'info');
  };

  const secondaryLinkClass = 'inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface px-3 py-2 text-xs font-bold text-ink-muted transition hover:border-emerald-200 hover:text-emerald-800';

  return (
    <div className="space-y-5 pb-8">
      <PageTopPanel
        kicker="Community access"
        title="Resident management"
        description="Review verification requests and keep zone assignments accurate."
        actions={
          <>
            <Button size="sm" variant="ghost" onClick={resetDirectory}>
              <RotateCcw size={14} />
              Reset
            </Button>
            <Link to="/admin/zones" className={secondaryLinkClass}><MapPinned size={14} /> Zone directory</Link>
            <Button size="sm" onClick={openCreate}>
              <Plus size={14} />
              Add resident
            </Button>
          </>
        }
      >
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Card>
            <CardBody padded={false} className="flex items-start gap-3 p-4">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-green-50 text-green-800 ring-1 ring-green-200"><Users className="h-5 w-5" /></span>
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[.12em] text-ink-muted">Registered</p>
                <p className="mt-1 text-2xl font-extrabold text-ink">{counts.all}</p>
                <p className="mt-0.5 text-[10px] text-ink-muted">Across {zoneCount} service zones</p>
              </div>
            </CardBody>
          </Card>
          <Card>
            <CardBody padded={false} className="flex items-start gap-3 p-4">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-teal-50 text-teal-700 ring-1 ring-teal-200"><UserRoundCheck className="h-5 w-5" /></span>
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[.12em] text-ink-muted">Verified</p>
                <p className="mt-1 text-2xl font-extrabold text-ink">{counts.Verified}</p>
                <p className="mt-0.5 text-[10px] text-ink-muted">Zone access confirmed</p>
              </div>
            </CardBody>
          </Card>
          <Card>
            <CardBody padded={false} className="flex items-start gap-3 p-4">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-700 ring-1 ring-amber-200"><ShieldCheck className="h-5 w-5" /></span>
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[.12em] text-ink-muted">Pending review</p>
                <p className="mt-1 text-2xl font-extrabold text-ink">{counts.Pending}</p>
                <p className="mt-0.5 text-[10px] text-ink-muted">Awaiting verification</p>
              </div>
            </CardBody>
          </Card>
          <Card>
            <CardBody padded={false} className="flex items-start gap-3 p-4">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-red-50 text-red-700 ring-1 ring-red-200"><UserRoundX className="h-5 w-5" /></span>
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[.12em] text-ink-muted">Suspended</p>
                <p className="mt-1 text-2xl font-extrabold text-ink">{counts.Suspended}</p>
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
                  <span className={cn('rounded px-1.5 py-0.5 text-[9px]', filter === item ? 'bg-white/20' : 'bg-surface')}>{counts[item]}</span>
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
            {sortedRows.length === 0 ? (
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
                        <td className="px-3 py-2.5 text-[11px] text-ink-muted">{row.zone}</td>
                        <td className="px-3 py-2.5"><ResidentStatusPill status={row.status} /></td>
                        <td className="px-3 py-2.5 text-[10px] text-ink-muted">{row.joined}</td>
                        <td className="px-3 py-2.5">
                          <div className="flex items-center justify-end gap-0.5">
                            <Button variant="ghost" size="sm" className="px-1.5 py-1" aria-label={`Edit ${row.name}`} title={`Edit ${row.name}`} onClick={() => openEdit(row)}>
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            {row.status === 'Pending' && (
                              <Button variant="ghost" size="sm" className="px-1.5 py-1 text-emerald-700 hover:bg-green-50 hover:text-emerald-800" aria-label={`Verify ${row.name}`} title="Verify resident" onClick={() => verify(row)}>
                                <CheckCircle2 className="h-3.5 w-3.5" />
                              </Button>
                            )}
                            {row.status === 'Suspended' && (
                              <Button variant="ghost" size="sm" className="px-1.5 py-1 text-blue-600 hover:bg-blue-50 hover:text-blue-700" aria-label={`Restore ${row.name}`} title="Restore access" onClick={() => restore(row)}>
                                <UserRoundCheck className="h-3.5 w-3.5" />
                              </Button>
                            )}
                            {row.status !== 'Suspended' && (
                              <Button variant="ghost" size="sm" className="px-1.5 py-1 text-red-600 hover:bg-red-50 hover:text-red-700" aria-label={`Suspend ${row.name}`} title="Suspend access" onClick={() => suspend(row)}>
                                <UserRoundX className="h-3.5 w-3.5" />
                              </Button>
                            )}
                            <Button variant="ghost" size="sm" className="px-1.5 py-1 text-red-600 hover:bg-red-50 hover:text-red-700" aria-label={`Delete ${row.name}`} title="Delete resident" onClick={() => setDeleteTarget(row)}>
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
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
                              <Button variant="ghost" size="sm" className="px-1.5 py-1" aria-label={`Edit ${row.name}`} title={`Edit ${row.name}`} onClick={() => openEdit(row)}>
                                <Pencil className="h-3.5 w-3.5" />
                              </Button>
                              {row.status === 'Pending' && (
                                <Button variant="ghost" size="sm" className="px-1.5 py-1 text-emerald-700 hover:bg-green-50 hover:text-emerald-800" aria-label={`Verify ${row.name}`} title="Verify resident" onClick={() => verify(row)}>
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                </Button>
                              )}
                              <Button variant="ghost" size="sm" className="px-1.5 py-1 text-red-600 hover:bg-red-50 hover:text-red-700" aria-label={`Delete ${row.name}`} title="Delete resident" onClick={() => setDeleteTarget(row)}>
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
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
              <p className="text-4xl font-extrabold tracking-tight text-ink">{pendingRows.length}</p>
              <span className="rounded-full bg-amber-50 px-3 py-1.5 text-[10px] font-bold text-amber-700 ring-1 ring-amber-200">Needs review</span>
            </div>
            <div className="mt-5 space-y-3">
              {pendingRows.length === 0 ? (
                <p className="rounded-xl border border-line bg-canvas px-3 py-4 text-xs text-ink-muted">No residents are waiting for verification.</p>
              ) : pendingRows.map((row) => (
                <div key={row.id} className="flex items-center gap-3 rounded-xl border border-line bg-canvas px-3 py-2.5">
                  <span className="grid h-8 w-8 place-items-center rounded-full bg-surface text-[10px] font-extrabold text-emerald-800 shadow-sm">{initials(row.name)}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-ink">{row.name}</p>
                    <p className="truncate text-[10px] text-ink-muted">{row.zone}</p>
                  </div>
                  <Button size="sm" variant="secondary" className="px-2 py-1 text-[10px]" onClick={() => verify(row)}>Approve</Button>
                </div>
              ))}
            </div>
            <Button size="sm" variant="secondary" className="mt-4 w-full" onClick={() => setFilter('Pending')}>Review pending</Button>
          </CardBody>
        </Card>
      </div>

      <Dialog
        open={formTarget !== null}
        title={formTarget === 'new' ? 'Add resident' : 'Edit resident'}
        description={formTarget === 'new' ? 'Create a resident account and assign a service zone.' : 'Update resident details and access status.'}
        onClose={closeForm}
        footer={
          <>
            <Button variant="secondary" onClick={closeForm}>Cancel</Button>
            <Button type="submit" form="resident-form">{formTarget === 'new' ? 'Add resident' : 'Save changes'}</Button>
          </>
        }
      >
        <form id="resident-form" onSubmit={saveResident} className="grid gap-4 sm:grid-cols-2">
          <Field label="Full name" htmlFor="resident-name">
            <Input id="resident-name" required value={form.name} onChange={(event) => setForm((previous) => ({ ...previous, name: event.target.value }))} />
          </Field>
          <Field label="Email address" htmlFor="resident-email">
            <Input id="resident-email" type="email" required value={form.email} onChange={(event) => setForm((previous) => ({ ...previous, email: event.target.value }))} />
          </Field>
          <Field label="Service zone" htmlFor="resident-zone">
            <Select id="resident-zone" value={form.zone} onChange={(event) => setForm((previous) => ({ ...previous, zone: event.target.value }))}>
              {zoneOptions.map((zone) => <option key={zone} value={zone}>{zone}</option>)}
            </Select>
          </Field>
          <Field label="Status" htmlFor="resident-status">
            <Select id="resident-status" value={form.status} onChange={(event) => setForm((previous) => ({ ...previous, status: event.target.value as ResidentStatus }))}>
              {statusOrder.map((status) => <option key={status} value={status}>{status}</option>)}
            </Select>
          </Field>
        </form>
      </Dialog>

      <Dialog
        open={deleteTarget !== null}
        title="Delete resident"
        description={`Remove ${deleteTarget?.name ?? 'this resident'} from the directory? This cannot be undone.`}
        onClose={() => setDeleteTarget(null)}
        footer={
          <>
            <Button variant="secondary" onClick={() => setDeleteTarget(null)}>Cancel</Button>
            <Button variant="danger" onClick={handleDelete}>Delete resident</Button>
          </>
        }
      >
        <p className="text-sm leading-6 text-ink-muted">Their account will disappear from the directory, verification queue, and all resident views.</p>
      </Dialog>
    </div>
  );
}
