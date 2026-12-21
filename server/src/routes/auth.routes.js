// Connects authentication endpoints to validation and authentication middleware.
const express = require("express");
const { validate } = require("../middleware/validate");
const {
  authenticateAllowPending,
} = require("../middleware/auth");
const {
  registerSchema,
  loginSchema,
  changePasswordSchema,
} = require("../validators/auth.validators");
const authController = require("../controllers/auth.controller");
const { authLimiter } = require("../middleware/rateLimiters");

const router = express.Router();

router.post(
  "/register",
  authLimiter,
  validate(registerSchema),
  authController.register,
);
router.post("/login", authLimiter, validate(loginSchema), authController.login);
router.get("/me", authenticateAllowPending, authController.me);
router.post(
  "/change-password",
  authLimiter,
  authenticateAllowPending,
  validate(changePasswordSchema),
  authController.changePassword,
);

module.exports = router;
