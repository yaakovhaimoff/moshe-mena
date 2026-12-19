-- Server-only log used to rate limit public endpoints (upload URLs, submissions).
-- No grants and RLS on: only the service role (server routes) can touch it.
create table public.rate_events (
  id          bigint generated always as identity primary key,
  client_hash text not null,
  kind        text not null check (kind in ('upload', 'submit')),
  at          timestamptz not null default now()
);
create index rate_events_lookup_idx on public.rate_events (client_hash, kind, at desc);
alter table public.rate_events enable row level security;
revoke all on public.rate_events from anon, authenticated;
