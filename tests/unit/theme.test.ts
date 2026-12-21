import { test, expect } from "vitest";
import { guard, contrastRatio, ink, palette } from "../../src/lib/contrast";
import { migrateTheme, presets, variables, schema } from "../../src/lib/theme";
import { dayKey } from "../../src/lib/time";
test("WCAG extremes and strict floors", () => {
  expect(contrastRatio("#ffffff", "#000000")).toBe(21);
  expect(
    guard("#000000", 0.1, "#ffffff", "#ffffff", "strict").opacity,
  ).toBeGreaterThan(0.1);
  expect(new Set(presets.map(p=>p.name)).size).toBe(44); for (const p of presets) {
    const g = variables(p).effective;
    expect(g.opacity).toBeGreaterThanOrEqual(p.glass.opacity);
    expect(g.ratio).toBeGreaterThanOrEqual(4.5);
    for (const c of Object.values(palette(p.colors.accent)))
      expect(contrastRatio(c, ink(c))).toBeGreaterThanOrEqual(4.5);
  }
  expect(schema.safeParse({ version: 2 }).success).toBe(false);
});
test("local midnight", () =>
  expect(dayKey(new Date("2026-01-01T18:30:00Z"))).toBe("2026-01-02"));

test("migration preserves defaults and rejects invalid imports", () => {
  expect(migrateTheme({ version: 0, name: "Old" }).name).toBe("Old");
  expect(migrateTheme("bad JSON")).toEqual(presets[0]);
  for (const custom of [
    '@import "file"',
    "--bg:url(https://example.com)",
    "--x:1}</style>",
  ])
    expect(schema.safeParse({ ...presets[0], custom }).success).toBe(false);
});
