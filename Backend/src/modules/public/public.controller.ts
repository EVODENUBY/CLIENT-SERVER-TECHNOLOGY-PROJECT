import type { Request, Response } from 'express';
import { ok } from '../../utils/apiResponse';
import { getPublicOverview } from './public.service';

export async function overview(_req: Request, res: Response): Promise<void> {
  res.json(ok(await getPublicOverview()));
}
