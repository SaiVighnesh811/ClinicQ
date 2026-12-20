// Tests booking rules, request schemas, model indexes, and protected routes without MongoDB.
process.env.MONGO_URI = "mongodb://localhost/test";
process.env.JWT_SECRET = "test_secret_test_secret_123";
process.env.NODE_ENV = "test";

const mongoose = require("mongoose");
const request = require("supertest");
const app = require("../src/app");
const Appointment = require("../src/models/Appointment");
const Waitlist = require("../src/models/Waitlist");
const {
  CANCEL_CUTOFF_MINUTES,
  NO_SHOW_LIMIT,
} = require("../src/config/rules");
const { isCancellableByPatient } = require("../src/utils/appointmentRules");
const {
  bookSchema,
  walkInSchema,
  joinWaitlistSchema,
  cancelSchema,
} = require("../src/validators/appointment.validators");

describe("patient cancellation cutoff", () => {
  const now = new Date("2026-12-21T04:30:00Z");

  test("compares appointment dates and times in the clinic timezone", () => {
    expect(isCancellableByPatient({ date: "2026-12-22", startTime: "00:00" }, now)).toBe(true);
    expect(isCancellableByPatient({ date: "2026-12-20", startTime: "23:59" }, now)).toBe(false);
    expect(isCancellableByPatient({ date: "2026-12-21", startTime: "11:00" }, now)).toBe(true);
    expect(isCancellableByPatient({ date: "2026-12-21", startTime: "10:30" }, now)).toBe(false);
    expect(isCancellableByPatient({ date: "2026-12-21", startTime: "09:00" }, now)).toBe(false);
  });
});

describe("appointment request schemas", () => {
  const doctorId = "507f1f77bcf86cd799439011";
  const validBook = {
    doctorId,
    date: "2026-12-22",
    startTime: "09:30",
  };

  test("validates booking date, time, and doctor identifier", () => {
    expect(bookSchema.body.safeParse(validBook).success).toBe(true);
    expect(bookSchema.body.safeParse({ ...validBook, startTime: "9:00" }).success).toBe(false);
    expect(bookSchema.body.safeParse({ ...validBook, date: "2026-02-31" }).success).toBe(false);
    expect(bookSchema.body.safeParse({ ...validBook, doctorId: "bad" }).success).toBe(false);
  });

  test("validates walk-in details and normalizes email", () => {
    const validWalkIn = {
      ...validBook,
      patientName: "Patient One",
      patientPhone: "+1 555-234-567",
    };
    expect(walkInSchema.body.safeParse(validWalkIn).success).toBe(true);
    expect(walkInSchema.body.safeParse({ ...validWalkIn, patientPhone: "123" }).success).toBe(false);
    expect(walkInSchema.body.safeParse({ ...validWalkIn, patientName: "A" }).success).toBe(false);
    const emailResult = walkInSchema.body.safeParse({
      ...validWalkIn,
      patientEmail: "PATIENT@EXAMPLE.COM",
    });
    expect(emailResult.success).toBe(true);
    expect(emailResult.data.patientEmail).toBe("patient@example.com");
  });

  test("validates waitlist and optional cancellation reason", () => {
    expect(joinWaitlistSchema.body.safeParse({ doctorId, date: "2026-12-22" }).success).toBe(true);
    expect(joinWaitlistSchema.body.safeParse({ doctorId: "invalid", date: "2026-12-22" }).success).toBe(false);
    expect(cancelSchema.body.safeParse({}).success).toBe(true);
    expect(cancelSchema.body.safeParse({ reason: "x".repeat(201) }).success).toBe(false);
  });
});

describe("appointment models and indexes", () => {
  const ids = {
    doctor: new mongoose.Types.ObjectId(),
    patient: new mongoose.Types.ObjectId(),
    bookedBy: new mongoose.Types.ObjectId(),
  };
  const appointmentFields = {
    ...ids,
    date: "2026-12-22",
    startTime: "09:00",
    endTime: "09:15",
    patientName: "Patient One",
    patientPhone: "+15551234567",
    tokenNumber: 1,
    source: "online",
    status: "booked",
  };

  test("serializes appointments with a public string id", () => {
    const appointment = new Appointment(appointmentFields);
    const serialized = appointment.toJSON();

    expect(typeof serialized.id).toBe("string");
    expect(serialized).not.toHaveProperty("_id");
    expect(serialized).not.toHaveProperty("__v");
  });

  test("releases the slot when an appointment is cancelled", () => {
    const appointment = new Appointment({
      ...appointmentFields,
      status: "cancelled",
    });
    appointment.validateSync();

    expect(appointment.slotHeld).toBe(false);
  });

  test("has unique slot and per-patient daily booking indexes", () => {
    const indexes = Appointment.schema.indexes();
    const slotIndex = indexes.find(([keys]) =>
      keys.doctor === 1 && keys.date === 1 && keys.startTime === 1,
    );
    const patientIndex = indexes.find(([keys]) =>
      keys.patient === 1 && keys.doctor === 1 && keys.date === 1,
    );

    expect(slotIndex[1].unique).toBe(true);
    expect(slotIndex[1].partialFilterExpression.slotHeld).toBe(true);
    expect(patientIndex[1].unique).toBe(true);
  });

  test("serializes waitlist entries and has a unique waiting-entry index", () => {
    const entry = new Waitlist({
      doctor: ids.doctor,
      patient: ids.patient,
      date: "2026-12-22",
    });
    const serialized = entry.toJSON();
    const uniqueWaitingIndex = Waitlist.schema.indexes().find(([keys, options]) =>
      keys.doctor === 1 &&
      keys.date === 1 &&
      keys.patient === 1 &&
      options.unique &&
      options.partialFilterExpression.status === "waiting",
    );

    expect(typeof serialized.id).toBe("string");
    expect(serialized).not.toHaveProperty("_id");
    expect(serialized).not.toHaveProperty("__v");
    expect(uniqueWaitingIndex).toBeDefined();
  });

  test("keeps the cancellation and missed-appointment rules centralized", () => {
    expect(NO_SHOW_LIMIT).toBe(3);
    expect(CANCEL_CUTOFF_MINUTES).toBe(60);
  });
});

describe("booking routes", () => {
  test.each([
    ["post", "/api/appointments"],
    ["get", "/api/appointments/mine"],
    ["post", "/api/appointments/walk-in"],
    ["get", "/api/appointments/day?doctorId=507f1f77bcf86cd799439011&date=2026-12-21"],
    ["patch", "/api/appointments/507f1f77bcf86cd799439011/cancel"],
    ["post", "/api/waitlist"],
    ["get", "/api/waitlist/mine"],
  ])("%s %s requires authentication", async (method, path) => {
    const response = await request(app)[method](path);

    expect(response.status).toBe(401);
    expect(response.body.success).toBe(false);
  });
});
