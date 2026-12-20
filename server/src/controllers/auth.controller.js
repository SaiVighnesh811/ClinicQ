// Implements registration, login, current-user, and password-change operations.
const bcrypt = require("bcryptjs");
const User = require("../models/User");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const { signToken } = require("../utils/token");

const register = asyncHandler(async (req, res) => {
  const { name, email, password, phone } = req.body;
  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw ApiError.conflict("Email already registered");
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await User.create({
    name,
    email,
    passwordHash,
    phone,
    role: "patient",
  });

  res.status(201).json({
    success: true,
    data: { token: signToken(user), user },
  });
});

const login = asyncHandler(async (req, res) => {
  const user = await User.findOne({ email: req.body.email }).select(
    "+passwordHash",
  );
  if (!user || !(await bcrypt.compare(req.body.password, user.passwordHash))) {
    throw ApiError.unauthorized("Invalid email or password");
  }

  if (!user.isActive) {
    throw ApiError.forbidden("Your account has been deactivated");
  }

  res.json({
    success: true,
    data: { token: signToken(user), user },
  });
});

const me = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    data: { user: req.user },
  });
});

const changePassword = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select("+passwordHash");
  if (!user) {
    throw ApiError.unauthorized();
  }

  const isCurrentPassword = await bcrypt.compare(
    req.body.currentPassword,
    user.passwordHash,
  );
  if (!isCurrentPassword) {
    throw ApiError.badRequest("Current password is incorrect");
  }

  user.passwordHash = await bcrypt.hash(req.body.newPassword, 10);
  user.mustChangePassword = false;
  await user.save();

  res.json({
    success: true,
    data: { token: signToken(user), user },
  });
});

module.exports = { register, login, me, changePassword };
