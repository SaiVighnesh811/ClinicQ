// Validates queue status transitions and allowed admin statistics ranges.
const { z } = require("zod");
const { objectIdParam } = require("./schedule.validators");

const statusSchema = {
  body: z.object({
    status: z.enum(["arrived", "in_consultation", "completed", "no_show"]),
  }),
};

const statsQuerySchema = {
  query: z.object({
    days: z.enum(["7", "14", "30"]).default("7").transform(Number),
  }),
};

module.exports = { objectIdParam, statusSchema, statsQuerySchema };
