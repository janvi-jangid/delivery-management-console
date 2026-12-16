
const { stores } = require("./seed-data");

async function seedStores(tx) {
  console.log("Checking store records...");

  const savedStores = [];

  for (const storeData of stores) {
    const existingStore = await tx.store.findUnique({
      where: { id: storeData.id },
    });

    if (existingStore) {
      if (existingStore.name !== storeData.name) {
        throw new Error(
          `Store ID collision detected: ${storeData.id}`
        );
      }

      savedStores.push(existingStore);
      continue;
    }

    const store = await tx.store.create({
      data: storeData,
    });

    savedStores.push(store);
  }

  console.log(`${savedStores.length} demo stores are ready.`);
  return savedStores;
}

module.exports = { seedStores };
