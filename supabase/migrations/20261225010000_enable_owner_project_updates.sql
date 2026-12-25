grant update on public.projects to authenticated;

create policy "Owner updates projects" on public.projects for update to authenticated
  using ((select auth.uid()) = '1d4b9951-aeac-4bc5-a048-5445ddc52132'::uuid)
  with check ((select auth.uid()) = '1d4b9951-aeac-4bc5-a048-5445ddc52132'::uuid);
