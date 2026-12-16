
const app = require("./app");
const env = require("./config/env");
const { startDeliveryWorker } = require("./services/delivery.worker");

const server = app.listen(env.port, () => {
  console.log(`Server running on http://localhost:${env.port}`);
  console.log(`Environment: ${env.nodeEnv}`);
  startDeliveryWorker();
});

function shutdown() {
  server.close(async () => {
    await require("./config/database").$disconnect();
    process.exit(0);
  });
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
