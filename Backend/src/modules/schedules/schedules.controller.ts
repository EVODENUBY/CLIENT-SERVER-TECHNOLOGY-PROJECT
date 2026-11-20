import type { Request, Response } from 'express';
import { created, ok } from '../../utils/apiResponse';
import { recordAudit } from '../../utils/audit';
import { ApiError } from '../../utils/ApiError';
import { notifyAdmins, type NotificationInput } from '../notifications/notification.service';
import { notifyZoneResidents } from '../pickups/pickups.service';
import {
  cancelSchedule,
  createSchedule,
  getSchedule,
  listSchedules,
  publishSchedule,
  updateSchedule,
  type ScheduleListOptions
} from './schedules.service';

export async function listPublic(req: Request, res: Response): Promise<void> {
  const options = {
    ...(req.query as unknown as ScheduleListOptions),
    status: 'PUBLISHED' as const
  };
  const { items, meta } = await listSchedules(options);
  res.json(ok(items, undefined, meta));
}

export async function listAll(req: Request, res: Response): Promise<void> {
  const { items, meta } = await listSchedules(req.query as unknown as ScheduleListOptions);
  res.json(ok(items, undefined, meta));
}

export async function getPublic(req: Request, res: Response): Promise<void> {
  const schedule = await getSchedule(req.params.id);

  if (schedule.status !== 'PUBLISHED') {
    throw ApiError.notFound('Published schedule not found', 'SCHEDULE_NOT_FOUND');
  }

  res.json(ok(schedule));
}

export async function getOne(req: Request, res: Response): Promise<void> {
  const schedule = await getSchedule(req.params.id);
  res.json(ok(schedule));
}

export async function create(req: Request, res: Response): Promise<void> {
  const schedule = await createSchedule(req.body, req.auth!.userId);
  const after = schedule.toJSON() as Record<string, unknown>;
  await recordAudit(req.auth!.userId, 'SCHEDULE_CREATED', 'Schedule', schedule._id, null, after);
  res.status(201).json(created(after, 'Schedule created'));
}

export async function update(req: Request, res: Response): Promise<void> {
  const before = (await getSchedule(req.params.id)) as unknown as Record<string, unknown>;
  const schedule = await updateSchedule(req.params.id, req.body, req.auth!.userId);
  const after = schedule.toJSON() as Record<string, unknown>;
  await recordAudit(req.auth!.userId, 'SCHEDULE_UPDATED', 'Schedule', schedule._id, before, after);
  res.json(ok(after, 'Schedule updated'));
}

export async function publish(req: Request, res: Response): Promise<void> {
  const before = (await getSchedule(req.params.id)) as unknown as Record<string, unknown>;
  const schedule = await publishSchedule(req.params.id, req.auth!.userId);
  const after = schedule.toJSON() as Record<string, unknown>;
  await recordAudit(req.auth!.userId, 'SCHEDULE_PUBLISHED', 'Schedule', schedule._id, before, after);

  const enriched = await getSchedule(req.params.id);
  const input: NotificationInput = {
    title: 'New collection schedule published',
    message: `${enriched.weekday} collections for ${enriched.zoneName} are now published.`,
    category: 'COLLECTIONS',
    entityType: 'Schedule',
    entityId: String(schedule._id)
  };
  await notifyZoneResidents(String(schedule.zoneId), input);
  await notifyAdmins(input);

  res.json(ok(enriched, 'Schedule published'));
}

export async function cancel(req: Request, res: Response): Promise<void> {
  const before = (await getSchedule(req.params.id)) as unknown as Record<string, unknown>;
  const schedule = await cancelSchedule(req.params.id, req.auth!.userId);
  const after = schedule.toJSON() as Record<string, unknown>;
  await recordAudit(req.auth!.userId, 'SCHEDULE_CANCELLED', 'Schedule', schedule._id, before, after);

  const enriched = await getSchedule(req.params.id);
  const input: NotificationInput = {
    title: 'Collection schedule cancelled',
    message: `${enriched.weekday} collections for ${enriched.zoneName} were cancelled.`,
    category: 'COLLECTIONS',
    entityType: 'Schedule',
    entityId: String(schedule._id)
  };
  await notifyZoneResidents(String(schedule.zoneId), input);

  res.status(204).send();
}
