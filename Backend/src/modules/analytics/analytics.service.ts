import { Pickup, Zone, type IPickup } from '../../models';
import { ApiError } from '../../utils/ApiError';

export interface AnalyticsQuery {
  period?: '7d' | '30d' | '90d';
  from?: Date;
  to?: Date;
  zoneId?: string;
}

const PERIOD_DAYS = { '7d': 7, '30d': 30, '90d': 90 } as const;

function resolveRange(query: AnalyticsQuery) {
  const to = query.to ?? new Date();
  const from =
    query.from ?? new Date(to.getTime() - PERIOD_DAYS[query.period ?? '30d'] * 24 * 60 * 60 * 1000);

  if (from.getTime() >= to.getTime()) {
    throw ApiError.badRequest('Invalid date range', 'INVALID_DATE_RANGE');
  }

  const previousTo = new Date(from.getTime());
  const previousFrom = new Date(from.getTime() - (to.getTime() - from.getTime()));

  return { from, to, previousFrom, previousTo };
}

function countBy(items: IPickup[], status: string) {
  return items.filter((item) => item.status === status).length;
}

function rate(missed: number, total: number) {
  return total === 0 ? 0 : Math.round((missed / total) * 1000) / 10;
}

export async function getAnalytics(query: AnalyticsQuery) {
  const { from, to, previousFrom, previousTo } = resolveRange(query);
  const baseFilter = {
    scheduledDate: { $gte: from, $lte: to },
    ...(query.zoneId ? { zoneId: query.zoneId } : {})
  };
  const previousFilter = {
    scheduledDate: { $gte: previousFrom, $lt: previousTo },
    ...(query.zoneId ? { zoneId: query.zoneId } : {})
  };

  const [pickups, previousPickups, zones] = await Promise.all([
    Pickup.find(baseFilter).lean(),
    Pickup.find(previousFilter).lean(),
    Zone.find().select('name isActive').sort({ name: 1 }).lean()
  ]);

  const completed = countBy(pickups, 'COMPLETED');
  const missed = countBy(pickups, 'MISSED');
  const pending = countBy(pickups, 'PENDING');
  const cancelled = countBy(pickups, 'CANCELLED');
  const total = pickups.length;

  const chartMap = new Map<string, { label: string; completed: number; missed: number; pending: number }>();

  for (const pickup of pickups) {
    const label = pickup.scheduledDate.toISOString().slice(0, 10);
    const row = chartMap.get(label) ?? { label, completed: 0, missed: 0, pending: 0 };
    if (pickup.status === 'COMPLETED') row.completed += 1;
    if (pickup.status === 'MISSED') row.missed += 1;
    if (pickup.status === 'PENDING') row.pending += 1;
    chartMap.set(label, row);
  }

  const zoneMap = new Map<string, { id: string; name: string; total: number; completed: number; missed: number; pending: number }>();

  for (const zone of zones) {
    zoneMap.set(String(zone._id), {
      id: String(zone._id),
      name: zone.name,
      total: 0,
      completed: 0,
      missed: 0,
      pending: 0
    });
  }

  for (const pickup of pickups) {
    const key = String(pickup.zoneId);
    const row = zoneMap.get(key) ?? { id: key, name: 'Unknown zone', total: 0, completed: 0, missed: 0, pending: 0 };
    row.total += 1;
    if (pickup.status === 'COMPLETED') row.completed += 1;
    if (pickup.status === 'MISSED') row.missed += 1;
    if (pickup.status === 'PENDING') row.pending += 1;
    zoneMap.set(key, row);
  }

  const previousZoneMap = new Map<string, { total: number; missed: number }>();

  for (const pickup of previousPickups) {
    const key = String(pickup.zoneId);
    const row = previousZoneMap.get(key) ?? { total: 0, missed: 0 };
    row.total += 1;
    if (pickup.status === 'MISSED') row.missed += 1;
    previousZoneMap.set(key, row);
  }

  const previousMissed = countBy(previousPickups, 'MISSED');
  const previousRate = rate(previousMissed, previousPickups.length);
  const currentRate = rate(missed, total);

  const zoneRows = [...zoneMap.values()]
    .filter((row) => !query.zoneId || row.id === query.zoneId)
    .map((row) => {
      const previous = previousZoneMap.get(row.id) ?? { total: 0, missed: 0 };
      const currentZoneRate = rate(row.missed, row.total);
      const previousZoneRate = rate(previous.missed, previous.total);

      return {
        ...row,
        rate: currentZoneRate,
        trend: Math.round((currentZoneRate - previousZoneRate) * 10) / 10
      };
    })
    .filter((row) => row.total > 0 || query.zoneId)
    .sort((a, b) => b.missed - a.missed || a.name.localeCompare(b.name));

  return {
    range: { from, to },
    totals: {
      total,
      completed,
      missed,
      pending,
      cancelled,
      missedRate: currentRate,
      previousMissedRate: previousRate,
      trend: Math.round((currentRate - previousRate) * 10) / 10
    },
    chart: [...chartMap.values()].sort((a, b) => a.label.localeCompare(b.label)),
    zones: zoneRows
  };
}

export async function getMissedPickups(query: AnalyticsQuery) {
  const analytics = await getAnalytics(query);
  return {
    range: analytics.range,
    totals: {
      total: analytics.totals.total,
      missed: analytics.totals.missed,
      missedRate: analytics.totals.missedRate,
      previousMissedRate: analytics.totals.previousMissedRate,
      trend: analytics.totals.trend
    },
    byZone: analytics.zones.map((zone) => ({
      zoneId: zone.id,
      zoneName: zone.name,
      missed: zone.missed,
      total: zone.total,
      rate: zone.rate
    })),
    byDate: analytics.chart.map((row) => ({
      date: row.label,
      missed: row.missed,
      completed: row.completed
    }))
  };
}
