// Protects administrator-only reporting endpoints.
const express = require("express");
const { authenticate } = require("../middleware/auth");
const authorize = require("../middleware/authorize");
const { validate } = require("../middleware/validate");
const { statsQuerySchema } = require("../validators/queue.validators");
const { getStats } = require("../controllers/stats.controller");

const router = express.Router();
router.use(authenticate, authorize("admin"));
router.get("/stats", validate({ query: statsQuerySchema.query }), getStats);

module.exports = router;
