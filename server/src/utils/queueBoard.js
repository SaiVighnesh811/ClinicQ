// Builds a public board from token and doctor details without patient information.
function buildBoard(rows) {
  const doctors = new Map();
  for (const row of rows) {
    if (!doctors.has(row.doctorId)) {
      doctors.set(row.doctorId, {
        doctorId: row.doctorId,
        name: row.doctorName,
        specialization: row.specialization,
        nowServing: null,
        waiting: [],
        upcoming: 0,
        completed: 0,
        noShow: 0,
      });
    }

    const doctor = doctors.get(row.doctorId);
    if (row.status === "in_consultation") {
      doctor.nowServing = row.tokenNumber;
    } else if (row.status === "arrived") {
      doctor.waiting.push({
        tokenNumber: row.tokenNumber,
        startTime: row.startTime,
      });
    } else if (row.status === "booked") {
      doctor.upcoming += 1;
    } else if (row.status === "completed") {
      doctor.completed += 1;
    } else if (row.status === "no_show") {
      doctor.noShow += 1;
    }
  }

  return [...doctors.values()]
    .map((doctor) => ({
      ...doctor,
      waiting: doctor.waiting
        .sort(
          (left, right) =>
            left.startTime.localeCompare(right.startTime) ||
            left.tokenNumber - right.tokenNumber,
        )
        .map((item) => item.tokenNumber),
    }))
    .sort((left, right) => left.name.localeCompare(right.name));
}

module.exports = { buildBoard };
