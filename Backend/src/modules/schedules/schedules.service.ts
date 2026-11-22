import { Types, type FilterQuery } from 'mongoose';
import { ACTIVE_SCHEDULE_STATUSES, type ScheduleStatus, type Weekday } from '../../constants/enums';
import { Pickup, Schedule, Truck, Zone, type ISchedule } from '../../models';
import { serializeLean } from '../../models/toJson';
import { ApiError } from '../../utils/ApiError';
import { isDuplicateKeyError } from '../../utils/mongoErrors';
import { paginationMeta, type Pagination } from '../../utils/pagination';
import { dateFromYmd, isValidTimeWindow, todayInTimeZone } from '../../utils/scheduleDates';
import { env } from '../../config/env';
import { generatePickupsForSchedule } from '../pickups/pickups.service';

type PopulatedSchedule = Record<string, unknown> & {
  _id: unknown;
  zoneId?: { _id?: unknown; name?: string } | string;
  truckId?: { _id?: unknown; fleetCode?: string; registrationNumber?: string; displayName?: string | null } | string;
};

export interface EnrichedSchedule extends Record<string, unknown> {
  id: string;
  weekday: Weekday;
  status: ScheduleStatus;
  zoneId: string;
  zoneName: string;
  truckId: string;
  truckCode: string;
  truckRegistrationNumber: string | null;
}

export interface ScheduleListOptions extends Pagination {
  q?: string;
  zoneId?: string;
  truckId?: string;
  status?: 'DRAFT' | 'PUBLISHED' | 'CANCELLED';
  weekday?: Weekday;
}

export interface ScheduleInput {
  zoneId: string;
  truckId: string;
  weekday: Weekday;
  startTime: string;
  endTime: string;
}

async function buildFilter(options: ScheduleListOptions): Promise<FilterQuery<ISchedule>> {
  const filter: FilterQuery<ISchedule> = {};

  if (options.zoneId) filter.zoneId = options.zoneId;
  if (options.truckId) filter.truckId = options.truckId;
  if (options.status) filter.status = options.status;
  if (options.weekday) filter.weekday = options.weekday;
  if (options.q) {
    const pattern = new RegExp(options.q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    const [matchingZones, matchingTrucks] = await Promise.all([
      Zone.find({ name: pattern }).select('_id').lean(),
      Truck.find({ $or: [{ fleetCode: pattern }, { registrationNumber: pattern }, { displayName: pattern }] }).select('_id').lean()
    ]);

    filter.$and = [
      {
        $or: [
          { weekday: pattern },
          { zoneId: { $in: matchingZones.map((zone) => zone._id) } },
          { truckId: { $in: matchingTrucks.map((truck) => truck._id) } }
        ]
      }
    ];
  }

  return filter;
}

function populatedId(value: PopulatedSchedule['zoneId']): string {
  if (typeof value === 'string') return value;
  return String(value?._id ?? '');
}

function enrichSchedule(value: PopulatedSchedule): EnrichedSchedule {
  const base = serializeLean(value) as Record<string, unknown>;
  const zone = typeof value.zoneId === 'string' ? null : value.zoneId;
  const truck = typeof value.truckId === 'string' ? null : value.truckId;

  return {
    ...base,
    id: String(base.id),
    weekday: base.weekday as Weekday,
    status: base.status as ScheduleStatus,
    zoneId: populatedId(value.zoneId),
    truckId: populatedId(value.truckId),
    zoneName: zone?.name ?? 'Unknown zone',
    truckCode: truck?.fleetCode ?? 'Unknown truck',
    truckRegistrationNumber: truck?.registrationNumber ?? null,
    truckName: truck?.displayName ?? null
  };
}

const SCHEDULE_POPULATE = [
  { path: 'zoneId', select: 'name' },
  { path: 'truckId', select: 'fleetCode registrationNumber displayName' }
];

async function assertReferences(input: Partial<ScheduleInput>): Promise<void> {
  if (input.zoneId) {
    const zone = await Zone.findById(input.zoneId);

    if (!zone || !zone.isActive) {
      throw ApiError.badRequest('Select an active zone', 'INACTIVE_ZONE');
    }
  }

  if (input.truckId) {
    const truck = await Truck.findById(input.truckId);

    if (!truck || truck.status !== 'AVAILABLE') {
      throw ApiError.badRequest('Select an available truck', 'TRUCK_UNAVAILABLE');
    }
  }
}

async function assertNoConflict(input: Partial<ScheduleInput>, excludeId?: string): Promise<void> {
  if (!input.zoneId || !input.truckId || !input.weekday) {
    return;
  }

  const filter: FilterQuery<ISchedule> = {
    status: { $in: [...ACTIVE_SCHEDULE_STATUSES] },
    $or: [
      { zoneId: input.zoneId, weekday: input.weekday },
      { truckId: input.truckId, weekday: input.weekday }
    ]
  };

  if (excludeId) {
    filter._id = { $ne: excludeId };
  }

  const conflict = await Schedule.findOne(filter).lean();

  if (conflict) {
    throw ApiError.conflict(
      'The selected zone or truck is already allocated on this weekday.',
      'SCHEDULE_CONFLICT'
    );
  }
}

function assertTimeWindow(startTime: string | null | undefined, endTime: string | null | undefined): void {
  if (!startTime || !endTime || !isValidTimeWindow(startTime, endTime)) {
    throw ApiError.badRequest('End time must be after start time', 'INVALID_TIME_WINDOW');
  }
}

function handleScheduleError(error: unknown): never {
  if (isDuplicateKeyError(error)) {
    throw ApiError.conflict(
      'The selected zone or truck is already allocated on this weekday.',
      'SCHEDULE_CONFLICT'
    );
  }
  throw error;
}

export async function listSchedules(options: ScheduleListOptions) {
  const filter = await buildFilter(options);
  const rows = await Schedule.find(filter)
    .populate(SCHEDULE_POPULATE)
    .sort({ weekday: 1, createdAt: -1 })
    .skip((options.page - 1) * options.limit)
    .limit(options.limit)
    .lean();

  const items = (rows as unknown as PopulatedSchedule[]).map(enrichSchedule);
  const total = await Schedule.countDocuments(filter);

  return { items, meta: paginationMeta(options, total) };
}

export async function getSchedule(id: string) {
  const schedule = await Schedule.findById(id).populate(SCHEDULE_POPULATE).lean();

  if (!schedule) {
    throw ApiError.notFound('Schedule not found', 'SCHEDULE_NOT_FOUND');
  }

  return enrichSchedule(schedule as unknown as PopulatedSchedule);
}

export async function createSchedule(input: ScheduleInput, actorUserId: string) {
  assertTimeWindow(input.startTime, input.endTime);
  await assertReferences(input);
  await assertNoConflict(input);

  try {
    return await Schedule.create({
      zoneId: input.zoneId,
      truckId: input.truckId,
      weekday: input.weekday,
      startTime: input.startTime,
      endTime: input.endTime,
      status: 'DRAFT',
      createdBy: new Types.ObjectId(actorUserId),
      updatedBy: null
    });
  } catch (error) {
    handleScheduleError(error);
  }
}

export async function updateSchedule(id: string, input: Partial<ScheduleInput>, actorUserId: string) {
  const existing = await Schedule.findById(id);

  if (!existing) {
    throw ApiError.notFound('Schedule not found', 'SCHEDULE_NOT_FOUND');
  }

  if (existing.status === 'CANCELLED') {
    throw ApiError.conflict('Cancelled schedules cannot be updated', 'SCHEDULE_CANCELLED');
  }

  const merged: ScheduleInput = {
    zoneId: input.zoneId ?? String(existing.zoneId),
    truckId: input.truckId ?? String(existing.truckId),
    weekday: input.weekday ?? existing.weekday,
    startTime: input.startTime ?? existing.startTime ?? '',
    endTime: input.endTime ?? existing.endTime ?? ''
  };

  assertTimeWindow(merged.startTime, merged.endTime);
  await assertReferences(merged);
  await assertNoConflict(merged, id);

  try {
    const schedule = await Schedule.findByIdAndUpdate(
      id,
      {
        $set: {
          ...(input.zoneId ? { zoneId: new Types.ObjectId(input.zoneId) } : {}),
          ...(input.truckId ? { truckId: new Types.ObjectId(input.truckId) } : {}),
          ...(input.weekday ? { weekday: input.weekday } : {}),
          ...(input.startTime ? { startTime: input.startTime } : {}),
          ...(input.endTime ? { endTime: input.endTime } : {}),
          updatedBy: new Types.ObjectId(actorUserId)
        }
      },
      { new: true, runValidators: true }
    );

    if (!schedule) {
      throw ApiError.notFound('Schedule not found', 'SCHEDULE_NOT_FOUND');
    }

    return schedule;
  } catch (error) {
    handleScheduleError(error);
  }
}

export async function publishSchedule(id: string, actorUserId: string) {
  const schedule = await Schedule.findById(id);

  if (!schedule) {
    throw ApiError.notFound('Schedule not found', 'SCHEDULE_NOT_FOUND');
  }

  if (schedule.status === 'CANCELLED') {
    throw ApiError.conflict('Cancelled schedules cannot be published', 'SCHEDULE_CANCELLED');
  }

  assertTimeWindow(schedule.startTime, schedule.endTime);

  await assertReferences({
    zoneId: String(schedule.zoneId),
    truckId: String(schedule.truckId)
  });

  schedule.status = 'PUBLISHED';
  schedule.updatedBy = new Types.ObjectId(actorUserId);
  await schedule.save();
  await generatePickupsForSchedule(id);

  return schedule;
}

export async function cancelSchedule(id: string, actorUserId: string) {
  const schedule = await Schedule.findByIdAndUpdate(
    id,
    { $set: { status: 'CANCELLED', updatedBy: new Types.ObjectId(actorUserId) } },
    { new: true }
  );

  if (!schedule) {
    throw ApiError.notFound('Schedule not found', 'SCHEDULE_NOT_FOUND');
  }

  await Pickup.updateMany(
    {
      scheduleId: schedule._id,
      status: 'PENDING',
      scheduledDate: { $gte: dateFromYmd(todayInTimeZone(env.APP_TIMEZONE)) }
    },
    {
      $set: {
        status: 'CANCELLED',
        statusReason: 'Schedule cancelled',
        recordedBy: new Types.ObjectId(actorUserId)
      }
    }
  );

  return schedule;
}
