-- Seed data for AI-Powered Smart Traffic Optimization and Congestion Management System

-- 1. Insert Roads
insert into public.roads (id, name, road_type, speed_limit, length_km, lanes, status, start_coord, end_coord)
values 
  ('11111111-1111-1111-1111-111111111111', 'I-90 Express', 'freeway', 100, 15.5, 4, 'open', '{47.6062, -122.3321}', '{47.6101, -122.1215}'),
  ('22222222-2222-2222-2222-222222222222', 'Broadway Avenue', 'arterial', 50, 4.2, 2, 'open', '{47.5982, -122.3221}', '{47.6254, -122.3219}'),
  ('33333333-3333-3333-3333-333333333333', 'Madison Street', 'arterial', 45, 3.8, 2, 'open', '{47.6041, -122.3361}', '{47.6295, -122.2825}'),
  ('44444444-4444-4444-4444-444444444444', 'Pine Street', 'local', 30, 1.2, 1, 'open', '{47.6112, -122.3382}', '{47.6135, -122.3225}'),
  ('55555555-5555-5555-5555-555555555555', 'Airport Parkway', 'highway', 80, 8.4, 3, 'open', '{47.4435, -122.2961}', '{47.5322, -122.3114}');

-- 2. Insert Junctions
insert into public.junctions (id, name, latitude, longitude, signal_status, cycle_time)
values
  ('a1111111-a111-a111-a111-a11111111111', 'Broadway & Madison', 47.6121, -122.3219, 'green', 90),
  ('a2222222-a222-a222-a222-a22222222222', 'Broadway & Pine', 47.6152, -122.3221, 'red', 60),
  ('a3333333-a333-a333-a333-a33333333333', 'I-90 Exit 10 Ramp', 47.6080, -122.2215, 'yellow', 45),
  ('a4444444-a444-a444-a444-a44444444444', 'Airport Terminal Crossing', 47.4439, -122.2965, 'green', 120);

-- 3. Insert Weather Reports
insert into public.weather (temperature, rain_intensity, visibility_km, condition, recorded_at)
values
  (22.5, 0.0, 10.0, 'clear', now() - interval '6 hours'),
  (20.1, 0.0, 10.0, 'cloudy', now() - interval '5 hours'),
  (18.2, 2.5, 6.0, 'rainy', now() - interval '4 hours'),
  (16.5, 8.0, 3.5, 'rainy', now() - interval '3 hours'),
  (15.0, 1.2, 8.0, 'foggy', now() - interval '2 hours'),
  (17.8, 0.0, 10.0, 'clear', now() - interval '1 hour'),
  (19.2, 0.0, 10.0, 'clear', now());

-- 4. Insert Traffic Data History (For Charts and Prediction training baseline references)
-- Generate realistic hourly profile for I-90 Express (id 11111111...)
insert into public.traffic_data (road_id, vehicle_count, avg_speed, density, congestion_level, recorded_at)
values
  ('11111111-1111-1111-1111-111111111111', 120, 95.0, 7.7, 'low', now() - interval '24 hours'),
  ('11111111-1111-1111-1111-111111111111', 450, 88.0, 29.0, 'moderate', now() - interval '20 hours'),
  ('11111111-1111-1111-1111-111111111111', 1500, 32.5, 96.7, 'high', now() - interval '14 hours'), -- morning peak
  ('11111111-1111-1111-1111-111111111111', 850, 75.0, 54.8, 'moderate', now() - interval '8 hours'),
  ('11111111-1111-1111-1111-111111111111', 1950, 18.0, 125.8, 'severe', now() - interval '4 hours'), -- evening peak
  ('11111111-1111-1111-1111-111111111111', 980, 72.0, 63.2, 'moderate', now() - interval '1 hour'),
  ('11111111-1111-1111-1111-111111111111', 650, 85.0, 41.9, 'low', now());

-- Generate realistic hourly profile for Broadway Avenue (id 22222222...)
insert into public.traffic_data (road_id, vehicle_count, avg_speed, density, congestion_level, recorded_at)
values
  ('22222222-2222-2222-2222-222222222222', 40, 48.0, 9.5, 'low', now() - interval '24 hours'),
  ('22222222-2222-2222-2222-222222222222', 180, 40.0, 42.8, 'moderate', now() - interval '20 hours'),
  ('22222222-2222-2222-2222-222222222222', 380, 15.0, 90.4, 'high', now() - interval '14 hours'),
  ('22222222-2222-2222-2222-222222222222', 200, 38.0, 47.6, 'moderate', now() - interval '8 hours'),
  ('22222222-2222-2222-2222-222222222222', 450, 8.5, 107.1, 'severe', now() - interval '4 hours'),
  ('22222222-2222-2222-2222-222222222222', 150, 42.0, 35.7, 'low', now());

-- Generate realistic hourly profile for Airport Parkway (id 55555555...)
insert into public.traffic_data (road_id, vehicle_count, avg_speed, density, congestion_level, recorded_at)
values
  ('55555555-5555-5555-5555-555555555555', 80, 78.0, 9.5, 'low', now() - interval '24 hours'),
  ('55555555-5555-5555-5555-555555555555', 300, 72.0, 35.7, 'low', now() - interval '20 hours'),
  ('55555555-5555-5555-5555-555555555555', 720, 52.0, 85.7, 'moderate', now() - interval '14 hours'),
  ('55555555-5555-5555-5555-555555555555', 400, 68.0, 47.6, 'low', now() - interval '8 hours'),
  ('55555555-5555-5555-5555-555555555555', 980, 34.0, 116.6, 'high', now() - interval '4 hours'),
  ('55555555-5555-5555-5555-555555555555', 350, 70.0, 41.6, 'low', now());

-- 5. Insert Traffic Predictions
insert into public.predictions (road_id, predicted_at, traffic_level, congestion_score, estimated_delay_mins, confidence_score)
values
  ('11111111-1111-1111-1111-111111111111', now() + interval '1 hour', 'moderate', 48.5, 6, 88.50),
  ('11111111-1111-1111-1111-111111111111', now() + interval '2 hours', 'high', 72.0, 18, 92.10),
  ('22222222-2222-2222-2222-222222222222', now() + interval '1 hour', 'high', 78.4, 14, 85.30),
  ('33333333-3333-3333-3333-333333333333', now() + interval '1 hour', 'moderate', 38.0, 4, 90.00),
  ('55555555-5555-5555-5555-555555555555', now() + interval '1 hour', 'low', 12.5, 0, 95.80);

-- 6. Insert Accidents / Incidents
insert into public.accidents (road_id, description, severity, status, reported_at, cleared_at)
values
  ('11111111-1111-1111-1111-111111111111', 'Multi-car collision on I-90 Westbound near exit 10. Left 2 lanes blocked.', 'major', 'active', now() - interval '45 minutes', null),
  ('22222222-2222-2222-2222-222222222222', 'Fender bender near Broadway & Pine. Vehicles moved to shoulder.', 'minor', 'cleared', now() - interval '3 hours', now() - interval '2 hours'),
  ('33333333-3333-3333-3333-333333333333', 'Disabled bus at Madison & 5th Ave blocking the bus lane.', 'moderate', 'active', now() - interval '20 minutes', null);

-- 7. Insert Traffic Alerts
insert into public.alerts (road_id, type, severity, message, status, created_at, resolved_at)
values
  ('11111111-1111-1111-1111-111111111111', 'accident', 'critical', 'Major accident on I-90 Express Westbound. Expect delays up to 25 mins.', 'active', now() - interval '45 minutes', null),
  ('33333333-3333-3333-3333-333333333333', 'congestion', 'warning', 'Heavy gridlock forming on Madison Street due to bus breakdown.', 'active', now() - interval '20 minutes', null),
  ('22222222-2222-2222-2222-222222222222', 'weather', 'info', 'Wet road surfaces on Broadway Ave. Drive with caution.', 'resolved', now() - interval '4 hours', now() - interval '1 hour');

-- 8. Insert Analytics Rollups
insert into public.analytics (road_id, peak_hour_start, avg_daily_vehicles, avg_delay_mins, congestion_percentage, recorded_date)
values
  ('11111111-1111-1111-1111-111111111111', 17, 24500, 14, 28.50, current_date - interval '1 day'),
  ('22222222-2222-2222-2222-222222222222', 8, 8500, 8, 35.10, current_date - interval '1 day'),
  ('33333333-3333-3333-3333-333333333333', 17, 7200, 5, 18.20, current_date - interval '1 day'),
  ('55555555-5555-5555-5555-555555555555', 16, 15800, 3, 10.40, current_date - interval '1 day');
