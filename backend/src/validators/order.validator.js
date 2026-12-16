const { z } = require("zod");

const createOrderSchema = z.object({
  storeId: z.string().min(1),
  customerName: z.string().trim().min(1).max(120),
  customerAddress: z.string().trim().min(1).max(300),
  customerLat: z.number().finite().min(-90).max(90),
  customerLng: z.number().finite().min(-180).max(180),
  amount: z.coerce.number().positive().max(99999999.99),
});

const listOrdersSchema = z.object({
  status: z.enum(["PLACED", "ACCEPTED", "RIDER_ASSIGNED", "PICKED_UP", "DELIVERED", "CANCELLED"]).optional(),
  search: z.string().trim().max(120).optional(),
  storeId: z.string().min(1).optional(),
  riderId: z.string().min(1).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(200).default(100),
});

module.exports = { createOrderSchema, listOrdersSchema };
