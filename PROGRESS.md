# LifeOS
A foundation gates passed including production login/logout smoke on isolated SQLite. Neon migrated and seeded with optional DNS fallback. Next B core experience. Test coverage for auth edge cases still pending.
B core views implemented. Typecheck, lint, five unit tests, production build, Playwright task and habit flow at four widths, and live Neon login/logout passed. Pending refinements include offline capture, bulk task actions and close-day carryover. Next C theme customizer.
C theme editor and library implemented. Typecheck, lint, six unit tests, build and Playwright with persisted accent and opacity passed. Limited CSS declarations, one reward, auto mode follows OS. Next D modules.
D account preferences and signed backup restore passed production smoke. Phase 2 M1 next. Replace test adapter and reproduce missing auto-save.

## Phase 2 — M1 verified checkpoint

- Reproduced the lost preset without manual Save. Implemented 600 ms autosave, retry, server-side head styles, browser cache and a non-image cookie. The original regression test is red on d38b0f3 and green at this checkpoint.
- Replaced SQLite with PGlite running the PostgreSQL migrations. Production still uses pooled Neon. Both migrations and seed run twice per test server. Login and logout also verified separately on Neon.
- Ten planner routes now have a persistent shell, skeletons, prefetch, transitions and optimistic edits. Parallel server reads and a shared client reduce extra round trips. Memory and Agent routes are deferred until their M8 implementation. No latency or Lighthouse claims yet.
- Gates passed on dd48596. Production build, typecheck, lint, 7 Vitest cases, and 2 Playwright flows (all-module smoke including backup/restore, theme across refresh, re-login and a second context). No deployment performed.
- Next M2. Audit found seven native selects in ThemeStudio, Dashboard, Records and Account. Start with accessible Base UI or Radix controls, including dynamic field types in Records, then migrate date/time, colour, range and remaining controls. Add /settings/kit, a build guard and keyboard tests. Keep the theme regression test meaningful when changing controls. Repeat all gates.
- Remaining sequence M3 materials and trace, M4 44 themes, M5 art and object storage, M6 public landing/login, M7 personalisation, M8 Postgres memory and scoped API, M9 hardening. Existing image themes still store inline data. No public site, API tokens, assistant schemas, role grants or webhook delivery exist yet.
M2 shipped Radix field kit and protected /settings/kit. Build, typecheck, lint, 7 unit tests and 3 browser flows passed. Existing semantic controls share styling. Not every combination of control states is shown. Next M3 materials.
M3 material controls, caps, sheen, keycaps, LEDs and trace passed functional gates (7 unit, 4 browser). Headless Today trace 23 rAF/s, below target. Profile again in M9. Next M4 gallery.
M4 all 44 presets, local palette extraction and scheduling. Build, lint, typecheck, 7 unit and 4 browser tests passed. Next M5 original artwork and storage.
M5 delivered responsive WebP art, manifest and private image storage. Neon migration applied. 7 unit and 5 browser tests, lint, build and types passed. Blob production access needs owner configuration. Next M6 landing and login.
M6 public demo, editable public profile, robots and split login. Verified live Neon sign-in/out, 360px anonymous page, 7 tests and 6 browser flows, lint, typecheck and build. Next M7. Lighthouse pending M9.
M7 capsule, badges, focus, calm mode, named layouts, sound, simple walkthrough and widgets passed all gates (7 unit, 6 browser). Pace estimate, full onboarding checklist and icon choices pending. Next M8 database and memory.

M8 memory API, approvals, token management, webhook signing and encrypted backup tests passed. All 11 unit tests, 7 browser tests, typecheck, lint and production build passed. Production configuration pending. Next M9 hardening.
