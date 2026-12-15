-- My3 Digital admin panel: run this once in Supabase > SQL Editor.
-- Then follow backend/README.md to create the first admin.

-- Who can sign in, and what each person sees ---------------------------------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique check (username = lower(trim(username)) and username <> ''),
  email text not null unique,
  role text not null default 'Staff',
  is_admin boolean not null default false,
  permissions text[] not null default '{}',   -- overview, enquiries, insights, subscribers, work
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create function public.can(perm text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and active and (is_admin or perm = any(permissions)));
$$;

-- Website submissions ---------------------------------------------------------
create table public.enquiries (
  id bigint generated always as identity primary key,
  name text not null check (length(name) <= 200),
  email text not null check (length(email) <= 200),
  phone text check (length(phone) <= 60),
  company text check (length(company) <= 200),
  service text check (length(service) <= 100),
  budget text check (length(budget) <= 60),
  message text check (length(message) <= 5000),
  status text not null default 'new' check (status in ('new', 'contacted', 'closed')),
  created_at timestamptz not null default now()
);

create table public.subscribers (
  id bigint generated always as identity primary key,
  email text not null unique check (length(email) <= 200 and email like '%@%'),
  created_at timestamptz not null default now()
);

-- Editable content ------------------------------------------------------------
create table public.insights (
  id bigint generated always as identity primary key,
  slug text not null unique,
  title text not null,
  category text not null default '',
  excerpt text not null default '',
  image text not null default '',
  date text not null default '',
  service text not null default '',
  cta text not null default '',
  content text not null default '',
  featured boolean not null default false,
  published boolean not null default true,
  position int not null default 0,
  created_at timestamptz not null default now()
);

create table public.works (
  id bigint generated always as identity primary key,
  slug text not null unique,
  title text not null,
  category text not null default '',
  url text not null default '',
  about text not null default '',
  brief text not null default '',
  did text[] not null default '{}',
  overview text not null default '',
  design text not null default '',
  tech text not null default '',
  outcome text not null default '',
  video text not null default '',
  poster text not null default '',
  image text not null default '',
  published boolean not null default true,
  position int not null default 0,
  created_at timestamptz not null default now()
);

-- Visitor statistics (no IP addresses are stored) -------------------------------
create table public.page_views (
  id bigint generated always as identity primary key,
  visitor text not null check (length(visitor) <= 64),
  path text not null check (length(path) <= 300),
  seconds int not null default 0 check (seconds between 0 and 3600),
  country text check (length(country) <= 8),
  region text check (length(region) <= 100),
  city text check (length(city) <= 100),
  referrer text check (length(referrer) <= 200),
  created_at timestamptz not null default now()
);
create index on public.page_views (created_at);

create function public.overview_stats(days int default 30) returns json
language plpgsql stable security definer set search_path = public as $$
declare since timestamptz := now() - make_interval(days => days);
begin
  if not can('overview') then raise exception 'not allowed'; end if;
  return (
    with v as (select * from page_views where created_at >= since)
    select json_build_object(
      'visitors', (select count(distinct visitor) from v),
      'views',    (select count(*) from v),
      'avgSeconds', (select coalesce(round(avg(seconds)), 0) from v),
      'pages', (select coalesce(json_agg(t), '[]') from (select path as label, count(*) as views, sum(seconds) as seconds from v group by path order by sum(seconds) desc limit 15) t),
      'regions', (select coalesce(json_agg(t), '[]') from (select concat_ws(', ', nullif(city, ''), nullif(region, ''), coalesce(nullif(country, ''), 'Unknown')) as label, count(distinct visitor) as views from v group by 1 order by 2 desc limit 15) t),
      'referrers', (select coalesce(json_agg(t), '[]') from (select coalesce(nullif(referrer, ''), 'Direct') as label, count(distinct visitor) as views from v group by 1 order by 2 desc limit 10) t),
      'daily', (select coalesce(json_agg(t), '[]') from (select to_char(created_at at time zone 'Asia/Kolkata', 'YYYY-MM-DD') as label, count(distinct visitor) as views from v group by 1 order by 1) t)
    )
  );
end $$;

-- Row level security: the public key can only do what is listed here ------------
alter table public.profiles    enable row level security;
alter table public.enquiries   enable row level security;
alter table public.subscribers enable row level security;
alter table public.insights    enable row level security;
alter table public.works       enable row level security;
alter table public.page_views  enable row level security;

-- profiles are written only by the server (service role key)
create policy "own profile or admin" on public.profiles for select to authenticated
  using (id = auth.uid() or exists (select 1 where public.can('users')));

create policy "anyone can enquire"   on public.enquiries for insert to anon, authenticated with check (status = 'new');
create policy "staff manage"         on public.enquiries for all to authenticated using (public.can('enquiries')) with check (public.can('enquiries'));

create policy "anyone can subscribe" on public.subscribers for insert to anon, authenticated with check (true);
create policy "staff manage"         on public.subscribers for all to authenticated using (public.can('subscribers')) with check (public.can('subscribers'));

create policy "public reads published" on public.insights for select to anon, authenticated using (published);
create policy "staff manage"           on public.insights for all to authenticated using (public.can('insights')) with check (public.can('insights'));

create policy "public reads published" on public.works for select to anon, authenticated using (published);
create policy "staff manage"           on public.works for all to authenticated using (public.can('work')) with check (public.can('work'));

create policy "site records views" on public.page_views for insert to anon, authenticated with check (true);

-- Uploaded images and videos ----------------------------------------------------
insert into storage.buckets (id, name, public) values ('media', 'media', true) on conflict (id) do nothing;
create policy "staff upload media" on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and (public.can('insights') or public.can('work')));
