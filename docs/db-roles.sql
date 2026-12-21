-- Run manually as the project owner after inspecting your access policy.
-- These group roles have no login. Use separate login credentials per service.
CREATE ROLE lifeos_app NOLOGIN NOSUPERUSER NOBYPASSRLS;
CREATE ROLE alice_reader NOLOGIN NOSUPERUSER NOBYPASSRLS;
CREATE ROLE alice_writer NOLOGIN NOSUPERUSER NOBYPASSRLS;
GRANT USAGE ON SCHEMA public, core, mem, agent, health, cal, plans TO lifeos_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public, core, mem, agent, health, cal, plans TO lifeos_app;
REVOKE UPDATE, DELETE ON core.audit_log FROM lifeos_app;
GRANT USAGE ON SCHEMA mem, health, cal, plans TO alice_reader;
GRANT SELECT ON mem.entities, mem.relations, health.meals, health.workouts, cal.events, plans.roadmap_templates TO alice_reader;
GRANT USAGE ON SCHEMA mem, agent TO alice_writer;
GRANT INSERT, UPDATE ON mem.entities, mem.relations, mem.memories, agent.pending_actions, agent.checkins TO alice_writer;
-- Direct writers also require an owner-reviewed audit trigger execution policy.
-- Prefer the scoped API for untrusted clients. No direct token, credential or session grants.