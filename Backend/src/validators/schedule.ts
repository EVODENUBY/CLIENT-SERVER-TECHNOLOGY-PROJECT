import { z } from 'zod';
import { SCHEDULE_STATUSES, WEEKDAYS } from '../constants/enums';
import { isValidTimeWindow } from '../utils/scheduleDates';
import { paginationSchema } from '../utils/pagination';
import { objectIdSchema } from './common';

const timeSchema = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Invalid time');

const scheduleFieldsShape = z.object({
  zoneId: objectIdSchema,
  truckId: objectIdSchema,
  weekday: z.enum(WEEKDAYS),
  startTime: timeSchema,
  endTime: timeSchema
});

const scheduleFields = scheduleFieldsShape.refine((value) => isValidTimeWindow(value.startTime, value.endTime), {
  message: 'End time must be after start time',
  path: ['endTime']
});

const schedulePatchFields = scheduleFieldsShape.partial();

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
  body: schedulePatchFields
    .refine((value: z.infer<typeof schedulePatchFields>) => Object.keys(value).length > 0, {
      message: 'No fields to update'
    })
    .refine(
      (value: z.infer<typeof schedulePatchFields>) =>
        !value.startTime || !value.endTime || isValidTimeWindow(value.startTime, value.endTime),
      { message: 'End time must be after start time', path: ['endTime'] }
    )
});

export const publishScheduleSchema = getScheduleSchema;
