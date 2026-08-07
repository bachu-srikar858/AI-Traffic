"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { Activity, Map, BarChart3, AlertOctagon, Settings, LogOut, Sun, CloudRain, User, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, profile, role, signOut } = useAuth();
  const [temperature, setTemperature] = useState(19.2);
  const [weatherCond, setWeatherCond] = useState("Clear");

  useEffect(() => {
    // Fetch latest weather parameters
    const getLatestWeather = async () => {
      try {
        const res = await fetch("/api/alerts?status=all");
        // Simulated weather updates
        const hours = new Date().getHours();
        if (hours >= 19 || hours <= 6) {
          setTemperature(15.4);
          setWeatherCond("Clear");
        } else {
          setTemperature(20.8);
          setWeatherCond("Cloudy");
        }
      } catch (e) {}
    };
    getLatestWeather();
  }, []);

  const navItems = [
    { name: "Dashboard", href: "/dashboard", icon: Activity },
    { name: "Live Map", href: "/live-map", icon: Map },
    { name: "Analytics", href: "/analytics", icon: BarChart3 },
    { name: "Alerts", href: "/alerts", icon: AlertOctagon },
  ];

  // Restrict to admins and operators
  const isAdminOrOperator = role === "admin" || role === "operator";

  const handleSignOut = async () => {
    await signOut();
    router.push("/login");
  };

  if (!user) return null;

  return (
    <nav className="sticky top-0 z-40 w-full border-b border-white/10 bg-slate-950/80 backdrop-blur-md px-6 py-3 flex items-center justify-between">
      {/* Brand Logo */}
      <div className="flex items-center gap-2">
        <div className="bg-primary/20 p-2 rounded-lg text-primary border border-primary/30">
          <Activity className="h-5 w-5 animate-pulse" />
        </div>
        <span className="font-bold text-lg tracking-wider bg-gradient-to-r from-blue-400 to-indigo-200 bg-clip-text text-transparent">
          TrafficOptima AI
        </span>
      </div>

      {/* Main Navigation Links */}
      <div className="hidden md:flex items-center gap-1">
        {navItems.map((item) => {
          const isActive = pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200",
                isActive
                  ? "bg-primary text-primary-foreground shadow-md"
                  : "text-slate-400 hover:text-slate-100 hover:bg-white/5"
              )}
            >
              <Icon className="h-4 w-4" />
              {item.name}
            </Link>
          );
        })}
        {isAdminOrOperator && (
          <Link
            href="/admin"
            className={cn(
              "flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200",
              pathname.startsWith("/admin")
                ? "bg-primary text-primary-foreground shadow-md"
                : "text-slate-400 hover:text-slate-100 hover:bg-white/5"
            )}
          >
            <ShieldCheck className="h-4 w-4" />
            Control Room
          </Link>
        )}
      </div>

      {/* Right Column: Settings / Weather info / User profiles */}
      <div className="flex items-center gap-4">
        {/* Weather Indicator widget */}
        <div className="hidden sm:flex items-center gap-2 bg-white/5 px-3 py-1.5 rounded-lg border border-white/5 text-xs text-slate-300">
          {weatherCond === "Clear" ? (
            <Sun className="h-3.5 w-3.5 text-amber-500" />
          ) : (
            <CloudRain className="h-3.5 w-3.5 text-blue-400" />
          )}
          <span>
            {weatherCond}: {temperature.toFixed(1)}°C
          </span>
        </div>

        {/* User profile dropdown info */}
        <div className="flex items-center gap-3 border-l border-white/10 pl-4">
          <div className="flex flex-col text-right hidden sm:block">
            <span className="text-xs font-semibold text-slate-200">
              {profile?.full_name || "Guest Operator"}
            </span>
            <span className="text-[10px] text-primary font-bold uppercase tracking-wider">
              {role || "viewer"}
            </span>
          </div>
          <div className="h-8 w-8 rounded-full bg-white/10 flex items-center justify-center text-slate-300 border border-white/20">
            <User className="h-4 w-4" />
          </div>
          <button
            onClick={handleSignOut}
            className="text-slate-500 hover:text-red-400 p-1.5 rounded-lg hover:bg-white/5 transition-all"
            title="Sign Out"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </nav>
  );
}
