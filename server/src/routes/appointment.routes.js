// Applies authentication, role checks, and input validation to appointment endpoints.
const express = require("express");
const { authenticate } = require("../middleware/auth");
const authorize = require("../middleware/authorize");
const { validate } = require("../middleware/validate");
const {
  objectIdParam,
  bookSchema,
  walkInSchema,
  cancelSchema,
  dayQuerySchema,
} = require("../validators/appointment.validators");
const {
  statusSchema,
} = require("../validators/queue.validators");
const controller = require("../controllers/appointment.controller");
const queueController = require("../controllers/queue.controller");

const router = express.Router();
router.use(authenticate);

router.post("/", authorize("patient"), validate(bookSchema), controller.book);
router.get("/mine", authorize("patient"), controller.mine);
router.post(
  "/walk-in",
  authorize("receptionist"),
  validate(walkInSchema),
  controller.walkIn,
);
router.get(
  "/day",
  authorize("receptionist", "admin"),
  validate(dayQuerySchema),
  controller.day,
);
router.get(
  "/doctor/today",
  authorize("doctor"),
  queueController.doctorToday,
);
router.patch(
  "/:id/status",
  authorize("doctor", "receptionist"),
  validate({ params: objectIdParam.params, body: statusSchema.body }),
  queueController.updateStatus,
);
router.patch(
  "/:id/cancel",
  authorize("patient", "receptionist", "admin"),
  validate({ params: objectIdParam.params, body: cancelSchema.body }),
  controller.cancel,
);

module.exports = router;
