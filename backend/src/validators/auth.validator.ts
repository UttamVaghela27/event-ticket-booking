import { z } from 'zod';

/**
 * Validation schema for public user registration.
 */
export const registerSchema = z.object({
  name: z.string({ required_error: 'Name is required' }).trim().min(1, 'Name is required'),
  email: z.string({ required_error: 'Email is required' }).trim().email('Valid email is required'),
  password: z
    .string({ required_error: 'Password is required' })
    .min(8, 'Password must be at least 8 characters'),
  role: z.enum(['USER', 'ADMIN']).optional(),
});

export type RegisterBody = z.infer<typeof registerSchema>;

/**
 * Validation schema for user login.
 */
export const loginSchema = z.object({
  email: z.string({ required_error: 'Email is required' }).trim().email('Valid email is required'),
  password: z.string({ required_error: 'Password is required' }).min(1, 'Password is required'),
});

export type LoginBody = z.infer<typeof loginSchema>;
