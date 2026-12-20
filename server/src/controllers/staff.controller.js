// Handles administrator actions for creating, viewing, and updating staff accounts.
const bcrypt = require("bcryptjs");
const User = require("../models/User");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const { generateTempPassword } = require("../utils/password");
const { deactivateStaff } = require("../services/staffService");

const STAFF_ROLES = ["doctor", "receptionist"];

const createStaff = asyncHandler(async (req, res) => {
  const { name, email, role, specialization, phone } = req.body;
  if (await User.findOne({ email })) {
    throw ApiError.conflict("Email already registered");
  }

  const temporaryPassword = generateTempPassword();
  const passwordHash = await bcrypt.hash(temporaryPassword, 10);
  const user = await User.create({
    name,
    email,
    role,
    passwordHash,
    mustChangePassword: true,
    isActive: true,
    phone,
    ...(role === "doctor" && { doctorProfile: { specialization } }),
  });

  // The plain password is returned ONLY in this response and is never stored.
  res.status(201).json({
    success: true,
    data: { user, temporaryPassword },
  });
});

const listStaff = asyncHandler(async (req, res) => {
  const { role, status } = req.validatedQuery;
  const filter = { role: { $in: STAFF_ROLES } };
  if (role) {
    filter.role = role;
  }
  if (status) {
    filter.isActive = status === "active";
  }

  const staff = await User.find(filter)
    .sort({ createdAt: -1 })
    .limit(200);
  res.json({ success: true, data: { staff } });
});

const listReceptionists = asyncHandler(async (req, res) => {
  const receptionists = await User.find({
    role: "receptionist",
    isActive: true,
  })
    .select("name")
    .sort({ name: 1 });

  const staff = receptionists.map((user) => ({
    id: String(user._id),
    name: user.name,
  }));
  res.json({ success: true, data: { staff } });
});

const findStaffById = async (id) => {
  const user = await User.findById(id);
  // Only actual staff can be changed, preventing admin or self-deactivation lockout.
  if (!user || !STAFF_ROLES.includes(user.role)) {
    throw ApiError.notFound("Staff member not found");
  }
  return user;
};

const deactivate = asyncHandler(async (req, res) => {
  const user = await findStaffById(req.params.id);
  if (!user.isActive) {
    throw ApiError.conflict("Already deactivated");
  }

  await deactivateStaff(user, req.user._id);
  res.json({ success: true, data: { user } });
});

const reactivate = asyncHandler(async (req, res) => {
  const user = await findStaffById(req.params.id);
  if (user.isActive) {
    throw ApiError.conflict("Already active");
  }

  user.isActive = true;
  await user.save();
  res.json({ success: true, data: { user } });
});

const resetPassword = asyncHandler(async (req, res) => {
  const user = await findStaffById(req.params.id);
  const temporaryPassword = generateTempPassword();
  user.passwordHash = await bcrypt.hash(temporaryPassword, 10);
  user.mustChangePassword = true;
  await user.save();

  res.json({ success: true, data: { temporaryPassword } });
});

module.exports = {
  createStaff,
  listStaff,
  listReceptionists,
  deactivate,
  reactivate,
  resetPassword,
};
