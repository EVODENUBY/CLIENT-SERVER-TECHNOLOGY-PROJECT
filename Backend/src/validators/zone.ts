import { z } from 'zod';
import { paginationSchema } from '../utils/pagination';
import { objectIdSchema } from './common';

const zoneFields = z.object({
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(500).nullish(),
  addressLabel: z.string().trim().max(200).nullish()
});

export const listZonesSchema = z.object({
  query: paginationSchema.extend({
    q: z.string().trim().max(100).optional(),
    isActive: z.enum(['true', 'false']).optional()
  })
});

export const getZoneSchema = z.object({
  params: z.object({ id: objectIdSchema })
});

export const createZoneSchema = z.object({
  body: zoneFields
});

export const updateZoneSchema = z.object({
  params: z.object({ id: objectIdSchema }),
  body: zoneFields
    .partial()
    .refine((value) => Object.keys(value).length > 0, { message: 'No fields to update' })
});
