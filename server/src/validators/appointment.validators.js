// Validates appointment and waitlist input before it reaches booking services.
const { z } = require("zod");
const {
  dateSchema,
  timeSchema,
  objectIdParam,
} = require("./schedule.validators");

const objectId = z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid id");
const reasonSchema = z.string().trim().max(200).optional();

const bookSchema = {
  body: z.object({
    doctorId: objectId,
    date: dateSchema,
    startTime: timeSchema,
    reason: reasonSchema,
  }),
};

const walkInSchema = {
  body: z.object({
    doctorId: objectId,
    date: dateSchema,
    startTime: timeSchema,
    patientName: z.string().trim().min(2).max(60),
    patientPhone: z
      .string()
      .trim()
      .regex(/^\+?[0-9\s-]{7,15}$/, "Enter a valid phone number"),
    patientEmail: z.string().trim().toLowerCase().email().optional(),
    reason: reasonSchema,
  }),
};

const cancelSchema = {
  body: z.object({ reason: reasonSchema }),
};

const dayQuerySchema = {
  query: z.object({
    doctorId: objectId,
    date: dateSchema,
  }),
};

const joinWaitlistSchema = {
  body: z.object({
    doctorId: objectId,
    date: dateSchema,
  }),
};

module.exports = {
  objectIdParam,
  bookSchema,
  walkInSchema,
  cancelSchema,
  dayQuerySchema,
  joinWaitlistSchema,
};
