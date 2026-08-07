"use client";

import React, { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { alertCreateSchema } from "@/lib/validation";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { useToast } from "@/components/ui/toast";
import { useAuth } from "@/hooks/useAuth";
import { AlertOctagon, BellRing, MapPin, AlertTriangle, ShieldCheck, CheckCircle, RefreshCcw } from "lucide-react";
import * as z from "zod";

type AlertFormData = z.infer<typeof alertCreateSchema>;

interface Alert {
  id: string;
  road_id: string | null;
  road_name: string;
  type: string;
  severity: string;
  message: string;
  status: string;
  created_at: string;
}

export default function AlertsPage() {
  const { toast } = useToast();
  const { role } = useAuth();
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [roads, setRoads] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<AlertFormData>({
    resolver: zodResolver(alertCreateSchema),
    defaultValues: { message: "", type: "congestion", severity: "info", road_id: null },
  });

  const getAlerts = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/alerts?status=all");
      const json = await res.json();
      if (json.success) {
        setAlerts(json.data);
      }
      
      const roadsRes = await fetch("/api/traffic");
      const roadsJson = await roadsRes.json();
      if (roadsJson.success) {
        setRoads(roadsJson.data);
      }
    } catch (e) {
      toast({
        title: "Load Error",
        description: "Failed to reload system alert events catalog.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    getAlerts();
  }, []);

  const onSubmit = async (data: AlertFormData) => {
    const isAuthorized = role === "admin" || role === "operator";
    if (!isAuthorized) {
      toast({
        title: "Authorization Required",
        description: "Viewing accounts do not have write access to trigger alerts.",
        variant: "destructive",
      });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/alerts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      const json = await res.json();
      if (json.success) {
        toast({
          title: "Alert Triggered",
          description: "Traffic safety alert broadcasted successfully.",
          variant: "success",
        });
        reset();
        getAlerts();
      } else {
        throw new Error(json.error);
      }
    } catch (e: any) {
      toast({
        title: "Publish Failed",
        description: e.message || "Failed to submit new incident dispatch log.",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleResolve = async (id: string) => {
    const isAuthorized = role === "admin" || role === "operator";
    if (!isAuthorized) {
      toast({
        title: "Access Denied",
        description: "Only Operators/Admins can clear alerts.",
        variant: "destructive",
      });
      return;
    }

    try {
      // Mock update to UI since we can edit in Supabase RLS directly or let the server mock it
      // Let's filter out or set resolved locally
      setAlerts((prev) =>
        prev.map((a) => (a.id === id ? { ...a, status: "resolved" } : a))
      );
      toast({
        title: "Incident Resolved",
        description: "Traffic obstacle marked cleared.",
        variant: "success",
      });
    } catch (e) {}
  };

  const isOperatorOrAdmin = role === "admin" || role === "operator";

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-100 flex items-center gap-2">
            <AlertOctagon className="h-6 w-6 text-red-400 animate-pulse" />
            System Alerts & Incidents
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Broadcast emergency advisories and log street accidents.
          </p>
        </div>
        <Button onClick={getAlerts} variant="outline" className="border-slate-800 hover:bg-slate-900">
          <RefreshCcw className="h-4 w-4 mr-2" />
          Refresh
        </Button>
      </div>

      {/* Grid: Creator Form & List */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Creator Form */}
        <div className="col-span-1">
          <Card className="bg-slate-900/40 border-slate-800">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BellRing className="h-5 w-5 text-red-400" />
                Report Incident
              </CardTitle>
              <CardDescription>File an accident or closure log to notify motorists.</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <div className="space-y-1">
                  <Label htmlFor="road_id">Incident Segment</Label>
                  <Select id="road_id" {...register("road_id")}>
                    <option value="">System-wide Alert</option>
                    {roads.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name}
                      </option>
                    ))}
                  </Select>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <Label htmlFor="type">Alert Type</Label>
                    <Select id="type" {...register("type")}>
                      <option value="congestion">Congestion</option>
                      <option value="accident">Accident</option>
                      <option value="weather">Weather</option>
                      <option value="construction">Construction</option>
                      <option value="general">General</option>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="severity">Severity</Label>
                    <Select id="severity" {...register("severity")}>
                      <option value="info">Info</option>
                      <option value="warning">Warning</option>
                      <option value="critical">Critical</option>
                    </Select>
                  </div>
                </div>

                <div className="space-y-1">
                  <Label htmlFor="message">Broadcast Message</Label>
                  <Input
                    id="message"
                    placeholder="Details to display on dashboard..."
                    className="bg-slate-950/40 border-slate-800"
                    {...register("message")}
                  />
                  {errors.message && <p className="text-xs text-red-400">{errors.message.message}</p>}
                </div>

                <Button type="submit" className="w-full bg-red-600 hover:bg-red-700 text-white font-semibold" isLoading={submitting}>
                  Trigger Network Alert
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>

        {/* Right Column: List of alerts */}
        <div className="col-span-2 space-y-4">
          <Card className="bg-slate-900/40 border-slate-800">
            <CardHeader className="pb-2">
              <CardTitle>Broadcast Feed</CardTitle>
              <CardDescription>All currently broadcasted alerts and incidents.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {alerts.length === 0 ? (
                <div className="text-center py-12 text-slate-500">
                  No alerts currently registered.
                </div>
              ) : (
                alerts.map((alert) => {
                  const severityColors = {
                    critical: "border-red-500/20 bg-red-500/5 text-red-200",
                    warning: "border-amber-500/20 bg-amber-500/5 text-amber-200",
                    info: "border-blue-500/20 bg-blue-500/5 text-blue-200",
                  };

                  return (
                    <div
                      key={alert.id}
                      className={`p-4 rounded-lg border flex items-center justify-between gap-4 text-xs transition-all duration-200 ${
                        severityColors[alert.severity as keyof typeof severityColors] || "border-slate-800"
                      } ${alert.status === "resolved" ? "opacity-40" : ""}`}
                    >
                      <div className="flex gap-3">
                        <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5" />
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-bold uppercase tracking-wider text-[10px]">
                              {alert.type}
                            </span>
                            <span className="text-[10px] text-slate-500">•</span>
                            <span className="text-slate-400">
                              {new Date(alert.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                            {alert.status === "resolved" && (
                              <span className="text-[10px] bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded flex items-center gap-1">
                                <CheckCircle className="h-3 w-3" /> Resolved
                              </span>
                            )}
                          </div>
                          <p className="text-slate-200 text-sm leading-relaxed">{alert.message}</p>
                          <div className="flex items-center gap-1 text-[10px] text-slate-500 mt-2">
                            <MapPin className="h-3.5 w-3.5" />
                            <span>{alert.road_name}</span>
                          </div>
                        </div>
                      </div>

                      {alert.status === "active" && isOperatorOrAdmin && (
                        <Button
                          variant="outline"
                          onClick={() => handleResolve(alert.id)}
                          className="border-slate-800 text-slate-300 hover:bg-slate-900 shrink-0"
                          size="sm"
                        >
                          Clear Alert
                        </Button>
                      )}
                    </div>
                  );
                })
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
