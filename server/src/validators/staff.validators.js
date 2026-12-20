// Validates administrator staff actions and doctor-submitted staff reports.
const { z } = require("zod");

const objectId = z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid id");
const objectIdParam = {
  params: z.object({ id: objectId }),
};

const createStaffSchema = {
  body: z
    .object({
      name: z.string().trim().min(2).max(60),
      email: z.string().trim().toLowerCase().email(),
      role: z.enum(["doctor", "receptionist"]),
      specialization: z.string().trim().max(80).optional(),
      phone: z.string().trim().max(20).optional(),
    })
    .refine(
      (data) => data.role !== "doctor" || Boolean(data.specialization),
      {
        message: "Specialization is required for doctors",
        path: ["specialization"],
      },
    ),
};

const listStaffSchema = {
  query: z.object({
    role: z.enum(["doctor", "receptionist"]).optional(),
    status: z.enum(["active", "inactive"]).optional(),
  }),
};

const createFlagSchema = {
  body: z.object({
    targetUserId: objectId,
    reason: z.string().trim().min(10).max(500),
  }),
};

const listFlagsSchema = {
  query: z.object({
    status: z
      .enum(["pending", "resolved", "dismissed", "all"])
      .default("pending"),
  }),
};

const resolveFlagSchema = {
  body: z.object({
    action: z.enum(["deactivate", "dismiss"]),
    note: z.string().trim().max(300).optional(),
  }),
};

module.exports = {
  objectIdParam,
  createStaffSchema,
  listStaffSchema,
  createFlagSchema,
  listFlagsSchema,
  resolveFlagSchema,
};
