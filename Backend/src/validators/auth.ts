import { z } from 'zod';
import { objectIdSchema } from './common';

export const registerSchema = z.object({
  body: z.object({
    fullName: z.string().trim().min(2).max(100),
    email: z.string().trim().email().max(254),
    password: z.string().min(8).max(128),
    zoneId: objectIdSchema.optional()
  }).strict()
});

export const loginSchema = z.object({
  body: z.object({
    email: z.string().trim().email().max(254),
    password: z.string().min(1).max(128)
  })
});

export const googleLoginSchema = z.object({
  body: z.object({
    credential: z.string().min(1).max(8192)
  }).strict()
});
