
const test = require("node:test");
const assert = require("node:assert/strict");

const {
  stores,
  riders: riderData,
} = require("../../prisma/seed/seed-data");

const {
  buildAllOrderData,
} = require("../../prisma/seed/orders.seed");

const demoRiders = riderData.map((rider, index) => ({
  user: { id: `test-user-${index + 1}` },
  profile: { id: `test-profile-${index + 1}` },
}));

const orders = buildAllOrderData({
  stores,
  riders: demoRiders,
  adminId: "test-admin",
  now: new Date("2026-12-16T12:00:00.000Z"),
});

test("seed data contains at least five stores", () => {
  assert.ok(stores.length >= 5);
});

test("seed data contains ten riders with locations", () => {
  assert.equal(riderData.length, 10);

  for (const rider of riderData) {
    assert.equal(typeof rider.latitude, "number");
    assert.equal(typeof rider.longitude, "number");
  }
});

test("seed data generates exactly 200 orders", () => {
  assert.equal(orders.length, 200);
});

test("order statuses have the expected distribution", () => {
  const expected = {
    PLACED: 50,
    ACCEPTED: 40,
    RIDER_ASSIGNED: 5,
    PICKED_UP: 5,
    DELIVERED: 80,
    CANCELLED: 20,
  };

  const actual = {};

  for (const order of orders) {
    actual[order.status] = (actual[order.status] || 0) + 1;
  }

  assert.deepEqual(actual, expected);
});

test("no rider receives more than two active demo orders", () => {
  const activeOrders = orders.filter((order) =>
    ["RIDER_ASSIGNED", "PICKED_UP"].includes(order.status)
  );

  const riderOrderCounts = {};

  for (const order of activeOrders) {
    const riderId = order.assignedRiderId;

    assert.ok(riderId, "Active assigned order must have a rider.");

    riderOrderCounts[riderId] =
      (riderOrderCounts[riderId] || 0) + 1;
  }

  for (const count of Object.values(riderOrderCounts)) {
    assert.ok(count <= 2);
  }

  assert.equal(Object.keys(riderOrderCounts).length, 5);
});

test("cancelled orders have no pickup or delivery timestamps", () => {
  const cancelledOrders = orders.filter(
    (order) => order.status === "CANCELLED"
  );

  for (const order of cancelledOrders) {
    assert.ok(order.cancelledAt);
    assert.equal(order.pickedUpAt, null);
    assert.equal(order.deliveredAt, null);
    assert.equal(order.assignedRiderId, null);
  }
});

test("placed orders have no acceptance timestamp", () => {
  const placedOrders = orders.filter(
    (order) => order.status === "PLACED"
  );

  for (const order of placedOrders) {
    assert.equal(order.acceptedAt, null);
    assert.equal(order.assignedRiderId, null);
  }
});
