
const express = require("express");
const { login } = require("../controllers/auth.controller");

const router = express.Router();

// Public login endpoint
router.post("/login", login);

module.exports = router;

