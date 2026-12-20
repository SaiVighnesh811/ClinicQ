// Defines doctor report and administrator review routes in safe middleware order.
const express = require("express");
const { authenticate } = require("../middleware/auth");
const authorize = require("../middleware/authorize");
const { validate } = require("../middleware/validate");
const {
  objectIdParam,
  createFlagSchema,
  listFlagsSchema,
  resolveFlagSchema,
} = require("../validators/staff.validators");
const flagController = require("../controllers/flag.controller");

const router = express.Router();
router.use(authenticate);

router.post(
  "/",
  authorize("doctor"),
  validate(createFlagSchema),
  flagController.createFlag,
);
router.get("/mine", authorize("doctor"), flagController.myFlags);
router.get(
  "/",
  authorize("admin"),
  validate(listFlagsSchema),
  flagController.listFlags,
);
router.patch(
  "/:id/resolve",
  authorize("admin"),
  validate({ ...objectIdParam, ...resolveFlagSchema }),
  flagController.resolveFlag,
);

module.exports = router;
