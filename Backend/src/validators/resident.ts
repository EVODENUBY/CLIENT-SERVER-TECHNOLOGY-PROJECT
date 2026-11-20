import { z } from 'zod';
import { ACCOUNT_STATUSES, VERIFICATION_STATUSES } from '../constants/enums';
import { paginationSchema } from '../utils/pagination';
import { objectIdSchema } from './common';

export const listAdminResidentsSchema = z.object({
  query: paginationSchema.extend({
    q: z.string().trim().max(100).optional(),
    status: z.enum(VERIFICATION_STATUSES).optional(),
    accountStatus: z.enum(ACCOUNT_STATUSES).optional(),
    zoneId: objectIdSchema.optional()
  })
});

export const getResidentSchema = z.object({
  params: z.object({ id: objectIdSchema })
});

export const updateVerificationSchema = z.object({
  params: z.object({ id: objectIdSchema }),
  body: z
    .object({
      status: z.enum(['VERIFIED', 'REJECTED']),
      zoneId: objectIdSchema.optional(),
      note: z.string().trim().max(500).nullish()
    })
    .strict()
});

export const updateResidentAccountStatusSchema = z.object({
  params: z.object({ id: objectIdSchema }),
  body: z
    .object({
      accountStatus: z.enum(ACCOUNT_STATUSES)
    })
    .strict()
});

export const updateOwnResidentSchema = z.object({
  body: z
    .object({
      zoneId: objectIdSchema.nullable().optional(),
      fullName: z.string().trim().min(2).max(100).optional(),
      email: z.string().trim().email().max(254).optional(),
      district: z.string().trim().min(1).max(100).optional(),
      sector: z.string().trim().min(1).max(100).optional(),
      cell: z.string().trim().min(1).max(100).optional(),
      street: z.string().trim().min(1).max(160).optional(),
      landmark: z.string().trim().max(160).nullish()
    })
    .strict()
    .refine((value) => Object.keys(value).length > 0, { message: 'No fields to update' })
    .superRefine((value, context) => {
      const hasAddress = [value.district, value.sector, value.cell, value.street].some(
        (field) => field !== undefined
      );
      if (!hasAddress) return;

      (['district', 'sector', 'cell', 'street'] as const).forEach((field) => {
        if (!value[field]) {
          context.addIssue({
            code: z.ZodIssueCode.custom,
            path: [field],
            message: `${field[0].toUpperCase()}${field.slice(1)} is required`
          });
        }
      });
    })
});
