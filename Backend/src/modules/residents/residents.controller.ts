import type { Request, Response } from 'express';
import { ok } from '../../utils/apiResponse';
import { recordAudit } from '../../utils/audit';
import {
  getMyPickups,
  getOwnResident,
  getResident,
  listResidents,
  updateOwnResident,
  updateResidentAccountStatus,
  verifyResident,
  type MyPickupListOptions,
  type ResidentListOptions
} from './residents.service';

function auditSnapshot(value: Record<string, unknown>) {
  return {
    verificationStatus: value.verificationStatus,
    verifiedZoneId: value.verifiedZoneId,
    verificationNote: value.verificationNote,
    verifiedAt: value.verifiedAt,
    accountStatus: value.accountStatus
  };
}

export async function list(req: Request, res: Response): Promise<void> {
  const { items, meta } = await listResidents(req.query as unknown as ResidentListOptions);
  res.json(ok(items, undefined, meta));
}

export async function getOne(req: Request, res: Response): Promise<void> {
  const resident = await getResident(req.params.id);
  res.json(ok(resident));
}

export async function getMe(req: Request, res: Response): Promise<void> {
  const resident = await getOwnResident(req.auth!.userId);
  res.json(ok(resident));
}

export async function getMyPickupList(req: Request, res: Response): Promise<void> {
  const { items, meta } = await getMyPickups(req.auth!.userId, req.query as unknown as MyPickupListOptions);
  res.json(ok(items, undefined, meta));
}

export async function updateMe(req: Request, res: Response): Promise<void> {
  const resident = await updateOwnResident(req.auth!.userId, req.body);
  res.json(ok(resident, 'Resident profile updated'));
}

export async function verify(req: Request, res: Response): Promise<void> {
  const before = (await getResident(req.params.id)) as unknown as Record<string, unknown>;
  const resident = await verifyResident(req.params.id, req.body, req.auth!.userId);
  const after = resident as unknown as Record<string, unknown>;
  await recordAudit(
    req.auth!.userId,
    'RESIDENT_VERIFICATION_UPDATED',
    'Resident',
    resident.id,
    auditSnapshot(before),
    auditSnapshot(after)
  );
  res.json(ok(resident, 'Verification decision saved'));
}

export async function updateStatus(req: Request, res: Response): Promise<void> {
  const before = (await getResident(req.params.id)) as unknown as Record<string, unknown>;
  const resident = await updateResidentAccountStatus(req.params.id, req.body.accountStatus);
  const after = resident as unknown as Record<string, unknown>;
  await recordAudit(
    req.auth!.userId,
    'RESIDENT_ACCOUNT_STATUS_UPDATED',
    'Resident',
    resident.id,
    auditSnapshot(before),
    auditSnapshot(after)
  );
  res.json(ok(resident, 'Account status updated'));
}
