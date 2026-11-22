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
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/Feedback';
import { useToast } from '../../components/ui/Toast';
import { useAnalyticsSummary, useMissedPickups } from '../../hooks/useAnalytics';
import { cn } from '../../lib/cn';
import { errorMessage } from '../../lib/api';

type Period = '7d' | '30d' | '90d';
type ZoneSort = 'rate-desc' | 'rate-asc' | 'completed-desc' | 'missed-desc' | 'name-asc';

interface ChartRow {
  label: string;
  completed: number;
  missed: number;
  pending: number;
}

interface ZoneRow {
  id: string;
  name: string;
  total: number;
  completed: number;
  missed: number;
  pending: number;
  rate: number;
  trend: number;
}

const periodLabels: Record<Period, string> = {
  '7d': 'Last 7 days',
  '30d': 'Last 30 days',
  '90d': 'Last 90 days'
};

function TrendPill({ value }: { value: number }) {
  const improving = value <= 0;
  const Icon = improving ? ArrowDownRight : ArrowUpRight;

  return (
    <span className={cn('inline-flex items-center gap-1 text-[10px] font-bold', improving ? 'text-emerald-700' : 'text-red-600')}>
      <Icon className="h-3 w-3" />
      {value > 0 ? '+' : ''}{value.toFixed(1)} pts
    </span>
  );
}

export function AnalyticsReportsPage() {
  const [period, setPeriod] = useState<Period>('7d');
  const [zoneQuery, setZoneQuery] = useState('');
  const [zoneSort, setZoneSort] = useState<ZoneSort>('rate-asc');
  const [detailTarget, setDetailTarget] = useState<ZoneRow | null>(null);
  const { showToast } = useToast();

  const summaryQuery = useAnalyticsSummary({ period });
  const missedQuery = useMissedPickups({ period });
  const isLoading = summaryQuery.isPending || missedQuery.isPending;
  const isError = summaryQuery.isError || missedQuery.isError;

  const summary = summaryQuery.data;
  const summaryTotals = summary?.totals;
  const missedTotals = missedQuery.data?.totals;

  const chartData: ChartRow[] = useMemo(
    () => (summary?.chart ?? []).map((point) => ({
      label: point.label,
      completed: point.completed,
      missed: point.missed,
      pending: point.pending
    })),
    [summary]
  );

  const zones: ZoneRow[] = useMemo(
    () => (summary?.zones ?? []).map((zone) => ({
      id: zone.id,
      name: zone.name,
      total: zone.total,
      completed: zone.completed,
      missed: zone.missed,
      pending: zone.pending,
      rate: zone.rate,
      trend: zone.trend
    })),
    [summary]
  );

  const completed = summaryTotals?.completed ?? 0;
  const totalPickups = summaryTotals?.total ?? 0;
  const pendingPickups = summaryTotals?.pending ?? 0;
  const completionRate = totalPickups ? (completed / totalPickups) * 100 : 0;
  const missedCount = missedTotals?.missed ?? 0;
  const missedRate = missedTotals?.missedRate ?? 0;
  const missedTrend = missedTotals?.trend ?? 0;

  const filteredZones = useMemo(() => {
    const needle = zoneQuery.trim().toLowerCase();
    const items = zones.filter((zone) => !needle || zone.name.toLowerCase().includes(needle));

    return [...items].sort((a, b) => {
      if (zoneSort === 'rate-asc') return a.rate - b.rate;
      if (zoneSort === 'completed-desc') return b.completed - a.completed;
      if (zoneSort === 'missed-desc') return b.missed - a.missed;
      if (zoneSort === 'name-asc') return a.name.localeCompare(b.name);
      return b.rate - a.rate;
    });
  }, [zones, zoneQuery, zoneSort]);

  const bestZone = zones.reduce<ZoneRow | null>((best, zone) => (!best || zone.rate < best.rate ? zone : best), null);

  const retry = () => {
    void summaryQuery.refetch();
    void missedQuery.refetch();
  };

  const resetFilters = () => {
    setPeriod('7d');
    setZoneQuery('');
    setZoneSort('rate-asc');
    setDetailTarget(null);
    showToast('Report filters reset.', 'info');
  };

  const exportCsv = () => {
    if (filteredZones.length === 0) {
      showToast('No zone data available to export.', 'info');
      return;
    }

    const header = ['Zone', 'Completed', 'Missed', 'Missed rate', 'Missed-rate trend'];
    const rows = filteredZones.map((zone) => [zone.name, zone.completed, zone.missed, `${zone.rate}%`, `${zone.trend} pts`]);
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
            <Select
              aria-label="Report period"
              className="w-[140px] py-2 text-xs"
              value={period}
              onChange={(event) => { setPeriod(event.target.value as Period); setDetailTarget(null); }}
            >
              <option value="7d">Last 7 days</option>
              <option value="30d">Last 30 days</option>
              <option value="90d">Last 90 days</option>
            </Select>
            <Button size="sm" variant="ghost" onClick={resetFilters}>
              <RotateCcw size={14} />
              Reset
            </Button>
            <Button size="sm" variant="secondary" onClick={exportCsv} disabled={isLoading || isError}>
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
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-4">
          {isLoading ? (
            Array.from({ length: 4 }).map((_, index) => (
              <Card key={index}>
                <CardBody padded={false} className="p-4"><Skeleton className="h-[52px] w-full" /></CardBody>
              </Card>
            ))
          ) : isError ? (
            <Card className="col-span-full">
              <ErrorState message={errorMessage(summaryQuery.error ?? missedQuery.error)} onRetry={retry} />
            </Card>
          ) : (
            <>
              <Card>
                <CardBody padded={false} className="flex items-start gap-3 p-4">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-green-50 text-green-800 ring-1 ring-green-200"><CheckCircle2 className="h-5 w-5" /></span>
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-[.12em] text-ink-muted">Completion rate</p>
                    <p className="mt-1 text-2xl font-extrabold text-ink">{completionRate.toFixed(1)}%</p>
                    <p className="mt-0.5 text-[10px] text-ink-muted">{completed.toLocaleString()} of {totalPickups.toLocaleString()} completed</p>
                  </div>
                </CardBody>
              </Card>
              <Card>
                <CardBody padded={false} className="flex items-start gap-3 p-4">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-700 ring-1 ring-amber-200"><CircleAlert className="h-5 w-5" /></span>
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-[.12em] text-ink-muted">Missed pickups</p>
                    <p className="mt-1 text-2xl font-extrabold text-ink">{missedCount}</p>
                    <p className="mt-0.5 flex flex-wrap items-center gap-1 text-[10px] text-ink-muted">
                      {missedRate.toFixed(1)}% of total pickups <TrendPill value={missedTrend} />
                    </p>
                  </div>
                </CardBody>
              </Card>
              <Card>
                <CardBody padded={false} className="flex items-start gap-3 p-4">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-blue-50 text-blue-700 ring-1 ring-blue-200"><Clock3 className="h-5 w-5" /></span>
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-[.12em] text-ink-muted">Pending pickups</p>
                    <p className="mt-1 text-2xl font-extrabold text-ink">{pendingPickups}</p>
                    <p className="mt-0.5 text-[10px] text-ink-muted">Awaiting collection</p>
                  </div>
                </CardBody>
              </Card>
              <Card>
                <CardBody padded={false} className="flex items-start gap-3 p-4">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-teal-50 text-teal-700 ring-1 ring-teal-200"><MapPinned className="h-5 w-5" /></span>
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-[.12em] text-ink-muted">Zones covered</p>
                    <p className="mt-1 text-2xl font-extrabold text-ink">{zones.length}</p>
                    <p className="mt-0.5 text-[10px] text-ink-muted">Across the service area</p>
                  </div>
                </CardBody>
              </Card>
            </>
          )}
        </div>
      </PageTopPanel>

      {isLoading ? (
        <div className="grid gap-5 xl:grid-cols-[1.45fr_.75fr]">
          <Card><CardBody><Skeleton className="h-[300px] w-full" /></CardBody></Card>
          <Card><CardBody><Skeleton className="h-[300px] w-full" /></CardBody></Card>
        </div>
      ) : isError ? null : (
        <>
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
              <CardHeader title="Service coverage" description="Missed rate by zone" />
              <CardBody className="space-y-4">
                {filteredZones.length === 0 ? (
                  <p className="text-xs text-ink-muted">No zone data available.</p>
                ) : (
                  <>
                    {filteredZones.slice(0, 5).map((zone) => (
                      <button key={zone.id} type="button" onClick={() => setDetailTarget(zone)} className="block w-full text-left">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-ink">{zone.name}</span>
                          <b className="text-ink">{zone.rate}%</b>
                        </div>
                        <div className="mt-2 h-2 overflow-hidden rounded-full bg-canvas">
                          <div className="h-full rounded-full bg-gradient-to-r from-amber-500 to-red-500" style={{ width: `${zone.rate}%` }} />
                        </div>
                      </button>
                    ))}
                    {bestZone && (
                      <div className="flex items-center gap-2 rounded-xl bg-green-50 px-3 py-2.5 text-[11px] font-semibold text-green-800">
                        <TrendingUp size={15} /> {bestZone.name} has the lowest missed rate at {bestZone.rate}%.
                      </div>
                    )}
                  </>
                )}
              </CardBody>
            </Card>
          </div>

          <Card className="overflow-hidden">
            <CardHeader
              title="Zone performance"
              description="Pickup outcomes and missed rates"
              action={<span className="inline-flex items-center gap-1.5 text-[10px] font-bold text-emerald-700">Click a row for details <ArrowUpRight size={13} /></span>}
            />
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-4 py-3">
              <div className="flex flex-wrap gap-1.5">
                <span className="rounded-lg bg-canvas px-2.5 py-1.5 text-[10px] font-bold text-ink-muted ring-1 ring-line">{filteredZones.length} zones shown</span>
                <span className="rounded-lg bg-green-50 px-2.5 py-1.5 text-[10px] font-bold text-green-800 ring-1 ring-green-200">{completed} completed</span>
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
                  <option value="rate-desc">Highest missed rate</option>
                  <option value="rate-asc">Lowest missed rate</option>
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
                        <th className="px-3 py-2 font-bold">Missed rate</th>
                        <th className="px-3 py-2 font-bold">Missed-rate trend</th>
                        <th className="px-3 py-2 text-right font-bold">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {filteredZones.map((zone) => (
                        <tr key={zone.id} className="cursor-pointer transition hover:bg-slate-50/60" onClick={() => setDetailTarget(zone)}>
                          <td className="px-3 py-2.5 font-bold text-ink">{zone.name}</td>
                          <td className="px-3 py-2.5 text-ink-muted">{zone.completed}</td>
                          <td className="px-3 py-2.5 text-ink-muted">{zone.missed}</td>
                          <td className="px-3 py-2.5">
                            <div className="flex items-center gap-2">
                              <div className="h-1.5 w-20 overflow-hidden rounded-full bg-canvas">
                                <div className="h-full rounded-full bg-amber-500" style={{ width: `${zone.rate}%` }} />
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
                  <p className="text-[10px] font-bold uppercase tracking-[.12em] text-ink-muted">Missed rate</p>
                  <p className="mt-1 text-2xl font-extrabold text-ink">{detailTarget.rate}%</p>
                </div>
                <div className="sm:col-span-3 rounded-xl bg-green-50 px-4 py-3 text-xs font-semibold text-green-800">
                  <TrendPill value={detailTarget.trend} /> vs. previous {period === '7d' ? 'week' : period === '30d' ? 'month' : 'quarter'}
                </div>
              </div>
            )}
          </Dialog>
        </>
      )}
    </div>
  );
}
