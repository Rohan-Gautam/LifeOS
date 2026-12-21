import { test, expect } from "vitest";
import { parseTask, streak, suggest, type Data } from "../../src/lib/core";
test("tomorrow crosses a year boundary", () =>
  expect(parseTask("Write tomorrow !1 10m", "2026-12-31")).toEqual({
    title: "Write",
    due: "2027-01-01",
    priority: 1,
    estimate_min: 10,
  }));
test("freeze bridges a gap without earning progress", () =>
  expect(
    streak(
      ["full", "freeze", "minimum"].map((level, i) => ({
        habit_id: "a",
        level,
        day_key: "2026-02-0" + (i + 1),
      })),
      "2026-02-04",
    ).current,
  ).toBe(2));
test("overdue priority wins", () => {
  expect(
    suggest(
      {
        tasks: [{ id: "a", top: "2026-02-01", due: "2026-02-01" }],
      } as unknown as Data,
      "2026-02-02",
    ).task,
  ).toBe("a");
});
