import { z } from 'zod';

export const loginSchema = z.object({
  username: z.string().trim().min(3, 'Enter your username'),
  password: z.string().min(1, 'Enter your password'),
});

export const programSchema = z.object({
  programId: z
    .string()
    .trim()
    .min(3, 'Program ID is required')
    .regex(/^[A-Za-z0-9_-]+$/, 'Only letters, numbers, hyphens, and underscores allowed'),
  name: z.string().trim().min(3, 'Program name is required'),
  academicYear: z.string().trim().min(4, 'Academic year is required'),
  department: z.string().trim().optional().default('All Departments'),
  startDate: z.string().min(1, 'Start date is required'),
  endDate: z.string().min(1, 'End date is required'),
  notes: z.string().trim().optional().default(''),
  status: z.enum(['Draft', 'Active', 'Completed']).default('Draft'),
});

export const trainerSchema = z.object({
  username: z
    .string()
    .trim()
    .toLowerCase()
    .min(3, 'Minimum 3 characters')
    .regex(/^[a-z0-9._-]+$/, 'Lowercase letters, numbers, dots, underscores, and hyphens only'),
  displayName: z.string().trim().min(2, 'Display name is required'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});
