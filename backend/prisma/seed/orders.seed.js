
const {
  orderStatusCounts,
  customers,
  customerAreas,
} = require("./seed-data");

function buildOrderData({
  index,
  status,
  statusIndex,
  stores,
  riders,
  adminId,
  now,
}) {
  const store = stores[index % stores.length];
  const customerArea = customerAreas[index % customerAreas.length];

  // Pending orders are deliberately recent so the auto-cancel
  // background job does not cancel the entire demo queue immediately.
  const createdAt =
    status === "PLACED"
      ? new Date(now.getTime() - (index % 50) * 1000)
      : new Date(now.getTime() - (30 + (index % 180)) * 60 * 1000);

  const acceptedAt =
    ["ACCEPTED", "RIDER_ASSIGNED", "PICKED_UP", "DELIVERED"].includes(status)
      ? new Date(createdAt.getTime() + 60 * 1000)
      : null;

  const assignedAt =
    ["RIDER_ASSIGNED", "PICKED_UP", "DELIVERED"].includes(status)
      ? new Date(acceptedAt.getTime() + 30 * 1000)
      : null;

  const pickedUpAt =
    ["PICKED_UP", "DELIVERED"].includes(status)
      ? new Date(assignedAt.getTime() + 4 * 60 * 1000)
      : null;

  const deliveredAt =
    status === "DELIVERED"
      ? new Date(pickedUpAt.getTime() + 12 * 60 * 1000)
      : null;

  const isCancelled = status === "CANCELLED";
  const wasAcceptedBeforeCancellation = statusIndex >= 10;

  const cancelledAt = isCancelled
    ? new Date(createdAt.getTime() + 90 * 1000)
    : null;

  // Five riders receive one RIDER_ASSIGNED and one PICKED_UP order.
  // This gives each of those riders exactly two active orders.
  const hasActiveRider = ["RIDER_ASSIGNED", "PICKED_UP"].includes(status);
  const assignedRider = hasActiveRider
    ? riders[statusIndex % 5].profile
    : null;

  const customerOffset = (index % 7) * 0.0007;

  return {
    orderNumber: `DEMO-2026-${String(index + 1).padStart(4, "0")}`,
    storeId: store.id,
    createdById: adminId,
    assignedRiderId: assignedRider?.id || null,
    customerName: customers[index % customers.length],
    customerAddress: customerArea.address,
    customerLat: Number((customerArea.latitude + customerOffset).toFixed(6)),
    customerLng: Number((customerArea.longitude + customerOffset).toFixed(6)),
    amount: (150 + ((index * 37) % 1850)).toFixed(2),
    status,
    acceptedAt: isCancelled && !wasAcceptedBeforeCancellation
      ? null
      : isCancelled
        ? new Date(createdAt.getTime() + 45 * 1000)
        : acceptedAt,
    assignedAt,
    pickedUpAt,
    deliveredAt,
    cancelledAt,
    cancellationReason: isCancelled
      ? "Cancelled for demo data."
      : null,
    createdAt,
  };
}

function buildAllOrderData({ stores, riders, adminId, now = new Date() }) {
  const orders = [];
  let orderIndex = 0;

  for (const group of orderStatusCounts) {
    for (let statusIndex = 0; statusIndex < group.count; statusIndex += 1) {
      orders.push(
        buildOrderData({
          index: orderIndex,
          status: group.status,
          statusIndex,
          stores,
          riders,
          adminId,
          now,
        })
      );

      orderIndex += 1;
    }
  }

  return orders;
}


async function seedOrders(tx, { stores, riders, adminId }) {
  console.log("Checking demo orders...");

  const orderData = buildAllOrderData({
    stores,
    riders,
    adminId,
  });

  const result = await tx.order.createMany({
    data: orderData,
    skipDuplicates: true,
  });

  const existingCount = orderData.length - result.count;

  console.log(`Created ${result.count} demo orders.`);
  console.log(`Preserved ${existingCount} existing demo orders.`);

  return {
    created: result.count,
    existing: existingCount,
    total: orderData.length,
  };
}


module.exports = {
  seedOrders,
  buildAllOrderData,
};
