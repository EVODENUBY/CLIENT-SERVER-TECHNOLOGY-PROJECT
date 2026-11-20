import type { Request, Response } from 'express';
import { ok } from '../../utils/apiResponse';
import type { AnalyticsQuery } from './analytics.service';
import { getAnalytics, getMissedPickups } from './analytics.service';
import { markOverduePickups } from '../pickups/pickups.service';

export async function summary(req: Request, res: Response): Promise<void> {
  await markOverduePickups();
  const data = await getAnalytics(req.query as unknown as AnalyticsQuery);
  res.json(ok(data));
}

export async function missed(req: Request, res: Response): Promise<void> {
  await markOverduePickups();
  const data = await getMissedPickups(req.query as unknown as AnalyticsQuery);
  res.json(ok(data));
}
