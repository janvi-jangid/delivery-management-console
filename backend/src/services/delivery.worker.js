const prisma = require("../config/database");
const { haversineKm } = require("./order.service");

const STEP_KM = 0.03;
const ACTIVE = ["RIDER_ASSIGNED", "PICKED_UP"];

function stepToward(fromLat, fromLng, toLat, toLng) {
  const distance = haversineKm(fromLat, fromLng, toLat, toLng);
  if (distance <= STEP_KM) return { latitude: toLat, longitude: toLng, arrived: true };
  const ratio = STEP_KM / distance;
  return {
    latitude: fromLat + (toLat - fromLat) * ratio,
    longitude: fromLng + (toLng - fromLng) * ratio,
    arrived: false,
  };
}

async function cancelExpiredOrders(now = new Date(), db = prisma) {
  const cutoff = new Date(now.getTime() - 2 * 60 * 1000);
  await db.order.updateMany({
    where: { status: "PLACED", createdAt: { lte: cutoff } },
    data: { status: "CANCELLED", cancelledAt: now, cancellationReason: "Not accepted within two minutes." },
  });
}

async function moveRiders(now = new Date(), db = prisma) {
  const profiles = await db.riderProfile.findMany({
    where: { assignedOrders: { some: { status: { in: ACTIVE } } } },
    include: { assignedOrders: { where: { status: { in: ACTIVE } }, include: { store: true }, orderBy: { assignedAt: "asc" }, take: 1 } },
  });
  for (const rider of profiles) {
    const order = rider.assignedOrders[0];
    if (!order) continue;
    const destination = order.status === "RIDER_ASSIGNED"
      ? { latitude: order.store.latitude, longitude: order.store.longitude }
      : { latitude: order.customerLat, longitude: order.customerLng };
    const next = stepToward(rider.currentLat, rider.currentLng, destination.latitude, destination.longitude);
    await db.$transaction(async (tx) => {
      await tx.riderProfile.update({ where: { id: rider.id }, data: { currentLat: next.latitude, currentLng: next.longitude, lastLocationUpdate: now } });
      if (next.arrived && order.status === "RIDER_ASSIGNED") {
        await tx.order.update({ where: { id: order.id }, data: { status: "PICKED_UP", pickedUpAt: now } });
      } else if (next.arrived && order.status === "PICKED_UP") {
        await tx.order.update({ where: { id: order.id }, data: { status: "DELIVERED", deliveredAt: now } });
      }
    });
  }
}

function startDeliveryWorker({ intervalMs = 1000, maxBackoffMs = 30000 } = {}) {
  let running = false;
  let failures = 0;
  let timer;
  const tick = async () => {
    if (running) return;
    running = true;
    let delay = intervalMs;
    try {
      const now = new Date();
      await cancelExpiredOrders(now);
      await moveRiders(now);
      failures = 0;
    } catch (error) {
      failures += 1;
      delay = Math.min(maxBackoffMs, intervalMs * (2 ** Math.min(failures, 10)));
      console.error(`Delivery worker unavailable; retrying in ${delay}ms:`, error.message);
    } finally {
      running = false;
      timer = setTimeout(tick, delay);
    }
  };
  void tick();
  return { stop: () => clearTimeout(timer) };
}

module.exports = { startDeliveryWorker, cancelExpiredOrders, moveRiders, stepToward };
