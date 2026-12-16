const express = require("express");
const { authenticate } = require("../middleware/auth.middleware");
const { authorizeRoles } = require("../middleware/role.middleware");
const controller = require("../controllers/order.controller");

const router = express.Router();
router.use(authenticate);
router.get("/stats", authorizeRoles("ADMIN"), controller.stats);
router.get("/", controller.list);
router.post("/", authorizeRoles("ADMIN"), controller.create);
router.get("/:id", controller.detail);
router.patch("/:id/status", controller.updateStatus);
module.exports = router;
