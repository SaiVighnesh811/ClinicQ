// Checks staff and report validation without opening a MongoDB connection.
process.env.MONGO_URI = "mongodb://localhost/test";
process.env.JWT_SECRET = "test_secret_test_secret_123";
process.env.NODE_ENV = "test";

const request = require("supertest");
const mongoose = require("mongoose");
const app = require("../src/app");
const { passwordSchema } = require("../src/validators/auth.validators");
const { generateTempPassword } = require("../src/utils/password");
const StaffFlag = require("../src/models/StaffFlag");
const {
  createStaffSchema,
  createFlagSchema,
  resolveFlagSchema,
} = require("../src/validators/staff.validators");

describe("temporary staff passwords", () => {
  test("are ten characters, satisfy password rules, and differ across calls", () => {
    const first = generateTempPassword();
    const second = generateTempPassword();

    expect(first).toHaveLength(10);
    expect(passwordSchema.safeParse(first).success).toBe(true);
    expect(second).toHaveLength(10);
    expect(passwordSchema.safeParse(second).success).toBe(true);
    expect(second).not.toBe(first);
  });
});

describe("staff report serialization", () => {
  test("exposes a string id without Mongo's internal id fields", () => {
    const flag = new StaffFlag({
      raisedBy: new mongoose.Types.ObjectId(),
      targetUser: new mongoose.Types.ObjectId(),
      reason: "A valid report reason",
    });

    const serialized = flag.toJSON();

    expect(typeof serialized.id).toBe("string");
    expect(serialized).not.toHaveProperty("_id");
    expect(serialized).not.toHaveProperty("__v");
  });
});

describe("staff schemas", () => {
  const doctor = {
    name: "Doctor One",
    email: "DOCTOR@example.com",
    role: "doctor",
    specialization: "Cardiology",
  };
  const receptionist = {
    name: "Reception One",
    email: "RECEPTION@example.com",
    role: "receptionist",
  };

  test.each(["admin", "patient"])("rejects role %s", (role) => {
    expect(
      createStaffSchema.body.safeParse({ ...doctor, role }).success,
    ).toBe(false);
  });

  test("requires specialization for doctors", () => {
    const { specialization, ...doctorWithoutSpecialization } = doctor;
    expect(
      createStaffSchema.body.safeParse(doctorWithoutSpecialization).success,
    ).toBe(false);
  });

  test("accepts doctor and receptionist data and normalizes email", () => {
    const doctorResult = createStaffSchema.body.safeParse(doctor);
    const receptionistResult = createStaffSchema.body.safeParse(receptionist);

    expect(doctorResult.success).toBe(true);
    expect(doctorResult.data.email).toBe("doctor@example.com");
    expect(receptionistResult.success).toBe(true);
  });
});

describe("staff report schemas", () => {
  test("rejects short reasons and malformed target ids", () => {
    expect(
      createFlagSchema.body.safeParse({
        targetUserId: "0123456789abcdef01234567",
        reason: "Too short",
      }).success,
    ).toBe(false);
    expect(
      createFlagSchema.body.safeParse({
        targetUserId: "not-an-object-id",
        reason: "This reason is long enough",
      }).success,
    ).toBe(false);
  });

  test("rejects unknown actions and accepts dismiss", () => {
    expect(
      resolveFlagSchema.body.safeParse({ action: "delete" }).success,
    ).toBe(false);
    expect(
      resolveFlagSchema.body.safeParse({ action: "dismiss" }).success,
    ).toBe(true);
  });
});

describe("staff and report routes", () => {
  test.each([
    ["get", "/api/staff"],
    ["post", "/api/staff"],
    ["get", "/api/flags"],
    ["post", "/api/flags"],
  ])("%s %s rejects unauthenticated requests before database access", async (method, path) => {
    const response = await request(app)[method](path);

    expect(response.status).toBe(401);
    expect(response.body.success).toBe(false);
  });
});
