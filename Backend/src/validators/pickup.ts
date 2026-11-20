import { z } from 'zod';
import { PICKUP_STATUSES } from '../constants/enums';
import { paginationSchema } from '../utils/pagination';
import { objectIdSchema } from './common';

export const listPickupsSchema = z.object({
  query: paginationSchema.extend({
    q: z.string().trim().max(100).optional(),
    status: z.enum(PICKUP_STATUSES).optional(),
    zoneId: objectIdSchema.optional(),
    truckId: objectIdSchema.optional(),
    scheduleId: objectIdSchema.optional(),
    from: z.coerce.date().optional(),
    to: z.coerce.date().optional()
  })
});

export const createPickupSchema = z.object({
  body: z
    .object({
      scheduleId: objectIdSchema,
      scheduledDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid pickup date')
    })
    .strict()
});

export const listMyPickupsSchema = z.object({
  query: paginationSchema.extend({
    status: z.enum(PICKUP_STATUSES).optional(),
    from: z.coerce.date().optional(),
    to: z.coerce.date().optional()
  })
});

export const getPickupSchema = z.object({
  params: z.object({ id: objectIdSchema })
});

export const updatePickupStatusSchema = z.object({
  params: z.object({ id: objectIdSchema }),
  body: z
    .object({
      status: z.enum(PICKUP_STATUSES),
      reason: z.string().trim().max(500).nullish()
    })
    .strict()
});

export const generatePickupsSchema = z.object({
  body: z
    .object({
      days: z.number().int().min(1).max(365).optional()
    })
    .strict()
});
