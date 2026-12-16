
const express = require("express");
const cors = require("cors");

const env = require("./config/env");
const healthRoutes = require("./routes/health.routes");
const authRoutes = require("./routes/auth.routes");
const orderRoutes = require("./routes/order.routes");
const { authenticate } = require("./middleware/auth.middleware");
const storeRoutes = require("./routes/store.routes");

const app = express();

// Middleware
app.use(cors({ origin: env.frontendUrl }));
app.use(express.json());

// Public liveness path for the hosting platform; application APIs stay protected.
app.get("/healthz", (req, res) => res.status(200).json({ success: true, status: "ok", timestamp: new Date().toISOString() }));

// Public authentication endpoint; every following API requires a valid user.
app.use("/api/auth", authRoutes);
// All APIs other than login require a valid active user.
app.use(authenticate);
app.use("/api/orders", orderRoutes);
app.use("/api/stores", storeRoutes);
app.use("/api/health", healthRoutes);

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  console.error("API error:", error.message);
  res.status(error.statusCode || (error.code === "P2034" ? 409 : 500)).json({
    success: false,
    message: error.statusCode ? error.message : "Something went wrong.",
  });
});

module.exports = app;
