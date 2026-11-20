import { z } from 'zod';
import { paginationSchema } from '../utils/pagination';
import { objectIdSchema } from './common';

export const listAuditSchema = z.object({
  query: paginationSchema.extend({
    action: z.string().trim().max(100).optional(),
    entityType: z.string().trim().max(80).optional(),
    entityId: objectIdSchema.optional(),
    actorUserId: objectIdSchema.optional(),
    from: z.coerce.date().optional(),
    to: z.coerce.date().optional()
  })
});
