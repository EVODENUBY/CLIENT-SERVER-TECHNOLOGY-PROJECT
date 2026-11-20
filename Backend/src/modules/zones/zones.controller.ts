import type { Request, Response } from 'express';
import { recordAudit } from '../../utils/audit';
import { created, ok } from '../../utils/apiResponse';
import {
  deactivateZone,
  createZone,
  getNextPickup,
  getZone,
  listZones,
  updateZone,
  type ZoneListOptions
} from './zones.service';

export async function listPublic(req: Request, res: Response): Promise<void> {
  const { items, meta } = await listZones(req.query as unknown as ZoneListOptions, true);
  res.json(ok(items, undefined, meta));
}

export async function getPublic(req: Request, res: Response): Promise<void> {
  const zone = await getZone(req.params.id, true);
  res.json(ok(zone));
}

export async function nextPickup(req: Request, res: Response): Promise<void> {
  const pickup = await getNextPickup(req.params.id);
  res.json(ok(pickup));
}

export async function listAll(req: Request, res: Response): Promise<void> {
  const { items, meta } = await listZones(req.query as unknown as ZoneListOptions);
  res.json(ok(items, undefined, meta));
}

export async function getOne(req: Request, res: Response): Promise<void> {
  const zone = await getZone(req.params.id);
  res.json(ok(zone));
}

export async function create(req: Request, res: Response): Promise<void> {
  const zone = await createZone(req.body);
  const after = zone.toJSON() as Record<string, unknown>;
  await recordAudit(req.auth!.userId, 'ZONE_CREATED', 'Zone', zone._id, null, after);
  res.status(201).json(created(after, 'Zone created'));
}

export async function update(req: Request, res: Response): Promise<void> {
  const before = (await getZone(req.params.id)) as Record<string, unknown>;
  const zone = await updateZone(req.params.id, req.body);
  const after = zone.toJSON() as Record<string, unknown>;
  await recordAudit(req.auth!.userId, 'ZONE_UPDATED', 'Zone', zone._id, before, after);
  res.json(ok(after, 'Zone updated'));
}

export async function deactivate(req: Request, res: Response): Promise<void> {
  const before = (await getZone(req.params.id)) as Record<string, unknown>;
  const zone = await deactivateZone(req.params.id);
  const after = zone.toJSON() as Record<string, unknown>;
  await recordAudit(req.auth!.userId, 'ZONE_DEACTIVATED', 'Zone', zone._id, before, after);
  res.status(204).send();
}
