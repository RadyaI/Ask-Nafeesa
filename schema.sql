-- =====================================================
-- Ask Nafeesa - Supabase schema (v1)
-- Jalankan di Supabase Dashboard > SQL Editor
-- =====================================================

-- ---------- ENUMS ----------
create type public.user_role as enum ('user', 'admin');
create type public.conversation_status as enum ('ai', 'escalated', 'answered', 'closed');
create type public.message_sender as enum ('user', 'ai', 'admin');

-- ---------- HELPER: updated_at ----------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------- PROFILES ----------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  avatar_url text,
  role public.user_role not null default 'user',
  buddy_id text,                       -- dipakai nanti untuk fitur Buddy & Avatar
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger profiles_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

-- Otomatis bikin profile saat user register
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''));
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- Helper cek admin (security definer supaya tidak rekursif di RLS)
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- ---------- EVENTS (pengajian / event) ----------
create table public.events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  speaker text,
  location text,
  starts_at timestamptz not null,
  ends_at timestamptz,
  image_url text,
  is_published boolean not null default true,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index events_starts_at_idx on public.events (starts_at);

create trigger events_updated_at
before update on public.events
for each row execute function public.set_updated_at();

-- ---------- KALENDER HAID ----------
-- Profil siklus per user (pengaturan dasar).
-- Kolom lain bisa ditambah setelah aturan dari buku referensi jelas.
create table public.cycle_profiles (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  category text,                       -- contoh: mubtadiah / mutadah / mutahayyirah
  typical_haid_days smallint,          -- kebiasaan lama haid
  typical_suci_days smallint,          -- kebiasaan lama suci
  madzhab text,                        -- mazhab rujukan perhitungan
  settings jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger cycle_profiles_updated_at
before update on public.cycle_profiles
for each row execute function public.set_updated_at();

-- Catatan tiap periode haid yang diinput user.
-- `inputs` menyimpan variabel-variabel tambahan (fleksibel, sesuai buku).
create table public.cycle_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  start_date date not null,
  end_date date,                       -- null = masih berlangsung
  inputs jsonb not null default '{}'::jsonb,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint cycle_logs_dates_check check (end_date is null or end_date >= start_date)
);

create index cycle_logs_user_start_idx on public.cycle_logs (user_id, start_date desc);

create trigger cycle_logs_updated_at
before update on public.cycle_logs
for each row execute function public.set_updated_at();

-- ---------- CHAT (AI + eskalasi ke admin) ----------
create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text,
  status public.conversation_status not null default 'ai',
  escalated_at timestamptz,
  last_message_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index conversations_user_idx on public.conversations (user_id, last_message_at desc);
create index conversations_status_idx on public.conversations (status, last_message_at desc);

create trigger conversations_updated_at
before update on public.conversations
for each row execute function public.set_updated_at();

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  sender_type public.message_sender not null,
  sender_id uuid references public.profiles (id) on delete set null,  -- null untuk AI
  content text not null,
  created_at timestamptz not null default now()
);

create index messages_conversation_idx on public.messages (conversation_id, created_at);

-- Update last_message_at otomatis
create or replace function public.touch_conversation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.conversations
  set last_message_at = new.created_at
  where id = new.conversation_id;
  return new;
end;
$$;

create trigger messages_touch_conversation
after insert on public.messages
for each row execute function public.touch_conversation();

-- ---------- PUSH TOKENS ----------
create table public.push_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  token text not null unique,
  platform text,
  created_at timestamptz not null default now()
);

create index push_tokens_user_idx on public.push_tokens (user_id);

-- =====================================================
-- ROW LEVEL SECURITY
-- =====================================================
alter table public.profiles enable row level security;
alter table public.events enable row level security;
alter table public.cycle_profiles enable row level security;
alter table public.cycle_logs enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.push_tokens enable row level security;

-- ---------- profiles ----------
create policy "profiles: read own or admin"
on public.profiles for select
to authenticated
using (id = auth.uid() or public.is_admin());

-- User boleh edit profil sendiri, tapi TIDAK boleh mengubah role
create policy "profiles: update own (role locked)"
on public.profiles for update
to authenticated
using (id = auth.uid())
with check (
  id = auth.uid()
  and role = (select p.role from public.profiles p where p.id = auth.uid())
);

create policy "profiles: admin update all"
on public.profiles for update
to authenticated
using (public.is_admin())
with check (public.is_admin());

-- ---------- events ----------
create policy "events: read published or admin"
on public.events for select
to authenticated
using (is_published or public.is_admin());

create policy "events: admin insert"
on public.events for insert
to authenticated
with check (public.is_admin());

create policy "events: admin update"
on public.events for update
to authenticated
using (public.is_admin())
with check (public.is_admin());

create policy "events: admin delete"
on public.events for delete
to authenticated
using (public.is_admin());

-- ---------- cycle (privat, hanya pemilik) ----------
create policy "cycle_profiles: owner all"
on public.cycle_profiles for all
to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

create policy "cycle_logs: owner all"
on public.cycle_logs for all
to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

-- ---------- conversations ----------
create policy "conversations: read own or admin"
on public.conversations for select
to authenticated
using (user_id = auth.uid() or public.is_admin());

create policy "conversations: user create own"
on public.conversations for insert
to authenticated
with check (user_id = auth.uid());

create policy "conversations: user update own"
on public.conversations for update
to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

create policy "conversations: admin update"
on public.conversations for update
to authenticated
using (public.is_admin())
with check (public.is_admin());

-- ---------- messages ----------
create policy "messages: read own conversation or admin"
on public.messages for select
to authenticated
using (
  public.is_admin()
  or exists (
    select 1 from public.conversations c
    where c.id = messages.conversation_id and c.user_id = auth.uid()
  )
);

-- User hanya boleh kirim sebagai 'user' di percakapannya sendiri
create policy "messages: user insert own"
on public.messages for insert
to authenticated
with check (
  sender_type = 'user'
  and sender_id = auth.uid()
  and exists (
    select 1 from public.conversations c
    where c.id = messages.conversation_id and c.user_id = auth.uid()
  )
);

-- Admin kirim sebagai 'admin'
create policy "messages: admin insert"
on public.messages for insert
to authenticated
with check (
  public.is_admin()
  and sender_type = 'admin'
  and sender_id = auth.uid()
);
-- Pesan 'ai' dimasukkan oleh Edge Function pakai service role (bypass RLS)

-- ---------- push_tokens ----------
create policy "push_tokens: owner all"
on public.push_tokens for all
to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid());

-- =====================================================
-- REALTIME (untuk chat)
-- =====================================================
alter publication supabase_realtime add table public.messages;
alter publication supabase_realtime add table public.conversations;

-- =====================================================
-- STORAGE: bucket gambar event
-- =====================================================
insert into storage.buckets (id, name, public)
values ('event-images', 'event-images', true)
on conflict (id) do nothing;

create policy "event-images: public read"
on storage.objects for select
using (bucket_id = 'event-images');

create policy "event-images: admin write"
on storage.objects for insert
to authenticated
with check (bucket_id = 'event-images' and public.is_admin());

create policy "event-images: admin delete"
on storage.objects for delete
to authenticated
using (bucket_id = 'event-images' and public.is_admin());

-- =====================================================
-- JADIKAN AKUN ADMIN (jalankan manual setelah register)
-- =====================================================
-- update public.profiles set role = 'admin' where id = '<UUID-AKUN-KAMU>';