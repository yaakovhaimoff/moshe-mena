-- A memory can carry several files (swipeable on the site), and "how did you know him" and the
-- text are no longer always required (the app enforces: story/message need text, photo/media need a file).

alter table public.memories add column media_paths text[] not null default '{}';
update public.memories set media_paths = array[media_path] where media_path is not null;
-- media_path / media_kind stay in the table for now (unused, nothing reads them) so this migration loses no data.

alter table public.memories drop constraint memories_relationship_check;
alter table public.memories add constraint memories_relationship_check check (char_length(relationship) <= 80);
alter table public.memories drop constraint memories_body_check;
alter table public.memories add constraint memories_body_check check (char_length(body) <= 5000);
alter table public.memories add constraint memories_media_count check (cardinality(media_paths) <= 10);

-- Rebuild the public view with the new column (a view's column list cannot be altered in place).
drop view public.public_memories;
create view public.public_memories
with (security_invoker = false) as
select
  id, type, title, body,
  case when is_anonymous then null else author_name end as author_name,
  relationship, is_anonymous, media_paths, tags, era, pinned, created_at
from public.memories
where status = 'published';
revoke all on public.public_memories from anon, authenticated;
grant select on public.public_memories to anon, authenticated;
grant all on public.public_memories to service_role;
