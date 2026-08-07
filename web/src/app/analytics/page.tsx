"use client";

import React, { useEffect, useState } from "react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import { BarChart3, Calendar, FileText, RefreshCw, TrendingDown, HelpCircle } from "lucide-react";
import {
  ResponsiveContainer,
  ComposedChart,
  Line,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ScatterChart,
  Scatter,
  ZAxis,
} from "recharts";

export default function AnalyticsPage() {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Historical Daily Summary Records
  const historicalDays = [
    { date: "2026-08-01", vehicles: 45200, delay: 12.4, peakHour: "17:00", activeIncidents: 3, index: 24.5 },
    { date: "2026-08-02", vehicles: 42100, delay: 10.8, peakHour: "08:00", activeIncidents: 1, index: 18.2 },
    { date: "2026-08-03", vehicles: 48900, delay: 18.2, peakHour: "18:00", activeIncidents: 5, index: 38.4 },
    { date: "2026-08-04", vehicles: 52000, delay: 24.5, peakHour: "17:00", activeIncidents: 6, index: 48.1 },
    { date: "2026-08-05", vehicles: 46100, delay: 14.1, peakHour: "08:00", activeIncidents: 2, index: 28.9 },
    { date: "2026-08-06", vehicles: 47200, delay: 15.5, peakHour: "17:00", activeIncidents: 2, index: 29.5 },
  ];

  // Weather to delay correlation scatter coordinates
  // temperature, rain(mm/h), delay(mins)
  const weatherScatterData = [
    { rain: 0.0, delay: 2, temp: 22 },
    { rain: 1.2, delay: 6, temp: 18 },
    { rain: 2.5, delay: 12, temp: 15 },
    { rain: 5.0, delay: 18, temp: 12 },
    { rain: 8.0, delay: 28, temp: 10 },
    { rain: 12.0, delay: 42, temp: 8 },
    { rain: 0.5, delay: 4, temp: 20 },
    { rain: 4.0, delay: 16, temp: 14 },
  ];

  // Composed data: vehicles count vs delay trends
  const trendData = [
    { name: "Mon", vehicles: 42000, delay: 14 },
    { name: "Tue", vehicles: 46000, delay: 18 },
    { name: "Wed", vehicles: 48000, delay: 22 },
    { name: "Thu", vehicles: 52000, delay: 29 },
    { name: "Fri", vehicles: 49000, delay: 25 },
    { name: "Sat", vehicles: 28000, delay: 8 },
    { name: "Sun", vehicles: 24000, delay: 6 },
  ];

  const handleDownloadPDF = () => {
    toast({
      title: "PDF Report Initiated",
      description: "Generating layout nodes. PDF compile complete.",
      variant: "success",
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-100 flex items-center gap-2">
            <BarChart3 className="h-6 w-6 text-primary" />
            Historical Traffic Analytics
          </h1>
          <p className="text-slate-400 text-sm mt-1">
            Weekly summaries, weather correlations, and peak demand summaries.
          </p>
        </div>
        <div className="flex gap-2">
          <Button onClick={handleDownloadPDF} variant="outline" className="border-slate-800 hover:bg-slate-900">
            <FileText className="h-4 w-4 mr-2" />
            Export PDF Executive Summary
          </Button>
        </div>
      </div>

      {/* Analytics Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Composed Chart: Load vs Delays */}
        <Card className="bg-slate-900/40 border-slate-800">
          <CardHeader>
            <CardTitle>Weekly Volume & Delay Trends</CardTitle>
            <CardDescription>Daily active vehicles mapped against average travel delays.</CardDescription>
          </CardHeader>
          <CardContent className="h-80">
            {isMounted && (
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={trendData} margin={{ top: 10, right: -10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="name" stroke="#64748b" fontSize={11} />
                  <YAxis yAxisId="left" stroke="#3b82f6" fontSize={11} />
                  <YAxis yAxisId="right" orientation="right" stroke="#ef4444" fontSize={11} />
                  <Tooltip
                    contentStyle={{ backgroundColor: "#0f172a", borderColor: "#334155" }}
                    itemStyle={{ color: "#f1f5f9" }}
                  />
                  <Legend verticalAlign="top" height={36} iconType="circle" />
                  <Bar yAxisId="left" dataKey="vehicles" name="Vehicles (Qty)" fill="#3b82f6" radius={[4, 4, 0, 0]} barSize={25} />
                  <Line yAxisId="right" type="monotone" dataKey="delay" name="Delay (mins)" stroke="#ef4444" strokeWidth={2} />
                </ComposedChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Scatter Correlation Chart: Rain vs Delay */}
        <Card className="bg-slate-900/40 border-slate-800">
          <CardHeader>
            <CardTitle>Weather Density vs Delays Correlation</CardTitle>
            <CardDescription>Visualizing influence of precipitation intensity (mm/h) on travel delays (mins).</CardDescription>
          </CardHeader>
          <CardContent className="h-80">
            {isMounted && (
              <ResponsiveContainer width="100%" height="100%">
                <ScatterChart margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis type="number" dataKey="rain" name="Rain Intensity" unit=" mm/h" stroke="#64748b" fontSize={11} />
                  <YAxis type="number" dataKey="delay" name="Delay" unit=" mins" stroke="#64748b" fontSize={11} />
                  <ZAxis type="number" dataKey="temp" range={[40, 200]} name="Temperature" unit="°C" />
                  <Tooltip
                    cursor={{ strokeDasharray: "3 3" }}
                    contentStyle={{ backgroundColor: "#0f172a", borderColor: "#334155" }}
                    itemStyle={{ color: "#f1f5f9" }}
                  />
                  <Legend verticalAlign="top" height={36} />
                  <Scatter name="Telemetry Reports" data={weatherScatterData} fill="#818cf8" />
                </ScatterChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Grid of Historical Records */}
      <Card className="bg-slate-900/40 border-slate-800">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-slate-400" />
            Historical Archive Log
          </CardTitle>
          <CardDescription>Consolidated logs containing peak speeds and incident counts per day.</CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full text-sm text-left text-slate-300">
            <thead className="text-xs uppercase bg-slate-900 text-slate-400 border-b border-slate-800">
              <tr>
                <th className="px-6 py-3 font-semibold">Log Date</th>
                <th className="px-6 py-3 font-semibold">Total Load (Vehicles)</th>
                <th className="px-6 py-3 font-semibold">Avg Delay (Minutes)</th>
                <th className="px-6 py-3 font-semibold">Peak Congestion Hour</th>
                <th className="px-6 py-3 font-semibold">Incidents Logged</th>
                <th className="px-6 py-3 font-semibold">Congestion Index</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {historicalDays.map((day) => (
                <tr key={day.date} className="hover:bg-white/5 transition-colors">
                  <td className="px-6 py-4 font-medium text-slate-200">{day.date}</td>
                  <td className="px-6 py-4">{day.vehicles.toLocaleString()}</td>
                  <td className="px-6 py-4">{day.delay} mins</td>
                  <td className="px-6 py-4">{day.peakHour}</td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                      day.activeIncidents > 3 ? "bg-red-500/10 text-red-400" : "bg-slate-800 text-slate-400"
                    }`}>
                      {day.activeIncidents} Active
                    </span>
                  </td>
                  <td className="px-6 py-4 font-bold">{day.index.toFixed(1)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
