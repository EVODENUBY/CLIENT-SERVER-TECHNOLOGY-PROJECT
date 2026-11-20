import { z } from 'zod';
import { objectIdSchema } from './common';

export const analyticsQuerySchema = z.object({
  query: z.object({
    period: z.enum(['7d', '30d', '90d']).optional(),
    from: z.coerce.date().optional(),
    to: z.coerce.date().optional(),
    zoneId: objectIdSchema.optional()
  })
});
