// Defines legal appointment state transitions and who may make each change.
// The state machine only moves forward through check-in, consultation, and completion.
const STATUS_FLOW = {
  arrived: { from: "booked", roles: ["receptionist"] },
  in_consultation: { from: "arrived", roles: ["doctor"] },
  completed: { from: "in_consultation", roles: ["doctor"] },
  no_show: { from: "booked", roles: ["receptionist"] },
};

function checkStatusChange({
  current,
  to,
  role,
  apptDate,
  today,
  doctorOwns,
}) {
  const transition = STATUS_FLOW[to];
  if (!transition) {
    return "Unknown status";
  }
  if (!transition.roles.includes(role)) {
    return "Your role cannot set this status";
  }
  if (role === "doctor" && !doctorOwns) {
    return "This appointment belongs to another doctor";
  }
  if (current !== transition.from) {
    return `Cannot change from ${current} to ${to}`;
  }
  if (
    ["arrived", "in_consultation", "completed"].includes(to) &&
    apptDate !== today
  ) {
    return "This can only be done on the day of the appointment";
  }
  if (to === "no_show" && apptDate > today) {
    return "You cannot mark a future appointment as no-show";
  }
  return null;
}

module.exports = { STATUS_FLOW, checkStatusChange };
