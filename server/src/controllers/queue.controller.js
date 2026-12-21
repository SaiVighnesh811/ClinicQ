// Handles queue status changes, a doctor's daily list, and the public token-only board.
const Appointment = require("../models/Appointment");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const { todayString } = require("../utils/dateTime");
const { STATUS_FLOW, checkStatusChange } = require("../utils/queueRules");
const { buildBoard } = require("../utils/queueBoard");

const updateStatus = asyncHandler(async (req, res) => {
  const appointment = await Appointment.findById(req.params.id);
  if (!appointment) {
    throw ApiError.notFound("Appointment not found");
  }

  const doctorOwns =
    String(appointment.doctor) === String(req.user._id);
  if (req.user.role === "doctor" && !doctorOwns) {
    throw ApiError.notFound("Appointment not found");
  }

  const today = todayString();
  const message = checkStatusChange({
    current: appointment.status,
    to: req.body.status,
    role: req.user.role,
    apptDate: appointment.date,
    today,
    doctorOwns,
  });
  if (message) {
    if (
      message === "Your role cannot set this status" ||
      message === "This appointment belongs to another doctor"
    ) {
      throw ApiError.forbidden(message);
    }
    throw ApiError.badRequest(message);
  }

  const update = { status: req.body.status };
  if (req.body.status === "arrived") {
    update.arrivedAt = new Date();
  } else if (req.body.status === "in_consultation") {
    update.startedAt = new Date();
  } else if (req.body.status === "completed") {
    update.completedAt = new Date();
  } else if (req.body.status === "no_show") {
    // findOneAndUpdate skips the model hook, so release the slot explicitly.
    update.slotHeld = false;
  }

  let updated;
  try {
    updated = await Appointment.findOneAndUpdate(
      { _id: appointment._id, status: STATUS_FLOW[req.body.status].from },
      update,
      { new: true },
    ).populate("doctor", "name doctorProfile");
  } catch (error) {
    if (error.code === 11000) {
      throw ApiError.conflict(
        "You already have a patient in consultation. Complete them first.",
      );
    }
    throw error;
  }
  if (!updated) {
    throw ApiError.conflict(
      "This appointment was just updated by someone else. Refresh the page.",
    );
  }

  res.json({ success: true, data: { appointment: updated } });
});

const doctorToday = asyncHandler(async (req, res) => {
  const date = todayString();
  const appointments = await Appointment.find({
    doctor: req.user._id,
    date,
    status: {
      $in: ["booked", "arrived", "in_consultation", "completed", "no_show"],
    },
  })
    .select("tokenNumber startTime endTime patientName reason status source")
    .sort({ startTime: 1, tokenNumber: 1 });

  const summary = {
    booked: 0,
    arrived: 0,
    inConsultation: 0,
    completed: 0,
    noShow: 0,
  };
  appointments.forEach((appointment) => {
    if (appointment.status === "in_consultation") {
      summary.inConsultation += 1;
    } else if (appointment.status === "no_show") {
      summary.noShow += 1;
    } else {
      summary[appointment.status] += 1;
    }
  });

  res.json({
    success: true,
    data: {
      date,
      appointments,
      summary,
    },
  });
});

const board = asyncHandler(async (req, res) => {
  const date = todayString();
  const rows = await Appointment.find({
    date,
    status: {
      $in: ["booked", "arrived", "in_consultation", "completed", "no_show"],
    },
  })
    .select("doctor tokenNumber status startTime")
    .populate("doctor", "name doctorProfile")
    .limit(2000)
    .lean();

  const boardRows = rows
    .filter((row) => row.doctor)
    .map((row) => ({
      doctorId: String(row.doctor._id),
      doctorName: row.doctor.name,
      specialization: row.doctor.doctorProfile?.specialization || "",
      tokenNumber: row.tokenNumber,
      status: row.status,
      startTime: row.startTime,
    }));

  res.set("Cache-Control", "no-store");
  res.json({
    success: true,
    data: {
      date,
      updatedAt: new Date().toISOString(),
      doctors: buildBoard(boardRows),
    },
  });
});

module.exports = { updateStatus, doctorToday, board };
