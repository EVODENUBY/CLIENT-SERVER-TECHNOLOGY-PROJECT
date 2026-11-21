import { Types, type FilterQuery } from 'mongoose';
import { env } from '../../config/env';
import type { PickupStatus } from '../../constants/enums';
import { Pickup, Resident, Schedule, Truck, Zone, type IPickup } from '../../models';
import { serializeLean } from '../../models/toJson';
import { ApiError } from '../../utils/ApiError';
import { isDuplicateKeyError } from '../../utils/mongoErrors';
import { paginationMeta, type Pagination } from '../../utils/pagination';
import {
  dateFromYmd,
  deadlineForDate,
  deadlineForEndTime,
  datesForWeekday,
  todayInTimeZone,
  weekdayFromDate,
  ymdFromDate
} from '../../utils/scheduleDates';
import { notifyAdmins, notifyUsers, type NotificationInput } from '../notifications/notification.service';

type PopulatedPickup = Record<string, unknown> & {
  _id: unknown;
  zoneId?: { _id?: unknown; name?: string } | string;
  truckId?: { _id?: unknown; fleetCode?: string; registrationNumber?: string; displayName?: string | null } | string;
  scheduleId?: { _id?: unknown; startTime?: string | null; endTime?: string | null; weekday?: string } | string;
};

export interface EnrichedPickup extends Record<string, unknown> {
  id: string;
  status: PickupStatus;
  scheduledDate: Date;
  statusReason: string | null;
  zoneId: string;
  zoneName: string;
  truckId: string;
  truckCode: string;
  truckRegistrationNumber: string | null;
  startTime: string | null;
  endTime: string | null;
}

export interface CreatePickupInput {
  scheduleId: string;
  scheduledDate: string;
}

export interface PickupListOptions extends Pagination {
  q?: string;
  status?: PickupStatus;
  zoneId?: string;
  truckId?: string;
  scheduleId?: string;
  from?: Date;
  to?: Date;
}

async function buildFilter(options: PickupListOptions): Promise<FilterQuery<IPickup>> {
  const filter: FilterQuery<IPickup> = {};

  if (options.status) filter.status = options.status;
  if (options.zoneId) filter.zoneId = options.zoneId;
  if (options.truckId) filter.truckId = options.truckId;
  if (options.scheduleId) filter.scheduleId = options.scheduleId;

  if (options.from || options.to) {
    filter.scheduledDate = {};
    if (options.from) filter.scheduledDate.$gte = options.from;
    if (options.to) filter.scheduledDate.$lte = options.to;
  }

  if (options.q) {
    const pattern = new RegExp(options.q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    const [matchingZones, matchingTrucks] = await Promise.all([
      Zone.find({ name: pattern }).select('_id').lean(),
      Truck.find({ $or: [{ fleetCode: pattern }, { registrationNumber: pattern }, { displayName: pattern }] }).select('_id').lean()
    ]);

    filter.$and = [
      {
        $or: [
          { statusReason: pattern },
          { zoneId: { $in: matchingZones.map((zone) => zone._id) } },
          { truckId: { $in: matchingTrucks.map((truck) => truck._id) } }
        ]
      }
    ];
  }

  return filter;
}

function populatedId(value: PopulatedPickup['zoneId']): string {
  if (typeof value === 'string') return value;
  return String(value?._id ?? '');
}

function enrichPickup(value: PopulatedPickup): EnrichedPickup {
  const base = serializeLean(value) as Record<string, unknown>;
  const zone = typeof value.zoneId === 'string' ? null : value.zoneId;
  const truck = typeof value.truckId === 'string' ? null : value.truckId;
  const schedule = typeof value.scheduleId === 'string' ? null : value.scheduleId;

  return {
    ...base,
    id: String(base.id),
    status: base.status as PickupStatus,
    scheduledDate: base.scheduledDate as Date,
    statusReason: (base.statusReason as string | null) ?? null,
    zoneId: populatedId(value.zoneId),
    truckId: populatedId(value.truckId),
    scheduleId: populatedId(value.scheduleId),
    zoneName: zone?.name ?? 'Unknown zone',
    truckCode: truck?.fleetCode ?? 'Unknown truck',
    truckRegistrationNumber: truck?.registrationNumber ?? null,
    truckName: truck?.displayName ?? null,
    startTime: (base.startTime as string | null) ?? schedule?.startTime ?? null,
    endTime: (base.endTime as string | null) ?? schedule?.endTime ?? null,
    weekday: (base.weekday as string | null) ?? schedule?.weekday ?? null
  };
}

const PICKUP_POPULATE = [
  { path: 'zoneId', select: 'name' },
  { path: 'truckId', select: 'fleetCode registrationNumber displayName' },
  { path: 'scheduleId', select: 'startTime endTime weekday' }
];

function deadlineForWindow(scheduledDate: Date, endTime: string | null | undefined): Date {
  return (
    deadlineForEndTime(scheduledDate, endTime) ??
    deadlineForDate(scheduledDate, env.PICKUP_DEADLINE_HOUR, env.PICKUP_DEADLINE_MINUTE)
  );
}

export async function listPickups(options: PickupListOptions) {
  const filter = await buildFilter(options);
  const [rows, total] = await Promise.all([
    Pickup.find(filter)
      .populate(PICKUP_POPULATE)
      .sort({ scheduledDate: 1, createdAt: -1 })
      .skip((options.page - 1) * options.limit)
      .limit(options.limit)
      .lean(),
    Pickup.countDocuments(filter)
  ]);

  const items = (rows as unknown as PopulatedPickup[]).map(enrichPickup);

  return { items, meta: paginationMeta(options, total) };
}

export async function getPickup(id: string) {
  const pickup = await Pickup.findById(id).populate(PICKUP_POPULATE).lean();

  if (!pickup) {
    throw ApiError.notFound('Pickup not found', 'PICKUP_NOT_FOUND');
  }

  return enrichPickup(pickup as unknown as PopulatedPickup);
}

export async function createPickupForSchedule(input: CreatePickupInput) {
  const schedule = await Schedule.findById(input.scheduleId);

  if (!schedule) {
    throw ApiError.notFound('Schedule not found', 'SCHEDULE_NOT_FOUND');
  }

  if (schedule.status !== 'PUBLISHED') {
    throw ApiError.badRequest('Publish the schedule before adding a pickup date', 'SCHEDULE_NOT_PUBLISHED');
  }

  const ymd = input.scheduledDate.slice(0, 10);
  const scheduledDate = dateFromYmd(ymd);

  if (ymdFromDate(scheduledDate) !== ymd) {
    throw ApiError.badRequest('Invalid pickup date', 'INVALID_PICKUP_DATE');
  }

  if (weekdayFromDate(scheduledDate) !== schedule.weekday) {
    throw ApiError.badRequest('Pickup date must match the schedule weekday', 'PICKUP_WEEKDAY_MISMATCH');
  }

  const [zone, truck] = await Promise.all([
    Zone.findById(schedule.zoneId),
    Truck.findById(schedule.truckId)
  ]);

  if (!zone || !zone.isActive) {
    throw ApiError.badRequest('The schedule zone is no longer active', 'INACTIVE_ZONE');
  }

  if (!truck || truck.status !== 'AVAILABLE') {
    throw ApiError.badRequest('The scheduled truck is no longer available', 'TRUCK_UNAVAILABLE');
  }

  try {
    return await Pickup.create({
      scheduleId: schedule._id,
      zoneId: schedule.zoneId,
      truckId: schedule.truckId,
      scheduledDate,
      startTime: schedule.startTime ?? null,
      endTime: schedule.endTime ?? null,
      expectedDeadline: deadlineForWindow(scheduledDate, schedule.endTime),
      status: 'PENDING',
      completedAt: null,
      statusReason: null,
      recordedBy: null
    });
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      throw ApiError.conflict('A pickup is already scheduled for this date', 'PICKUP_DATE_CONFLICT');
    }
    throw error;
  }
}

export async function generatePickupsForSchedule(scheduleId: string, days = env.PICKUP_HORIZON_DAYS) {
  const schedule = await Schedule.findById(scheduleId);

  if (!schedule) {
    throw ApiError.notFound('Schedule not found', 'SCHEDULE_NOT_FOUND');
  }

  if (schedule.status === 'CANCELLED') {
    return 0;
  }

  const dates = datesForWeekday(schedule.weekday, days, todayInTimeZone(env.APP_TIMEZONE));

  if (dates.length === 0) {
    return 0;
  }

  const operations = dates.map((scheduledDate) => ({
    updateOne: {
      filter: { scheduleId: schedule._id, scheduledDate },
      update: {
        $setOnInsert: {
          scheduleId: schedule._id,
          zoneId: schedule.zoneId,
          truckId: schedule.truckId,
          scheduledDate,
          startTime: schedule.startTime ?? null,
          endTime: schedule.endTime ?? null,
          expectedDeadline: deadlineForWindow(scheduledDate, schedule.endTime),
          status: 'PENDING' as const,
          completedAt: null,
          statusReason: null,
          recordedBy: null
        }
      },
      upsert: true
    }
  }));

  try {
    await Pickup.bulkWrite(operations, { ordered: false });
  } catch (error) {
    if (!isDuplicateKeyError(error)) {
      throw error;
    }
  }

  return dates.length;
}

export async function generatePickupsForPublished(days = env.PICKUP_HORIZON_DAYS) {
  const schedules = await Schedule.find({ status: 'PUBLISHED' }).select('_id').lean();
  let generated = 0;

  for (const schedule of schedules) {
    generated += await generatePickupsForSchedule(String(schedule._id), days);
  }

  return generated;
}

export async function notifyZoneResidents(zoneId: string, input: NotificationInput) {
  const residents = await Resident.find({
    verifiedZoneId: zoneId,
    verificationStatus: 'VERIFIED'
  })
    .select('userId')
    .lean();

  await notifyUsers(
    residents.map((resident) => String(resident.userId)),
    input
  );
}

export async function markOverduePickups() {
  const now = new Date();
  const candidates = await Pickup.find({
    status: 'PENDING',
    expectedDeadline: { $ne: null, $lt: now }
  })
    .limit(500)
    .lean();

  if (candidates.length === 0) {
    return 0;
  }

  const result = await Pickup.updateMany(
    {
      _id: { $in: candidates.map((pickup) => pickup._id) },
      status: 'PENDING'
    },
    {
      $set: {
        status: 'MISSED',
        statusReason: 'Collection window ended without completion',
        recordedBy: null
      }
    }
  );

  for (const pickup of candidates) {
    const input: NotificationInput = {
      title: 'Pickup marked missed',
      message: `The scheduled pickup for ${String(pickup.zoneId)} on ${pickup.scheduledDate.toISOString().slice(0, 10)} was marked missed after its deadline.`,
      category: 'COLLECTIONS',
      entityType: 'Pickup',
      entityId: pickup._id
    };
    await notifyAdmins(input);
    await notifyZoneResidents(String(pickup.zoneId), input);
  }

  return result.modifiedCount;
}

export async function updatePickupStatus(
  id: string,
  status: PickupStatus,
  reason: string | null,
  actorUserId: string
) {
  const pickup = await Pickup.findById(id);

  if (!pickup) {
    throw ApiError.notFound('Pickup not found', 'PICKUP_NOT_FOUND');
  }

  pickup.status = status;
  pickup.statusReason = reason;
  pickup.completedAt = status === 'COMPLETED' ? new Date() : null;
  pickup.recordedBy = new Types.ObjectId(actorUserId);
  await pickup.save();

  return getPickup(id);
}
