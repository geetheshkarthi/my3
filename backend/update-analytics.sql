-- Detailed analytics: run once in Supabase > SQL Editor. Safe to run again.

alter table public.page_views add column if not exists device text check (length(device) <= 10);
alter table public.page_views add column if not exists scroll int check (scroll between 0 and 100);

create or replace function public.visit_stats(since timestamptz, until timestamptz) returns json
language plpgsql stable security definer set search_path = public as $$
begin
  if not can('overview') then raise exception 'not allowed'; end if;
  return (
    with v as (select * from page_views where created_at >= since and created_at < until)
    select json_build_object(
      'visitors', (select count(distinct visitor) from v),
      'visits',   (select count(*) from v),
      'avgSeconds', (select coalesce(round(avg(seconds)), 0) from v),
      'avgScroll',  (select round(avg(scroll)) from v),
      'pages', (select coalesce(json_agg(t), '[]') from (
          select path, count(*) as visits, sum(seconds) as seconds, round(avg(scroll)) as scroll,
                 count(*) filter (where seconds < 10) as quick
          from v group by path order by count(*) desc limit 100) t),
      'referrers', (select coalesce(json_agg(t), '[]') from (select coalesce(nullif(referrer, ''), 'Direct') as label, count(*) as visits from v group by 1 order by 2 desc limit 15) t),
      'devices',   (select coalesce(json_agg(t), '[]') from (select coalesce(nullif(device, ''), 'Unknown') as label, count(*) as visits from v group by 1 order by 2 desc) t),
      'countries', (select coalesce(json_agg(t), '[]') from (select coalesce(nullif(country, ''), 'Unknown') as label, count(*) as visits from v group by 1 order by 2 desc limit 20) t),
      'places',    (select coalesce(json_agg(t), '[]') from (select concat_ws(', ', nullif(city, ''), nullif(region, ''), nullif(country, '')) as label, count(*) as visits from v where coalesce(city, '') <> '' or coalesce(region, '') <> '' group by 1 order by 2 desc limit 20) t),
      'hours', (select coalesce(json_agg(t), '[]') from (select to_char(created_at at time zone 'Asia/Kolkata', 'HH24":00"') as label, count(*) as visits from v group by 1 order by 2 desc limit 8) t),
      'daily', (select coalesce(json_agg(t), '[]') from (select to_char(created_at at time zone 'Asia/Kolkata', 'YYYY-MM-DD') as label, count(*) as visits from v group by 1 order by 1) t)
    )
  );
end $$;
