const service = require("../services/order.service");
const { createOrderSchema } = require("../validators/order.validator");

async function list(req, res, next) { try { res.json({ success: true, data: await service.listOrders(req.user, req.query) }); } catch (e) { next(e); } }
async function create(req, res, next) {
  const parsed = createOrderSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ success: false, message: "Invalid order details.", errors: parsed.error.issues });
  try { res.status(201).json({ success: true, data: await service.createOrder(parsed.data, req.user.id) }); } catch (e) { next(e); }
}
async function updateStatus(req, res, next) {
  const { status } = req.body || {};
  if (![...Object.values(service.NEXT_STATUS), "CANCELLED"].includes(status)) return res.status(400).json({ success: false, message: "Invalid status." });
  try { res.json({ success: true, data: await service.transitionOrder(req.params.id, status, req.user) }); } catch (e) { next(e); }
}
async function stats(req, res, next) { try { res.json({ success: true, data: await service.dashboard() }); } catch (e) { next(e); } }
module.exports = { list, create, updateStatus, stats };
