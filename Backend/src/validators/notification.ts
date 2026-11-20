import { z } from 'zod';
import { USER_ROLES, NOTIFICATION_CATEGORIES } from '../constants/enums';
import { paginationSchema } from '../utils/pagination';
import { objectIdSchema } from './common';

export const listNotificationsSchema = z.object({
  query: paginationSchema.extend({
    unreadOnly: z.enum(['true', 'false']).optional()
  })
});

export const listAdminNotificationsSchema = z.object({
  query: paginationSchema.extend({
    q: z.string().trim().max(100).optional(),
    category: z.enum(NOTIFICATION_CATEGORIES).optional(),
    unreadOnly: z.enum(['true', 'false']).optional()
  })
});

export const getNotificationSchema = z.object({
  params: z.object({ id: objectIdSchema })
});

export const markNotificationReadSchema = z.object({
  params: z.object({ id: objectIdSchema }),
  body: z
    .object({
      read: z.boolean()
    })
    .strict()
});

export const createNotificationSchema = z.object({
  body: z
    .object({
      title: z.string().trim().min(2).max(160),
      message: z.string().trim().min(2).max(1000),
      category: z.enum(NOTIFICATION_CATEGORIES),
      userId: objectIdSchema.optional(),
      role: z.enum(USER_ROLES).optional(),
      entityType: z.string().trim().max(80).nullish(),
      entityId: objectIdSchema.nullish()
    })
    .strict()
    .refine((value) => Boolean(value.userId || value.role), {
      message: 'Provide userId or role',
      path: ['userId']
    })
});
