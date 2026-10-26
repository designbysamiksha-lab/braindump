-- Memory Bank: initial schema
-- Run this once in the Supabase SQL editor (or with `supabase db push`).

create extension if not exists pgcrypto;

-- ─────────────────────────────────────────────────────────────
-- Types
-- ─────────────────────────────────────────────────────────────
create type public.bank_kind as enum ('shoebox', 'corkboard', 'scrapbook');
create type public.member_role as enum ('admin', 'member');
create type public.member_status as enum ('active', 'left');

-- ─────────────────────────────────────────────────────────────
-- Profiles (one per auth user)
-- ─────────────────────────────────────────────────────────────
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default 'Friend' check (char_length(display_name) between 1 and 40),
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(nullif(new.raw_user_meta_data ->> 'display_name', ''), split_part(new.email, '@', 1)));
  return new;
end $$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- ─────────────────────────────────────────────────────────────
-- Memory banks
-- ─────────────────────────────────────────────────────────────
create table public.banks (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  tagline text not null default '' check (char_length(tagline) <= 80),
  kind public.bank_kind not null default 'shoebox',
  ink text not null default 'cobalt',
  cover text not null default 'heart',
  is_personal boolean not null default true,
  everyone_admin boolean not null default false,
  admins_only_style boolean not null default false,
  invite_code text not null unique default encode(gen_random_bytes(6), 'hex'),
  created_at timestamptz not null default now()
);

create table public.bank_members (
  bank_id uuid not null references public.banks (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role public.member_role not null default 'member',
  status public.member_status not null default 'active',
  paused boolean not null default false,
  joined_at timestamptz not null default now(),
  primary key (bank_id, user_id)
);
create index on public.bank_members (user_id);

-- ─────────────────────────────────────────────────────────────
-- Keepsakes (tickets, postcards, polaroids...)
-- ─────────────────────────────────────────────────────────────
create table public.keepsakes (
  id uuid primary key default gen_random_uuid(),
  bank_id uuid not null references public.banks (id) on delete cascade,
  author_id uuid default auth.uid() references public.profiles (id) on delete set null,
  format text not null default 'ticket'
    check (format in ('ticket', 'boarding_pass', 'postcard', 'polaroid', 'wristband', 'time_capsule')),
  era text not null default 'cinema',
  title text not null check (char_length(title) between 1 and 80),
  kicker text not null default '',
  big_text text not null default 'ADMIT ONE',
  detail text not null default '',
  happened_on date not null default current_date,
  note text not null default '',
  song_title text,
  song_artist text,
  song_url text,
  paper text not null default 'cream' check (paper in ('cream', 'tinted', 'white')),
  wear int not null default 30 check (wear between 0 and 100),
  stamp text,
  photo_paths text[] not null default '{}',
  voice_path text,
  opens_on date,
  pos_x int,
  pos_y int,
  rotation real not null default 0,
  faded boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.keepsakes (bank_id, happened_on);

-- Things added to the back of a keepsake by anyone in the bank
create table public.keepsake_layers (
  id uuid primary key default gen_random_uuid(),
  keepsake_id uuid not null references public.keepsakes (id) on delete cascade,
  author_id uuid default auth.uid() references public.profiles (id) on delete set null,
  kind text not null check (kind in ('voice', 'note', 'photo', 'stamp')),
  body text not null default '',
  media_path text,
  created_at timestamptz not null default now()
);
create index on public.keepsake_layers (keepsake_id);

-- "Hide from my side" without touching anyone else's view
create table public.hidden_keepsakes (
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  keepsake_id uuid not null references public.keepsakes (id) on delete cascade,
  hidden_at timestamptz not null default now(),
  primary key (user_id, keepsake_id)
);

-- ─────────────────────────────────────────────────────────────
-- Helper functions (security definer so policies don't recurse)
-- ─────────────────────────────────────────────────────────────
create or replace function public.is_member(b uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from bank_members where bank_id = b and user_id = auth.uid());
$$;

create or replace function public.is_active_member(b uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from bank_members where bank_id = b and user_id = auth.uid() and status = 'active');
$$;

create or replace function public.is_admin(b uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from bank_members m join banks k on k.id = m.bank_id
    where m.bank_id = b and m.user_id = auth.uid() and m.status = 'active'
      and (m.role = 'admin' or k.everyone_admin)
  );
$$;

create or replace function public.shares_bank_with(other uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select other = auth.uid() or exists (
    select 1 from bank_members a join bank_members b2 on a.bank_id = b2.bank_id
    where a.user_id = auth.uid() and b2.user_id = other
  );
$$;

create or replace function public.keepsake_bank(k uuid)
returns uuid language sql stable security definer set search_path = public as $$
  select bank_id from keepsakes where id = k;
$$;

-- The creator becomes the first admin automatically
create or replace function public.handle_new_bank()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into bank_members (bank_id, user_id, role) values (new.id, new.owner_id, 'admin');
  return new;
end $$;

create trigger on_bank_created
after insert on public.banks
for each row execute function public.handle_new_bank();

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

create trigger keepsakes_touch before update on public.keepsakes
for each row execute function public.touch_updated_at();

-- ─────────────────────────────────────────────────────────────
-- Row level security
-- ─────────────────────────────────────────────────────────────
alter table public.profiles enable row level security;
alter table public.banks enable row level security;
alter table public.bank_members enable row level security;
alter table public.keepsakes enable row level security;
alter table public.keepsake_layers enable row level security;
alter table public.hidden_keepsakes enable row level security;

create policy "see people you share a bank with" on public.profiles
  for select to authenticated using (public.shares_bank_with(id));
create policy "edit your own profile" on public.profiles
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- owner_id check lets the creator read the row back in the same insert (before the member row exists)
create policy "members see their banks" on public.banks
  for select to authenticated using (public.is_member(id) or owner_id = auth.uid());
create policy "anyone signed in can make a bank" on public.banks
  for insert to authenticated with check (owner_id = auth.uid());
create policy "admins edit banks" on public.banks
  for update to authenticated using (public.is_admin(id)) with check (public.is_admin(id));
create policy "owner deletes bank" on public.banks
  for delete to authenticated using (owner_id = auth.uid());

create policy "members see members" on public.bank_members
  for select to authenticated using (public.is_member(bank_id));
create policy "admins manage members" on public.bank_members
  for update to authenticated using (public.is_admin(bank_id)) with check (public.is_admin(bank_id));
create policy "admins remove members" on public.bank_members
  for delete to authenticated using (public.is_admin(bank_id));

create policy "members see keepsakes" on public.keepsakes
  for select to authenticated using (public.is_member(bank_id));
create policy "active members add keepsakes" on public.keepsakes
  for insert to authenticated with check (public.is_active_member(bank_id) and author_id = auth.uid());
-- The 5 hour edit window lives here: authors can change their keepsake only while it is fresh.
create policy "authors edit within 5 hours" on public.keepsakes
  for update to authenticated
  using (author_id = auth.uid() and created_at > now() - interval '5 hours')
  with check (author_id = auth.uid());

create policy "members see layers" on public.keepsake_layers
  for select to authenticated using (public.is_member(public.keepsake_bank(keepsake_id)));
create policy "active members add layers" on public.keepsake_layers
  for insert to authenticated
  with check (author_id = auth.uid() and public.is_active_member(public.keepsake_bank(keepsake_id)));
create policy "authors delete their layers" on public.keepsake_layers
  for delete to authenticated using (author_id = auth.uid());

create policy "own hidden list" on public.hidden_keepsakes
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ─────────────────────────────────────────────────────────────
-- Actions (RPC)
-- ─────────────────────────────────────────────────────────────

-- Join a shared bank with an invite code
create or replace function public.join_bank(code text)
returns uuid language plpgsql security definer set search_path = public as $$
declare b banks;
begin
  select * into b from banks where invite_code = code;
  if b.id is null then raise exception 'That invite link does not work anymore'; end if;
  if b.is_personal then raise exception 'This memory bank is private right now'; end if;
  insert into bank_members (bank_id, user_id) values (b.id, auth.uid())
  on conflict (bank_id, user_id) do update set status = 'active';
  return b.id;
end $$;

-- Pause reminders and On this day for one bank
create or replace function public.set_paused(b uuid, value boolean)
returns void language sql security definer set search_path = public as $$
  update bank_members set paused = value where bank_id = b and user_id = auth.uid();
$$;

-- Move or tilt your own keepsake on a board, any time
create or replace function public.move_keepsake(k uuid, x int, y int, rot real)
returns void language plpgsql security definer set search_path = public as $$
begin
  update keepsakes set pos_x = x, pos_y = y, rotation = rot
  where id = k and (author_id = auth.uid() or public.is_admin(bank_id));
end $$;

-- Remove a keepsake you made. If others added to its back, it stays as a faded copy for them.
create or replace function public.remove_my_keepsake(k uuid)
returns text language plpgsql security definer set search_path = public as $$
declare others int;
begin
  if not exists (select 1 from keepsakes where id = k and author_id = auth.uid()) then
    raise exception 'You can only remove keepsakes you made';
  end if;
  select count(*) into others from keepsake_layers where keepsake_id = k and author_id is distinct from auth.uid();
  delete from keepsake_layers where keepsake_id = k and author_id = auth.uid();
  if others > 0 then
    update keepsakes set faded = true, note = '', photo_paths = '{}', voice_path = null,
      song_title = null, song_artist = null, song_url = null, author_id = null
    where id = k;
    return 'faded';
  end if;
  delete from keepsakes where id = k;
  return 'deleted';
end $$;

-- Step out of a bank, like leaving a group chat.
-- keep_copy: stay as a read-only archive. remove_mine: also remove what you added.
create or replace function public.leave_bank(b uuid, keep_copy boolean, remove_mine boolean)
returns void language plpgsql security definer set search_path = public as $$
declare k record; next_admin uuid;
begin
  if remove_mine then
    for k in select id from keepsakes where bank_id = b and author_id = auth.uid() loop
      perform public.remove_my_keepsake(k.id);
    end loop;
    delete from keepsake_layers l using keepsakes s
      where l.keepsake_id = s.id and s.bank_id = b and l.author_id = auth.uid();
  end if;

  if keep_copy then
    update bank_members set status = 'left', role = 'member' where bank_id = b and user_id = auth.uid();
  else
    delete from bank_members where bank_id = b and user_id = auth.uid();
  end if;

  -- Never leave a bank without an admin: hand it to the longest standing member
  if not exists (select 1 from bank_members where bank_id = b and status = 'active' and role = 'admin') then
    select user_id into next_admin from bank_members
      where bank_id = b and status = 'active' order by joined_at limit 1;
    if next_admin is null then
      if not exists (select 1 from bank_members where bank_id = b) then delete from banks where id = b; end if;
    else
      update bank_members set role = 'admin' where bank_id = b and user_id = next_admin;
    end if;
  end if;
end $$;

-- Memories from today's date in earlier years, across banks you haven't paused
create or replace function public.on_this_day()
returns setof public.keepsakes language sql stable security invoker set search_path = public as $$
  select s.* from keepsakes s
  join bank_members m on m.bank_id = s.bank_id and m.user_id = auth.uid() and not m.paused
  where extract(month from s.happened_on) = extract(month from current_date)
    and extract(day from s.happened_on) = extract(day from current_date)
    and s.happened_on < current_date
    and (s.opens_on is null or s.opens_on <= current_date)
    and not exists (select 1 from hidden_keepsakes h where h.keepsake_id = s.id and h.user_id = auth.uid())
  order by s.happened_on desc;
$$;

grant execute on function public.join_bank, public.set_paused, public.move_keepsake,
  public.remove_my_keepsake, public.leave_bank, public.on_this_day to authenticated;

-- ─────────────────────────────────────────────────────────────
-- Storage: photos, videos and voice notes, one folder per bank
-- ─────────────────────────────────────────────────────────────
insert into storage.buckets (id, name, public) values ('media', 'media', false)
on conflict (id) do nothing;

create policy "members read bank media" on storage.objects
  for select to authenticated
  using (bucket_id = 'media' and public.is_member(((storage.foldername(name))[1])::uuid));
create policy "active members upload bank media" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'media' and public.is_active_member(((storage.foldername(name))[1])::uuid));
create policy "uploaders delete their media" on storage.objects
  for delete to authenticated
  using (bucket_id = 'media' and owner = auth.uid());
