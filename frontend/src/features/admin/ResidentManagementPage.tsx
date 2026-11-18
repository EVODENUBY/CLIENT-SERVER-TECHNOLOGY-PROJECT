import { MapPinned, Search, ShieldCheck, UserRoundCheck, UserRoundX, Users } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card, CardBody, CardHeader } from '../../components/ui/Card';

type ResidentStatus = 'Verified' | 'Pending' | 'Suspended';
type Filter = 'All' | ResidentStatus;

interface ResidentRow {
  name: string;
  email: string;
  zone: string;
  status: ResidentStatus;
  joined: string;
}

const residents: ResidentRow[] = [
  { name: 'Aline Mukamana', email: 'aline.m@example.rw', zone: 'Central Zone', status: 'Verified', joined: '12 Nov 2026' },
  { name: 'Eric Niyonsenga', email: 'eric.n@example.rw', zone: 'Northern Zone', status: 'Verified', joined: '10 Nov 2026' },
  { name: 'Claudine Uwase', email: 'claudine.u@example.rw', zone: 'Eastern Zone', status: 'Pending', joined: '09 Nov 2026' },
  { name: 'Patrick Habimana', email: 'patrick.h@example.rw', zone: 'Southern Zone', status: 'Verified', joined: '07 Nov 2026' },
  { name: 'Diane Ingabire', email: 'diane.i@example.rw', zone: 'Western Zone', status: 'Pending', joined: '05 Nov 2026' },
  { name: 'Jean Bosco', email: 'jean.b@example.rw', zone: 'Riverside Zone', status: 'Suspended', joined: '02 Nov 2026' },
  { name: 'Sandrine Uwera', email: 'sandrine.u@example.rw', zone: 'Central Zone', status: 'Verified', joined: '29 Oct 2026' },
  { name: 'Emmanuel Rukundo', email: 'emmanuel.r@example.rw', zone: 'Hillview Zone', status: 'Pending', joined: '27 Oct 2026' }
];

const filters: Filter[] = ['All', 'Verified', 'Pending', 'Suspended'];

const stats = [
  { label: 'Registered residents', value: 1248, detail: 'Across all service zones', icon: Users, tone: 'tone-mint' },
  { label: 'Verified accounts', value: 1186, detail: 'Zone access confirmed', icon: UserRoundCheck, tone: 'tone-teal' },
  { label: 'Pending review', value: 42, detail: 'Awaiting verification', icon: ShieldCheck, tone: 'tone-gold' },
  { label: 'Suspended', value: 20, detail: 'Access currently restricted', icon: UserRoundX, tone: 'tone-amber' }
];

function statusTone(status: ResidentStatus) {
  if (status === 'Verified') return 'success' as const;
  if (status === 'Pending') return 'warning' as const;
  return 'danger' as const;
}

export function ResidentManagementPage() {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('All');
  const normalizedQuery = query.trim().toLowerCase();
  const visibleResidents = residents.filter((resident) => {
    const matchesFilter = filter === 'All' || resident.status === filter;
    const matchesQuery = !normalizedQuery || `${resident.name} ${resident.email} ${resident.zone}`.toLowerCase().includes(normalizedQuery);
    return matchesFilter && matchesQuery;
  });
  const pendingResidents = residents.filter((resident) => resident.status === 'Pending');

  return (
    <div className="space-y-6 pb-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-[.16em] text-emerald-700">Community access</p>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">Resident management</h1>
          <p className="mt-1 text-sm text-slate-500">Review verification requests and keep zone assignments accurate.</p>
        </div>
        <Link to="/admin/zones"><Button size="sm" variant="secondary"><MapPinned size={15}/> Zone directory</Button></Link>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(({ label, value, detail, icon: Icon, tone }) => (
          <article key={label} className="rounded-2xl border border-slate-100 bg-white p-5 shadow-[0_8px_28px_-24px_rgba(15,23,42,.35)]">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-slate-500">{label}</p>
              <span className={`grid h-10 w-10 place-items-center rounded-xl ${tone}`}><Icon size={19}/></span>
            </div>
            <p className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900">{value.toLocaleString()}</p>
            <p className="mt-1 text-[10px] text-slate-400">{detail}</p>
          </article>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.5fr_.72fr]">
        <Card className="overflow-hidden">
          <CardHeader
            title="Resident directory"
            description="Verified, pending, and suspended resident accounts"
            action={
              <div className="relative w-full sm:w-64">
                <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search residents..."
                  aria-label="Search residents"
                  className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 pl-10 pr-3 text-sm text-slate-700 outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-500/10"
                />
              </div>
            }
          />
          <div className="flex flex-wrap gap-2 border-b border-slate-100 px-5 py-3">
            {filters.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setFilter(item)}
                className={`rounded-full px-3 py-1.5 text-[10px] font-bold transition ${filter === item ? 'bg-emerald-700 text-white' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}`}
              >
                {item}
              </button>
            ))}
          </div>
          <CardBody className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px] text-left text-sm">
                <thead className="bg-slate-50 text-[10px] uppercase tracking-[.12em] text-slate-400">
                  <tr>
                    <th className="px-5 py-3 font-bold">Resident</th>
                    <th className="px-5 py-3 font-bold">Zone</th>
                    <th className="px-5 py-3 font-bold">Status</th>
                    <th className="px-5 py-3 font-bold">Joined</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {visibleResidents.map((resident) => (
                    <tr key={resident.email} className="transition-colors hover:bg-slate-50/70">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <span className="grid h-9 w-9 place-items-center rounded-full bg-emerald-100 text-[10px] font-extrabold text-emerald-800">
                            {resident.name.split(' ').map((part) => part[0]).slice(0, 2).join('')}
                          </span>
                          <div>
                            <p className="font-bold text-slate-800">{resident.name}</p>
                            <p className="mt-0.5 text-[10px] text-slate-400">{resident.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4 text-slate-600">{resident.zone}</td>
                      <td className="px-5 py-4"><Badge tone={statusTone(resident.status)}>{resident.status}</Badge></td>
                      <td className="px-5 py-4 text-xs text-slate-400">{resident.joined}</td>
                    </tr>
                  ))}
                  {!visibleResidents.length && (
                    <tr>
                      <td colSpan={4} className="px-5 py-10 text-center text-sm text-slate-500">No residents match this view.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Verification queue" description="Residents waiting for zone approval" />
          <CardBody>
            <div className="flex items-end justify-between">
              <p className="text-4xl font-extrabold tracking-tight text-slate-900">{pendingResidents.length}</p>
              <span className="rounded-full bg-amber-50 px-3 py-1.5 text-[10px] font-bold text-amber-700">Needs review</span>
            </div>
            <div className="mt-5 space-y-3">
              {pendingResidents.map((resident) => (
                <div key={resident.email} className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2.5">
                  <span className="grid h-8 w-8 place-items-center rounded-full bg-white text-[10px] font-extrabold text-emerald-800 shadow-sm">
                    {resident.name.split(' ').map((part) => part[0]).slice(0, 2).join('')}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-slate-800">{resident.name}</p>
                    <p className="truncate text-[10px] text-slate-400">{resident.zone}</p>
                  </div>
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
