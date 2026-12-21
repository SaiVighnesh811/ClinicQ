// Tests queue state rules, public board privacy, statistics helpers, and protected routes.
process.env.MONGO_URI = "mongodb://localhost/test";
process.env.JWT_SECRET = "test_secret_test_secret_123";
process.env.NODE_ENV = "test";

const mongoose = require("mongoose");
const request = require("supertest");
const app = require("../src/app");
const Appointment = require("../src/models/Appointment");
const { checkStatusChange } = require("../src/utils/queueRules");
const { buildBoard } = require("../src/utils/queueBoard");
const { fillDays, noShowRate } = require("../src/utils/statsHelpers");
const {
  statusSchema,
  statsQuerySchema,
} = require("../src/validators/queue.validators");

describe("queue status transitions", () => {
  const today = "2026-12-21";
  const check = (overrides) =>
    checkStatusChange({
      current: "booked",
      to: "arrived",
      role: "receptionist",
      apptDate: today,
      today,
      doctorOwns: true,
      ...overrides,
    });

  test("checks role, ownership, prior state, and clinic date", () => {
    expect(check()).toBeNull();
    expect(check({ apptDate: "2026-12-20" })).toBe(
      "This can only be done on the day of the appointment",
    );
    expect(check({ role: "doctor" })).toBe("Your role cannot set this status");
    expect(
      check({ to: "in_consultation", role: "receptionist" }),
    ).toBe("Your role cannot set this status");
    expect(
      check({
        to: "in_consultation",
        role: "doctor",
        current: "arrived",
      }),
    ).toBeNull();
    expect(
      check({
        to: "in_consultation",
        role: "doctor",
        current: "arrived",
        doctorOwns: false,
      }),
    ).toBe("This appointment belongs to another doctor");
    expect(
      check({
        to: "completed",
        role: "doctor",
        current: "in_consultation",
      }),
    ).toBeNull();
    expect(
      check({
        to: "completed",
        role: "doctor",
      }),
    ).toBe("Cannot change from booked to completed");
    expect(
      check({ to: "no_show", current: "arrived" }),
    ).toBe("Cannot change from arrived to no_show");
  });

  test("allows no-show today or earlier, but not for a future appointment", () => {
    expect(
      check({ to: "no_show", apptDate: "2026-12-20" }),
    ).toBeNull();
    expect(check({ to: "no_show" })).toBeNull();
    expect(
      check({ to: "no_show", apptDate: "2026-12-22" }),
    ).toBe("You cannot mark a future appointment as no-show");
  });

  test("rejects unknown and otherwise invalid transitions", () => {
    expect(check({ to: "unknown" })).toBe("Unknown status");
    expect(
      check({ to: "arrived", current: "completed" }),
    ).toBe("Cannot change from completed to arrived");
  });
});

describe("public queue board", () => {
  test("groups doctors, sorts queues and omits patient information", () => {
    const board = buildBoard([
      { doctorId: "b", doctorName: "Zoe", specialization: "Dental", tokenNumber: 8, status: "arrived", startTime: "10:00" },
      { doctorId: "a", doctorName: "Amy", specialization: "Family", tokenNumber: 3, status: "in_consultation", startTime: "09:15" },
      { doctorId: "b", doctorName: "Zoe", specialization: "Dental", tokenNumber: 6, status: "arrived", startTime: "09:00" },
      { doctorId: "a", doctorName: "Amy", specialization: "Family", tokenNumber: 4, status: "booked", startTime: "10:00" },
      { doctorId: "b", doctorName: "Zoe", specialization: "Dental", tokenNumber: 9, status: "completed", startTime: "10:15" },
      { doctorId: "b", doctorName: "Zoe", specialization: "Dental", tokenNumber: 10, status: "no_show", startTime: "10:30" },
    ]);

    expect(board.map((doctor) => doctor.name)).toEqual(["Amy", "Zoe"]);
    expect(board[0]).toMatchObject({
      nowServing: 3,
      waiting: [],
      upcoming: 1,
      completed: 0,
      noShow: 0,
    });
    expect(board[1]).toMatchObject({
      nowServing: null,
      waiting: [6, 8],
      upcoming: 0,
      completed: 1,
      noShow: 1,
    });
    expect(JSON.stringify(board)).not.toMatch(/patient|phone/i);
    expect(Object.keys(board[0])).toEqual([
      "doctorId",
      "name",
      "specialization",
      "nowServing",
      "waiting",
      "upcoming",
      "completed",
      "noShow",
    ]);
  });
});

describe("statistics helpers", () => {
  test("fills consecutive days with zero defaults and calculates no-show rate", () => {
    expect(
      fillDays("2026-12-19", 3, {
        "2026-12-19": { total: 2, completed: 1, noShow: 1, cancelled: 0 },
        "2026-12-21": { total: 4, completed: 3, noShow: 0, cancelled: 1 },
      }),
    ).toEqual([
      { date: "2026-12-19", total: 2, completed: 1, noShow: 1, cancelled: 0 },
      { date: "2026-12-20", total: 0, completed: 0, noShow: 0, cancelled: 0 },
      { date: "2026-12-21", total: 4, completed: 3, noShow: 0, cancelled: 1 },
    ]);
    expect(noShowRate(3, 1)).toBe(25);
    expect(noShowRate(0, 0)).toBe(0);
  });
});

describe("queue and statistics validation", () => {
  test("accepts only queue destination statuses", () => {
    expect(statusSchema.body.safeParse({ status: "arrived" }).success).toBe(true);
    expect(statusSchema.body.safeParse({ status: "booked" }).success).toBe(false);
    expect(statusSchema.body.safeParse({ status: "cancelled" }).success).toBe(false);
  });

  test("defaults and transforms supported statistics ranges", () => {
    expect(statsQuerySchema.query.safeParse({}).data.days).toBe(7);
    expect(statsQuerySchema.query.safeParse({ days: "14" }).data.days).toBe(14);
    expect(statsQuerySchema.query.safeParse({ days: "10" }).success).toBe(false);
  });
});

describe("appointment queue timestamps and indexes", () => {
  test("defines lifecycle timestamps and preserves existing booking guards", () => {
    const indexes = Appointment.schema.indexes();
    const consultationIndex = indexes.find(([keys]) =>
      keys.doctor === 1 &&
      keys.date === 1 &&
      Object.keys(keys).length === 2,
    );
    const slotIndex = indexes.find(([keys]) =>
      keys.doctor === 1 && keys.date === 1 && keys.startTime === 1,
    );
    const patientIndex = indexes.find(([keys]) =>
      keys.patient === 1 && keys.doctor === 1 && keys.date === 1,
    );

    expect(Appointment.schema.path("arrivedAt")).toBeDefined();
    expect(Appointment.schema.path("startedAt")).toBeDefined();
    expect(Appointment.schema.path("completedAt")).toBeDefined();
    expect(consultationIndex[1]).toMatchObject({
      unique: true,
      partialFilterExpression: { status: "in_consultation" },
    });
    expect(slotIndex[1].unique).toBe(true);
    expect(patientIndex[1].unique).toBe(true);
  });
});

describe("queue routes", () => {
  test("public board route is mounted without requiring a database request", async () => {
    const response = await request(app).get("/api/queue/boardx");
    expect(response.status).toBe(404);
    expect(response.status).not.toBe(401);
  });

  test.each([
    ["patch", "/api/appointments/507f1f77bcf86cd799439011/status"],
    ["get", "/api/appointments/doctor/today"],
    ["get", "/api/admin/stats"],
  ])("%s %s requires authentication", async (method, path) => {
    const response = await request(app)[method](path);
    expect(response.status).toBe(401);
    expect(response.body.success).toBe(false);
  });
});
