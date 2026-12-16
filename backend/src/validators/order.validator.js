const { z } = require("zod");

const createOrderSchema = z.object({
  storeId: z.string().min(1),
  customerName: z.string().trim().min(1).max(120),
  customerAddress: z.string().trim().min(1).max(300),
  customerLat: z.number().finite().min(-90).max(90),
  customerLng: z.number().finite().min(-180).max(180),
  amount: z.coerce.number().positive().max(99999999.99),
});

module.exports = { createOrderSchema };
