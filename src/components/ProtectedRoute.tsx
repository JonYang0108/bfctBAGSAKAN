import { Navigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: ("admin" | "staff" | "vendor")[];
}

const ProtectedRoute = ({ children, allowedRoles }: ProtectedRouteProps) => {
  const { user, role, loading } = useAuth();

  // While auth is initialising, show a full-page spinner.
  // NEVER redirect during loading — that causes the blank/flash screen.
  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-background">
        <div className="h-9 w-9 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        <p className="text-sm text-muted-foreground">Loading your dashboard…</p>
      </div>
    );
  }

  // Auth resolved and there's no logged-in user → go to login
  if (!user) return <Navigate to="/login" replace />;

  const currentRole = role || "vendor";

  // User is logged in but the wrong role for this route → redirect to their dashboard
  if (allowedRoles && !allowedRoles.includes(currentRole)) {
    return <Navigate to={`/dashboard/${currentRole}`} replace />;
  }

  return <>{children}</>;
};

export default ProtectedRoute;
