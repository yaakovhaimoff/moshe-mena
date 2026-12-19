-- Memorial site: initial schema, security rules and storage buckets.
-- Principles:
--   * Visitors (anon) can only READ published content, through views that hide private fields.
--   * Visitors never write directly. Submissions go through a server route (service role).
--   * Admins = signed-in users whose email is in public.admins. They can do everything via RLS.

-- ---------------------------------------------------------------- admins
create table public.admins (
  email      text primary key check (email = lower(email)),
  role       text not null default 'admin',
  created_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admins
    where email = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

-- ---------------------------------------------------------------- settings (singleton)
create table public.site_settings (
  id                int primary key default 1 check (id = 1),
  submissions_open  boolean not null default true,
  passcode_enabled  boolean not null default false,
  passcode_hash     text,                      -- never exposed to the public
  updated_at        timestamptz not null default now()
);
insert into public.site_settings (id) values (1);

-- ---------------------------------------------------------------- editable page content (singleton)
create table public.site_content (
  id          int primary key default 1 check (id = 1),
  content     jsonb not null default '{}'::jsonb,   -- merged over the code defaults
  updated_at  timestamptz not null default now(),
  updated_by  text
);
insert into public.site_content (id) values (1);

-- ---------------------------------------------------------------- memories
create table public.memories (
  id             uuid primary key default gen_random_uuid(),
  status         text not null default 'pending' check (status in ('pending', 'published', 'hidden')),
  type           text not null check (type in ('story', 'message', 'photo', 'media')),
  title          text check (char_length(title) <= 100),
  body           text not null check (char_length(body) between 1 and 5000),
  body_original  text,                          -- kept the first time an admin edits `body`
  author_name    text check (char_length(author_name) <= 80),
  relationship   text not null check (char_length(relationship) between 1 and 80),
  is_anonymous   boolean not null default false,
  media_path     text,                          -- object path inside the media bucket
  media_kind     text check (media_kind in ('image', 'audio', 'video')),
  tags           text[] not null default '{}',
  era            text,
  pinned         boolean not null default false,
  pinned_at      timestamptz,
  client_hash    text,                          -- salted hash of the submitter IP, for rate limiting only
  created_at     timestamptz not null default now(),
  approved_at    timestamptz,
  approved_by    text,
  constraint name_or_anonymous check (is_anonymous or author_name is not null)
);
create index memories_status_idx on public.memories (status, pinned desc, created_at desc);
create index memories_client_idx on public.memories (client_hash, created_at);

-- Public face of memories: published only, anonymous names blanked, no internal fields.
create view public.public_memories
with (security_invoker = false) as
select
  id, type, title, body,
  case when is_anonymous then null else author_name end as author_name,
  relationship, is_anonymous, media_path, media_kind, tags, era, pinned, created_at
from public.memories
where status = 'published';

-- ---------------------------------------------------------------- family
create table public.family_members (
  id             uuid primary key default gen_random_uuid(),
  name           text not null,
  relation_label text not null,
  letter         text,                           -- null = "pending" note
  photo_path     text,
  photo_caption  text,
  honoree        boolean not null default false, -- the person being remembered
  tint           text not null default '#c9724f',
  parent_id      uuid references public.family_members (id) on delete set null, -- child of this person's couple
  partner_of     uuid references public.family_members (id) on delete set null, -- shown next to this person
  sort_order     int not null default 0,
  created_at     timestamptz not null default now(),
  constraint not_own_partner check (partner_of is distinct from id)
);
create index family_parent_idx on public.family_members (parent_id, sort_order);

-- ---------------------------------------------------------------- audit log
create table public.audit_log (
  id           bigint generated always as identity primary key,
  at           timestamptz not null default now(),
  admin_email  text not null,
  action       text not null,
  memory_id    uuid,
  detail       jsonb
);

-- ---------------------------------------------------------------- public views for settings
create view public.public_settings
with (security_invoker = false) as
select submissions_open, passcode_enabled from public.site_settings where id = 1;

-- ---------------------------------------------------------------- row level security
alter table public.admins          enable row level security;
alter table public.site_settings   enable row level security;
alter table public.site_content    enable row level security;
alter table public.memories        enable row level security;
alter table public.family_members  enable row level security;
alter table public.audit_log       enable row level security;

-- Start from zero for the public roles, then grant only what is intended.
revoke all on public.admins, public.site_settings, public.site_content, public.memories,
              public.family_members, public.audit_log
  from anon, authenticated;
revoke all on public.public_memories, public.public_settings from anon, authenticated;

-- Visitors: read-only through views, plus content and family.
grant select on public.public_memories, public.public_settings to anon, authenticated;
grant select on public.site_content, public.family_members to anon, authenticated;
create policy "public reads site content" on public.site_content for select to anon, authenticated using (true);
create policy "public reads family"       on public.family_members for select to anon, authenticated using (true);

-- Admins: full access (RLS decides who counts as an admin).
grant select, insert, update, delete on public.memories, public.family_members to authenticated;
grant select, update on public.site_content, public.site_settings to authenticated;
grant select on public.admins, public.audit_log to authenticated;
grant insert on public.audit_log to authenticated;

create policy "admins manage memories"  on public.memories       for all    to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admins manage family"    on public.family_members for all    to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admins edit content"     on public.site_content   for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admins read settings"    on public.site_settings  for select to authenticated using (public.is_admin());
create policy "admins edit settings"    on public.site_settings  for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admins read admin list"  on public.admins         for select to authenticated using (public.is_admin());
create policy "admins read audit log"   on public.audit_log      for select to authenticated using (public.is_admin());
create policy "admins write audit log"  on public.audit_log      for insert to authenticated
  with check (public.is_admin() and admin_email = lower(coalesce(auth.jwt() ->> 'email', '')));

-- ---------------------------------------------------------------- storage
-- `pending`: private. Only the server (service role) creates signed upload URLs; admins can read to review.
-- `published`: public. Approved media and site images (portrait etc.) live here.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('pending',   'pending',   false, 52428800,
    array['image/jpeg','image/png','image/webp','image/gif','image/heic','video/mp4','video/webm','video/quicktime','audio/mpeg','audio/mp4','audio/aac','audio/wav','audio/webm','audio/ogg']),
  ('published', 'published', true,  52428800,
    array['image/jpeg','image/png','image/webp','image/gif','image/heic','video/mp4','video/webm','video/quicktime','audio/mpeg','audio/mp4','audio/aac','audio/wav','audio/webm','audio/ogg'])
on conflict (id) do nothing;

create policy "admins manage pending files"   on storage.objects for all to authenticated
  using (bucket_id = 'pending'   and public.is_admin()) with check (bucket_id = 'pending'   and public.is_admin());
create policy "admins manage published files" on storage.objects for all to authenticated
  using (bucket_id = 'published' and public.is_admin()) with check (bucket_id = 'published' and public.is_admin());
