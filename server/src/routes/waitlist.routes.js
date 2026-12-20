// Protects patient waitlist operations and validates entry identifiers and dates.
const express = require("express");
const { authenticate } = require("../middleware/auth");
const authorize = require("../middleware/authorize");
const { validate } = require("../middleware/validate");
const {
  objectIdParam,
  joinWaitlistSchema,
} = require("../validators/appointment.validators");
const controller = require("../controllers/waitlist.controller");

const router = express.Router();
router.use(authenticate, authorize("patient"));

router.post("/", validate(joinWaitlistSchema), controller.join);
router.get("/mine", controller.mine);
router.delete(
  "/:id",
  validate(objectIdParam),
  controller.leave,
);

module.exports = router;
