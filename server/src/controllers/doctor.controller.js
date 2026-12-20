// Shows published doctor schedules and computes slots from weekly rules on demand.
const DoctorSchedule = require("../models/DoctorSchedule");
const DoctorLeave = require("../models/DoctorLeave");
const User = require("../models/User");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const { getDaySlots } = require("../services/slotService");

async function findActiveDoctor(id) {
  const doctor = await User.findOne({
    _id: id,
    role: "doctor",
    isActive: true,
  }).select("name doctorProfile");
  return doctor;
}

function doctorView(schedule) {
  const doctor = schedule.doctor;
  return {
    id: String(doctor._id),
    name: doctor.name,
    specialization: doctor.doctorProfile?.specialization || "",
    slotMinutes: schedule.slotMinutes,
    maxAdvanceDays: schedule.maxAdvanceDays,
    workingDays: schedule.weekly
      .filter((rule) => rule.enabled)
      .map((rule) => rule.dayOfWeek),
  };
}

function weeklyView(weekly) {
  return weekly.map((rule) => ({
    day: rule.dayOfWeek,
    enabled: rule.enabled,
    start: rule.start,
    end: rule.end,
    breakStart: rule.breakStart,
    breakEnd: rule.breakEnd,
  }));
}

async function findPublishedDoctor(id) {
  const schedule = await DoctorSchedule.findOne({ doctor: id }).populate({
    path: "doctor",
    match: { role: "doctor", isActive: true },
    select: "name doctorProfile",
  });
  if (!schedule || !schedule.doctor) {
    throw ApiError.notFound("Doctor not found");
  }
  return schedule;
}

const listDoctors = asyncHandler(async (req, res) => {
  const schedules = await DoctorSchedule.find().populate({
    path: "doctor",
    match: { role: "doctor", isActive: true },
    select: "name doctorProfile",
  });
  const doctors = schedules
    .filter((schedule) => schedule.doctor)
    .map(doctorView)
    .sort((left, right) => left.name.localeCompare(right.name));

  res.json({ success: true, data: { doctors } });
});

const getDoctor = asyncHandler(async (req, res) => {
  const schedule = await findPublishedDoctor(req.params.id);
  res.json({
    success: true,
    data: {
      doctor: {
        ...doctorView(schedule),
        weekly: weeklyView(schedule.weekly),
      },
    },
  });
});

const getDoctorSlots = asyncHandler(async (req, res) => {
  const result = await getDaySlots(req.params.id, req.validatedQuery.date);
  res.json({ success: true, data: { ...result } });
});

module.exports = { listDoctors, getDoctor, getDoctorSlots };
