import type { FilterQuery } from 'mongoose';
import { env } from '../../config/env';
import type { Weekday } from '../../constants/enums';
import { Pickup, Schedule, Truck, Zone, type IZone } from '../../models';
import { serializeLean } from '../../models/toJson';
import { ApiError } from '../../utils/ApiError';
import { isDuplicateKeyError } from '../../utils/mongoErrors';
import { escapeRegex, normalizeText } from '../../utils/normalize';
import { paginationMeta, type Pagination } from '../../utils/pagination';
import {
  dateFromYmd,
  datesForWeekday,
  todayInTimeZone,
  weekdayFromDate
} from '../../utils/scheduleDates';

const PUBLIC_FIELDS = 'name description addressLabel isActive createdAt updatedAt';

export interface ZoneListOptions extends Pagination {
  q?: string;
  isActive?: 'true' | 'false';
}

export interface ZoneInput {
  name: string;
  description?: string | null;
  addressLabel?: string | null;
}

function buildFilter(options: ZoneListOptions, publicOnly: boolean): FilterQuery<IZone> {
  const filter: FilterQuery<IZone> = {};

  if (publicOnly) {
    filter.isActive = true;
  } else if (options.isActive) {
    filter.isActive = options.isActive === 'true';
  }

  if (options.q) {
    filter.name = { $regex: escapeRegex(options.q), $options: 'i' };
  }

  return filter;
}

export async function listZones(options: ZoneListOptions, publicOnly = false) {
  const filter = buildFilter(options, publicOnly);
  const query = Zone.find(filter);

  if (publicOnly) {
    query.select(PUBLIC_FIELDS);
  }

  const [items, total] = await Promise.all([
    query
      .sort({ name: 1 })
      .skip((options.page - 1) * options.limit)
      .limit(options.limit)
      .lean(),
    Zone.countDocuments(filter)
  ]);

  return { items: items.map(serializeLean), meta: paginationMeta(options, total) };
}

export async function getZone(id: string, publicOnly = false) {
  const filter: FilterQuery<IZone> = publicOnly ? { _id: id, isActive: true } : { _id: id };
  const query = Zone.findOne(filter);

  if (publicOnly) {
    query.select(PUBLIC_FIELDS);
  }

  const zone = await query.lean();

  if (!zone) {
    throw ApiError.notFound('Zone not found', 'ZONE_NOT_FOUND');
  }

  return serializeLean(zone);
}

export async function createZone(input: ZoneInput) {
  try {
    return await Zone.create({
      name: input.name,
      normalizedName: normalizeText(input.name),
      description: input.description ?? null,
      addressLabel: input.addressLabel ?? null
    });
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      throw ApiError.conflict('A zone with this name already exists', 'ZONE_NAME_CONFLICT');
    }
    throw error;
  }
}

export async function updateZone(id: string, input: Partial<ZoneInput>) {
  const update: Record<string, unknown> = { ...input };

  if (input.name !== undefined) {
    update.normalizedName = normalizeText(input.name);
  }

  try {
    const zone = await Zone.findByIdAndUpdate(id, { $set: update }, { new: true, runValidators: true });

    if (!zone) {
      throw ApiError.notFound('Zone not found', 'ZONE_NOT_FOUND');
    }

    return zone;
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      throw ApiError.conflict('A zone with this name already exists', 'ZONE_NAME_CONFLICT');
    }
    throw error;
  }
}

export async function deactivateZone(id: string) {
  const zone = await Zone.findByIdAndUpdate(id, { $set: { isActive: false } }, { new: true });

  if (!zone) {
    throw ApiError.notFound('Zone not found', 'ZONE_NOT_FOUND');
  }

  return zone;
}

type NextPickupTruck = { _id?: unknown; fleetCode?: string; displayName?: string | null };
type NextPickupSchedule = { _id?: unknown; weekday?: string; collectionTime?: string | null; truckId?: NextPickupTruck };
type NextPickupPickup = {
  _id: unknown;
  scheduledDate: Date;
  expectedDeadline: Date | null;
  status: string;
  scheduleId?: NextPickupSchedule | string;
  truckId?: NextPickupTruck | string;
};

function nextPickupStatus(status: string, date: Date): string {
  const today = todayInTimeZone(env.APP_TIMEZONE);
  if (status === 'COMPLETED') return 'completed';
  if (status === 'MISSED') return 'missed';
  return date.toISOString().slice(0, 10) === today ? 'today' : 'scheduled';
}

function truckLabel(truck?: NextPickupTruck | string | null) {
  if (!truck || typeof truck === 'string') return 'Unassigned';
  return truck.displayName || truck.fleetCode || 'Unassigned';
}

export async function getNextPickup(id: string) {
  const zone = await Zone.findOne({ _id: id, isActive: true }).lean();

  if (!zone) {
    throw ApiError.notFound('Zone not found', 'ZONE_NOT_FOUND');
  }

  const todayYmd = todayInTimeZone(env.APP_TIMEZONE);
  const start = dateFromYmd(todayYmd);
  const now = new Date();
  const pickups = await Pickup.find({
    zoneId: id,
    scheduledDate: { $gte: start },
    status: { $in: ['PENDING', 'COMPLETED', 'MISSED'] }
  })
    .populate({ path: 'scheduleId', select: 'weekday collectionTime truckId' })
    .populate({ path: 'truckId', select: 'fleetCode displayName' })
    .sort({ scheduledDate: 1 })
    .limit(20)
    .lean();

  for (const row of pickups as unknown as NextPickupPickup[]) {
    if (row.status === 'PENDING' && row.expectedDeadline && row.expectedDeadline.getTime() < now.getTime()) {
      continue;
    }

    const schedule = typeof row.scheduleId === 'string' ? undefined : row.scheduleId;
    const truck = typeof row.truckId === 'string' ? undefined : row.truckId ?? schedule?.truckId;

    return {
      zoneId: id,
      zoneName: zone.name,
      nextPickupDate: row.scheduledDate,
      weekday: weekdayFromDate(row.scheduledDate),
      collectionTime: schedule?.collectionTime ?? null,
      truckCode: truck?.fleetCode ?? null,
      truckName: truckLabel(truck),
      scheduleId: schedule ? String(schedule._id) : null,
      status: nextPickupStatus(row.status, row.scheduledDate)
    };
  }

  const schedules = await Schedule.find({ zoneId: id, status: 'PUBLISHED' })
    .populate({ path: 'truckId', select: 'fleetCode displayName' })
    .sort({ createdAt: -1 })
    .lean();

  for (const schedule of schedules as unknown as Array<Record<string, unknown> & { _id: unknown; weekday: string; collectionTime: string | null; truckId?: NextPickupTruck }>) {
    const dates = datesForWeekday(schedule.weekday as Weekday, env.PICKUP_HORIZON_DAYS, todayYmd);
    const date = dates.find(
      (candidate) =>
        candidate.toISOString().slice(0, 10) !== todayYmd ||
        now.getTime() <= new Date(`${todayYmd}T${String(env.PICKUP_DEADLINE_HOUR).padStart(2, '0')}:${String(env.PICKUP_DEADLINE_MINUTE).padStart(2, '0')}:00.000Z`).getTime()
    );

    if (!date) {
      continue;
    }

    return {
      zoneId: id,
      zoneName: zone.name,
      nextPickupDate: date,
      weekday: schedule.weekday,
      collectionTime: schedule.collectionTime,
      truckCode: schedule.truckId?.fleetCode ?? null,
      truckName: truckLabel(schedule.truckId),
      scheduleId: String(schedule._id),
      status: 'scheduled'
    };
  }

  throw ApiError.notFound('No published pickup is available for this zone', 'NEXT_PICKUP_NOT_FOUND');
}
