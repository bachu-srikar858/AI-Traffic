-- Migration file: 20260806000000_initial_schema.sql
-- Create initial schema for AI-Powered Smart Traffic Optimization and Congestion Management System

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- 1. USERS Table (Links to Supabase Auth.users)
create table public.users (
    id uuid references auth.users on delete cascade primary key,
    email text not null unique,
    full_name text,
    role text not null default 'viewer' check (role in ('admin', 'operator', 'viewer')),
    created_at timestamp with time zone default now()
);

-- 2. ROADS Table
create table public.roads (
    id uuid default uuid_generate_v4() primary key,
    name text not null,
    road_type text not null check (road_type in ('highway', 'arterial', 'local', 'freeway')),
    speed_limit integer not null check (speed_limit > 0),
    length_km numeric(5,2) not null check (length_km > 0.0),
    lanes integer not null default 2 check (lanes > 0),
    status text not null default 'open' check (status in ('open', 'congested', 'closed')),
    start_coord numeric[] check (array_length(start_coord, 1) = 2), -- [lat, lng]
    end_coord numeric[] check (array_length(end_coord, 1) = 2), -- [lat, lng]
    created_at timestamp with time zone default now()
);

-- 3. JUNCTIONS Table
create table public.junctions (
    id uuid default uuid_generate_v4() primary key,
    name text not null unique,
    latitude numeric(10, 7) not null,
    longitude numeric(10, 7) not null,
    signal_status text not null default 'green' check (signal_status in ('green', 'yellow', 'red', 'flashing')),
    cycle_time integer default 60 check (cycle_time >= 0),
    last_changed timestamp with time zone default now(),
    created_at timestamp with time zone default now()
);

-- 4. TRAFFIC DATA Table
create table public.traffic_data (
    id uuid default uuid_generate_v4() primary key,
    road_id uuid references public.roads(id) on delete cascade not null,
    vehicle_count integer not null check (vehicle_count >= 0),
    avg_speed numeric(5,2) not null check (avg_speed >= 0.0),
    density numeric(5,2) not null check (density >= 0.0), -- Count per km (calculated)
    congestion_level text not null check (congestion_level in ('low', 'moderate', 'high', 'severe')),
    recorded_at timestamp with time zone default now() not null
);

-- 5. PREDICTIONS Table
create table public.predictions (
    id uuid default uuid_generate_v4() primary key,
    road_id uuid references public.roads(id) on delete cascade not null,
    predicted_at timestamp with time zone not null,
    traffic_level text not null check (traffic_level in ('low', 'moderate', 'high', 'severe')),
    congestion_score numeric(5,2) not null check (congestion_score >= 0.0 and congestion_score <= 100.0),
    estimated_delay_mins integer not null check (estimated_delay_mins >= 0),
    confidence_score numeric(5,2) not null check (confidence_score >= 0.0 and confidence_score <= 100.0),
    created_at timestamp with time zone default now() not null
);

-- 6. ALERTS Table
create table public.alerts (
    id uuid default uuid_generate_v4() primary key,
    road_id uuid references public.roads(id) on delete cascade,
    type text not null check (type in ('congestion', 'accident', 'weather', 'construction', 'general')),
    severity text not null check (severity in ('info', 'warning', 'critical')),
    message text not null,
    status text not null default 'active' check (status in ('active', 'resolved')),
    created_at timestamp with time zone default now() not null,
    resolved_at timestamp with time zone
);

-- 7. ACCIDENTS Table
create table public.accidents (
    id uuid default uuid_generate_v4() primary key,
    road_id uuid references public.roads(id) on delete cascade not null,
    description text not null,
    severity text not null check (severity in ('minor', 'moderate', 'major', 'critical')),
    status text not null default 'active' check (status in ('active', 'cleared')),
    reported_at timestamp with time zone default now() not null,
    cleared_at timestamp with time zone
);

-- 8. WEATHER Table
create table public.weather (
    id uuid default uuid_generate_v4() primary key,
    temperature numeric(4,1) not null,
    rain_intensity numeric(3,1) not null check (rain_intensity >= 0.0), -- mm/hr
    visibility_km numeric(4,1) not null check (visibility_km >= 0.0),
    condition text not null check (condition in ('clear', 'rainy', 'foggy', 'snowy', 'cloudy')),
    recorded_at timestamp with time zone default now() not null
);

-- 9. ADMIN LOGS Table
create table public.admin_logs (
    id uuid default uuid_generate_v4() primary key,
    user_id uuid references public.users(id) on delete set null,
    action text not null,
    details jsonb,
    created_at timestamp with time zone default now() not null
);

-- 10. ANALYTICS Table
create table public.analytics (
    id uuid default uuid_generate_v4() primary key,
    road_id uuid references public.roads(id) on delete cascade not null,
    peak_hour_start integer check (peak_hour_start >= 0 and peak_hour_start <= 23),
    avg_daily_vehicles integer check (avg_daily_vehicles >= 0),
    avg_delay_mins integer check (avg_delay_mins >= 0),
    congestion_percentage numeric(5,2) check (congestion_percentage >= 0.0 and congestion_percentage <= 100.0),
    recorded_date date default current_date not null,
    unique (road_id, recorded_date)
);

-- ==========================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ==========================================

-- Enable RLS on all tables
alter table public.users enable row level security;
alter table public.roads enable row level security;
alter table public.junctions enable row level security;
alter table public.traffic_data enable row level security;
alter table public.predictions enable row level security;
alter table public.alerts enable row level security;
alter table public.accidents enable row level security;
alter table public.weather enable row level security;
alter table public.admin_logs enable row level security;
alter table public.analytics enable row level security;

-- USERS Policies
create policy "Allow all users to view user profile details"
    on public.users for select to authenticated using (true);

create policy "Allow users to update own profile"
    on public.users for update to authenticated
    using (auth.uid() = id)
    with check (auth.uid() = id);

create policy "Allow admins to manage all profiles"
    on public.users for all to authenticated
    using (exists (select 1 from public.users where id = auth.uid() and role = 'admin'));

-- ROADS Policies
create policy "Allow authenticated users to read roads"
    on public.roads for select to authenticated using (true);

create policy "Allow admins/operators to manage roads"
    on public.roads for all to authenticated
    using (exists (select 1 from public.users where id = auth.uid() and role in ('admin', 'operator')));

-- JUNCTIONS Policies
create policy "Allow authenticated users to read junctions"
    on public.junctions for select to authenticated using (true);

create policy "Allow admins/operators to manage junctions"
    on public.junctions for all to authenticated
    using (exists (select 1 from public.users where id = auth.uid() and role in ('admin', 'operator')));

-- TRAFFIC DATA Policies
create policy "Allow authenticated users to read traffic data"
    on public.traffic_data for select to authenticated using (true);

create policy "Allow admins/operators to insert/update traffic data"
    on public.traffic_data for all to authenticated
    using (exists (select 1 from public.users where id = auth.uid() and role in ('admin', 'operator')));

-- PREDICTIONS Policies
create policy "Allow authenticated users to read predictions"
    on public.predictions for select to authenticated using (true);

create policy "Allow admins/operators to manage predictions"
    on public.predictions for all to authenticated
    using (exists (select 1 from public.users where id = auth.uid() and role in ('admin', 'operator')));

-- ALERTS Policies
create policy "Allow authenticated users to read alerts"
    on public.alerts for select to authenticated using (true);

create policy "Allow admins/operators to manage alerts"
    on public.alerts for all to authenticated
    using (exists (select 1 from public.users where id = auth.uid() and role in ('admin', 'operator')));

-- ACCIDENTS Policies
create policy "Allow authenticated users to read accidents"
    on public.accidents for select to authenticated using (true);

create policy "Allow admins/operators to manage accidents"
    on public.accidents for all to authenticated
    using (exists (select 1 from public.users where id = auth.uid() and role in ('admin', 'operator')));

-- WEATHER Policies
create policy "Allow authenticated users to read weather logs"
    on public.weather for select to authenticated using (true);

create policy "Allow admins/operators to log weather"
    on public.weather for all to authenticated
    using (exists (select 1 from public.users where id = auth.uid() and role in ('admin', 'operator')));

-- ADMIN LOGS Policies
create policy "Only admin role can read admin logs"
    on public.admin_logs for select to authenticated
    using (exists (select 1 from public.users where id = auth.uid() and role = 'admin'));

create policy "Allow system components to create admin logs"
    on public.admin_logs for insert to authenticated
    with check (true);

-- ANALYTICS Policies
create policy "Allow authenticated users to view analytics"
    on public.analytics for select to authenticated using (true);

create policy "Allow admins/operators to manage analytics"
    on public.analytics for all to authenticated
    using (exists (select 1 from public.users where id = auth.uid() and role in ('admin', 'operator')));


-- ==========================================
-- INDEXES FOR PERFORMANCE
-- ==========================================
create index idx_traffic_data_road_recorded on public.traffic_data(road_id, recorded_at desc);
create index idx_predictions_road_predicted on public.predictions(road_id, predicted_at desc);
create index idx_alerts_status_severity on public.alerts(status, severity);
create index idx_accidents_road_status on public.accidents(road_id, status);
create index idx_weather_recorded_at on public.weather(recorded_at desc);
create index idx_analytics_road_date on public.analytics(road_id, recorded_date desc);


-- ==========================================
-- AUTOMATION TRIGGERS AND FUNCTIONS
-- ==========================================

-- Trigger function: Create profile inside public.users upon user signup in auth.users
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.users (id, email, full_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data->>'role', 'viewer')
  );
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Trigger function: Update road congestion state when traffic density is high
create or replace function public.update_road_status_from_traffic()
returns trigger as $$
declare
  v_length numeric;
  v_density numeric;
  v_status text;
begin
  select length_km into v_length from public.roads where id = new.road_id;
  if v_length is not null and v_length > 0 then
    v_density := new.vehicle_count / v_length;
    
    -- Determine congestion level and update status
    if new.congestion_level in ('high', 'severe') then
      v_status := 'congested';
    else
      v_status := 'open';
    end if;

    update public.roads
    set status = v_status
    where id = new.road_id;
  end if;
  return new;
end;
$$ language plpgsql security definer;

create trigger on_traffic_data_insert
  after insert on public.traffic_data
  for each row execute procedure public.update_road_status_from_traffic();

-- Trigger function: Audit log configuration modifications
create or replace function public.log_admin_action()
returns trigger as $$
declare
  v_user_id uuid;
  v_action text;
  v_details jsonb;
begin
  v_user_id := auth.uid();
  v_action := tg_op;
  
  if tg_op = 'INSERT' then
    v_details := to_jsonb(new);
  elsif tg_op = 'UPDATE' then
    v_details := jsonb_build_object('old', to_jsonb(old), 'new', to_jsonb(new));
  elsif tg_op = 'DELETE' then
    v_details := to_jsonb(old);
  end if;

  insert into public.admin_logs (user_id, action, details)
  values (v_user_id, tg_table_name || '_' || v_action, v_details);
  
  return new;
end;
$$ language plpgsql security definer;

create trigger audit_roads_changes
  after insert or update or delete on public.roads
  for each row execute procedure public.log_admin_action();

create trigger audit_junctions_changes
  after insert or update or delete on public.junctions
  for each row execute procedure public.log_admin_action();


-- ==========================================
-- STORAGE BUCKETS SETUP
-- ==========================================
-- Inserts the traffic-reports bucket into the Supabase storage bucket catalog.
-- The app can upload monthly/weekly generated traffic reports to this bucket.
insert into storage.buckets (id, name, public)
values ('traffic-reports', 'traffic-reports', true)
on conflict (id) do nothing;

create policy "Allow authenticated users to read reports"
  on storage.objects for select to authenticated
  using (bucket_id = 'traffic-reports');

create policy "Allow admins/operators to manage reports"
  on storage.objects for all to authenticated
  using (bucket_id = 'traffic-reports' and exists (
    select 1 from public.users where id = auth.uid() and role in ('admin', 'operator')
  ));
