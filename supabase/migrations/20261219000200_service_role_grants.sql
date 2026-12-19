-- The server (service_role) needs explicit table privileges on this project.
-- It bypasses RLS, but privileges are still required. Visitors/admins are unaffected.
grant usage on schema public to service_role;
grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant all on sequences to service_role;
