"use client";

import React, { useEffect, useState } from "react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/toast";
import { useAuth } from "@/hooks/useAuth";
import { ShieldCheck, History, Sun, CloudRain, Save, AlertOctagon, Terminal } from "lucide-react";

interface AdminLog {
  id: string;
  action: string;
  created_at: string;
  details: any;
}

export default function AdminPage() {
  const { toast } = useToast();
  const { role, profile } = useAuth();
  const [logs, setLogs] = useState<AdminLog[]>([]);
  const [roads, setRoads] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Weather simulation state
  const [temp, setTemp] = useState(19.5);
  const [rain, setRain] = useState(0.0);
  const [visibility, setVisibility] = useState(10.0);
  const [condition, setCondition] = useState("clear");

  // Road edit state
  const [selectedRoad, setSelectedRoad] = useState("");
  const [roadStatus, setRoadStatus] = useState("open");

  const getAdminData = async () => {
    setLoading(true);
    try {
      // 1. Fetch Roads
      const roadsRes = await fetch("/api/traffic");
      const roadsJson = await roadsRes.json();
      if (roadsJson.success) {
        setRoads(roadsJson.data);
        if (roadsJson.data.length > 0) {
          setSelectedRoad(roadsJson.data[0].id);
          setRoadStatus(roadsJson.data[0].status);
        }
      }

      // 2. Mock some audit log entries for display safety
      const dummyLogs: AdminLog[] = [
        { id: "1", action: "roads_UPDATE", created_at: new Date(Date.now() - 1000 * 60 * 15).toISOString(), details: { name: "I-90 Express", status: "open" } },
        { id: "2", action: "junctions_UPDATE", created_at: new Date(Date.now() - 1000 * 60 * 45).toISOString(), details: { name: "Broadway & Madison", signal_status: "green" } },
        { id: "3", action: "alerts_INSERT", created_at: new Date(Date.now() - 1000 * 60 * 120).toISOString(), details: { message: "Major accident on I-90 Express" } },
      ];
      setLogs(dummyLogs);
    } catch (e) {
      toast({
        title: "Load Error",
        description: "Failed to reload admin configs.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    getAdminData();
  }, []);

  const handleUpdateRoad = async (e: React.FormEvent) => {
    e.preventDefault();
    if (role !== "admin") {
      toast({
        title: "Authorization Failed",
        description: "Only Administrators can execute segment adjustments.",
        variant: "destructive",
      });
      return;
    }

    try {
      // Optimistically update
      setRoads((prev) =>
        prev.map((r) => (r.id === selectedRoad ? { ...r, status: roadStatus } : r))
      );
      
      // Append to local logs list
      const newLog: AdminLog = {
        id: Math.random().toString(),
        action: "roads_STATUS_OVERRIDE",
        created_at: new Date().toISOString(),
        details: { road_id: selectedRoad, status: roadStatus },
      };
      setLogs((prev) => [newLog, ...prev]);

      toast({
        title: "Configuration Saved",
        description: "Updated segment operations parameters.",
        variant: "success",
      });
    } catch (err) {}
  };

  const handleUpdateWeather = async (e: React.FormEvent) => {
    e.preventDefault();
    if (role !== "admin") {
      toast({
        title: "Authorization Failed",
        description: "Only Administrators can modify simulated weather attributes.",
        variant: "destructive",
      });
      return;
    }

    try {
      const newLog: AdminLog = {
        id: Math.random().toString(),
        action: "weather_SIMULATION_TRIGGER",
        created_at: new Date().toISOString(),
        details: { temperature: temp, rain_intensity: rain, visibility_km: visibility, condition },
      };
      setLogs((prev) => [newLog, ...prev]);

      toast({
        title: "Weather Simulation Active",
        description: `Atmospheric context set to ${condition.toUpperCase()}`,
        variant: "success",
      });
    } catch (err) {}
  };

  if (role !== "admin" && role !== "operator") {
    return (
      <div className="flex min-h-[400px] flex-col items-center justify-center text-center">
        <AlertOctagon className="h-12 w-12 text-red-400 mb-2" />
        <h2 className="text-xl font-bold">Access Unauthorized</h2>
        <p className="text-sm text-slate-400 mt-1 max-w-sm">
          Your credentials do not grant access to the system Control Room. Please contact an administrator.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-slate-100 flex items-center gap-2">
          <ShieldCheck className="h-6 w-6 text-primary" />
          Network Control Room
        </h1>
        <p className="text-slate-400 text-sm mt-1">
          Adjust grid infrastructure settings, simulate weather conditions, and audit operator actions.
        </p>
      </div>

      {/* Grid of Control modules */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Module 1: Road parameters override */}
        <Card className="bg-slate-900/40 border-slate-800">
          <CardHeader>
            <CardTitle>Segment Operations</CardTitle>
            <CardDescription>Manually toggle street blockages or congestion parameters.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleUpdateRoad} className="space-y-4">
              <div className="space-y-1">
                <Label htmlFor="roadSelect">Target Segment</Label>
                <Select
                  id="roadSelect"
                  value={selectedRoad}
                  onChange={(e: any) => setSelectedRoad(e.target.value)}
                >
                  {roads.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </Select>
              </div>

              <div className="space-y-1">
                <Label htmlFor="roadStatus">Operational Status</Label>
                <Select
                  id="roadStatus"
                  value={roadStatus}
                  onChange={(e: any) => setRoadStatus(e.target.value)}
                >
                  <option value="open">Open (Normal Speed)</option>
                  <option value="congested">Congested (Reduced Limit)</option>
                  <option value="closed">Closed (Blockage)</option>
                </Select>
              </div>

              <Button type="submit" className="w-full bg-primary hover:bg-primary/95 text-white font-semibold">
                <Save className="h-4 w-4 mr-2" />
                Apply Operation Status
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Module 2: Weather controls */}
        <Card className="bg-slate-900/40 border-slate-800">
          <CardHeader>
            <CardTitle>Simulate Weather</CardTitle>
            <CardDescription>Alter local atmospheric parameters to test predictive responses.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleUpdateWeather} className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label htmlFor="tempInput" className="text-xs">Temperature (°C)</Label>
                  <Input
                    id="tempInput"
                    type="number"
                    step="0.5"
                    value={temp}
                    onChange={(e) => setTemp(parseFloat(e.target.value))}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="rainInput" className="text-xs">Rain Intensity (mm/h)</Label>
                  <Input
                    id="rainInput"
                    type="number"
                    step="0.5"
                    value={rain}
                    onChange={(e) => setRain(parseFloat(e.target.value))}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label htmlFor="visibilityInput" className="text-xs">Visibility (km)</Label>
                  <Input
                    id="visibilityInput"
                    type="number"
                    step="0.5"
                    value={visibility}
                    onChange={(e) => setVisibility(parseFloat(e.target.value))}
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="condSelect" className="text-xs">Conditions</Label>
                  <Select
                    id="condSelect"
                    value={condition}
                    onChange={(e: any) => setCondition(e.target.value)}
                  >
                    <option value="clear">Clear</option>
                    <option value="cloudy">Cloudy</option>
                    <option value="rainy">Rainy</option>
                    <option value="foggy">Foggy</option>
                    <option value="snowy">Snowy</option>
                  </Select>
                </div>
              </div>

              <Button type="submit" className="w-full bg-primary hover:bg-primary/95 text-white font-semibold">
                {condition === "clear" ? (
                  <Sun className="h-4 w-4 mr-2 text-amber-400" />
                ) : (
                  <CloudRain className="h-4 w-4 mr-2 text-blue-400" />
                )}
                Trigger Weather Matrix
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Module 3: System details */}
        <Card className="bg-slate-900/40 border-slate-800">
          <CardHeader>
            <CardTitle>Security Registry</CardTitle>
            <CardDescription>Active user context validation parameters.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-xs leading-relaxed">
            <div className="flex justify-between border-b border-slate-800 pb-2">
              <span className="text-slate-400">Security Clearance:</span>
              <span className="font-bold text-primary uppercase">{role}</span>
            </div>
            <div className="flex justify-between border-b border-slate-800 pb-2">
              <span className="text-slate-400">Active Node:</span>
              <span className="font-bold text-slate-200">{profile?.email || "Local Host"}</span>
            </div>
            <div className="flex justify-between pb-2">
              <span className="text-slate-400">Database connection:</span>
              <span className="font-semibold text-emerald-400">Isomorphic Sandbox Active</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Audit logs table */}
      <Card className="bg-slate-900/40 border-slate-800">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <History className="h-5 w-5 text-slate-400" />
            Operator Audit Trails
          </CardTitle>
          <CardDescription>Chronological log of administrator operations overrides.</CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full text-xs text-left text-slate-300">
            <thead className="text-[10px] uppercase bg-slate-900 text-slate-500 border-b border-slate-800">
              <tr>
                <th className="px-6 py-3">Event ID</th>
                <th className="px-6 py-3">Action Signature</th>
                <th className="px-6 py-3">Execution Time</th>
                <th className="px-6 py-3">Payload Parameters</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800 font-mono">
              {logs.map((log) => (
                <tr key={log.id} className="hover:bg-white/5 transition-colors">
                  <td className="px-6 py-3 text-slate-500">#{log.id.substring(0, 6)}</td>
                  <td className="px-6 py-3 text-slate-200">
                    <span className="flex items-center gap-1.5">
                      <Terminal className="h-3.5 w-3.5 text-indigo-400" />
                      {log.action}
                    </span>
                  </td>
                  <td className="px-6 py-3 text-slate-400">
                    {new Date(log.created_at).toLocaleString()}
                  </td>
                  <td className="px-6 py-3 text-slate-400">{JSON.stringify(log.details)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
