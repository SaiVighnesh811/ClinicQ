// Checks request hardening without connecting to a database.
process.env.MONGO_URI = "mongodb://localhost/test";
process.env.JWT_SECRET = "test_secret_test_secret_123";
process.env.NODE_ENV = "test";
process.env.CLIENT_URL = "http://localhost:5173";

const request = require("supertest");
const app = require("../src/app");
const { parseAllowedOrigins } = require("../src/utils/cors");

describe("request hardening", () => {
  test("parses comma-separated allowed origins", () => {
    expect(
      parseAllowedOrigins(
        "https://a.vercel.app/, http://localhost:5173 ,",
      ),
    ).toEqual(["https://a.vercel.app", "http://localhost:5173"]);
    expect(parseAllowedOrigins("")).toEqual([]);
  });

  test("adds the Helmet content type protection header", async () => {
    const response = await request(app).get("/api/health");

    expect(response.headers["x-content-type-options"]).toBe("nosniff");
  });

  test("allows configured browser origins and omits headers for others", async () => {
    const allowed = await request(app)
      .get("/api/health")
      .set("Origin", "http://localhost:5173");
    const rejected = await request(app)
      .get("/api/health")
      .set("Origin", "http://evil.example");

    expect(allowed.headers["access-control-allow-origin"]).toBe(
      "http://localhost:5173",
    );
    expect(rejected.headers["access-control-allow-origin"]).toBeUndefined();
  });

  test("returns a JSON error for malformed JSON", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .set("Content-Type", "application/json")
      .send("{bad");

    expect(response.status).toBe(400);
    expect(response.body).toEqual({
      success: false,
      message: "Malformed JSON",
    });
  });

  test("rejects request bodies larger than 10KB", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({ data: "x".repeat(11 * 1024) });

    expect(response.status).toBe(413);
    expect(response.body).toEqual({
      success: false,
      message: "Request body too large",
    });
  });

  test("validates login input before reaching the database", async () => {
    const response = await request(app).post("/api/auth/login").send({});

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
  });

  test("returns JSON for an unknown API route", async () => {
    const response = await request(app).get("/api/nope");

    expect(response.status).toBe(404);
    expect(response.body.success).toBe(false);
  });
});
