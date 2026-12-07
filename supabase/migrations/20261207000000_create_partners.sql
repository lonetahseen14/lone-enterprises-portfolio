create table if not exists public.partners (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text,
  description text,
  website_url text,
  logo_url text,
  logo_path text,
  created_at timestamptz not null default now()
);

alter table public.partners enable row level security;

grant select on public.partners to anon, authenticated;
grant insert, update, delete on public.partners to authenticated;

create policy "Partners are viewable by everyone"
on public.partners
for select
to anon, authenticated
using (true);

create policy "Admin can insert partners"
on public.partners
for insert
to authenticated
with check (
  (select auth.uid()) = '1d4b9951-aeac-4bc5-a048-5445ddc52132'::uuid
);

create policy "Admin can update partners"
on public.partners
for update
to authenticated
using (
  (select auth.uid()) = '1d4b9951-aeac-4bc5-a048-5445ddc52132'::uuid
)
with check (
  (select auth.uid()) = '1d4b9951-aeac-4bc5-a048-5445ddc52132'::uuid
);

create policy "Admin can delete partners"
on public.partners
for delete
to authenticated
using (
  (select auth.uid()) = '1d4b9951-aeac-4bc5-a048-5445ddc52132'::uuid
);
