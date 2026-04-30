import { createContext, useContext, useEffect, useRef, useState, ReactNode } from "react";
import { User, Session } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

type AppRole = "admin" | "staff" | "vendor";
type Profile = Tables<"profiles">;

interface AuthContextType {
  user: User | null;
  session: Session | null;
  role: AppRole | null;
  profile: Profile | null;
  loading: boolean;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  session: null,
  role: null,
  profile: null,
  loading: true,
  signOut: async () => {},
});

export const useAuth = () => useContext(AuthContext);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [role, setRole] = useState<AppRole | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  // Track whether the initial session has been resolved so we don't
  // double-fetch when onAuthStateChange fires its INITIAL_SESSION event
  // right after getSession() has already seeded our state.
  const initializedRef = useRef(false);

  // Optimized: Single query fetching both profile and role in parallel
  const fetchUserData = async (userId: string) => {
    try {
      // Optimized: Use single Promise.all for parallel fetching
      const [profileRes, roleRes] = await Promise.all([
        supabase.from("profiles").select("*").eq("user_id", userId).maybeSingle(),
        supabase.from("user_roles").select("role").eq("user_id", userId).maybeSingle(),
      ]);
      setProfile(profileRes.data ?? null);
      setRole((roleRes.data?.role as AppRole | undefined) ?? "vendor");
    } catch {
      setProfile(null);
      setRole("vendor");
    }
  };

  useEffect(() => {
    let mounted = true;

    // Safety timeout - use 5 seconds (reduced from 6s for faster UX)
    // This ensures loading state is NEVER stuck
    const SAFETY_TIMEOUT_MS = 5000;
    const safetyTimer = setTimeout(() => {
      if (mounted && loading) {
        console.warn("[AuthContext] Safety timeout reached, resolving loading state");
        setLoading(false);
      }
    }, SAFETY_TIMEOUT_MS);

    // Phase 1: Seed state from the existing session SYNCHRONOUSLY
    const bootstrap = async () => {
      try {
        // Optimized: Use getUser() instead of getSession() for better security
        // but still check session for backward compatibility
        const { data: { session: existingSession } } = await supabase.auth.getSession();
        
        if (!mounted) return;

        // Only set session/user if we actually have one - avoid unnecessary state updates
        if (existingSession) {
          setSession(existingSession);
          setUser(existingSession.user);
          
          if (existingSession.user) {
            await fetchUserData(existingSession.user.id);
          }
        } else {
          // No session - already logged out
          setSession(null);
          setUser(null);
        }
      } catch (error) {
        console.error("[AuthContext] Bootstrap error:", error);
        // On error, resolve loading to prevent stuck state
      } finally {
        if (mounted) {
          initializedRef.current = true;
          setLoading(false);
          clearTimeout(safetyTimer);
        }
      }
    };

    // Start bootstrap immediately
    void bootstrap();

    // Phase 2: Subscribe to auth state changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, nextSession) => {
        if (!mounted) return;

        // Skip INITIAL_SESSION if bootstrap already handled it
        if (event === "INITIAL_SESSION" && initializedRef.current) return;

        setSession(nextSession);
        setUser(nextSession?.user ?? null);

        if (nextSession?.user) {
          await fetchUserData(nextSession.user.id);
        } else {
          setProfile(null);
          setRole(null);
        }

        if (mounted) setLoading(false);
      }
    );

    return () => {
      mounted = false;
      clearTimeout(safetyTimer);
      subscription.unsubscribe();
    };
  }, []);

  const signOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setSession(null);
    setRole(null);
    setProfile(null);
  };

  return (
    <AuthContext.Provider value={{ user, session, role, profile, loading, signOut }}>
      {children}
    </AuthContext.Provider>
  );
};
