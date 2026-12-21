import { expect, test } from "vitest";
import { paise, rupees, records } from "../../src/lib/modules";
test("money stays in integer paise", () => {
  expect(paise("123456.78")).toBe(12345678);
  expect(rupees(12345678)).toBe("₹1,23,456.78");
  expect(paise("0.009")).toBeNaN();
  expect(
    records.transactions.safeParse({
      kind: "Expense",
      amount_paise: -1,
      category: "Food",
      day_key: "2026-01-10",
      note: "",
    }).success,
  ).toBe(false);
});
