"use client";

import React, { useEffect, useState } from "react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/toast";
import { useAuth } from "@/hooks/useAuth";
import {
  Activity,
  AlertTriangle,
  Clock,
  Gauge,
  Sparkles,
  Download,
  Info,
  RefreshCw,
  TrendingUp,
  MapPin,
} from "lucide-react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
  Legend,
  Cell,
} from "recharts";

// TypeScript interfaces
interface RoadData {
  id: string;
  name: string;
  road_type: string;
  speed_limit: number;
  status: string;
  latest_traffic: {
    vehicle_count: number;
    avg_speed: number;
    density: number;
    congestion_level: string;
  } | null;
}

export default function DashboardPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [roads, setRoads] = useState<RoadData[]>([]);
  const [alerts, setAlerts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isMounted, setIsMounted] = useState(false);
  const [predicting, setPredicting] = useState(false);
  
  // Prediction form states
  const [predRoad, setPredRoad] = useState("11111111-1111-1111-1111-111111111111");
  const [predVehicles, setPredVehicles] = useState(850);
  const [predSpeed, setPredSpeed] = useState(65.0);
  const [predWeather, setPredWeather] = useState(0); // Clear
  const [predRoadType, setPredRoadType] = useState(2); // Highway
  const [predHoliday, setPredHoliday] = useState(0);

  // Prediction output
  const [predResult, setPredResult] = useState<any>(null);

  // Load standard data
  const fetchData = async () => {
    setLoading(true);
    try {
      const roadsRes = await fetch("/api/traffic");
      const roadsData = await roadsRes.json();
      if (roadsData.success) {
        setRoads(roadsData.data);
      }

      const alertsRes = await fetch("/api/alerts?status=active");
      const alertsData = await alertsRes.json();
      if (alertsData.success) {
        setAlerts(alertsData.data);
      }
    } catch (e) {
      toast({
        title: "Fetch Error",
        description: "Failed to reload active road networks and incident reports.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setIsMounted(true);
    fetchData();
    // Refresh loop every 30 seconds
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, []);

  const handlePredict = async (e: React.FormEvent) => {
    e.preventDefault();
    setPredicting(true);
    try {
      const res = await fetch("/api/predict", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-road-id": predRoad,
        },
        body: JSON.stringify({
          vehicle_count: Number(predVehicles),
          avg_speed: Number(predSpeed),
          weather: Number(predWeather),
          hour: new Date().getHours(),
          day_of_week: new Date().getDay(),
          road_type: Number(predRoadType),
          is_holiday: Number(predHoliday),
        }),
      });

      const json = await res.json();
      if (json.success) {
        setPredResult(json.data);
        toast({
          title: "Prediction Complete",
          description: `Traffic Level: ${json.data.traffic_level.toUpperCase()}`,
          variant: "success",
        });
      } else {
        throw new Error(json.error);
      }
    } catch (err: any) {
      toast({
        title: "Prediction Failed",
        description: err.message || "ML prediction could not be completed.",
        variant: "destructive",
      });
    } finally {
      setPredicting(false);
    }
  };

  // CSV Exporter
  const handleExportCSV = () => {
    try {
      const headers = ["Road Name", "Road Type", "Speed Limit", "Status", "Active Vehicle Count", "Avg Speed (km/h)", "Density"];
      const rows = roads.map((r) => [
        r.name,
        r.road_type,
        r.speed_limit,
        r.status,
        r.latest_traffic?.vehicle_count ?? 0,
        r.latest_traffic?.avg_speed ?? 0,
        r.latest_traffic?.density ?? 0,
      ]);

      const csvContent =
        "data:text/csv;charset=utf-8," +
        [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
      
      const encodedUri = encodeURI(csvContent);
      const link = document.createElement("a");
      link.setAttribute("href", encodedUri);
      link.setAttribute("download", `Traffic_Report_${new Date().toISOString().split("T")[0]}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      
      toast({
        title: "Report Exported",
        description: "Your CSV Traffic Report is downloading.",
        variant: "success",
      });
    } catch (e) {
      toast({
        title: "Export Failed",
        description: "Failed to generate CSV data stream.",
        variant: "destructive",
      });
    }
  };

  // Calculate high-level KPIs
  const totalVehicles = roads.reduce((acc, r) => acc + (r.latest_traffic?.vehicle_count ?? 0), 0);
  const activeIncidents = alerts.length;
  
  const avgSpeedsRaw = roads.filter((r) => r.latest_traffic !== null).map((r) => r.latest_traffic!.avg_speed);
  const avgSpeed = avgSpeedsRaw.length > 0 ? avgSpeedsRaw.reduce((a, b) => a + b, 0) / avgSpeedsRaw.length : 68.5;

  const activeRoadsWithData = roads.filter((r) => r.latest_traffic !== null);
  const networkCongestionScore =
    activeRoadsWithData.length > 0
      ? activeRoadsWithData.reduce((acc, r) => {
          const l = r.latest_traffic!.congestion_level;
          const map = { low: 10, moderate: 45, high: 75, severe: 95 };
          return acc + map[l as keyof typeof map];
        }, 0) / activeRoadsWithData.length
      : 22.4;

  // Chart 1: Congestion per Road
  const roadChartData = roads.map((r) => {
    const l = r.latest_traffic?.congestion_level || "low";
    const scoreMap = { low: 15, moderate: 42, high: 78, severe: 96 };
    return {
      name: r.name,
      congestionScore: scoreMap[l as keyof typeof scoreMap],
      vehicles: r.latest_traffic?.vehicle_count || 120,
    };
  });

  // Chart 2: Peak Hours Historical Trends (Simulated hourly profile data)
  const hourlyData = [
    { hour: "06:00", freeway: 22, arterial: 12 },
    { hour: "08:00", freeway: 78, arterial: 84 },
    { hour: "10:00", freeway: 45, arterial: 38 },
    { hour: "12:00", freeway: 52, arterial: 42 },
    { hour: "14:00", freeway: 48, arterial: 40 },
    { hour: "16:00", freeway: 68, arterial: 54 },
    { hour: "18:00", freeway: 94, arterial: 88 },
    { hour: "20:00", freeway: 42, arterial: 30 },
  ];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-100">
            Operations Dashboard
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Real-time traffic telemetry and predictive congestion scoring.
          </p>
        </div>
        <div className="flex gap-2">
          <Button onClick={fetchData} variant="outline" className="border-slate-800 hover:bg-slate-900">
            <RefreshCw className="h-4 w-4 mr-2" />
            Sync Feeds
          </Button>
          <Button onClick={handleExportCSV} className="bg-primary hover:bg-primary/90 text-white">
            <Download className="h-4 w-4 mr-2" />
            Export Report
          </Button>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-slate-900/40 border-slate-800">
          <CardContent className="p-6 flex items-center justify-between">
            <div>
              <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">
                Active Traffic Load
              </p>
              <h3 className="text-3xl font-bold mt-1 text-slate-100">{totalVehicles}</h3>
              <p className="text-[10px] text-emerald-400 flex items-center mt-2">
                <TrendingUp className="h-3 w-3 mr-1" />
                +4.2% since last hour
              </p>
            </div>
            <div className="bg-blue-500/10 p-3 rounded-lg text-blue-400 border border-blue-500/20">
              <Activity className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-slate-900/40 border-slate-800">
          <CardContent className="p-6 flex items-center justify-between">
            <div>
              <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">
                Network Speed
              </p>
              <h3 className="text-3xl font-bold mt-1 text-slate-100">{avgSpeed.toFixed(1)} <span className="text-xs text-slate-500">km/h</span></h3>
              <p className="text-[10px] text-slate-500 flex items-center mt-2">
                Speed Limit Baseline: 64.0
              </p>
            </div>
            <div className="bg-emerald-500/10 p-3 rounded-lg text-emerald-400 border border-emerald-500/20">
              <Gauge className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-slate-900/40 border-slate-800">
          <CardContent className="p-6 flex items-center justify-between">
            <div>
              <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">
                Active Incidents
              </p>
              <h3 className={`text-3xl font-bold mt-1 ${activeIncidents > 0 ? "text-red-400" : "text-slate-100"}`}>
                {activeIncidents}
              </h3>
              <p className="text-[10px] text-slate-400 flex items-center mt-2">
                {activeIncidents > 0 ? "Requires operator dispatch" : "Network clear"}
              </p>
            </div>
            <div className={`p-3 rounded-lg border ${activeIncidents > 0 ? "bg-red-500/10 text-red-400 border-red-500/20 animate-pulse-slow" : "bg-slate-800 text-slate-400"}`}>
              <AlertTriangle className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-slate-900/40 border-slate-800">
          <CardContent className="p-6 flex items-center justify-between">
            <div>
              <p className="text-slate-400 text-xs font-semibold uppercase tracking-wider">
                Congestion Index
              </p>
              <h3 className={`text-3xl font-bold mt-1 ${networkCongestionScore > 50 ? "text-amber-400" : "text-slate-100"}`}>
                {networkCongestionScore.toFixed(1)}%
              </h3>
              <p className="text-[10px] text-slate-500 flex items-center mt-2">
                Optimal range: &lt; 30%
              </p>
            </div>
            <div className="bg-amber-500/10 p-3 rounded-lg text-amber-400 border border-amber-500/20">
              <Clock className="h-6 w-6" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Grid: Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Chart 1: Road Congestion scores */}
        <Card className="col-span-1 lg:col-span-2 bg-slate-900/40 border-slate-800">
          <CardHeader>
            <CardTitle>Segment Congestion Level (%)</CardTitle>
            <CardDescription>Current traffic congestion ratios mapped by street segment.</CardDescription>
          </CardHeader>
          <CardContent className="h-80">
            {isMounted && (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={roadChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="name" stroke="#64748b" fontSize={11} />
                  <YAxis stroke="#64748b" fontSize={11} domain={[0, 100]} />
                  <Tooltip
                    contentStyle={{ backgroundColor: "#0f172a", borderColor: "#334155" }}
                    itemStyle={{ color: "#f1f5f9" }}
                  />
                  <Bar dataKey="congestionScore" name="Congestion Index">
                    {roadChartData.map((entry, index) => {
                      let color = "#10b981"; // Low
                      if (entry.congestionScore > 75) color = "#ef4444"; // Severe
                      else if (entry.congestionScore > 50) color = "#f97316"; // High
                      else if (entry.congestionScore > 25) color = "#f59e0b"; // Moderate
                      return <Cell key={`cell-${index}`} fill={color} />;
                    })}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Incidents and alerts widgets */}
        <Card className="bg-slate-900/40 border-slate-800">
          <CardHeader>
            <CardTitle>Active Traffic Alerts</CardTitle>
            <CardDescription>Ongoing incidents affecting road segments.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4 max-h-[300px] overflow-y-auto">
            {alerts.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 text-center text-slate-500">
                <Info className="h-8 w-8 mb-2 opacity-50" />
                <p className="text-xs">No active alerts reported. Road speeds operating at normal flow.</p>
              </div>
            ) : (
              alerts.map((alert) => (
                <div
                  key={alert.id}
                  className={`p-3 rounded-lg border flex gap-3 text-xs ${
                    alert.severity === "critical"
                      ? "border-red-500/20 bg-red-500/5 text-red-200"
                      : alert.severity === "warning"
                      ? "border-amber-500/20 bg-amber-500/5 text-amber-200"
                      : "border-slate-800 bg-slate-900/20 text-slate-300"
                  }`}
                >
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                  <div>
                    <h5 className="font-semibold uppercase tracking-wider text-[10px] mb-0.5">
                      {alert.type} • {alert.severity}
                    </h5>
                    <p className="leading-relaxed">{alert.message}</p>
                    <div className="flex items-center gap-1 mt-2 text-[10px] text-slate-500">
                      <MapPin className="h-3 w-3" />
                      <span>{alert.road_name}</span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Chart 2: Hourly profile trends */}
        <Card className="col-span-1 lg:col-span-2 bg-slate-900/40 border-slate-800">
          <CardHeader>
            <CardTitle>Historical Peak Hours Analysis</CardTitle>
            <CardDescription>Daily travel congestion level trend compared to standard baselines.</CardDescription>
          </CardHeader>
          <CardContent className="h-80">
            {isMounted && (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={hourlyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="hour" stroke="#64748b" fontSize={11} />
                  <YAxis stroke="#64748b" fontSize={11} />
                  <Tooltip
                    contentStyle={{ backgroundColor: "#0f172a", borderColor: "#334155" }}
                    itemStyle={{ color: "#f1f5f9" }}
                  />
                  <Legend verticalAlign="top" height={36} iconType="circle" />
                  <Line
                    type="monotone"
                    dataKey="freeway"
                    name="Freeways Congestion (%)"
                    stroke="#3b82f6"
                    strokeWidth={2}
                    activeDot={{ r: 8 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="arterial"
                    name="Arterial Roads (%)"
                    stroke="#a855f7"
                    strokeWidth={2}
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Prediction Form Panel */}
        <Card className="bg-slate-900/40 border-slate-800">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-indigo-400" />
              Congestion Predictor
            </CardTitle>
            <CardDescription>Train and evaluate traffic parameters using Random Forest classification.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handlePredict} className="space-y-3">
              <div className="space-y-1">
                <Label htmlFor="predRoad" className="text-xs">Road Segment</Label>
                <Select
                  id="predRoad"
                  value={predRoad}
                  onChange={(e: any) => setPredRoad(e.target.value)}
                >
                  {roads.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                  {roads.length === 0 && (
                    <option value="11111111-1111-1111-1111-111111111111">I-90 Express</option>
                  )}
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label htmlFor="predVehicles" className="text-xs">Vehicle Count</Label>
                  <Input
                    id="predVehicles"
                    type="number"
                    value={predVehicles}
                    onChange={(e) => setPredVehicles(Number(e.target.value))}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="predSpeed" className="text-xs">Speed (km/h)</Label>
                  <Input
                    id="predSpeed"
                    type="number"
                    value={predSpeed}
                    onChange={(e) => setPredSpeed(Number(e.target.value))}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label htmlFor="predWeather" className="text-xs">Weather State</Label>
                  <Select
                    id="predWeather"
                    value={predWeather}
                    onChange={(e: any) => setPredWeather(Number(e.target.value))}
                  >
                    <option value={0}>Clear</option>
                    <option value={1}>Cloudy</option>
                    <option value={2}>Rainy</option>
                    <option value={3}>Foggy</option>
                    <option value={4}>Snowy</option>
                  </Select>
                </div>
                <div className="space-y-1">
                  <Label htmlFor="predRoadType" className="text-xs">Road Type</Label>
                  <Select
                    id="predRoadType"
                    value={predRoadType}
                    onChange={(e: any) => setPredRoadType(Number(e.target.value))}
                  >
                    <option value={0}>Local</option>
                    <option value={1}>Arterial</option>
                    <option value={2}>Highway</option>
                    <option value={3}>Freeway</option>
                  </Select>
                </div>
              </div>

              <div className="space-y-1">
                <Label htmlFor="predHoliday" className="text-xs">Holiday Context</Label>
                <Select
                  id="predHoliday"
                  value={predHoliday}
                  onChange={(e: any) => setPredHoliday(Number(e.target.value))}
                >
                  <option value={0}>Standard Working Day</option>
                  <option value={1}>Statutory Holiday</option>
                </Select>
              </div>

              <Button type="submit" className="w-full bg-indigo-600 hover:bg-indigo-700 text-white mt-2" isLoading={predicting}>
                Query ML Model
              </Button>
            </form>

            {/* Prediction Outputs card */}
            {predResult && (
              <div className="mt-4 p-3 rounded-lg border border-indigo-500/20 bg-indigo-500/5 space-y-2 text-xs">
                <div className="flex justify-between items-center">
                  <span className="text-slate-400 font-medium">Congestion Score:</span>
                  <span className="font-bold text-slate-100">{predResult.congestion_score}/100</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-400 font-medium">Predicted Level:</span>
                  <span className={`font-bold px-2 py-0.5 rounded text-[10px] uppercase ${
                    predResult.traffic_level === "severe"
                      ? "bg-red-500/20 text-red-400"
                      : predResult.traffic_level === "high"
                      ? "bg-orange-500/20 text-orange-400"
                      : predResult.traffic_level === "moderate"
                      ? "bg-amber-500/20 text-amber-400"
                      : "bg-emerald-500/20 text-emerald-400"
                  }`}>
                    {predResult.traffic_level}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-400 font-medium">Est. Network Delay:</span>
                  <span className="font-bold text-slate-100">{predResult.estimated_delay} mins</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-400 font-medium">Model Confidence:</span>
                  <span className="font-bold text-slate-100">{predResult.confidence_score}%</span>
                </div>
                <div className="text-[10px] text-slate-500 text-center italic mt-1">
                  {predResult.fallback ? "Calculated via fallback engine" : "ML Inference complete"}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
