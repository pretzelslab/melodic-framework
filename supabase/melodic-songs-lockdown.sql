-- OPTIONAL. Review before running. Does not change the table or its data.
-- melodic-songs.sql created an "admin update" policy with `using (true)`,
-- which lets anyone holding the public anon key approve/reject songs directly.
-- Admin actions now go through api/admin.ts with the service-role key, so the
-- anon policy is no longer needed. Check first whether it still exists:
--   select policyname from pg_policies where tablename = 'melodic_song_requests';
-- If "admin update" is listed, drop it:
drop policy if exists "admin update" on melodic_song_requests;

-- Optional: stop anon inserts from self-approving.
drop policy if exists "submit song request" on melodic_song_requests;
create policy "submit song request"
  on melodic_song_requests for insert
  with check (status = 'pending');
