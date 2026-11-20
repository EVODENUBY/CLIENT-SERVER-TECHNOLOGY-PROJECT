import type { Request, Response } from 'express';
import { ok } from '../../utils/apiResponse';
import { listAudit, type AuditListOptions } from './audit.service';

export async function list(req: Request, res: Response): Promise<void> {
  const { items, meta } = await listAudit(req.query as unknown as AuditListOptions);
  res.json(ok(items, undefined, meta));
}
