// Aggregates appointment activity for the admin dashboard without exposing patient data.
const Appointment = require("../models/Appointment");
const User = require("../models/User");
const asyncHandler = require("../utils/asyncHandler");
const { todayString, addDays } = require("../utils/dateTime");
const { fillDays, noShowRate } = require("../utils/statsHelpers");

const getStats = asyncHandler(async (req, res) => {
  const days = req.validatedQuery.days;
  const end = todayString();
  const start = addDays(end, -(days - 1));
  const [facets = {}] = await Appointment.aggregate([
    { $match: { date: { $gte: start, $lte: end } } },
    {
      $facet: {
        byStatus: [
          { $group: { _id: "$status", count: { $sum: 1 } } },
        ],
        byDate: [
          {
            $group: {
              _id: { date: "$date", status: "$status" },
              count: { $sum: 1 },
            },
          },
        ],
        byDoctor: [
          {
            $group: {
              _id: { doctor: "$doctor", status: "$status" },
              count: { $sum: 1 },
            },
          },
        ],
        bySource: [
          { $group: { _id: "$source", count: { $sum: 1 } } },
        ],
      },
    },
  ]);

  const statusCounts = Object.fromEntries(
    (facets.byStatus || []).map((item) => [item._id, item.count]),
  );
  const summary = {
    total: Object.values(statusCounts).reduce((total, count) => total + count, 0),
    completed: statusCounts.completed || 0,
    cancelled: statusCounts.cancelled || 0,
    noShow: statusCounts.no_show || 0,
    booked: statusCounts.booked || 0,
    arrived: statusCounts.arrived || 0,
    inConsultation: statusCounts.in_consultation || 0,
    noShowRate: noShowRate(
      statusCounts.completed || 0,
      statusCounts.no_show || 0,
    ),
  };

  const byDateMap = {};
  const today = {};
  (facets.byDate || []).forEach(({ _id, count }) => {
    const dateCounts = (byDateMap[_id.date] ||= {});
    dateCounts.total = (dateCounts.total || 0) + count;
    if (_id.date === end) today[_id.status] = count;
    if (_id.status === "completed") dateCounts.completed = count;
    if (_id.status === "no_show") dateCounts.noShow = count;
    if (_id.status === "cancelled") dateCounts.cancelled = count;
  });
  const daily = fillDays(start, days, byDateMap);

  const doctorCounts = new Map();
  (facets.byDoctor || []).forEach(({ _id, count }) => {
    const id = String(_id.doctor);
    const doctor = doctorCounts.get(id) || {
      id,
      total: 0,
      completed: 0,
      noShow: 0,
    };
    doctor.total += count;
    if (_id.status === "completed") doctor.completed += count;
    if (_id.status === "no_show") doctor.noShow += count;
    doctorCounts.set(id, doctor);
  });
  const doctorIds = [...doctorCounts.keys()];
  const usersById = await User.find({ _id: { $in: doctorIds } })
    .select("name doctorProfile");
  const doctors = [...doctorCounts.values()]
    .map((item) => {
      const user = usersById.find((candidate) => String(candidate._id) === item.id);
      return {
        ...item,
        name: user?.name || "Unavailable doctor",
        specialization: user?.doctorProfile?.specialization || "",
      };
    })
    .sort((left, right) => right.total - left.total);

  const sourceCounts = Object.fromEntries(
    (facets.bySource || []).map((item) => [item._id, item.count]),
  );
  const sources = {
    online: sourceCounts.online || 0,
    front_desk: sourceCounts.front_desk || 0,
    waitlist: sourceCounts.waitlist || 0,
  };

  const users = {
    patients: await User.countDocuments({ role: "patient" }),
    doctors: await User.countDocuments({ role: "doctor", isActive: true }),
    receptionists: await User.countDocuments({
      role: "receptionist",
      isActive: true,
    }),
    activeStaff: await User.countDocuments({
      role: { $in: ["doctor", "receptionist"] },
      isActive: true,
    }),
  };

  res.json({
    success: true,
    data: {
      range: { start, end, days },
      summary,
      daily,
      doctors,
      sources,
      today,
      users,
    },
  });
});

module.exports = { getStats };
