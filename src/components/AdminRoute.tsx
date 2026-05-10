import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";

export default function AdminRoute() {
  const { user, role, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-background">
        <div className="h-9 w-9 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        <p className="text-sm text-muted-foreground">Loading your dashboard…</p>
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;

  if (role !== "admin") {
    // If staff/vendor hits admin routes, send them to their dashboard.
    // (If role is null, this will also redirect; AuthContext/ProtectedRoute should prevent that.)
    return <Navigate to={`/dashboard/${role ?? "vendor"}`} replace />;
  }

  return <Outlet />;
}
