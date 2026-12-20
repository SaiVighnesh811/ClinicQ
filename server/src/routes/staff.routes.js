// Defines staff endpoints with authentication and role checks before validation.
const express = require("express");
const { authenticate } = require("../middleware/auth");
const authorize = require("../middleware/authorize");
const { validate } = require("../middleware/validate");
const {
  objectIdParam,
  createStaffSchema,
  listStaffSchema,
} = require("../validators/staff.validators");
const staffController = require("../controllers/staff.controller");

const router = express.Router();
router.use(authenticate);

router.get(
  "/receptionists",
  authorize("admin", "doctor"),
  staffController.listReceptionists,
);
router.post(
  "/",
  authorize("admin"),
  validate(createStaffSchema),
  staffController.createStaff,
);
router.get(
  "/",
  authorize("admin"),
  validate(listStaffSchema),
  staffController.listStaff,
);
router.patch(
  "/:id/deactivate",
  authorize("admin"),
  validate(objectIdParam),
  staffController.deactivate,
);
router.patch(
  "/:id/reactivate",
  authorize("admin"),
  validate(objectIdParam),
  staffController.reactivate,
);
router.post(
  "/:id/reset-password",
  authorize("admin"),
  validate(objectIdParam),
  staffController.resetPassword,
);

module.exports = router;
