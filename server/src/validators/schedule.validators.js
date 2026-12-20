// Validates clinic-local schedules and dates without relying on server timezone.
const { z } = require("zod");
const { isValidDateString } = require("../utils/dateTime");

const timeSchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use HH:mm (24-hour)");

const dateSchema = z
  .string()
  .refine(isValidDateString, "Use a valid date in YYYY-MM-DD format");

const objectIdParam = {
  params: z.object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid id"),
  }),
};

const saveScheduleSchema = {
  body: z
    .object({
      slotMinutes: z.number().int().refine(
        (value) => [10, 15, 20, 30, 45, 60].includes(value),
        "Choose a supported slot length",
      ),
      maxAdvanceDays: z.number().int().min(1).max(60),
      weekly: z
        .array(
          z.object({
            dayOfWeek: z.number().int().min(0).max(6),
            enabled: z.boolean(),
            start: timeSchema.nullable().optional(),
            end: timeSchema.nullable().optional(),
            breakStart: timeSchema.nullable().optional(),
            breakEnd: timeSchema.nullable().optional(),
          }),
        )
        .length(7),
    })
    .superRefine((schedule, context) => {
      const seenDays = new Set();
      schedule.weekly.forEach((rule, index) => {
        if (seenDays.has(rule.dayOfWeek)) {
          context.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["weekly", index, "dayOfWeek"],
            message: "Each weekday must appear exactly once",
          });
        }
        seenDays.add(rule.dayOfWeek);
      });

      if (seenDays.size === 7) {
        for (let day = 0; day <= 6; day += 1) {
          if (!seenDays.has(day)) {
            context.addIssue({
              code: z.ZodIssueCode.custom,
              path: ["weekly"],
              message: "Include every weekday from Sunday through Saturday",
            });
            break;
          }
        }
      }

      schedule.weekly.forEach((rule, index) => {
        if (!rule.enabled) {
          return;
        }
        const label = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][rule.dayOfWeek];
        const addDayIssue = (field, message) => {
          context.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["weekly", index, field],
            message: `${label}: ${message}`,
          });
        };

        if (!rule.start) {
          addDayIssue("start", "start time is required");
        }
        if (!rule.end) {
          addDayIssue("end", "end time is required");
        }
        if (!rule.start || !rule.end) {
          return;
        }

        const start = toMinutes(rule.start);
        const end = toMinutes(rule.end);
        if (start >= end) {
          addDayIssue("end", "end time must be after start time");
        }
        if (end - start < schedule.slotMinutes) {
          addDayIssue("end", "working hours must fit at least one full slot");
        }

        const hasBreakStart = Boolean(rule.breakStart);
        const hasBreakEnd = Boolean(rule.breakEnd);
        if (hasBreakStart !== hasBreakEnd) {
          addDayIssue("breakStart", "both break times must be provided together");
          addDayIssue("breakEnd", "both break times must be provided together");
        } else if (hasBreakStart && hasBreakEnd) {
          const breakStart = toMinutes(rule.breakStart);
          const breakEnd = toMinutes(rule.breakEnd);
          if (
            breakStart < start ||
            breakEnd > end ||
            breakStart >= breakEnd
          ) {
            addDayIssue("breakStart", "break must be within working hours and end after it starts");
          }
        }
      });
    }),
};

function toMinutes(time) {
  const [hour, minute] = time.split(":").map(Number);
  return hour * 60 + minute;
}

const addLeaveSchema = {
  body: z.object({
    date: dateSchema,
    reason: z.string().trim().max(100).optional(),
  }),
};

const slotsQuerySchema = {
  query: z.object({ date: dateSchema }),
};

module.exports = {
  timeSchema,
  dateSchema,
  objectIdParam,
  saveScheduleSchema,
  addLeaveSchema,
  slotsQuerySchema,
};
