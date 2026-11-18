import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().trim().min(1, 'Email is required').email('Enter a valid email'),
  password: z.string().min(1, 'Password is required')
});

export const registerSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Enter at least 2 characters').max(100),
    email: z.string().trim().min(1, 'Email is required').email('Enter a valid email'),
    password: z.string().min(8, 'Use at least 8 characters').max(128),
    confirmPassword: z.string().min(1, 'Confirm your password')
  })
  .refine((value) => value.password === value.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match'
  });

export const zoneSchema = z.object({
  name: z.string().trim().min(2, 'Enter at least 2 characters').max(120),
  description: z.string().trim().max(500).optional().or(z.literal('')),
  addressLabel: z.string().trim().max(200).optional().or(z.literal(''))
});

export const truckSchema = z.object({
  fleetCode: z.string().trim().min(2, 'Enter at least 2 characters').max(50),
  registrationNumber: z.string().trim().min(2, 'Enter at least 2 characters').max(50),
  displayName: z.string().trim().max(100).optional().or(z.literal('')),
  status: z.enum(['AVAILABLE', 'MAINTENANCE', 'INACTIVE']),
  capacity: z.union([z.coerce.number().int().positive(), z.literal('')]).optional(),
  notes: z.string().trim().max(500).optional().or(z.literal(''))
});

export type LoginValues = z.infer<typeof loginSchema>;
export type RegisterValues = z.infer<typeof registerSchema>;
export type ZoneValues = z.infer<typeof zoneSchema>;
export type TruckValues = z.infer<typeof truckSchema>;
