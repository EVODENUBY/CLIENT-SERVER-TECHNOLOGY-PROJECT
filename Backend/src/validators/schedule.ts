import { z } from 'zod';
import { SCHEDULE_STATUSES, WEEKDAYS } from '../constants/enums';
import { paginationSchema } from '../utils/pagination';
import { objectIdSchema } from './common';

const collectionTimeSchema = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Invalid collection time');

const scheduleFields = z.object({
  zoneId: objectIdSchema,
  truckId: objectIdSchema,
  weekday: z.enum(WEEKDAYS),
  collectionTime: collectionTimeSchema.nullish()
});

export const listSchedulesSchema = z.object({
  query: paginationSchema.extend({
    q: z.string().trim().max(100).optional(),
    zoneId: objectIdSchema.optional(),
    truckId: objectIdSchema.optional(),
    status: z.enum(SCHEDULE_STATUSES).optional(),
    weekday: z.enum(WEEKDAYS).optional()
  })
});

export const getScheduleSchema = z.object({
  params: z.object({ id: objectIdSchema })
});

export const createScheduleSchema = z.object({
  body: scheduleFields
});

export const updateScheduleSchema = z.object({
  params: z.object({ id: objectIdSchema }),
  body: scheduleFields
    .partial()
    .refine((value) => Object.keys(value).length > 0, { message: 'No fields to update' })
});

export const publishScheduleSchema = getScheduleSchema;
