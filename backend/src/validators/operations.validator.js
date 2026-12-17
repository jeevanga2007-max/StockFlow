import { z } from 'zod';

export const stockOperationSchema = z.object({
  product_id: z.coerce.number().int().positive(),
  warehouse_id: z.coerce.number().int().positive(),
  quantity: z.coerce.number().int().positive('Quantity must be greater than 0'),
  notes: z.string().trim().max(500).optional().nullable(),
});

export const stockAdjustSchema = z.object({
  product_id: z.coerce.number().int().positive(),
  warehouse_id: z.coerce.number().int().positive(),
  new_quantity: z.coerce.number().int().nonnegative('New quantity cannot be negative'),
  notes: z.string().trim().max(500).optional().nullable(),
});

export const createPurchaseOrderSchema = z.object({
  supplier_id: z.coerce.number().int().positive(),
  warehouse_id: z.coerce.number().int().positive(),
  expected_date: z.string().optional().nullable(),
  notes: z.string().trim().max(500).optional().nullable(),
  items: z
    .array(
      z.object({
        product_id: z.coerce.number().int().positive(),
        quantity: z.coerce.number().int().positive(),
        unit_cost: z.coerce.number().nonnegative(),
      })
    )
    .min(1, 'At least one order item is required'),
});

export const createSalesOrderSchema = z.object({
  customer_id: z.coerce.number().int().positive(),
  warehouse_id: z.coerce.number().int().positive(),
  notes: z.string().trim().max(500).optional().nullable(),
  items: z
    .array(
      z.object({
        product_id: z.coerce.number().int().positive(),
        quantity: z.coerce.number().int().positive(),
        unit_price: z.coerce.number().nonnegative().optional(),
      })
    )
    .min(1, 'At least one order item is required'),
});
