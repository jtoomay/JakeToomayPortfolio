-- Toomay Application Development: initial schema.
-- Security model: RLS on every table. Anonymous visitors can only read
-- published content and submit the contact form through a rate-limited RPC.
-- Admins (rows in public.admins) can manage everything.

------------------------------------------------------------------------------
-- Helpers
------------------------------------------------------------------------------

create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

------------------------------------------------------------------------------
-- Admins
------------------------------------------------------------------------------

create table public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.admins enable row level security;

-- Security definer so policies can call it without recursing through RLS on admins.
create function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.admins where user_id = (select auth.uid())
  );
$$;

revoke execute on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

create policy "Admins can read their own row"
  on public.admins for select
  to authenticated
  using (user_id = (select auth.uid()));

grant select on public.admins to authenticated;

------------------------------------------------------------------------------
-- Contact submissions
------------------------------------------------------------------------------

create type public.submission_status as enum ('new', 'read', 'archived');

create table public.contact_submissions (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 100),
  email text not null check (
    char_length(email) <= 254 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'
  ),
  company text check (char_length(company) <= 120),
  project_type text not null check (char_length(project_type) between 1 and 40),
  budget_range text check (char_length(budget_range) <= 40),
  message text not null check (char_length(message) between 1 and 5000),
  status public.submission_status not null default 'new',
  ip_hash text check (ip_hash ~ '^[0-9a-f]{64}$'),
  created_at timestamptz not null default now()
);

create index contact_submissions_status_created_idx
  on public.contact_submissions (status, created_at desc);
create index contact_submissions_ip_hash_created_idx
  on public.contact_submissions (ip_hash, created_at desc);

alter table public.contact_submissions enable row level security;

-- No insert policy on purpose: inserts only go through submit_contact(),
-- so the rate limit can't be skipped by writing to the table directly.
create policy "Admins can read submissions"
  on public.contact_submissions for select
  to authenticated
  using ((select public.is_admin()));

create policy "Admins can update submissions"
  on public.contact_submissions for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy "Admins can delete submissions"
  on public.contact_submissions for delete
  to authenticated
  using ((select public.is_admin()));

revoke all on public.contact_submissions from anon;
grant select, update, delete on public.contact_submissions to authenticated;

create function public.submit_contact(
  p_name text,
  p_email text,
  p_project_type text,
  p_message text,
  p_ip_hash text,
  p_budget_range text default null,
  p_company text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_id uuid;
begin
  if p_ip_hash is null then
    raise exception 'ip_hash_required';
  end if;

  -- Serialize concurrent submissions from the same visitor so the count below is accurate.
  perform pg_advisory_xact_lock(hashtext(p_ip_hash));

  if (
    select count(*)
    from public.contact_submissions
    where ip_hash = p_ip_hash
      and created_at > now() - interval '10 minutes'
  ) >= 3 then
    raise exception 'rate_limited';
  end if;

  insert into public.contact_submissions
    (name, email, company, project_type, budget_range, message, ip_hash)
  values
    (p_name, p_email, p_company, p_project_type, p_budget_range, p_message, p_ip_hash)
  returning id into new_id;

  return new_id;
end;
$$;

revoke execute on function public.submit_contact(text, text, text, text, text, text, text) from public;
grant execute on function public.submit_contact(text, text, text, text, text, text, text) to anon, authenticated;

------------------------------------------------------------------------------
-- Projects
------------------------------------------------------------------------------

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (
    char_length(slug) <= 80 and slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'
  ),
  title text not null check (char_length(title) between 1 and 120),
  summary text not null default '' check (char_length(summary) <= 300),
  description text not null default '' check (char_length(description) <= 10000),
  tags text[] not null default '{}' check (cardinality(tags) <= 12),
  image_path text,
  live_url text check (live_url ~* '^https?://'),
  featured boolean not null default false,
  sort_order integer not null default 0,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index projects_published_sort_idx on public.projects (published, sort_order);

create trigger projects_set_updated_at
  before update on public.projects
  for each row execute function public.set_updated_at();

alter table public.projects enable row level security;

create policy "Anyone can read published projects"
  on public.projects for select
  to anon, authenticated
  using (published);

create policy "Admins can read all projects"
  on public.projects for select
  to authenticated
  using ((select public.is_admin()));

create policy "Admins can insert projects"
  on public.projects for insert
  to authenticated
  with check ((select public.is_admin()));

create policy "Admins can update projects"
  on public.projects for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy "Admins can delete projects"
  on public.projects for delete
  to authenticated
  using ((select public.is_admin()));

grant select on public.projects to anon;
grant select, insert, update, delete on public.projects to authenticated;

------------------------------------------------------------------------------
-- Testimonials
------------------------------------------------------------------------------

create table public.testimonials (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 100),
  role text check (char_length(role) <= 120),
  quote text not null check (char_length(quote) between 1 and 1000),
  sort_order integer not null default 0,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index testimonials_published_sort_idx on public.testimonials (published, sort_order);

create trigger testimonials_set_updated_at
  before update on public.testimonials
  for each row execute function public.set_updated_at();

alter table public.testimonials enable row level security;

create policy "Anyone can read published testimonials"
  on public.testimonials for select
  to anon, authenticated
  using (published);

create policy "Admins can read all testimonials"
  on public.testimonials for select
  to authenticated
  using ((select public.is_admin()));

create policy "Admins can insert testimonials"
  on public.testimonials for insert
  to authenticated
  with check ((select public.is_admin()));

create policy "Admins can update testimonials"
  on public.testimonials for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy "Admins can delete testimonials"
  on public.testimonials for delete
  to authenticated
  using ((select public.is_admin()));

grant select on public.testimonials to anon;
grant select, insert, update, delete on public.testimonials to authenticated;

------------------------------------------------------------------------------
-- Storage: project images
------------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'project-images',
  'project-images',
  true,
  5242880,
  array['image/png', 'image/jpeg', 'image/webp', 'image/avif']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Public buckets serve files by URL without a select policy; this one only
-- exists because the Storage API needs select to remove objects.
create policy "Admins can list project images"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'project-images' and (select public.is_admin()));

create policy "Admins can upload project images"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'project-images' and (select public.is_admin()));

create policy "Admins can update project images"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'project-images' and (select public.is_admin()))
  with check (bucket_id = 'project-images' and (select public.is_admin()));

create policy "Admins can delete project images"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'project-images' and (select public.is_admin()));
