// Defines reusable Zod schemas for public registration and password operations.
const { z } = require("zod");

const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(72, "Password must be no more than 72 characters")
  .regex(/[A-Za-z]/, "Password must contain at least one letter")
  .regex(/[0-9]/, "Password must contain at least one number");

// role is deliberately omitted; Zod strips unknown keys so clients cannot choose roles.
const registerSchema = {
  body: z.object({
    name: z.string().trim().min(2).max(60),
    email: z.string().trim().toLowerCase().email(),
    password: passwordSchema,
    phone: z.string().trim().max(20).optional(),
  }),
};

const loginSchema = {
  body: z.object({
    email: z.string().trim().toLowerCase().email(),
    password: z.string().min(1),
  }),
};

const changePasswordSchema = {
  body: z
    .object({
      currentPassword: z.string().min(1),
      newPassword: passwordSchema,
    })
    .refine((data) => data.currentPassword !== data.newPassword, {
      message: "New password must be different",
      path: ["newPassword"],
    }),
};

module.exports = {
  passwordSchema,
  registerSchema,
  loginSchema,
  changePasswordSchema,
};
