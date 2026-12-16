
const prisma = require("../src/config/database");

const { seedAdmin } = require("./seed/admin.seed");
const { seedStores } = require("./seed/stores.seed");
const { seedRiders } = require("./seed/riders.seed");
const { seedOrders } = require("./seed/orders.seed");

async function main() {
  console.log("\nStarting Delivery Management Console seeding...\n");

  const result = await prisma.$transaction(
    async (tx) => {
      const admin = await seedAdmin(tx);
      const stores = await seedStores(tx);
      const riders = await seedRiders(tx);

      const orders = await seedOrders(tx, {
        stores,
        riders,
        adminId: admin.id,
      });

      const statusCounts = await tx.order.groupBy({
        by: ["status"],
        where: {
          orderNumber: {
            startsWith: "DEMO-2026-",
          },
        },
        _count: {
          _all: true,
        },
      });

      return {
        adminEmail: admin.email,
        storeCount: stores.length,
        riderCount: riders.length,
        orders,
        statusCounts,
      };
    },
    {
      maxWait: 10000,
      timeout: 30000,
    }
  );

  console.log("\nSeeding completed successfully.");
  console.log("----------------------------------");
  console.log(`Admin: ${result.adminEmail}`);
  console.log(`Stores: ${result.storeCount}`);
  console.log(`Riders: ${result.riderCount}`);
  console.log(`Demo orders: ${result.orders.total}`);
  console.log(`New orders created: ${result.orders.created}`);
  console.log(`Existing orders preserved: ${result.orders.existing}`);
  console.log("\nOrder status distribution:");

  for (const item of result.statusCounts) {
    console.log(`- ${item.status}: ${item._count._all}`);
  }

  console.log("----------------------------------\n");
}

main()
  .catch((error) => {
    console.error("\nDatabase seeding failed:");
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
