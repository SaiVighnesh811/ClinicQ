// Serves published doctor profiles and computed slots to authenticated users.
const express = require("express");
const { authenticate } = require("../middleware/auth");
const { validate } = require("../middleware/validate");
const {
  objectIdParam,
  slotsQuerySchema,
} = require("../validators/schedule.validators");
const doctorController = require("../controllers/doctor.controller");

const router = express.Router();
router.use(authenticate);

router.get("/", doctorController.listDoctors);
router.get("/:id", validate(objectIdParam), doctorController.getDoctor);
router.get(
  "/:id/slots",
  validate({ ...objectIdParam, ...slotsQuerySchema }),
  doctorController.getDoctorSlots,
);

module.exports = router;
