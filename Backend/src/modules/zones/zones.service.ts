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
  deadlineForDate,
  deadlineForEndTime,
  isValidTimeWindow,
  todayInTimeZone,
  weekdayFromDate
} from '../../utils/scheduleDates';
import { markOverduePickups } from '../pickups/pickups.service';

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

type NextPickupTruck = {
  _id?: unknown;
  fleetCode?: string;
  registrationNumber?: string;
  displayName?: string | null;
};
type NextPickupSchedule = {
  _id?: unknown;
  weekday?: string;
  startTime?: string | null;
  endTime?: string | null;
  truckId?: NextPickupTruck;
};
type NextPickupPickup = {
  _id: unknown;
  scheduledDate: Date;
  startTime?: string | null;
  endTime?: string | null;
  expectedDeadline: Date | null;
  status: string;
  scheduleId?: NextPickupSchedule | string;
  truckId?: NextPickupTruck | string;
};

function nextPickupStatus(date: Date): string {
  const today = todayInTimeZone(env.APP_TIMEZONE);
  return date.toISOString().slice(0, 10) === today ? 'today' : 'scheduled';
}

function truckLabel(truck?: NextPickupTruck | string | null) {
  if (!truck || typeof truck === 'string') return 'Unassigned';
  return truck.displayName || truck.fleetCode || 'Unassigned';
}

function windowDeadline(date: Date, endTime: string | null | undefined): Date {
  return (
    deadlineForEndTime(date, endTime) ??
    deadlineForDate(date, env.PICKUP_DEADLINE_HOUR, env.PICKUP_DEADLINE_MINUTE)
  );
}

export async function getNextPickup(id: string) {
  await markOverduePickups();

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
    status: { $in: ['PENDING', 'COMPLETED', 'MISSED', 'CANCELLED'] }
  })
    .populate({ path: 'scheduleId', select: 'weekday startTime endTime truckId' })
    .populate({ path: 'truckId', select: 'fleetCode registrationNumber displayName' })
    .sort({ scheduledDate: 1 })
    .limit(50)
    .lean();

  const blockedDates = new Set<string>();

  for (const row of pickups as unknown as NextPickupPickup[]) {
    const scheduledYmd = row.scheduledDate.toISOString().slice(0, 10);

    if (row.status !== 'PENDING') {
      blockedDates.add(scheduledYmd);
      continue;
    }

    const schedule = typeof row.scheduleId === 'string' ? undefined : row.scheduleId;
    const truck = typeof row.truckId === 'string' ? undefined : row.truckId ?? schedule?.truckId;
    const deadline = row.expectedDeadline ?? windowDeadline(row.scheduledDate, row.endTime ?? schedule?.endTime);

    if (deadline && deadline.getTime() <= now.getTime()) {
      blockedDates.add(scheduledYmd);
      continue;
    }

    return {
      zoneId: id,
      zoneName: zone.name,
      nextPickupDate: row.scheduledDate,
      weekday: weekdayFromDate(row.scheduledDate),
      startTime: row.startTime ?? schedule?.startTime ?? null,
      endTime: row.endTime ?? schedule?.endTime ?? null,
      expectedDeadline: deadline,
      truckCode: truck?.fleetCode ?? null,
      truckRegistrationNumber: truck?.registrationNumber ?? null,
      truckName: truckLabel(truck),
      scheduleId: schedule ? String(schedule._id) : null,
      status: nextPickupStatus(row.scheduledDate)
    };
  }

  const schedules = await Schedule.find({ zoneId: id, status: 'PUBLISHED' })
    .populate({ path: 'truckId', select: 'fleetCode registrationNumber displayName' })
    .sort({ createdAt: -1 })
    .lean();

  const candidates: Array<{
    date: Date;
    deadline: Date;
    schedule: Record<string, unknown> & {
      _id: unknown;
      weekday: string;
      startTime?: string | null;
      endTime?: string | null;
      truckId?: NextPickupTruck;
    };
  }> = [];

  for (const schedule of schedules as unknown as Array<Record<string, unknown> & {
    _id: unknown;
    weekday: string;
    startTime?: string | null;
    endTime?: string | null;
    truckId?: NextPickupTruck;
  }>) {
    if (!isValidTimeWindow(schedule.startTime ?? null, schedule.endTime ?? null)) {
      continue;
    }

    const dates = datesForWeekday(schedule.weekday as Weekday, env.PICKUP_HORIZON_DAYS, todayYmd);

    for (const date of dates) {
      if (blockedDates.has(date.toISOString().slice(0, 10))) {
        continue;
      }

      const deadline = windowDeadline(date, schedule.endTime);
      if (deadline.getTime() > now.getTime()) {
        candidates.push({ date, deadline, schedule });
        break;
      }
    }
  }

  candidates.sort((a, b) => a.deadline.getTime() - b.deadline.getTime());
  const next = candidates[0];

  if (!next) {
    throw ApiError.notFound('No published pickup is available for this zone', 'NEXT_PICKUP_NOT_FOUND');
  }

  return {
    zoneId: id,
    zoneName: zone.name,
    nextPickupDate: next.date,
    weekday: next.schedule.weekday,
    startTime: next.schedule.startTime ?? null,
    endTime: next.schedule.endTime ?? null,
    expectedDeadline: next.deadline,
    truckCode: next.schedule.truckId?.fleetCode ?? null,
    truckRegistrationNumber: next.schedule.truckId?.registrationNumber ?? null,
    truckName: truckLabel(next.schedule.truckId),
    scheduleId: String(next.schedule._id),
    status: nextPickupStatus(next.date)
  };
}
