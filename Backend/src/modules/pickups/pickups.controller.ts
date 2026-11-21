import type { Request, Response } from 'express';
import { ok } from '../../utils/apiResponse';
import { recordAudit } from '../../utils/audit';
import { notifyAdmins, type NotificationInput } from '../notifications/notification.service';
import {
  createPickupForSchedule,
  generatePickupsForPublished,
  getPickup,
  listPickups,
  markOverduePickups,
  notifyZoneResidents,
  updatePickupStatus,
  type PickupListOptions
} from './pickups.service';

export async function list(req: Request, res: Response): Promise<void> {
  await markOverduePickups();
  const { items, meta } = await listPickups(req.query as unknown as PickupListOptions);
  res.json(ok(items, undefined, meta));
}

export async function getOne(req: Request, res: Response): Promise<void> {
  const pickup = await getPickup(req.params.id);
  res.json(ok(pickup));
}

export async function create(req: Request, res: Response): Promise<void> {
  const pickup = await createPickupForSchedule(req.body);
  const enriched = await getPickup(pickup.id);
  const after = enriched as unknown as Record<string, unknown>;

  await recordAudit(req.auth!.userId, 'PICKUP_CREATED', 'Pickup', enriched.id, {}, after);

  const timeWindow =
    enriched.startTime && enriched.endTime ? `${enriched.startTime}–${enriched.endTime}` : 'the published time';
  const input: NotificationInput = {
    title: 'Pickup date scheduled',
    message: `A pickup for ${enriched.zoneName} is scheduled on ${String(enriched.scheduledDate).slice(0, 10)} during ${timeWindow}.`,
    category: 'COLLECTIONS',
    entityType: 'Pickup',
    entityId: enriched.id
  };
  await notifyAdmins(input);
  await notifyZoneResidents(String(enriched.zoneId), input);

  res.json(ok(enriched, 'Pickup date scheduled'));
}

export async function generate(req: Request, res: Response): Promise<void> {
  const days = (req.body as { days?: number }).days;
  const count = await generatePickupsForPublished(days);
  res.json(ok({ generated: count }, 'Pickup occurrences refreshed'));
}

export async function updateStatus(req: Request, res: Response): Promise<void> {
  const before = (await getPickup(req.params.id)) as unknown as Record<string, unknown>;
  const { status, reason } = req.body as { status: 'PENDING' | 'COMPLETED' | 'MISSED' | 'CANCELLED'; reason?: string | null };
  const pickup = await updatePickupStatus(req.params.id, status, reason ?? null, req.auth!.userId);
  const after = pickup as unknown as Record<string, unknown>;

  await recordAudit(req.auth!.userId, 'PICKUP_STATUS_UPDATED', 'Pickup', pickup.id, before, after);

  const label = status === 'COMPLETED' ? 'Pickup completed' : status === 'MISSED' ? 'Pickup missed' : status === 'CANCELLED' ? 'Pickup cancelled' : 'Pickup reopened';
  const input: NotificationInput = {
    title: label,
    message: `${label.toLowerCase()} for ${pickup.zoneName} on ${String(pickup.scheduledDate).slice(0, 10)}.`,
    category: 'COLLECTIONS',
    entityType: 'Pickup',
    entityId: pickup.id
  };
  await notifyAdmins(input);
  await notifyZoneResidents(String(pickup.zoneId), input);

  res.json(ok(pickup, 'Pickup status updated'));
}
