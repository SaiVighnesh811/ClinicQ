// Manages a doctor's weekly rules and leave dates without storing generated slots.
const DoctorSchedule = require("../models/DoctorSchedule");
const DoctorLeave = require("../models/DoctorLeave");
const Appointment = require("../models/Appointment");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const { todayString, nowMinutes } = require("../utils/dateTime");
const { ACTIVE_STATUSES } = require("../config/rules");
const { getDaySlots } = require("../services/slotService");
const {
  mergeSlotsWithAppointments,
  summarizeDay,
} = require("../utils/daySchedule");

function defaultWeekly() {
  return Array.from({ length: 7 }, (_, dayOfWeek) => {
    const enabled = dayOfWeek >= 1 && dayOfWeek <= 5;
    return {
      dayOfWeek,
      enabled,
      start: enabled ? "09:00" : null,
      end: enabled ? "17:00" : null,
      breakStart: enabled ? "13:00" : null,
      breakEnd: enabled ? "14:00" : null,
    };
  });
}

const getMySchedule = asyncHandler(async (req, res) => {
  const saved = await DoctorSchedule.findOne({ doctor: req.user._id });
  const schedule = saved
    ? { ...saved.toJSON(), isSaved: true }
    : {
        slotMinutes: 15,
        maxAdvanceDays: 14,
        weekly: defaultWeekly(),
        isSaved: false,
      };
  res.json({ success: true, data: { schedule } });
});

const getMyDay = asyncHandler(async (req, res) => {
  const date = req.validatedQuery.date;
  const day = await getDaySlots(req.user._id, date, { forDoctor: true });

  if (day.status !== "ok") {
    return res.json({
      success: true,
      data: {
        date,
        status: day.status,
        message: day.message,
        slots: [],
        summary: { total: 0, booked: 0, free: 0, freeUpcoming: 0 },
      },
    });
  }

  const appointments = await Appointment.find({
    doctor: req.user._id,
    date,
    slotHeld: true,
  })
    .select("startTime tokenNumber patientName reason status source")
    .lean();
  const plainAppointments = appointments.map((appointment) => ({
    id: String(appointment._id),
    startTime: appointment.startTime,
    tokenNumber: appointment.tokenNumber,
    patientName: appointment.patientName,
    reason: appointment.reason,
    status: appointment.status,
    source: appointment.source,
  }));
  const slots = mergeSlotsWithAppointments(day.slots, plainAppointments, {
    date,
    today: todayString(),
    nowMin: nowMinutes(),
  });

  res.json({
    success: true,
    data: {
      date,
      status: "ok",
      slotMinutes: day.slotMinutes,
      slots,
      summary: summarizeDay(slots),
    },
  });
});

const saveMySchedule = asyncHandler(async (req, res) => {
  const weekly = req.body.weekly.map((rule) => ({
    ...rule,
    start: rule.enabled ? rule.start : null,
    end: rule.enabled ? rule.end : null,
    breakStart: rule.enabled ? rule.breakStart || null : null,
    breakEnd: rule.enabled ? rule.breakEnd || null : null,
  }));
  const schedule = await DoctorSchedule.findOneAndUpdate(
    { doctor: req.user._id },
    {
      doctor: req.user._id,
      slotMinutes: req.body.slotMinutes,
      maxAdvanceDays: req.body.maxAdvanceDays,
      weekly,
    },
    {
      upsert: true,
      new: true,
      runValidators: true,
      setDefaultsOnInsert: true,
    },
  );
  res.json({
    success: true,
    data: { schedule: { ...schedule.toJSON(), isSaved: true } },
  });
});

const listMyLeaves = asyncHandler(async (req, res) => {
  const leaves = await DoctorLeave.find({
    doctor: req.user._id,
    date: { $gte: todayString() },
  }).sort({ date: 1 });
  res.json({ success: true, data: { leaves } });
});

const addLeave = asyncHandler(async (req, res) => {
  if (req.body.date < todayString()) {
    throw ApiError.badRequest("You cannot add leave in the past");
  }
  const appointmentCount = await Appointment.countDocuments({
    doctor: req.user._id,
    date: req.body.date,
    status: { $in: ACTIVE_STATUSES },
  });
  if (appointmentCount > 0) {
    throw ApiError.conflict(
      `You have ${appointmentCount} appointment(s) on this date. Ask the front desk to cancel or reschedule them first.`,
    );
  }
  if (await DoctorLeave.findOne({ doctor: req.user._id, date: req.body.date })) {
    throw ApiError.conflict("You already marked this date as leave");
  }

  let leave;
  try {
    leave = await DoctorLeave.create({
      doctor: req.user._id,
      date: req.body.date,
      reason: req.body.reason,
    });
  } catch (error) {
    // The unique index is a backstop if duplicate requests arrive together.
    if (error.code === 11000) {
      throw ApiError.conflict("You already marked this date as leave");
    }
    throw error;
  }
  res.status(201).json({ success: true, data: { leave } });
});

const removeLeave = asyncHandler(async (req, res) => {
  const leave = await DoctorLeave.findOneAndDelete({
    _id: req.params.id,
    doctor: req.user._id,
  });
  if (!leave) {
    throw ApiError.notFound("Leave not found");
  }
  res.json({ success: true, data: { removed: true } });
});

module.exports = {
  getMySchedule,
  getMyDay,
  saveMySchedule,
  listMyLeaves,
  addLeave,
  removeLeave,
  defaultWeekly,
};
