// Tests doctor day-view slot merging without connecting to MongoDB.
process.env.MONGO_URI = "mongodb://localhost/test";
process.env.JWT_SECRET = "test_secret_test_secret_123";
process.env.NODE_ENV = "test";

const request = require("supertest");
const app = require("../src/app");
const {
  mergeSlotsWithAppointments,
  summarizeDay,
} = require("../src/utils/daySchedule");

const slots = ["09:00", "09:15", "09:30", "09:45"].map(
  (startTime, index) => ({
    startTime,
    endTime: ["09:15", "09:30", "09:45", "10:00"][index],
    slotNumber: index + 1,
    available: index % 2 === 0,
  }),
);
const appointments = [
  {
    id: "appointment-15",
    startTime: "09:15",
    tokenNumber: 2,
    patientName: "Patient Two",
    reason: "Follow-up",
    status: "arrived",
    source: "online",
  },
  {
    id: "appointment-45",
    startTime: "09:45",
    tokenNumber: 4,
    patientName: "Patient Four",
    reason: "Consultation",
    status: "booked",
    source: "front_desk",
  },
];

describe("doctor day schedule merging", () => {
  test("merges booked and free slots while preserving slot numbers", () => {
    const merged = mergeSlotsWithAppointments(slots, appointments, {
      date: "2026-12-21",
      today: "2026-12-20",
      nowMin: 0,
    });

    expect(merged.map((slot) => slot.state)).toEqual([
      "free",
      "booked",
      "free",
      "booked",
    ]);
    expect(merged.map((slot) => slot.slotNumber)).toEqual([1, 2, 3, 4]);
    expect(merged[1].appointment).toEqual(appointments[0]);
    expect(merged[3].appointment).toEqual(appointments[1]);
  });

  test("marks elapsed slots based on the clinic date and time", () => {
    const options = { date: "2026-12-21", today: "2026-12-21", nowMin: 9 * 60 + 20 };
    expect(
      mergeSlotsWithAppointments(slots, [], options).map((slot) => slot.passed),
    ).toEqual([true, false, false, false]);
    expect(
      mergeSlotsWithAppointments(slots, [], {
        ...options,
        date: "2026-12-20",
      }).every((slot) => slot.passed),
    ).toBe(true);
    expect(
      mergeSlotsWithAppointments(slots, [], {
        ...options,
        date: "2026-12-22",
      }).some((slot) => slot.passed),
    ).toBe(false);
  });

  test("summarizes total, booked, free, and upcoming free slots", () => {
    const merged = mergeSlotsWithAppointments(slots, appointments, {
      date: "2026-12-21",
      today: "2026-12-21",
      nowMin: 9 * 60 + 20,
    });

    expect(summarizeDay(merged)).toEqual({
      total: 4,
      booked: 2,
      free: 2,
      freeUpcoming: 1,
    });
  });

  test("uses the first appointment for a duplicate start time", () => {
    const duplicate = { ...appointments[0], id: "second", patientName: "Second" };
    const merged = mergeSlotsWithAppointments(
      slots,
      [...appointments, duplicate],
      { date: "2026-12-21", today: "2026-12-20", nowMin: 0 },
    );

    expect(merged).toHaveLength(slots.length);
    expect(merged[1].appointment).toEqual(appointments[0]);
  });
});

test("doctor day schedule requires authentication", async () => {
  const response = await request(app)
    .get("/api/schedules/me/day?date=2026-12-21");

  expect(response.status).toBe(401);
  expect(response.body.success).toBe(false);
});
