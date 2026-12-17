import { z } from 'zod';

export const categorySchema = z.object({
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().max(500).optional().nullable(),
});

export const productCreateSchema = z.object({
  sku: z.string().trim().min(2).max(64),
  name: z.string().trim().min(2).max(160),
  description: z.string().trim().max(1000).optional().nullable(),
  category_id: z.coerce.number().int().positive(),
  unit_price: z.coerce.number().nonnegative(),
  reorder_level: z.coerce.number().int().nonnegative().default(10),
  image_url: z.string().trim().url().optional().nullable().or(z.literal('')),
});

export const productUpdateSchema = productCreateSchema.partial().extend({
  is_archived: z.boolean().optional(),
});

export const supplierSchema = z.object({
  name: z.string().trim().min(2).max(160),
  contact_person: z.string().trim().max(120).optional().nullable(),
  email: z.string().trim().email().max(160),
  phone: z.string().trim().max(40).optional().nullable(),
  address: z.string().trim().max(500).optional().nullable(),
  is_active: z.boolean().optional(),
});

export const supplierProductSchema = z.object({
  product_id: z.coerce.number().int().positive(),
  supply_price: z.coerce.number().nonnegative(),
  lead_time_days: z.coerce.number().int().nonnegative().default(3),
  is_preferred: z.boolean().optional(),
});

export const customerSchema = z.object({
  name: z.string().trim().min(2).max(160),
  email: z.string().trim().email().max(160),
  phone: z.string().trim().max(40).optional().nullable(),
  address: z.string().trim().max(500).optional().nullable(),
});

export const warehouseSchema = z.object({
  name: z.string().trim().min(2).max(140),
  code: z.string().trim().min(2).max(32),
  location: z.string().trim().min(2).max(200),
  capacity: z.coerce.number().int().positive(),
  manager_id: z.coerce.number().int().positive().optional().nullable(),
  is_active: z.boolean().optional(),
});
