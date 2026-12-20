// Tests auth validation, role checks, and token encoding without a database connection.
process.env.MONGO_URI = "mongodb://localhost/test";
process.env.JWT_SECRET = "test_secret_test_secret_123";
process.env.NODE_ENV = "test";

const ApiError = require("../src/utils/ApiError");
const authorize = require("../src/middleware/authorize");
const {
  registerSchema,
  changePasswordSchema,
} = require("../src/validators/auth.validators");
const { signToken, verifyToken } = require("../src/utils/token");

describe("authorize middleware", () => {
  test("allows a matching role", () => {
    const next = jest.fn();

    authorize("admin")({ user: { role: "admin" } }, {}, next);

    expect(next).toHaveBeenCalledWith();
  });

  test("returns a forbidden error for a non-matching role", () => {
    const next = jest.fn();

    authorize("admin")({ user: { role: "patient" } }, {}, next);

    expect(next.mock.calls[0][0]).toBeInstanceOf(ApiError);
    expect(next.mock.calls[0][0].statusCode).toBe(403);
  });

  test("returns an unauthorized error when there is no user", () => {
    const next = jest.fn();

    authorize("admin")({}, {}, next);

    expect(next.mock.calls[0][0]).toBeInstanceOf(ApiError);
    expect(next.mock.calls[0][0].statusCode).toBe(401);
  });
});

describe("authentication validation", () => {
  const validRegistration = {
    name: "Test Patient",
    email: "PATIENT@example.com",
    password: "welcome123",
  };

  test("strips a client-supplied role from registration data", () => {
    const result = registerSchema.body.safeParse({
      ...validRegistration,
      role: "admin",
    });

    expect(result.success).toBe(true);
    expect(result.data).not.toHaveProperty("role");
  });

  test.each(["short1", "onlyletters"])(
    "rejects a password that fails the complexity rules: %s",
    (password) => {
      const result = registerSchema.body.safeParse({
        ...validRegistration,
        password,
      });

      expect(result.success).toBe(false);
    },
  );

  test("accepts a valid registration and normalizes its email", () => {
    const result = registerSchema.body.safeParse(validRegistration);

    expect(result.success).toBe(true);
    expect(result.data.email).toBe("patient@example.com");
  });

  test("rejects a password change when the new password is unchanged", () => {
    const result = changePasswordSchema.body.safeParse({
      currentPassword: "welcome123",
      newPassword: "welcome123",
    });

    expect(result.success).toBe(false);
  });
});

test("token signs and verifies a user's subject and role", () => {
  const user = { _id: "user-123", role: "doctor" };

  const payload = verifyToken(signToken(user));

  expect(payload.sub).toBe(user._id);
  expect(payload.role).toBe(user.role);
});
