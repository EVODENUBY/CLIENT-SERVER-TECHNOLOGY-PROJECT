import { z } from 'zod';
import { TRUCK_STATUSES } from '../constants/enums';
import { paginationSchema } from '../utils/pagination';
import { objectIdSchema } from './common';

const truckFields = z.object({
  fleetCode: z.string().trim().min(2).max(50),
  registrationNumber: z.string().trim().min(2).max(50),
  displayName: z.string().trim().max(100).nullish(),
  status: z.enum(TRUCK_STATUSES).optional(),
  capacity: z.number().int().positive().nullish(),
  notes: z.string().trim().max(500).nullish()
});

export const listTrucksSchema = z.object({
  query: paginationSchema.extend({
    q: z.string().trim().max(100).optional(),
    status: z.enum(TRUCK_STATUSES).optional()
  })
});

export const getTruckSchema = z.object({
  params: z.object({ id: objectIdSchema })
});

export const createTruckSchema = z.object({
  body: truckFields
});

export const updateTruckSchema = z.object({
  params: z.object({ id: objectIdSchema }),
  body: truckFields
    .partial()
    .refine((value) => Object.keys(value).length > 0, { message: 'No fields to update' })
});
