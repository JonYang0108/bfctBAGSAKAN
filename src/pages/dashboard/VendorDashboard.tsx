import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import DashboardLayout from "@/components/DashboardLayout";
import { Card } from "@/components/ui/card";
import { Store, CreditCard, Bell, CheckCircle, AlertTriangle, Clock, Info } from "lucide-react";

interface Notification {
  id: string;
  title: string;
  message: string;
  type: string;
  is_read: boolean;
  created_at: string;
}

const typeConfig: Record<string, { icon: React.ComponentType<{ className?: string }>; color: string }> = {
  alert: { icon: AlertTriangle, color: "text-destructive" },
  warning: { icon: Clock, color: "text-secondary" },
  system: { icon: Info, color: "text-primary" },
};

const VendorDashboard = () => {
  const { user } = useAuth();
  const [stall, setStall] = useState<Record<string, unknown> | null>(null);
  const [payments, setPayments] = useState<Record<string, unknown>[]>([]);
  const [announcements, setAnnouncements] = useState<Record<string, unknown>[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);

  useEffect(() => {
    if (!user) return;
    const fetchData = async () => {
      const [stallRes, paymentsRes, announcementsRes, notifRes] = await Promise.all([
        supabase.from("stalls").select("*").eq("vendor_id", user.id).single(),
        supabase.from("payments").select("*").eq("vendor_id", user.id).order("created_at", { ascending: false }).limit(5),
        supabase.from("announcements").select("*").order("created_at", { ascending: false }).limit(5),
        supabase.from("notifications").select("*").eq("user_id", user.id).order("created_at", { ascending: false }).limit(10),
      ]);
      setStall(stallRes.data as Record<string, unknown> | null);
      setPayments((paymentsRes.data || []) as Record<string, unknown>[]);
      setAnnouncements((announcementsRes.data || []) as Record<string, unknown>[]);
      setNotifications((notifRes.data || []) as Notification[]);
    };
    fetchData();
  }, [user]);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-foreground">Vendor Dashboard</h1>
          <p className="text-muted-foreground text-sm">View your stall and payments</p>
        </div>

        {/* Notification Card */}
        {notifications.length > 0 && (
          <Card className="p-6 shadow-card border-l-4 border-l-primary">
            <h2 className="font-display font-semibold text-foreground mb-4 flex items-center gap-2">
              <Bell className="h-4 w-4 text-primary" /> Notifications
            </h2>
            <div className="space-y-3 max-h-48 overflow-y-auto">
              {notifications.slice(0, 5).map((n) => {
                const cfg = typeConfig[n.type] || typeConfig.system;
                const Icon = cfg.icon;
                return (
                  <div
                    key={n.id}
                    className={`flex items-start gap-3 p-3 rounded-lg border border-border transition-colors ${
                      n.is_read ? "bg-muted/30" : "bg-muted/60"
                    }`}
                  >
                    <Icon className={`h-4 w-4 mt-0.5 shrink-0 ${cfg.color}`} />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-foreground">{n.title}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">{n.message}</p>
                      <p className="text-xs text-muted-foreground/60 mt-1">
                        {new Date(n.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        )}

        {/* Stall Info */}
        <Card className="p-6 shadow-card">
          <h2 className="font-display font-semibold text-foreground mb-4 flex items-center gap-2">
            <Store className="h-4 w-4 text-primary" /> My Stall
          </h2>
          {stall ? (
            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <p className="text-xs text-muted-foreground">Stall Number</p>
                <p className="font-semibold text-foreground">{String(stall.stall_number)}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Status</p>
                <span className={`inline-flex items-center gap-1 text-sm font-medium ${
                  stall.status === "occupied" ? "text-primary" : "text-secondary"
                }`}>
                  <CheckCircle className="h-3.5 w-3.5" /> {String(stall.status)}
                </span>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Monthly Rent</p>
                <p className="font-semibold text-foreground">₱{String(stall.monthly_rent)}</p>
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No stall assigned yet. Contact admin for stall assignment.</p>
          )}
        </Card>

        <div className="grid lg:grid-cols-2 gap-6">
          <Card className="p-6 shadow-card">
            <h2 className="font-display font-semibold text-foreground mb-4 flex items-center gap-2">
              <CreditCard className="h-4 w-4 text-secondary" /> Payment History
            </h2>
            {payments.length === 0 ? (
              <p className="text-sm text-muted-foreground">No payments recorded.</p>
            ) : (
              <div className="space-y-3">
                {payments.map((p) => (
                  <div key={String(p.id)} className="flex items-center justify-between p-3 rounded-lg bg-muted/50 border border-border">
                    <div>
                      <p className="text-sm font-medium text-foreground">₱{String(p.amount)}</p>
                      <p className="text-xs text-muted-foreground">{String(p.period_month)}/{String(p.period_year)}</p>
                    </div>
                    <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                      p.status === "paid" ? "bg-primary/10 text-primary" : "bg-destructive/10 text-destructive"
                    }`}>
                      {String(p.status)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card className="p-6 shadow-card">
            <h2 className="font-display font-semibold text-foreground mb-4 flex items-center gap-2">
              <Bell className="h-4 w-4 text-primary" /> Announcements
            </h2>
            {announcements.length === 0 ? (
              <p className="text-sm text-muted-foreground">No announcements.</p>
            ) : (
              <div className="space-y-3">
                {announcements.map((a) => (
                  <div key={String(a.id)} className="p-3 rounded-lg bg-muted/50 border border-border">
                    <p className="font-medium text-sm text-foreground">{String(a.title)}</p>
                    <p className="text-xs text-muted-foreground mt-1">{String(a.content)}</p>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default VendorDashboard;
