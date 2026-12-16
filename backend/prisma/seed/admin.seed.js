
const bcrypt = require("bcryptjs");

const ADMIN_EMAIL = "admin@beram.com";

async function seedAdmin(tx) {
  console.log("Checking Admin account...");

  const existingAdmin = await tx.user.findUnique({
    where: { email: ADMIN_EMAIL },
  });

  if (existingAdmin) {
    if (existingAdmin.role !== "ADMIN") {
      throw new Error(
        `${ADMIN_EMAIL} already exists but is not an ADMIN account.`
      );
    }

    console.log("Existing Admin account preserved.");
    return existingAdmin;
  }

  const adminPassword =
    process.env.SEED_ADMIN_PASSWORD ||
    (process.env.NODE_ENV === "production" ? null : "Admin@12345");

  if (!adminPassword) {
    throw new Error(
      "Set SEED_ADMIN_PASSWORD before creating the Admin account in production."
    );
  }

  const passwordHash = await bcrypt.hash(adminPassword, 12);

  const admin = await tx.user.create({
    data: {
      name: "System Admin",
      email: ADMIN_EMAIL,
      passwordHash,
      role: "ADMIN",
      isActive: true,
    },
  });

  console.log("Admin account created.");
  return admin;
}

module.exports = { seedAdmin };
