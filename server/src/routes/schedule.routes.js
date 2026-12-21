// Protects weekly schedules and leave management for signed-in doctors.
const express = require("express");
const { authenticate } = require("../middleware/auth");
const authorize = require("../middleware/authorize");
const { validate } = require("../middleware/validate");
const {
  objectIdParam,
  saveScheduleSchema,
  addLeaveSchema,
  slotsQuerySchema,
} = require("../validators/schedule.validators");
const scheduleController = require("../controllers/schedule.controller");

const router = express.Router();
router.use(authenticate, authorize("doctor"));

router.get("/me", scheduleController.getMySchedule);
router.get(
  "/me/day",
  validate({ query: slotsQuerySchema.query }),
  scheduleController.getMyDay,
);
router.put(
  "/me",
  validate(saveScheduleSchema),
  scheduleController.saveMySchedule,
);
router.get("/me/leaves", scheduleController.listMyLeaves);
router.post(
  "/me/leaves",
  validate(addLeaveSchema),
  scheduleController.addLeave,
);
router.delete(
  "/me/leaves/:id",
  validate(objectIdParam),
  scheduleController.removeLeave,
);

module.exports = router;
