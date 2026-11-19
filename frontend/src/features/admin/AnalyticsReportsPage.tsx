import {
  ArrowDownRight,
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  CircleAlert,
  Clock3,
  Download,
  MapPinned,
  Printer,
  RotateCcw,
  Search,
  TrendingUp,
  X
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { PageTopPanel } from '../../components/layout/PageTopPanel';
import { Button } from '../../components/ui/Button';
import { Card, CardBody, CardHeader } from '../../components/ui/Card';
import { Dialog } from '../../components/ui/Dialog';
import { Input, Select } from '../../components/ui/Field';
import { EmptyState } from '../../components/ui/Feedback';
import { useToast } from '../../components/ui/Toast';
import { cn } from '../../lib/cn';

type Period = '7d' | '30d' | '90d';
type ZoneSort = 'rate-desc' | 'rate-asc' | 'completed-desc' | 'missed-desc' | 'name-asc';

interface ChartRow {
  label: string;
  completed: number;
  missed: number;
}

interface ZoneRow {
  name: string;
  completed: number;
  missed: number;
  rate: number;
  trend: number;
}

const periodData: Record<Period, ChartRow[]> = {
  '7d': [
    { label: 'Mon', completed: 32, missed: 3 },
    { label: 'Tue', completed: 41, missed: 2 },
    { label: 'Wed', completed: 36, missed: 4 },
    { label: 'Thu', completed: 48, missed: 2 },
    { label: 'Fri', completed: 39, missed: 3 },
    { label: 'Sat', completed: 28, missed: 1 },
    { label: 'Sun', completed: 18, missed: 1 }
  ],
  '30d': [
    { label: 'Week 1', completed: 186, missed: 16 },
    { label: 'Week 2', completed: 204, missed: 13 },
    { label: 'Week 3', completed: 221, missed: 11 },
    { label: 'Week 4', completed: 238, missed: 9 }
  ],
  '90d': [
    { label: 'Sep', completed: 742, missed: 78 },
    { label: 'Oct', completed: 806, missed: 64 },
    { label: 'Nov', completed: 869, missed: 51 }
  ]
};

const periodLabels: Record<Period, string> = {
  '7d': 'Last 7 days',
  '30d': 'Last 30 days',
  '90d': 'Last 90 days'
};

const zoneRows: ZoneRow[] = [
  { name: 'Central Zone', completed: 248, missed: 4, rate: 98, trend: 2.1 },
  { name: 'Northern Zone', completed: 226, missed: 7, rate: 97, trend: 1.4 },
  { name: 'Eastern Zone', completed: 214, missed: 11, rate: 95, trend: 0.8 },
  { name: 'Southern Zone', completed: 198, missed: 9, rate: 96, trend: 1.1 },
  { name: 'Western Zone', completed: 182, missed: 14, rate: 93, trend: -0.6 },
  { name: 'Riverside Zone', completed: 164, missed: 18, rate: 90, trend: -1.3 },
  { name: 'Hillview Zone', completed: 156, missed: 10, rate: 94, trend: 0.5 },
  { name: 'Lakeview Zone', completed: 141, missed: 16, rate: 90, trend: -0.9 }
];

function TrendPill({ value }: { value: number }) {
  const positive = value >= 0;
  const Icon = positive ? ArrowUpRight : ArrowDownRight;

  return (
    <span className={cn('inline-flex items-center gap-1 text-[10px] font-bold', positive ? 'text-emerald-700' : 'text-red-600')}>
      <Icon className="h-3 w-3" />
      {positive ? '+' : ''}{value.toFixed(1)}%
    </span>
  );
}

export function AnalyticsReportsPage() {
  const [period, setPeriod] = useState<Period>('7d');
  const [zoneQuery, setZoneQuery] = useState('');
  const [zoneSort, setZoneSort] = useState<ZoneSort>('rate-desc');
  const [detailTarget, setDetailTarget] = useState<ZoneRow | null>(null);
  const { showToast } = useToast();

  const chartData = periodData[period];
  const totals = useMemo(() => chartData.reduce((accumulator, row) => ({
    completed: accumulator.completed + row.completed,
    missed: accumulator.missed + row.missed
  }), { completed: 0, missed: 0 }), [chartData]);

  const totalPickups = totals.completed + totals.missed;
  const completionRate = totalPickups ? (totals.completed / totalPickups) * 100 : 0;
  const missedRate = totalPickups ? (totals.missed / totalPickups) * 100 : 0;
  const avgResponse = period === '7d' ? '18 min' : period === '30d' ? '21 min' : '24 min';

  const filteredZones = useMemo(() => {
    const needle = zoneQuery.trim().toLowerCase();
    const items = zoneRows.filter((zone) => !needle || zone.name.toLowerCase().includes(needle));

    return [...items].sort((a, b) => {
      if (zoneSort === 'rate-asc') return a.rate - b.rate;
      if (zoneSort === 'completed-desc') return b.completed - a.completed;
      if (zoneSort === 'missed-desc') return b.missed - a.missed;
      if (zoneSort === 'name-asc') return a.name.localeCompare(b.name);
      return b.rate - a.rate;
    });
  }, [zoneQuery, zoneSort]);

  const bestZone = zoneRows.reduce((best, zone) => (zone.rate > best.rate ? zone : best), zoneRows[0]);

  const resetFilters = () => {
    setPeriod('7d');
    setZoneQuery('');
    setZoneSort('rate-desc');
    showToast('Report filters reset.', 'info');
  };

  const exportCsv = () => {
    const header = ['Zone', 'Completed', 'Missed', 'Completion rate', 'Trend'];
    const rows = filteredZones.map((zone) => [zone.name, zone.completed, zone.missed, `${zone.rate}%`, `${zone.trend}%`]);
    const csv = [header, ...rows].map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(',')).join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `pwcs-performance-${period}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    showToast(`${periodLabels[period]} report exported.`, 'success');
  };

  const printReport = () => {
    showToast('Preparing report for print.', 'info');
    window.print();
  };

  return (
    <div className="space-y-5 pb-8">
      <PageTopPanel
        kicker="Performance"
        title="Analytics & reports"
        description="Understand collection performance and service coverage across the city."
        actions={
          <>
            <Select aria-label="Report period" className="w-[140px] py-2 text-xs" value={period} onChange={(event) => setPeriod(event.target.value as Period)}>
              <option value="7d">Last 7 days</option>
              <option value="30d">Last 30 days</option>
              <option value="90d">Last 90 days</option>
            </Select>
            <Button size="sm" variant="ghost" onClick={resetFilters}>
              <RotateCcw size={14} />
              Reset
            </Button>
            <Button size="sm" variant="secondary" onClick={exportCsv}>
              <Download size={14} />
              Export CSV
            </Button>
            <Button size="sm" onClick={printReport}>
              <Printer size={14} />
              Print report
            </Button>
          </>
        }
      >
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Card>
            <CardBody padded={false} className="flex items-start gap-3 p-4">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-green-50 text-green-800 ring-1 ring-green-200"><CheckCircle2 className="h-5 w-5" /></span>
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[.12em] text-ink-muted">Completion rate</p>
                <p className="mt-1 text-2xl font-extrabold text-ink">{completionRate.toFixed(1)}%</p>
                <p className="mt-0.5 text-[10px] text-emerald-700">Up 2.4% from last period</p>
              </div>
            </CardBody>
          </Card>
          <Card>
            <CardBody padded={false} className="flex items-start gap-3 p-4">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-700 ring-1 ring-amber-200"><CircleAlert className="h-5 w-5" /></span>
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[.12em] text-ink-muted">Missed pickups</p>
                <p className="mt-1 text-2xl font-extrabold text-ink">{totals.missed}</p>
                <p className="mt-0.5 text-[10px] text-ink-muted">{missedRate.toFixed(1)}% of total pickups</p>
              </div>
            </CardBody>
          </Card>
          <Card>
            <CardBody padded={false} className="flex items-start gap-3 p-4">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-700 ring-1 ring-blue-200"><Clock3 className="h-5 w-5" /></span>
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[.12em] text-ink-muted">Average response</p>
                <p className="mt-1 text-2xl font-extrabold text-ink">{avgResponse}</p>
                <p className="mt-0.5 text-[10px] text-ink-muted">From report to dispatch</p>
              </div>
            </CardBody>
          </Card>
          <Card>
            <CardBody padded={false} className="flex items-start gap-3 p-4">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-teal-50 text-teal-700 ring-1 ring-teal-200"><MapPinned className="h-5 w-5" /></span>
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[.12em] text-ink-muted">Zones covered</p>
                <p className="mt-1 text-2xl font-extrabold text-ink">{zoneRows.length}</p>
                <p className="mt-0.5 text-[10px] text-ink-muted">Across the service area</p>
              </div>
            </CardBody>
          </Card>
        </div>
      </PageTopPanel>

      <div className="grid gap-5 xl:grid-cols-[1.45fr_.75fr]">
        <Card>
          <CardHeader
            title="Collection activity"
            description={`Completed and missed pickups · ${periodLabels[period].toLowerCase()}`}
            action={<span className="inline-flex items-center gap-2 rounded-full bg-green-50 px-3 py-1.5 text-[10px] font-bold text-green-800 ring-1 ring-green-200"><CalendarDays size={13} /> {periodLabels[period]}</span>}
          />
          <CardBody>
            <div className="h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} barGap={5}>
                  <CartesianGrid stroke="#edf2ee" vertical={false} />
                  <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 11 }} dy={8} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: '#94a3b8', fontSize: 11 }} />
                  <Tooltip cursor={{ fill: '#f4f8f5' }} contentStyle={{ border: '1px solid #e2e8f0', borderRadius: 12, fontSize: 12 }} />
                  <Bar dataKey="completed" name="Completed" fill="#16804b" radius={[5, 5, 0, 0]} maxBarSize={26} />
                  <Bar dataKey="missed" name="Missed" fill="#f2b84b" radius={[5, 5, 0, 0]} maxBarSize={26} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-2 flex items-center gap-5 text-[11px] font-semibold text-ink-muted">
              <span className="flex items-center gap-2"><i className="h-2.5 w-2.5 rounded-sm bg-emerald-700" /> Completed</span>
              <span className="flex items-center gap-2"><i className="h-2.5 w-2.5 rounded-sm bg-amber-400" /> Missed</span>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader title="Service coverage" description="Completion rate by zone" />
          <CardBody className="space-y-4">
            {zoneRows.slice(0, 5).map((zone) => (
              <button key={zone.name} type="button" onClick={() => setDetailTarget(zone)} className="block w-full text-left">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-ink">{zone.name}</span>
                  <b className="text-ink">{zone.rate}%</b>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-canvas">
                  <div className="h-full rounded-full bg-gradient-to-r from-emerald-600 to-teal-500" style={{ width: `${zone.rate}%` }} />
                </div>
              </button>
            ))}
            <div className="flex items-center gap-2 rounded-xl bg-green-50 px-3 py-2.5 text-[11px] font-semibold text-green-800">
              <TrendingUp size={15} /> {bestZone.name} leads at {bestZone.rate}%.
            </div>
          </CardBody>
        </Card>
      </div>

      <Card className="overflow-hidden">
        <CardHeader
          title="Zone performance"
          description="Monthly pickup outcomes and completion rates"
          action={<span className="inline-flex items-center gap-1.5 text-[10px] font-bold text-emerald-700">Click a row for details <ArrowUpRight size={13} /></span>}
        />
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
          <div className="flex flex-wrap gap-1.5">
            <span className="rounded-lg bg-canvas px-2.5 py-1.5 text-[10px] font-bold text-ink-muted ring-1 ring-line">{filteredZones.length} zones shown</span>
            <span className="rounded-lg bg-green-50 px-2.5 py-1.5 text-[10px] font-bold text-green-800 ring-1 ring-green-200">{totals.completed} completed</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
              <Input
                aria-label="Search zones"
                className="w-[180px] py-2 pl-8 pr-8 text-xs"
                placeholder="Search zones..."
                value={zoneQuery}
                onChange={(event) => setZoneQuery(event.target.value)}
              />
              {zoneQuery && (
                <button type="button" aria-label="Clear zone search" className="absolute right-2 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink" onClick={() => setZoneQuery('')}>
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
            <Select aria-label="Sort zone performance" className="w-[150px] py-2 text-xs" value={zoneSort} onChange={(event) => setZoneSort(event.target.value as ZoneSort)}>
              <option value="rate-desc">Highest rate</option>
              <option value="rate-asc">Lowest rate</option>
              <option value="completed-desc">Most completed</option>
              <option value="missed-desc">Most missed</option>
              <option value="name-asc">Zone A–Z</option>
            </Select>
          </div>
        </div>
        <CardBody className="p-0">
          {filteredZones.length === 0 ? (
            <EmptyState title="No zones found" description="Try another zone name or clear the search." action={<Button size="sm" onClick={() => setZoneQuery('')}>Clear search</Button>} />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-xs">
                <thead className="bg-canvas text-[9px] uppercase tracking-[.12em] text-ink-muted">
                  <tr>
                    <th className="px-3 py-2 font-bold">Zone</th>
                    <th className="px-3 py-2 font-bold">Completed</th>
                    <th className="px-3 py-2 font-bold">Missed</th>
                    <th className="px-3 py-2 font-bold">Completion rate</th>
                    <th className="px-3 py-2 font-bold">Trend</th>
                    <th className="px-3 py-2 text-right font-bold">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {filteredZones.map((zone) => (
                    <tr key={zone.name} className="cursor-pointer transition hover:bg-slate-50/60" onClick={() => setDetailTarget(zone)}>
                      <td className="px-3 py-2.5 font-bold text-ink">{zone.name}</td>
                      <td className="px-3 py-2.5 text-ink-muted">{zone.completed}</td>
                      <td className="px-3 py-2.5 text-ink-muted">{zone.missed}</td>
                      <td className="px-3 py-2.5">
                        <div className="flex items-center gap-2">
                          <div className="h-1.5 w-20 overflow-hidden rounded-full bg-canvas">
                            <div className="h-full rounded-full bg-emerald-600" style={{ width: `${zone.rate}%` }} />
                          </div>
                          <span className="font-bold text-ink">{zone.rate}%</span>
                        </div>
                      </td>
                      <td className="px-3 py-2.5"><TrendPill value={zone.trend} /></td>
                      <td className="px-3 py-2.5 text-right">
                        <Button size="sm" variant="ghost" className="px-2 py-1 text-[10px]" onClick={(event) => { event.stopPropagation(); setDetailTarget(zone); }}>
                          Details
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardBody>
      </Card>

      <Dialog
        open={detailTarget !== null}
        title={detailTarget ? `${detailTarget.name} performance` : 'Zone performance'}
        description={`Detailed outcomes for ${periodLabels[period].toLowerCase()}.`}
        onClose={() => setDetailTarget(null)}
        footer={<Button variant="secondary" onClick={() => setDetailTarget(null)}>Close</Button>}
      >
        {detailTarget && (
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-line bg-canvas p-3">
              <p className="text-[10px] font-bold uppercase tracking-[.12em] text-ink-muted">Completed</p>
              <p className="mt-1 text-2xl font-extrabold text-ink">{detailTarget.completed}</p>
            </div>
            <div className="rounded-xl border border-line bg-canvas p-3">
              <p className="text-[10px] font-bold uppercase tracking-[.12em] text-ink-muted">Missed</p>
              <p className="mt-1 text-2xl font-extrabold text-ink">{detailTarget.missed}</p>
            </div>
            <div className="rounded-xl border border-line bg-canvas p-3">
              <p className="text-[10px] font-bold uppercase tracking-[.12em] text-ink-muted">Rate</p>
              <p className="mt-1 text-2xl font-extrabold text-ink">{detailTarget.rate}%</p>
            </div>
            <div className="sm:col-span-3 rounded-xl bg-green-50 px-4 py-3 text-xs font-semibold text-green-800">
              <TrendPill value={detailTarget.trend} /> vs. previous {period === '7d' ? 'week' : period === '30d' ? 'month' : 'quarter'}
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}
