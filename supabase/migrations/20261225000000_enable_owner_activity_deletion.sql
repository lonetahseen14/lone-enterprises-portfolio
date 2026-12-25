grant delete on public.owner_activities to authenticated;

create policy "Owner deletes activities" on public.owner_activities for delete to authenticated
  using ((select auth.uid()) = '1d4b9951-aeac-4bc5-a048-5445ddc52132'::uuid);
