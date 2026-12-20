// Checks the public health route and confirms unmatched API paths return a 404.
process.env.MONGO_URI = "mongodb://localhost/test";
process.env.JWT_SECRET = "test_secret_test_secret_123";
process.env.NODE_ENV = "test";

const request = require("supertest");
const app = require("../src/app");

describe("API health", () => {
  test("returns the server health status", async () => {
    const response = await request(app).get("/api/health");

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.status).toBe("ok");
    expect(["connected", "disconnected"]).toContain(response.body.db);
  });

  test("returns a JSON 404 for an unknown route", async () => {
    const response = await request(app).get("/api/does-not-exist");

    expect(response.status).toBe(404);
    expect(response.body.success).toBe(false);
  });
});
