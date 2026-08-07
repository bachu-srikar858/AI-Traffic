export interface UserProfile {
  id: string;
  email: string;
  full_name: string | null;
  role: 'admin' | 'operator' | 'viewer';
  created_at: string;
}

export interface Road {
  id: string;
  name: string;
  road_type: 'highway' | 'arterial' | 'local' | 'freeway';
  speed_limit: number;
  length_km: number;
  lanes: number;
  status: 'open' | 'congested' | 'closed';
  start_coord: [number, number]; // [lat, lng]
  end_coord: [number, number]; // [lat, lng]
  created_at: string;
}

export interface Junction {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  signal_status: 'green' | 'yellow' | 'red' | 'flashing';
  cycle_time: number;
  last_changed: string;
  created_at: string;
}

export interface TrafficData {
  id: string;
  road_id: string;
  vehicle_count: number;
  avg_speed: number;
  density: number;
  congestion_level: 'low' | 'moderate' | 'high' | 'severe';
  recorded_at: string;
}

export interface Prediction {
  id: string;
  road_id: string;
  predicted_at: string;
  traffic_level: 'low' | 'moderate' | 'high' | 'severe';
  congestion_score: number;
  estimated_delay_mins: number;
  confidence_score: number;
  created_at: string;
}

export interface Alert {
  id: string;
  road_id: string | null;
  type: 'congestion' | 'accident' | 'weather' | 'construction' | 'general';
  severity: 'info' | 'warning' | 'critical';
  message: string;
  status: 'active' | 'resolved';
  created_at: string;
  resolved_at: string | null;
}

export interface Accident {
  id: string;
  road_id: string;
  description: string;
  severity: 'minor' | 'moderate' | 'major' | 'critical';
  status: 'active' | 'cleared';
  reported_at: string;
  cleared_at: string | null;
}

export interface Weather {
  id: string;
  temperature: number;
  rain_intensity: number;
  visibility_km: number;
  condition: 'clear' | 'rainy' | 'foggy' | 'snowy' | 'cloudy';
  recorded_at: string;
}

export interface AdminLog {
  id: string;
  user_id: string | null;
  action: string;
  details: any;
  created_at: string;
}

export interface AnalyticsSummary {
  id: string;
  road_id: string;
  peak_hour_start: number;
  avg_daily_vehicles: number;
  avg_delay_mins: number;
  congestion_percentage: number;
  recorded_date: string;
}

export interface DashboardStats {
  totalActiveVehicles: number;
  activeIncidentsCount: number;
  avgSpeedKmh: number;
  overallCongestionIndex: number; // 0 to 100
}
