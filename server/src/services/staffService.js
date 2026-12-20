// Shares staff deactivation logic so all admin workflows resolve reports consistently.
const StaffFlag = require("../models/StaffFlag");
const Appointment = require("../models/Appointment");
const { todayString } = require("../utils/dateTime");

async function deactivateStaff(target, adminId, note) {
  target.isActive = false;
  await target.save();

  if (target.role === "doctor") {
    await Appointment.updateMany(
      {
        doctor: target._id,
        date: { $gte: todayString() },
        status: "booked",
      },
      {
        status: "cancelled",
        slotHeld: false,
        cancelledAt: new Date(),
        cancelledBy: adminId,
        cancelReason: "Doctor account deactivated",
      },
    );
  }

  await StaffFlag.updateMany(
    { targetUser: target._id, status: "pending" },
    {
      status: "resolved",
      resolvedBy: adminId,
      resolvedAt: new Date(),
      resolutionNote: note || "Account deactivated by admin",
    },
  );
}

module.exports = { deactivateStaff };
