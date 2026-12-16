const prisma = require("../config/database");
const { randomUUID } = require("node:crypto");

const ACTIVE = ["RIDER_ASSIGNED", "PICKED_UP"];
const NEXT_STATUS = {
  PLACED: "ACCEPTED",
  ACCEPTED: "RIDER_ASSIGNED",
  RIDER_ASSIGNED: "PICKED_UP",
  PICKED_UP: "DELIVERED",
};

function haversineKm(aLat, aLng, bLat, bLng) {
  const rad = (n) => (n * Math.PI) / 180;
  const dLat = rad(bLat - aLat);
  const dLng = rad(bLng - aLng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(aLat)) * Math.cos(rad(bLat)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

async function listOrders(user, query = {}) {
  const where = {};
  const page = Math.max(Number(query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(query.limit) || 100, 1), 200);
  if (query.status) where.status = query.status;
  if (query.storeId) where.storeId = query.storeId;
  if (query.riderId && user.role === "ADMIN") where.assignedRiderId = query.riderId;
  if (query.search) {
    where.OR = [
      { orderNumber: { contains: query.search, mode: "insensitive" } },
      { customerName: { contains: query.search, mode: "insensitive" } },
    ];
  }
  if (user.role === "RIDER") {
    const profile = await prisma.riderProfile.findUnique({ where: { userId: user.id } });
    if (!profile) return [];
    where.assignedRiderId = profile.id;
  }
  return prisma.order.findMany({
    where,
    include: { store: true, assignedRider: { include: { user: { select: { id: true, name: true } } } } },
    orderBy: { createdAt: "desc" },
    skip: (page - 1) * limit,
    take: limit,
  });
}

async function getOrder(id, user) {
  const where = { id };
  if (user.role === "RIDER") {
    const profile = await prisma.riderProfile.findUnique({ where: { userId: user.id } });
    if (!profile) throw httpError("Order not found.", 404);
    where.assignedRiderId = profile.id;
  }
  const order = await prisma.order.findFirst({
    where,
    include: { store: true, assignedRider: { include: { user: { select: { id: true, name: true } } } } },
  });
  if (!order) throw httpError("Order not found.", 404);
  return order;
}

async function createOrder(data, createdById) {
  const store = await prisma.store.findFirst({ where: { id: data.storeId, isActive: true } });
  if (!store) throw httpError("Active store not found.", 404);
  return prisma.order.create({
    data: { ...data, amount: data.amount.toFixed(2), createdById, orderNumber: `ORD-${Date.now()}-${randomUUID().slice(0, 8)}` },
    include: { store: true },
  });
}

async function transitionOrder(id, status, user) {
  return prisma.$transaction(async (tx) => {
    const order = await tx.order.findUnique({ where: { id }, include: { store: true } });
    if (!order) throw httpError("Order not found.", 404);
    if (user.role === "RIDER") {
      const profile = await tx.riderProfile.findUnique({ where: { userId: user.id } });
      if (!profile || order.assignedRiderId !== profile.id) throw httpError("This order is not assigned to you.", 403);
      if (status !== NEXT_STATUS[order.status]) throw httpError("Invalid order status transition.", 409);
      const timeField = { PICKED_UP: "pickedUpAt", DELIVERED: "deliveredAt" }[status];
      return tx.order.update({ where: { id }, data: { status, ...(timeField ? { [timeField]: new Date() } : {}) } });
    }

    if (status === "CANCELLED") {
      if (!["PLACED", "ACCEPTED"].includes(order.status)) throw httpError("Only placed or accepted orders can be cancelled.", 409);
      return tx.order.update({ where: { id }, data: { status, cancelledAt: new Date(), cancellationReason: "Cancelled by admin." } });
    }
    if (status === "ACCEPTED") {
      if (order.status !== "PLACED") throw httpError("Only placed orders can be accepted.", 409);
      const riders = await tx.riderProfile.findMany({
        where: { isAvailable: true, user: { isActive: true } },
        include: { assignedOrders: { where: { status: { in: ACTIVE } } } },
      });
      const eligible = riders.filter((r) => r.assignedOrders.length < 2).sort((a, b) =>
        haversineKm(a.currentLat, a.currentLng, order.store.latitude, order.store.longitude) -
        haversineKm(b.currentLat, b.currentLng, order.store.latitude, order.store.longitude));
      if (!eligible.length) throw httpError("No available rider can take this order.", 409);
      const rider = eligible[0];
      await tx.order.update({ where: { id }, data: { status, acceptedAt: new Date() } });
      return tx.order.update({
        where: { id },
        data: { status: "RIDER_ASSIGNED", assignedRiderId: rider.id, assignedAt: new Date() },
        include: { store: true, assignedRider: { include: { user: { select: { id: true, name: true } } } } },
      });
    }
    throw httpError("Admins may accept or cancel orders.", 400);
  }, { isolationLevel: "Serializable" });
}

async function dashboard() {
  const [total, groups, riders, stores] = await Promise.all([
    prisma.order.count(),
    prisma.order.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.riderProfile.findMany({ include: { user: { select: { name: true, isActive: true } }, _count: { select: { assignedOrders: { where: { status: { in: ACTIVE } } } } } } }),
    prisma.store.count({ where: { isActive: true } }),
  ]);
  return { total, byStatus: Object.fromEntries(groups.map((g) => [g.status, g._count._all])), riders, stores };
}

function httpError(message, statusCode) { return Object.assign(new Error(message), { statusCode }); }

module.exports = { listOrders, getOrder, createOrder, transitionOrder, dashboard, NEXT_STATUS, haversineKm };
