-- Private owner workspace for the LONE ENTERPRISES website.
-- RLS is tied to the existing Supabase owner account used by admin policies.

alter table public.projects
  add column if not exists status text not null default 'pending',
  add column if not exists progress integer not null default 0,
  add column if not exists updated_at timestamptz not null default now();

alter table public.projects
  drop constraint if exists projects_status_check,
  add constraint projects_status_check
    check (status in ('pending', 'active', 'completed')),
  drop constraint if exists projects_progress_check,
  add constraint projects_progress_check check (progress between 0 and 100);

create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  company text,
  email text,
  phone text,
  address text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.projects
  add column if not exists client_id uuid references public.clients(id) on delete set null;

create table if not exists public.financial_records (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('income', 'expense')),
  title text not null,
  amount numeric(12, 2) not null check (amount > 0),
  status text not null default 'paid' check (status in ('pending', 'paid')),
  category text,
  project_id uuid references public.projects(id) on delete set null,
  client_id uuid references public.clients(id) on delete set null,
  due_date date,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.owner_documents (
  id uuid primary key default gen_random_uuid(),
  file_name text not null,
  storage_path text not null unique,
  project_id uuid references public.projects(id) on delete cascade,
  client_id uuid references public.clients(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint owner_documents_one_parent check (
    (project_id is not null)::integer + (client_id is not null)::integer = 1
  )
);

create table if not exists public.owner_reminders (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  due_at timestamptz not null,
  is_done boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.owner_activities (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  details text,
  created_at timestamptz not null default now()
);

create table if not exists public.inquiries (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 120),
  email text not null check (char_length(email) <= 254),
  phone text not null check (char_length(phone) <= 40),
  subject text not null check (char_length(subject) <= 120),
  message text not null check (char_length(message) between 2 and 4000),
  status text not null default 'new' check (status in ('new', 'read', 'closed')),
  created_at timestamptz not null default now()
);

alter table public.clients enable row level security;
alter table public.financial_records enable row level security;
alter table public.owner_documents enable row level security;
alter table public.owner_reminders enable row level security;
alter table public.owner_activities enable row level security;
alter table public.inquiries enable row level security;

grant select, insert, update, delete on public.clients to authenticated;
grant select, insert, update, delete on public.financial_records to authenticated;
grant select, insert, update, delete on public.owner_documents to authenticated;
grant select, insert, update, delete on public.owner_reminders to authenticated;
grant select on public.owner_activities to authenticated;
grant select, update on public.inquiries to authenticated;
revoke insert on public.inquiries from anon, authenticated;
grant insert (name, email, phone, subject, message) on public.inquiries to anon, authenticated;

create policy "Owner manages clients" on public.clients for all to authenticated
  using ((select auth.uid()) = '1d4b9951-aeac-4bc5-a048-5445ddc52132'::uuid)
  with check ((select auth.uid()) = '1d4b9951-aeac-4bc5-a048-5445ddc52132'::uuid);

create policy "Owner manages financial records" on public.financial_records for all to authenticated
  using ((select auth.uid()) = '1d4b9951-aeac-4bc5-a048-5445ddc52132'::uuid)
  with check ((select auth.uid()) = '1d4b9951-aeac-4bc5-a048-5445ddc52132'::uuid);

create policy "Owner manages documents" on public.owner_documents for all to authenticated
  using ((select auth.uid()) = '1d4b9951-aeac-4bc5-a048-5445ddc52132'::uuid)
  with check ((select auth.uid()) = '1d4b9951-aeac-4bc5-a048-5445ddc52132'::uuid);

create policy "Owner manages reminders" on public.owner_reminders for all to authenticated
  using ((select auth.uid()) = '1d4b9951-aeac-4bc5-a048-5445ddc52132'::uuid)
  with check ((select auth.uid()) = '1d4b9951-aeac-4bc5-a048-5445ddc52132'::uuid);

create policy "Owner reads activities" on public.owner_activities for select to authenticated
  using ((select auth.uid()) = '1d4b9951-aeac-4bc5-a048-5445ddc52132'::uuid);

create policy "Owner reads inquiries" on public.inquiries for select to authenticated
  using ((select auth.uid()) = '1d4b9951-aeac-4bc5-a048-5445ddc52132'::uuid);
create policy "Owner updates inquiries" on public.inquiries for update to authenticated
  using ((select auth.uid()) = '1d4b9951-aeac-4bc5-a048-5445ddc52132'::uuid)
  with check ((select auth.uid()) = '1d4b9951-aeac-4bc5-a048-5445ddc52132'::uuid);
create policy "Public can submit inquiries" on public.inquiries for insert to anon, authenticated
  with check (status = 'new');

create or replace function public.log_owner_project_activity()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (tg_op = 'INSERT') then
    insert into public.owner_activities (title, details)
    values ('Project added', new.title);
    return new;
  end if;

  insert into public.owner_activities (title, details)
  values ('Project updated', new.title || ' · ' || new.status || ' · ' || new.progress || '%');
  return new;
end;
$$;

drop trigger if exists projects_owner_activity on public.projects;
create trigger projects_owner_activity
after insert or update of title, status, progress on public.projects
for each row execute function public.log_owner_project_activity();

create or replace function public.log_owner_client_activity()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (tg_op = 'INSERT') then
    insert into public.owner_activities (title, details) values ('Client added', new.name);
  else
    insert into public.owner_activities (title, details) values ('Client updated', new.name);
  end if;
  return new;
end;
$$;

drop trigger if exists clients_owner_activity on public.clients;
create trigger clients_owner_activity
after insert or update of name on public.clients
for each row execute function public.log_owner_client_activity();

create or replace function public.log_owner_finance_activity()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (tg_op = 'INSERT') then
    insert into public.owner_activities (title, details)
    values (case when new.kind = 'income' then 'Payment recorded' else 'Expense recorded' end,
      new.title || ' · ' || new.amount::text || ' · ' || new.status);
  else
    insert into public.owner_activities (title, details)
    values ('Financial record updated', new.title || ' · ' || new.status);
  end if;
  return new;
end;
$$;

drop trigger if exists financial_records_owner_activity on public.financial_records;
create trigger financial_records_owner_activity
after insert or update of title, amount, status on public.financial_records
for each row execute function public.log_owner_finance_activity();

create or replace function public.touch_owner_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists projects_touch_updated_at on public.projects;
create trigger projects_touch_updated_at before update on public.projects
for each row execute function public.touch_owner_updated_at();
drop trigger if exists clients_touch_updated_at on public.clients;
create trigger clients_touch_updated_at before update on public.clients
for each row execute function public.touch_owner_updated_at();
drop trigger if exists financial_records_touch_updated_at on public.financial_records;
create trigger financial_records_touch_updated_at before update on public.financial_records
for each row execute function public.touch_owner_updated_at();

insert into storage.buckets (id, name, public)
values ('owner-documents', 'owner-documents', false)
on conflict (id) do update set public = false;

create policy "Owner accesses private app documents"
on storage.objects for all to authenticated
using (
  bucket_id = 'owner-documents'
  and (select auth.uid()) = '1d4b9951-aeac-4bc5-a048-5445ddc52132'::uuid
)
with check (
  bucket_id = 'owner-documents'
  and (select auth.uid()) = '1d4b9951-aeac-4bc5-a048-5445ddc52132'::uuid
);
