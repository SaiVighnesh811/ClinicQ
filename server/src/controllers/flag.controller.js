// Lets doctors report receptionists and administrators review those reports.
const StaffFlag = require("../models/StaffFlag");
const User = require("../models/User");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const { deactivateStaff } = require("../services/staffService");

const createFlag = asyncHandler(async (req, res) => {
  const target = await User.findById(req.body.targetUserId);
  if (!target || target.role !== "receptionist" || !target.isActive) {
    throw ApiError.badRequest("You can only report an active receptionist");
  }

  const existingFlag = await StaffFlag.findOne({
    raisedBy: req.user._id,
    targetUser: target._id,
    status: "pending",
  });
  if (existingFlag) {
    throw ApiError.conflict("You already have a pending report on this person");
  }

  const flag = await StaffFlag.create({
    raisedBy: req.user._id,
    targetUser: target._id,
    reason: req.body.reason,
  });
  res.status(201).json({ success: true, data: { flag } });
});

const myFlags = asyncHandler(async (req, res) => {
  const flags = await StaffFlag.find({ raisedBy: req.user._id })
    .populate("targetUser", "name")
    .sort({ createdAt: -1 });
  res.json({ success: true, data: { flags } });
});

const listFlags = asyncHandler(async (req, res) => {
  const { status } = req.validatedQuery;
  const filter = status === "all" ? {} : { status };
  const flags = await StaffFlag.find(filter)
    .populate("raisedBy", "name email")
    .populate("targetUser", "name email role isActive")
    .populate("resolvedBy", "name")
    .sort({ createdAt: -1 })
    .limit(200);
  res.json({ success: true, data: { flags } });
});

const resolveFlag = asyncHandler(async (req, res) => {
  let flag = await StaffFlag.findById(req.params.id);
  if (!flag) {
    throw ApiError.notFound("Report not found");
  }
  if (flag.status !== "pending") {
    throw ApiError.conflict("This report was already handled");
  }

  const { action, note } = req.body;
  if (action === "deactivate") {
    const target = await User.findById(flag.targetUser);
    if (
      target &&
      ["receptionist", "doctor"].includes(target.role) &&
      target.isActive
    ) {
      await deactivateStaff(target, req.user._id, note);
    } else {
      flag.status = "resolved";
      flag.resolvedBy = req.user._id;
      flag.resolvedAt = new Date();
      flag.resolutionNote = note || "Account was already inactive or unavailable";
      await flag.save();
    }
    flag = await StaffFlag.findById(flag._id);
  } else {
    flag.status = "dismissed";
    flag.resolvedBy = req.user._id;
    flag.resolvedAt = new Date();
    flag.resolutionNote = note;
    await flag.save();
  }

  await flag.populate("raisedBy", "name email");
  await flag.populate("targetUser", "name email role isActive");
  await flag.populate("resolvedBy", "name");
  res.json({ success: true, data: { flag } });
});

module.exports = { createFlag, myFlags, listFlags, resolveFlag };
