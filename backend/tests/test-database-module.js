
const prisma = require("./src/config/database");

async function testDatabaseModule() {
  try {
    await prisma.$connect();

    console.log(
      "Reusable database module connected successfully!"
    );
  } catch (error) {
    console.error("Database connection failed:", error.message);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}

testDatabaseModule();

