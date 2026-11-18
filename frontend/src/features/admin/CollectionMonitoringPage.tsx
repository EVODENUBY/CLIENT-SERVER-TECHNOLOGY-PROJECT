import { Activity, ArrowRight, CheckCircle2, CircleAlert, Clock3, MapPinned, Truck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card, CardBody, CardHeader } from '../../components/ui/Card';

type CollectionStatus = 'Completed' | 'In progress' | 'Pending' | 'Missed';

interface CollectionRow {
  zone: string;
  truck: string;
  time: string;
  status: CollectionStatus;
  updated: string;
  crew: string;
}

const collections: CollectionRow[] = [
  { zone: 'Central Zone', truck: 'PWCS-01', time: '08:00 AM', status: 'Completed', updated: '09:12 AM', crew: 'Team A' },
  { zone: 'Northern Zone', truck: 'PWCS-04', time: '09:00 AM', status: 'Completed', updated: '10:04 AM', crew: 'Team B' },
  { zone: 'Eastern Zone', truck: 'PWCS-07', time: '08:30 AM', status: 'Completed', updated: '09:48 AM', crew: 'Team C' },
  { zone: 'Southern Zone', truck: 'PWCS-09', time: '09:00 AM', status: 'Completed', updated: '10:21 AM', crew: 'Team A' },
  { zone: 'Western Zone', truck: 'PWCS-02', time: '10:00 AM', status: 'In progress', updated: '10:36 AM', crew: 'Team D' },
  { zone: 'Riverside Zone', truck: 'PWCS-05', time: '10:30 AM', status: 'In progress', updated: '10:42 AM', crew: 'Team B' },
  { zone: 'Hillview Zone', truck: 'PWCS-03', time: '11:00 AM', status: 'Pending', updated: 'Not started', crew: 'Team C' },
  { zone: 'Lakeview Zone', truck: 'PWCS-08', time: '11:30 AM', status: 'Missed', updated: '10:15 AM', crew: 'Team D' }
];

const summary = [
  { label: 'Completed', value: collections.filter((row) => row.status === 'Completed').length, icon: CheckCircle2, tone: 'tone-mint' },
  { label: 'In progress', value: collections.filter((row) => row.status === 'In progress').length, icon: Activity, tone: 'tone-blue' },
  { label: 'Pending', value: collections.filter((row) => row.status === 'Pending').length, icon: Clock3, tone: 'tone-gold' },
  { label: 'Missed', value: collections.filter((row) => row.status === 'Missed').length, icon: CircleAlert, tone: 'tone-amber' }
];

function statusTone(status: CollectionStatus) {
  if (status === 'Completed') return 'success' as const;
  if (status === 'In progress') return 'info' as const;
  if (status === 'Pending') return 'warning' as const;
  return 'danger' as const;
}

export function CollectionMonitoringPage() {
  const completed = collections.filter((row) => row.status === 'Completed').length;
  const progress = Math.round((completed / collections.length) * 100);

  return (
    <div className="space-y-6 pb-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-[.16em] text-emerald-700">Live operations</p>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">Collection monitoring</h1>
          <p className="mt-1 text-sm text-slate-500">Track today's pickups, exceptions, and route completion in real time.</p>
        </div>
        <div className="flex gap-2">
          <Link to="/admin/schedules"><Button size="sm" variant="secondary"><Clock3 size={15}/> Schedules</Button></Link>
          <Link to="/admin/trucks"><Button size="sm"><Truck size={15}/> Fleet</Button></Link>
        </div>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {summary.map(({ label, value, icon: Icon, tone }) => (
          <article key={label} className="rounded-2xl border border-slate-100 bg-white p-5 shadow-[0_8px_28px_-24px_rgba(15,23,42,.35)]">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-slate-500">{label}</p>
              <span className={`grid h-10 w-10 place-items-center rounded-xl ${tone}`}><Icon size={19}/></span>
            </div>
            <p className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900">{value}</p>
            <p className="mt-1 text-[10px] text-slate-400">Today's collection routes</p>
          </article>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.5fr_.72fr]">
        <Card className="overflow-hidden">
          <CardHeader
            title="Today's pickups"
            description="Route status and latest field updates"
            action={<span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-[10px] font-bold text-emerald-700"><Activity size={13}/> Live board</span>}
          />
          <CardBody className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px] text-left text-sm">
                <thead className="bg-slate-50 text-[10px] uppercase tracking-[.12em] text-slate-400">
                  <tr>
                    <th className="px-5 py-3 font-bold">Zone</th>
                    <th className="px-5 py-3 font-bold">Truck</th>
                    <th className="px-5 py-3 font-bold">Window</th>
                    <th className="px-5 py-3 font-bold">Crew</th>
                    <th className="px-5 py-3 font-bold">Status</th>
                    <th className="px-5 py-3 font-bold">Last update</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {collections.map((row) => (
                    <tr key={row.zone} className="transition-colors hover:bg-slate-50/70">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <span className="grid h-9 w-9 place-items-center rounded-lg bg-emerald-50 text-emerald-700"><MapPinned size={16}/></span>
                          <span className="font-bold text-slate-800">{row.zone}</span>
                        </div>
                      </td>
                      <td className="px-5 py-4"><span className="rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-600">{row.truck}</span></td>
                      <td className="px-5 py-4 text-slate-600">{row.time}</td>
                      <td className="px-5 py-4 text-slate-600">{row.crew}</td>
                      <td className="px-5 py-4"><Badge tone={statusTone(row.status)}>{row.status}</Badge></td>
                      <td className="px-5 py-4 text-xs text-slate-400">{row.updated}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardBody>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader title="Route progress" description="Completed pickups across today's board" />
            <CardBody>
              <div className="flex items-end justify-between">
                <p className="text-4xl font-extrabold tracking-tight text-slate-900">{progress}%</p>
                <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-[10px] font-bold text-emerald-700">{completed} of {collections.length}</span>
              </div>
              <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-slate-100">
                <div className="h-full rounded-full bg-gradient-to-r from-emerald-600 to-teal-500" style={{ width: `${progress}%` }} />
              </div>
              <div className="mt-5 grid gap-3">
                {summary.map(({ label, value }) => (
                  <div key={label} className="flex items-center justify-between text-xs">
                    <span className="text-slate-500">{label}</span>
                    <b className="text-slate-800">{value}</b>
                  </div>
                ))}
              </div>
            </CardBody>
          </Card>

          <Card className="bg-[#0b3d26] text-white">
            <CardBody>
              <div className="flex items-center gap-2 text-emerald-200"><CircleAlert size={16}/><span className="text-xs font-bold">Exception watch</span></div>
              <p className="mt-3 text-sm font-semibold">Lakeview Zone needs attention</p>
              <p className="mt-1 text-xs leading-5 text-emerald-50/65">The 11:30 AM pickup was marked missed. Review the route note and reassign a truck if needed.</p>
              <Link to="/admin/trucks" className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-emerald-200">Open fleet <ArrowRight size={13}/></Link>
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}
