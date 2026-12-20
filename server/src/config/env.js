// Loads and checks environment settings so the rest of the server uses valid configuration.
require("dotenv").config();

const { z } = require("zod");

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(5000),
  NODE_ENV: z.string().default("development"),
  MONGO_URI: z.string().min(1, "MONGO_URI is required"),
  JWT_SECRET: z.string().min(16, "JWT_SECRET must be at least 16 characters"),
  JWT_EXPIRES_IN: z.string().default("1d"),
  CLIENT_URL: z.string().default("http://localhost:5173"),
  ADMIN_EMAIL: z.string().optional(),
  ADMIN_PASSWORD: z.string().optional(),
});

const result = envSchema.safeParse(process.env);

if (!result.success) {
  console.error("Invalid environment configuration:");
  result.error.issues.forEach((issue) => {
    const field = issue.path.join(".") || "environment";
    console.error(`- ${field}: ${issue.message}`);
  });
  process.exit(1);
}

module.exports = result.data;
