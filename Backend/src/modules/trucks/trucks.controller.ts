import type { Request, Response } from 'express';
import { recordAudit } from '../../utils/audit';
import { created, ok } from '../../utils/apiResponse';
import { createTruck, deactivateTruck, getTruck, listTrucks, updateTruck, type TruckListOptions } from './trucks.service';

export async function list(req: Request, res: Response): Promise<void> {
  const { items, meta } = await listTrucks(req.query as unknown as TruckListOptions);
  res.json(ok(items, undefined, meta));
}

export async function getOne(req: Request, res: Response): Promise<void> {
  const truck = await getTruck(req.params.id);
  res.json(ok(truck));
}

export async function create(req: Request, res: Response): Promise<void> {
  const truck = await createTruck(req.body);
  const after = truck.toJSON() as Record<string, unknown>;
  await recordAudit(req.auth!.userId, 'TRUCK_CREATED', 'Truck', truck._id, null, after);
  res.status(201).json(created(after, 'Truck registered'));
}

export async function update(req: Request, res: Response): Promise<void> {
  const before = (await getTruck(req.params.id)) as Record<string, unknown>;
  const truck = await updateTruck(req.params.id, req.body);
  const after = truck.toJSON() as Record<string, unknown>;
  await recordAudit(req.auth!.userId, 'TRUCK_UPDATED', 'Truck', truck._id, before, after);
  res.json(ok(after, 'Truck updated'));
}

export async function deactivate(req: Request, res: Response): Promise<void> {
  const before = (await getTruck(req.params.id)) as Record<string, unknown>;
  const truck = await deactivateTruck(req.params.id);
  const after = truck.toJSON() as Record<string, unknown>;
  await recordAudit(req.auth!.userId, 'TRUCK_DEACTIVATED', 'Truck', truck._id, before, after);
  res.status(204).send();
}
