-- Memory Bank: songs and voice notes become their own keepsakes,
-- and the back of every keepsake holds a short quote.
-- Safe to run more than once.

alter table public.keepsakes drop constraint if exists keepsakes_format_check;
alter table public.keepsakes add constraint keepsakes_format_check
  check (format in ('ticket', 'boarding_pass', 'postcard', 'polaroid', 'wristband', 'time_capsule', 'song', 'voice'));

-- ─────────────────────────────────────────────────────────────
-- Stickers: anyone in a bank can stick them on the shoebox,
-- corkboard or scrapbook page. Doodles from the sticker sheet,
-- or a photo / illustration turned into a sticker.
-- ─────────────────────────────────────────────────────────────
create table if not exists public.stickers (
  id uuid primary key default gen_random_uuid(),
  bank_id uuid not null references public.banks (id) on delete cascade,
  author_id uuid default auth.uid() references public.profiles (id) on delete set null,
  kind text not null check (kind in ('doodle', 'image')),
  name text not null default '' check (char_length(name) <= 40),
  color text not null default 'cobalt' check (char_length(color) <= 20),
  media_path text,
  -- scrapbook only: the keepsake that starts the page this sticker is on
  page_key uuid references public.keepsakes (id) on delete cascade,
  x real not null default 0,
  y real not null default 0,
  rotation real not null default 0,
  scale real not null default 1 check (scale between 0.4 and 3),
  created_at timestamptz not null default now()
);
create index if not exists stickers_bank_idx on public.stickers (bank_id);

alter table public.stickers enable row level security;

drop policy if exists "members see stickers" on public.stickers;
create policy "members see stickers" on public.stickers
  for select to authenticated using (public.is_member(bank_id));

drop policy if exists "active members add stickers" on public.stickers;
create policy "active members add stickers" on public.stickers
  for insert to authenticated with check (public.is_active_member(bank_id) and author_id = auth.uid());

drop policy if exists "authors and admins move stickers" on public.stickers;
create policy "authors and admins move stickers" on public.stickers
  for update to authenticated
  using (public.is_active_member(bank_id) and (author_id = auth.uid() or public.is_admin(bank_id)))
  with check (public.is_active_member(bank_id));

drop policy if exists "authors and admins peel stickers" on public.stickers;
create policy "authors and admins peel stickers" on public.stickers
  for delete to authenticated
  using (public.is_active_member(bank_id) and (author_id = auth.uid() or public.is_admin(bank_id)));
