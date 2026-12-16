const test = require("node:test");
const assert = require("node:assert/strict");
const { createOrderSchema, listOrdersSchema } = require("../../src/validators/order.validator");

test("create order validates coordinates and positive amount", () => {
  const valid = createOrderSchema.safeParse({
    storeId: "store-1", customerName: "A", customerAddress: "B",
    customerLat: 21.1, customerLng: 79.1, amount: 10,
  });
  assert.equal(valid.success, true);
  assert.equal(createOrderSchema.safeParse({
    storeId: "store-1", customerName: "A", customerAddress: "B",
    customerLat: 91, customerLng: 79.1, amount: -1,
  }).success, false);
});

test("order list filters reject unknown statuses and clamp limits through validation", () => {
  assert.equal(listOrdersSchema.safeParse({ status: "UNKNOWN" }).success, false);
  assert.deepEqual(listOrdersSchema.parse({ page: "2", limit: "25" }), { page: 2, limit: 25 });
  assert.equal(listOrdersSchema.safeParse({ limit: "201" }).success, false);
});
