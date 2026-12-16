
const express = require("express");
const cors = require("cors");

const env = require("./config/env");
const healthRoutes = require("./routes/health.routes");
const authRoutes = require("./routes/auth.routes");

const app = express();

// Middleware
app.use(cors({ origin: env.frontendUrl }));
app.use(express.json());

// API Routes
app.use("/api/health", healthRoutes);
app.use("/api/auth", authRoutes);

module.exports = app;
