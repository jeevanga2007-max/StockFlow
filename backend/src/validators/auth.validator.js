import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().email('Valid email is required'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export const createUserSchema = z.object({
  full_name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(160),
  password: z.string().min(6).max(100),
  role: z.enum(['ADMIN', 'WAREHOUSE_MANAGER', 'SALES_PURCHASE_MANAGER']),
  is_active: z.boolean().optional(),
});

export const updateUserSchema = z.object({
  full_name: z.string().trim().min(2).max(120).optional(),
  role: z.enum(['ADMIN', 'WAREHOUSE_MANAGER', 'SALES_PURCHASE_MANAGER']).optional(),
  is_active: z.boolean().optional(),
  password: z.string().min(6).max(100).optional(),
});
