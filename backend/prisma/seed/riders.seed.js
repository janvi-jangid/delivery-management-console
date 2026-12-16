
const bcrypt = require("bcryptjs");
const { riders } = require("./seed-data");

async function seedRiders(tx) {
  console.log("Checking rider accounts...");

  const savedRiders = [];
  let passwordHash = null;

  for (let index = 0; index < riders.length; index += 1) {
    const riderData = riders[index];
    const profileId = `seed-rider-profile-${String(index + 1).padStart(2, "0")}`;

    let user = await tx.user.findUnique({
      where: { email: riderData.email },
    });

    if (user && user.role !== "RIDER") {
      throw new Error(
        `${riderData.email} already exists but is not a RIDER account.`
      );
    }

    if (!user) {
      const riderPassword =
        process.env.SEED_RIDER_PASSWORD ||
        (process.env.NODE_ENV === "production" ? null : "Rider@12345");

      if (!riderPassword) {
        throw new Error(
          "Set SEED_RIDER_PASSWORD before creating rider accounts in production."
        );
      }

      // Hash once and reuse for newly created demo riders.
      if (!passwordHash) {
        passwordHash = await bcrypt.hash(riderPassword, 12);
      }

      user = await tx.user.create({
        data: {
          name: riderData.name,
          email: riderData.email,
          passwordHash,
          role: "RIDER",
          isActive: true,
        },
      });
    }

    let profile = await tx.riderProfile.findUnique({
      where: { userId: user.id },
    });

    if (!profile) {
      profile = await tx.riderProfile.create({
        data: {
          id: profileId,
          userId: user.id,
          currentLat: riderData.latitude,
          currentLng: riderData.longitude,
          isAvailable: index >= 5,
          lastLocationUpdate: new Date(),
        },
      });
    }

    savedRiders.push({ user, profile });
  }

  console.log(`${savedRiders.length} demo riders are ready.`);
  return savedRiders;
}

module.exports = { seedRiders };
