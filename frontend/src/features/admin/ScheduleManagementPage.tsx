import { CalendarDays, CheckCircle2, Clock3, FileEdit, MapPinned, Truck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card, CardBody, CardHeader } from '../../components/ui/Card';
import { sampleSchedules } from '../../data/landingPageData';

type ScheduleStatus = 'Scheduled' | 'Confirmed' | 'Draft';

interface ScheduleRow {
  zone: string;
  day: string;
  time: string;
  truck: string;
  status: ScheduleStatus;
  areas: string;
}

const draftSchedules: ScheduleRow[] = [
  { zone: 'Western Zone', day: 'Friday', time: '08:00 AM', truck: 'PWCS-02', status: 'Draft', areas: 'Westgate · Hillview · Cedar Park' },
  { zone: 'Central Zone', day: 'Saturday', time: '10:00 AM', truck: 'PWCS-01', status: 'Draft', areas: 'Civic Centre · Market Street' }
];

const scheduleRows: ScheduleRow[] = [...sampleSchedules, ...draftSchedules];

const stats = [
  { label: 'Published slots', value: sampleSchedules.length, detail: 'Visible to residents', icon: CheckCircle2, tone: 'tone-mint' },
  { label: 'Draft slots', value: draftSchedules.length, detail: 'Awaiting review', icon: FileEdit, tone: 'tone-gold' },
  { label: 'Zones covered', value: new Set(scheduleRows.map((row) => row.zone)).size, detail: 'Across the service area', icon: MapPinned, tone: 'tone-teal' },
  { label: 'Trucks assigned', value: new Set(scheduleRows.map((row) => row.truck)).size, detail: 'Fleet allocation', icon: Truck, tone: 'tone-blue' }
];

function statusTone(status: ScheduleStatus) {
  if (status === 'Confirmed') return 'success' as const;
  if (status === 'Scheduled') return 'info' as const;
  return 'warning' as const;
}

export function ScheduleManagementPage() {
  return (
    <div className="space-y-6 pb-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-[.16em] text-emerald-700">Planning</p>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">Collection schedules</h1>
          <p className="mt-1 text-sm text-slate-500">Plan weekly zone pickups and keep the collection fleet in sync.</p>
        </div>
        <div className="flex gap-2">
          <Link to="/admin/zones"><Button size="sm" variant="secondary"><MapPinned size={15}/> Zones</Button></Link>
          <Link to="/admin/trucks"><Button size="sm"><Truck size={15}/> Fleet</Button></Link>
        </div>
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

      <Card className="overflow-hidden">
        <CardHeader
          title="Weekly schedule"
          description="Zone, truck, and collection window assignments"
          action={<span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-[10px] font-bold text-emerald-700"><CalendarDays size={13}/> {scheduleRows.length} slots</span>}
        />
        <CardBody className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-sm">
              <thead className="bg-slate-50 text-[10px] uppercase tracking-[.12em] text-slate-400">
                <tr>
                  <th className="px-5 py-3 font-bold">Zone</th>
                  <th className="px-5 py-3 font-bold">Pickup day</th>
                  <th className="px-5 py-3 font-bold">Time</th>
                  <th className="px-5 py-3 font-bold">Truck</th>
                  <th className="px-5 py-3 font-bold">Status</th>
                  <th className="px-5 py-3 font-bold">Coverage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {scheduleRows.map((row) => (
                  <tr key={`${row.zone}-${row.day}`} className="transition-colors hover:bg-slate-50/70">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <span className="grid h-9 w-9 place-items-center rounded-lg bg-emerald-50 text-emerald-700"><MapPinned size={16}/></span>
                        <div>
                          <p className="font-bold text-slate-800">{row.zone}</p>
                          <p className="mt-0.5 text-[10px] text-slate-400">Weekly collection</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4 font-semibold text-slate-700">{row.day}</td>
                    <td className="px-5 py-4 text-slate-600"><span className="inline-flex items-center gap-1.5"><Clock3 size={13}/> {row.time}</span></td>
                    <td className="px-5 py-4"><span className="rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-600">{row.truck}</span></td>
                    <td className="px-5 py-4"><Badge tone={statusTone(row.status)}>{row.status}</Badge></td>
                    <td className="max-w-[260px] px-5 py-4 text-xs text-slate-500">{row.areas}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardBody>
        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-5 py-3.5 text-[11px] text-slate-400">
          <span>Schedule data is ready for the schedules API connection.</span>
          <span className="font-semibold text-emerald-700">{new Set(scheduleRows.map((row) => row.zone)).size} zones · {draftSchedules.length} drafts</span>
        </footer>
      </Card>
    </div>
  );
}
