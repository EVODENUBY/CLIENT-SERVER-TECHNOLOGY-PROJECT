import { ArrowUpRight, CalendarDays, CheckCircle2, CircleAlert, Clock3, MapPinned, Printer, TrendingUp } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Button } from '../../components/ui/Button';
import { Card, CardBody, CardHeader } from '../../components/ui/Card';

const weekly = [
  { day: 'Mon', completed: 32, missed: 3 },
  { day: 'Tue', completed: 41, missed: 2 },
  { day: 'Wed', completed: 36, missed: 4 },
  { day: 'Thu', completed: 48, missed: 2 },
  { day: 'Fri', completed: 39, missed: 3 },
  { day: 'Sat', completed: 28, missed: 1 },
  { day: 'Sun', completed: 18, missed: 1 }
];

const zones = [
  { name: 'Central Zone', completed: 248, missed: 4, rate: 98 },
  { name: 'Northern Zone', completed: 226, missed: 7, rate: 97 },
  { name: 'Eastern Zone', completed: 214, missed: 11, rate: 95 },
  { name: 'Southern Zone', completed: 198, missed: 9, rate: 96 },
  { name: 'Western Zone', completed: 182, missed: 14, rate: 93 },
  { name: 'Riverside Zone', completed: 164, missed: 18, rate: 90 }
];

const stats = [
  { label: 'Completion rate', value: '94.2%', detail: 'Up 2.4% from last month', icon: CheckCircle2, tone: 'tone-mint' },
  { label: 'Missed pickups', value: '2.1%', detail: 'Down 0.8% from last month', icon: CircleAlert, tone: 'tone-amber' },
  { label: 'Average response', value: '18 min', detail: 'From report to dispatch', icon: Clock3, tone: 'tone-blue' },
  { label: 'Zones covered', value: '24', detail: 'Across the service area', icon: MapPinned, tone: 'tone-teal' }
];

export function AnalyticsReportsPage() {
  return (
    <div className="space-y-6 pb-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-[.16em] text-emerald-700">Performance</p>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">Analytics &amp; reports</h1>
          <p className="mt-1 text-sm text-slate-500">Understand collection performance and service coverage across the city.</p>
        </div>
        <Button size="sm" variant="secondary" onClick={() => window.print()}><Printer size={15}/> Print report</Button>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(({ label, value, detail, icon: Icon, tone }) => (
          <article key={label} className="rounded-2xl border border-slate-100 bg-white p-5 shadow-[0_8px_28px_-24px_rgba(15,23,42,.35)]">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-slate-500">{label}</p>
              <span className={`grid h-10 w-10 place-items-center rounded-xl ${tone}`}><Icon size={19}/></span>
            </div>
            <p className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900">{value}</p>
            <p className="mt-1 text-[10px] text-slate-400">{detail}</p>
          </article>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.45fr_.75fr]">
        <Card>
          <CardHeader
            title="Weekly collection activity"
            description="Completed and missed pickups over the last seven days"
            action={<span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-[10px] font-bold text-emerald-700"><CalendarDays size={13}/> This week</span>}
          />
          <CardBody>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weekly} barGap={5}>
                  <CartesianGrid stroke="#edf2ee" vertical={false}/>
                  <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 11 }} dy={8}/>
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 11 }}/>
                  <Tooltip cursor={{ fill: '#f4f8f5' }} contentStyle={{ border: '1px solid #e2e8f0', borderRadius: 12, fontSize: 12 }}/>
                  <Bar dataKey="completed" name="Completed" fill="#16804b" radius={[5, 5, 0, 0]} maxBarSize={26}/>
                  <Bar dataKey="missed" name="Missed" fill="#f2b84b" radius={[5, 5, 0, 0]} maxBarSize={26}/>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-2 flex items-center gap-5 text-[11px] font-semibold text-slate-500">
              <span className="flex items-center gap-2"><i className="h-2.5 w-2.5 rounded-sm bg-emerald-700"/> Completed</span>
              <span className="flex items-center gap-2"><i className="h-2.5 w-2.5 rounded-sm bg-amber-400"/> Missed</span>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Service coverage" description="Completion rate by zone" />
          <CardBody className="space-y-5">
            {zones.slice(0, 4).map((zone) => (
              <div key={zone.name}>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-600">{zone.name}</span>
                  <b className="text-slate-900">{zone.rate}%</b>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full rounded-full bg-gradient-to-r from-emerald-600 to-teal-500" style={{ width: `${zone.rate}%` }} />
                </div>
              </div>
            ))}
            <div className="flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-2.5 text-[11px] font-semibold text-emerald-800">
              <TrendingUp size={15}/> City-wide completion is trending upward.
            </div>
          </CardBody>
        </Card>
      </div>

      <Card className="overflow-hidden">
        <CardHeader
          title="Zone performance"
          description="Monthly pickup outcomes and completion rates"
          action={<span className="inline-flex items-center gap-1.5 text-[10px] font-bold text-emerald-700">View details <ArrowUpRight size={13}/></span>}
        />
        <CardBody className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="bg-slate-50 text-[10px] uppercase tracking-[.12em] text-slate-400">
                <tr>
                  <th className="px-5 py-3 font-bold">Zone</th>
                  <th className="px-5 py-3 font-bold">Completed</th>
                  <th className="px-5 py-3 font-bold">Missed</th>
                  <th className="px-5 py-3 font-bold">Completion rate</th>
                  <th className="px-5 py-3 font-bold">Trend</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {zones.map((zone) => (
                  <tr key={zone.name} className="transition-colors hover:bg-slate-50/70">
                    <td className="px-5 py-4 font-bold text-slate-800">{zone.name}</td>
                    <td className="px-5 py-4 text-slate-600">{zone.completed}</td>
                    <td className="px-5 py-4 text-slate-600">{zone.missed}</td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="h-1.5 w-24 overflow-hidden rounded-full bg-slate-100">
                          <div className="h-full rounded-full bg-emerald-600" style={{ width: `${zone.rate}%` }} />
                        </div>
                        <span className="text-xs font-bold text-slate-700">{zone.rate}%</span>
                      </div>
                    </td>
                    <td className="px-5 py-4"><span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700"><TrendingUp size={13}/> Stable</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardBody>
      </Card>
    </div>
  );
}
