"use client";

import React, { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import Navbar from "./Navbar";
import { ErrorBoundary } from "./ErrorBoundary";

export default function LayoutWrapper({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  const isAuthPage = pathname === "/login";

  useEffect(() => {
    if (!loading) {
      if (!user && !isAuthPage) {
        router.replace("/login");
      } else if (user && isAuthPage) {
        router.replace("/dashboard");
      }
    }
  }, [user, loading, isAuthPage, router]);

  if (loading) {
    return (
      <div className="flex h-screen w-screen flex-col items-center justify-center bg-slate-950 text-slate-200">
        <div className="relative flex items-center justify-center">
          <div className="h-16 w-16 animate-spin rounded-full border-4 border-primary/20 border-t-primary" />
          <div className="absolute h-8 w-8 animate-pulse rounded-full bg-primary/10" />
        </div>
        <p className="mt-4 text-xs font-semibold uppercase tracking-widest text-slate-500">
          Optimizing traffic networks...
        </p>
      </div>
    );
  }

  // If unauthorized and trying to access main panel, don't flash UI contents
  if (!user && !isAuthPage) {
    return null;
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col selection:bg-primary selection:text-primary-foreground">
      {/* Background radial overlays */}
      <div className="absolute inset-0 z-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-900/10 via-slate-950 to-slate-950 pointer-events-none" />
      <div className="absolute top-0 right-0 z-0 w-[500px] h-[500px] bg-blue-500/5 blur-[120px] rounded-full pointer-events-none" />
      
      {!isAuthPage && <Navbar />}
      
      <main className="flex-1 relative z-10 p-6 max-w-7xl mx-auto w-full">
        <ErrorBoundary>{children}</ErrorBoundary>
      </main>
    </div>
  );
}
