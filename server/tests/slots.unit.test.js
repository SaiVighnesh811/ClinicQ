// Tests timezone-safe calendar helpers, slot generation, and schedule validation.
process.env.MONGO_URI = "mongodb://localhost/test";
process.env.JWT_SECRET = "test_secret_test_secret_123";
process.env.NODE_ENV = "test";

const request = require("supertest");
const app = require("../src/app");
const { generateSlots, numberSlots, onlyAfter } = require("../src/utils/slots");
const {
  todayString,
  nowMinutes,
  isValidDateString,
  dayOfWeek,
  addDays,
  toMinutes,
  toHHmm,
} = require("../src/utils/dateTime");
const {
  saveScheduleSchema,
  addLeaveSchema,
} = require("../src/validators/schedule.validators");

describe("slot generation", () => {
  test("creates full slots within the working window", () => {
    const slots = generateSlots({
      start: "09:00",
      end: "12:00",
      breakStart: null,
      breakEnd: null,
      slotMinutes: 30,
    });

    expect(slots).toHaveLength(6);
    expect(slots[0]).toEqual({ startTime: "09:00", endTime: "09:30" });
    expect(slots.at(-1)).toEqual({ startTime: "11:30", endTime: "12:00" });
  });

  test("skips a break without generating slots during it", () => {
    const slots = generateSlots({
      start: "09:00",
      end: "17:00",
      breakStart: "13:00",
      breakEnd: "14:00",
      slotMinutes: 15,
    });
    const starts = slots.map((slot) => slot.startTime);

    expect(slots).toHaveLength(28);
    expect(starts.some((time) => time >= "13:00" && time < "14:00")).toBe(false);
    expect(starts).toContain("12:45");
    expect(starts).toContain("14:00");
  });

  test("numbers slots by their position in the full working day", () => {
    const slots = generateSlots({
      start: "09:00",
      end: "17:00",
      breakStart: "13:00",
      breakEnd: "14:00",
      slotMinutes: 15,
    });
    const numbered = numberSlots(slots);
    const remaining = onlyAfter(numbered, 12 * 60);

    expect(numbered).toHaveLength(28);
    expect(numbered[0]).toMatchObject({ startTime: "09:00", slotNumber: 1 });
    expect(numbered.find((slot) => slot.startTime === "12:15").slotNumber).toBe(14);
    expect(numbered.find((slot) => slot.startTime === "14:00").slotNumber).toBe(17);
    expect(numbered.at(-1).slotNumber).toBe(28);
    expect(remaining[0]).toMatchObject({ startTime: "12:15", slotNumber: 14 });
    expect(remaining).toHaveLength(15);
    expect(onlyAfter(slots, 24 * 60)).toEqual([]);
  });

  test("drops a partial final slot", () => {
    const slots = generateSlots({
      start: "09:00",
      end: "09:50",
      breakStart: null,
      breakEnd: null,
      slotMinutes: 20,
    });

    expect(slots).toHaveLength(2);
  });

  test("removes slots that have already started", () => {
    const slots = generateSlots({
      start: "09:00",
      end: "11:00",
      breakStart: null,
      breakEnd: null,
      slotMinutes: 30,
      afterMinutes: 9 * 60 + 30,
    });

    expect(slots[0].startTime).toBe("10:00");
  });

  test("drops any slot that overlaps a non-aligned break", () => {
    const slots = generateSlots({
      start: "09:00",
      end: "12:00",
      breakStart: "10:00",
      breakEnd: "10:30",
      slotMinutes: 45,
    });

    expect(slots.map((slot) => slot.startTime)).toEqual([
      "09:00",
      "10:30",
      "11:15",
    ]);
  });
});

describe("clinic date and time helpers", () => {
  test("calculates weekdays, validates dates, and adds calendar days", () => {
    expect(dayOfWeek("2026-12-21")).toBe(1);
    expect(dayOfWeek("2026-12-20")).toBe(0);
    expect(isValidDateString("2026-02-31")).toBe(false);
    expect(isValidDateString("2026-12-21")).toBe(true);
    expect(addDays("2026-12-30", 3)).toBe("2027-01-02");
  });

  test("converts times and formats the instant in the clinic timezone", () => {
    const instant = new Date("2026-12-20T20:00:00Z");
    expect(toHHmm(toMinutes("09:30"))).toBe("09:30");
    expect(todayString(instant)).toBe("2026-12-21");
    expect(nowMinutes(instant)).toBe(90);
  });
});

const validWeek = Array.from({ length: 7 }, (_, dayOfWeek) => {
  const enabled = dayOfWeek >= 1 && dayOfWeek <= 5;
  return {
    dayOfWeek,
    enabled,
    start: enabled ? "09:00" : null,
    end: enabled ? "17:00" : null,
    breakStart: enabled ? "13:00" : null,
    breakEnd: enabled ? "14:00" : null,
  };
});

function validSchedule(overrides = {}) {
  return {
    slotMinutes: 15,
    maxAdvanceDays: 14,
    weekly: validWeek,
    ...overrides,
  };
}

describe("schedule validation", () => {
  test("accepts a standard work week and disabled days with null hours", () => {
    expect(saveScheduleSchema.body.safeParse(validSchedule()).success).toBe(true);
  });

  test.each([
    ["end before start", (week) => { week[1].end = "08:00"; }],
    ["break outside work hours", (week) => { week[1].breakStart = "08:00"; }],
    ["incomplete break", (week) => { week[1].breakEnd = null; }],
    ["window shorter than slot", (week) => { week[1].end = "09:30"; }],
    ["duplicate weekdays", (week) => { week[6].dayOfWeek = 5; }],
  ])("rejects %s", (label, updateWeek) => {
    const weekly = validWeek.map((day) => ({ ...day }));
    updateWeek(weekly);

    expect(saveScheduleSchema.body.safeParse(validSchedule({ weekly })).success).toBe(false);
  });

  test("rejects fewer than seven days and unsupported slot lengths", () => {
    expect(
      saveScheduleSchema.body.safeParse(
        validSchedule({ weekly: validWeek.slice(0, 6) }),
      ).success,
    ).toBe(false);
    expect(
      saveScheduleSchema.body.safeParse(
        validSchedule({ slotMinutes: 25 }),
      ).success,
    ).toBe(false);
  });

  test("rejects a slot length longer than the work window", () => {
    const weekly = validWeek.map((day) => ({ ...day }));
    weekly[1].start = "09:00";
    weekly[1].end = "09:30";

    expect(
      saveScheduleSchema.body.safeParse(
        validSchedule({ slotMinutes: 60, weekly }),
      ).success,
    ).toBe(false);
  });

  test("allows a disabled day with null hours", () => {
    const weekly = validWeek.map((day) => ({ ...day }));
    weekly[0] = {
      dayOfWeek: 0,
      enabled: false,
      start: null,
      end: null,
      breakStart: null,
      breakEnd: null,
    };

    expect(saveScheduleSchema.body.safeParse(validSchedule({ weekly })).success).toBe(true);
  });
});

describe("leave date validation", () => {
  test.each(["12/21/2026", "2026-02-31"])("rejects invalid date %s", (date) => {
    expect(addLeaveSchema.body.safeParse({ date }).success).toBe(false);
  });
});

describe("schedule and doctor routes", () => {
  test.each([
    ["get", "/api/schedules/me"],
    ["put", "/api/schedules/me"],
    ["get", "/api/doctors"],
    ["get", "/api/doctors/507f1f77bcf86cd799439011/slots?date=2026-12-21"],
  ])("%s %s requires authentication", async (method, path) => {
    const response = await request(app)[method](path);

    expect(response.status).toBe(401);
    expect(response.body.success).toBe(false);
  });
});
