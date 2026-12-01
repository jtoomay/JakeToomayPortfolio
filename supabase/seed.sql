-- Local seed data. Runs after migrations on `pnpm db:reset`.

insert into public.projects
  (slug, title, summary, description, tags, featured, published, sort_order)
values (
  'sample-local-bakery-ordering-app',
  'Sample: Local Bakery Ordering App',
  'Placeholder project so the Work section has something to show. Replace or unpublish it from /admin/projects.',
  'This is sample content seeded for local development. A real case study would describe the client, the problem, what was built and the results.',
  array['Sample', 'Mobile ordering', 'Web app'],
  true,
  true,
  0
)
on conflict (slug) do nothing;

-- Grants admin access once the account exists. `db reset` also clears
-- auth.users, so after creating the user in Studio run this line again
-- in Studio's SQL editor.
insert into public.admins (user_id)
select id from auth.users where email = 'jake@toomay.dev'
on conflict do nothing;
