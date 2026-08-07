"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { User, Session } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import { UserProfile } from "@/types";

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  session: Session | null;
  loading: boolean;
  role: "admin" | "operator" | "viewer" | null;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  profile: null,
  session: null,
  loading: true,
  role: null,
  signOut: async () => {},
  refreshProfile: async () => {},
});

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchProfile = async (uid: string) => {
    try {
      const { data, error } = await supabase
        .from("users")
        .select("*")
        .eq("id", uid)
        .single();
      
      if (!error && data) {
        setProfile(data as UserProfile);
      } else {
        // Fallback profile if record is missing temporarily or database sync trigger lags
        setProfile({
          id: uid,
          email: user?.email || "",
          full_name: "Anonymous User",
          role: "viewer",
          created_at: new Date().toISOString()
        });
      }
    } catch (e) {
      console.error("Error fetching user profile:", e);
    }
  };

  const refreshProfile = async () => {
    if (user?.id) {
      await fetchProfile(user.id);
    }
  };

  useEffect(() => {
    // 1. Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        setSession(session);
        const currentUser = session.user;
        setUser(currentUser);
        fetchProfile(currentUser.id).finally(() => setLoading(false));
      } else {
        // Fallback: Check local storage for mock session bypass
        try {
          const mockToken = localStorage.getItem("supabase.auth.token");
          if (mockToken) {
            const parsed = JSON.parse(mockToken);
            if (parsed.user) {
              setSession(parsed);
              setUser(parsed.user);
              setProfile({
                id: parsed.user.id,
                email: parsed.user.email,
                full_name: parsed.user.user_metadata.full_name || "Demo Operator",
                role: parsed.user.user_metadata.role || "admin",
                created_at: new Date().toISOString()
              });
              setLoading(false);
              return;
            }
          }
        } catch (e) {
          console.error("Failed to parse mock session:", e);
        }
        setLoading(false);
      }
    });

    // 2. Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, currentSession) => {
        if (currentSession) {
          setSession(currentSession);
          const currentUser = currentSession.user;
          setUser(currentUser);
          setLoading(true);
          await fetchProfile(currentUser.id);
          setLoading(false);
        } else {
          // If logged out but a mock token remains, check if we should keep it
          const mockToken = localStorage.getItem("supabase.auth.token");
          if (!mockToken) {
            setSession(null);
            setUser(null);
            setProfile(null);
          }
          setLoading(false);
        }
      }
    );

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const signOut = async () => {
    setLoading(true);
    try {
      await supabase.auth.signOut();
    } catch (e) {}
    localStorage.removeItem("supabase.auth.token");
    setUser(null);
    setProfile(null);
    setSession(null);
    setLoading(false);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        session,
        loading,
        role: profile ? profile.role : null,
        signOut,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
export default AuthProvider;
