const test = require("node:test");
const assert = require("node:assert/strict");
const { stepToward, moveRiders } = require("../../src/services/delivery.worker");

test("rider movement advances no more than one worker step per tick", () => {
  const next = stepToward(21.1458, 79.0882, 21.16, 79.10);
  assert.equal(next.arrived, false);
  assert.ok(next.latitude > 21.1458);
  assert.ok(next.longitude > 79.0882);
  assert.ok(Math.abs(next.latitude - 21.1458) < 0.001);
});

test("rider movement snaps to a destination within one step", () => {
  const next = stepToward(21.1458, 79.0882, 21.14581, 79.08821);
  assert.deepEqual(next, { latitude: 21.14581, longitude: 79.08821, arrived: true });
});

test("server worker persists pickup and delivery when destinations are reached", async () => {
  const order = {
    id: "test-order",
    status: "RIDER_ASSIGNED",
    store: { latitude: 21, longitude: 79 },
    customerLat: 21.0001,
    customerLng: 79.0001,
  };
  const rider = { id: "test-rider", currentLat: 21, currentLng: 79 };
  const persisted = [];
  const db = {
    riderProfile: {
      findMany: async () => order.status === "DELIVERED" ? [] : [{ ...rider, assignedOrders: [{ ...order }] }],
    },
    $transaction: async (work) => work({
      riderProfile: { update: async ({ data }) => Object.assign(rider, { currentLat: data.currentLat, currentLng: data.currentLng }) },
      order: { update: async ({ data }) => { Object.assign(order, data); persisted.push(data.status); } },
    }),
  };

  await moveRiders(new Date(), db);
  assert.equal(order.status, "PICKED_UP");
  await moveRiders(new Date(), db);
  assert.equal(order.status, "DELIVERED");
  assert.deepEqual(persisted, ["PICKED_UP", "DELIVERED"]);
});
