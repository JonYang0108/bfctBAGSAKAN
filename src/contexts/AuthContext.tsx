import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  ReactNode,
  useCallback,
} from "react";
import {
  authApi,
  profilesApi,
  setAuthToken,
  getAuthToken,
  clearAuthToken,
} from "@/integrations/mongodb/client";

type AppRole = "admin" | "staff" | "vendor";

interface User {
  id: string;
  email: string;
}

interface Session {
  access_token: string;
  user: User;
}

interface UserProfile {
  id?: string;
  user_id?: string;
  email?: string;
  full_name?: string;
  role?: string;
  account_status?: string;
  [key: string]: unknown;
}

interface AuthContextType {
  user: User | null;
  session: Session | null;
  role: AppRole | null;
  profile: UserProfile | null;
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
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);

  const initializedRef = useRef(false);

  const fetchProfileAndRole = useCallback(async () => {
    try {
      const profileData = await profilesApi.get();
      const profileObj = profileData as UserProfile;

      setProfile(profileObj || null);

      const dbRole = profileObj?.role as AppRole | undefined;
      const isValidRole =
        dbRole === "admin" || dbRole === "staff" || dbRole === "vendor";

      // Role MUST come ONLY from profiles.role.
      // No default fallback to "vendor" if role is missing/invalid.
      setRole(isValidRole ? dbRole : null);
    } catch (err) {
      console.error("[Auth] Failed to fetch profile:", err);
      setProfile(null);
      setRole(null);
    }
  }, []);

  useEffect(() => {
    let mounted = true;

    const bootstrap = async () => {
      try {
        const token = getAuthToken();

        if (!mounted) return;

        if (token) {
          const userData = await authApi.getCurrentUser();

          const userId = String(userData.user?.id ?? "");
          const userEmail = String(userData.user?.email ?? "");

          setSession({
            access_token: token,
            user: {
              id: userId,
              email: userEmail,
            },
          });

          setUser({
            id: userId,
            email: userEmail,
          });

          await fetchProfileAndRole();
        } else {
          setSession(null);
          setUser(null);
          setRole(null);
          setProfile(null);
        }
      } catch (error) {
        console.error("[AuthContext] Bootstrap error:", error);

        clearAuthToken();
        setAuthToken(null);

        setSession(null);
        setUser(null);
        setRole(null);
        setProfile(null);
      } finally {
        if (mounted) {
          initializedRef.current = true;
          setLoading(false);
        }
      }
    };

    void bootstrap();

    return () => {
      mounted = false;
    };
  }, [fetchProfileAndRole]);

  const signOut = useCallback(async () => {
    try {
      await authApi.logout();
    } finally {
      clearAuthToken();
      setAuthToken(null);
      setUser(null);
      setSession(null);
      setRole(null);
      setProfile(null);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{ user, session, role, profile, loading, signOut }}
    >
      {children}
    </AuthContext.Provider>
  );
};