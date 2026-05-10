import { useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import DashboardLayout from "@/components/DashboardLayout";
import { Card } from "@/components/ui/card";
import {
  Store,
  CreditCard,
  Bell,
  CheckCircle,
  AlertTriangle,
  Clock,
  Info,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

/* ===================== TYPES ===================== */

interface Stall {
  id: string;
  vendor_id: string;
  stall_number: string;
  status: "occupied" | "available";
  monthly_rent: number;
}

interface Payment {
  id: string;
  amount: number;
  period_month: string;
  period_year: string;
  status: "paid" | "unpaid";
}

interface Announcement {
  id: string;
  title: string;
  content: string;
  created_at?: string;
}

interface Notification {
  id: string;
  title: string;
  message: string;
  type: "alert" | "warning" | "system";
  is_read: boolean;
  created_at: string;
}

/* ===================== CONFIG ===================== */

const typeConfig: Record<
  Notification["type"],
  { icon: React.ComponentType<{ className?: string }>; color: string }
> = {
  alert: { icon: AlertTriangle, color: "text-destructive" },
  warning: { icon: Clock, color: "text-secondary" },
  system: { icon: Info, color: "text-primary" },
};

/* ===================== COMPONENT ===================== */

const VendorDashboard = () => {
  const { user } = useAuth();

  const [stall, setStall] = useState<Stall | null>(null);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);

  useEffect(() => {
    if (!user) return;

    const fetchData = async () => {
      const [{ data: stallsData, error: stallsError }] = await Promise.all([
        supabase.from("stalls").select("*"),
      ]);

      if (stallsError) {
        console.error("[VendorDashboard] stalls error:", stallsError);
        return;
      }

      // Supabase typings are not available for this project stage; normalize defensively.
      const stalls = (stallsData ?? []) as unknown[];
      const vendorStall = stalls.find((s) => {
        if (!s || typeof s !== "object") return false;
        const v = (s as { vendor_id?: unknown }).vendor_id;
        return typeof v === "string" && v === user.id;
      }) as unknown as Stall | undefined;


      if (vendorStall) {
        const normalizedStall: Stall = {
          ...vendorStall,
          status:
            vendorStall.status === "occupied" ||
            vendorStall.status === "available"
              ? vendorStall.status
              : "available",
        };

        setStall(normalizedStall);
      } else {
        setStall(null);
      }

      // TEMP: still mocked until migrated tables exist
      setPayments([]);
      setAnnouncements([]);
      setNotifications([]);
    };

    void fetchData();
  }, [user]);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-foreground">
            Vendor Dashboard
          </h1>
          <p className="text-muted-foreground text-sm">
            View your stall and payments
          </p>
        </div>

        {/* Notifications */}
        {notifications.length > 0 && (
          <Card className="p-6 shadow-card border-l-4 border-l-primary">
            <h2 className="font-display font-semibold mb-4 flex items-center gap-2">
              <Bell className="h-4 w-4 text-primary" /> Notifications
            </h2>

            <div className="space-y-3 max-h-48 overflow-y-auto">
              {notifications.slice(0, 5).map((n) => {
                const cfg = typeConfig[n.type];
                const Icon = cfg.icon;

                return (
                  <div
                    key={n.id}
                    className={`flex items-start gap-3 p-3 rounded-lg border ${
                      n.is_read ? "bg-muted/30" : "bg-muted/60"
                    }`}
                  >
                    <Icon className={`h-4 w-4 mt-0.5 ${cfg.color}`} />
                    <div>
                      <p className="text-sm font-medium">{n.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {n.message}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        )}

        {/* Stall */}
        <Card className="p-6 shadow-card">
          <h2 className="font-display font-semibold mb-4 flex items-center gap-2">
            <Store className="h-4 w-4 text-primary" /> My Stall
          </h2>

          {stall ? (
            <div className="grid sm:grid-cols-3 gap-4">
              <div>
                <p className="text-xs text-muted-foreground">Stall Number</p>
                <p className="font-semibold">{stall.stall_number}</p>
              </div>

              <div>
                <p className="text-xs text-muted-foreground">Status</p>
                <span className="flex items-center gap-1 text-sm font-medium">
                  <CheckCircle className="h-3.5 w-3.5" />
                  {stall.status}
                </span>
              </div>

              <div>
                <p className="text-xs text-muted-foreground">Monthly Rent</p>
                <p className="font-semibold">₱{stall.monthly_rent}</p>
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              No stall assigned yet.
            </p>
          )}
        </Card>

        {/* Payments & Announcements */}
        <div className="grid lg:grid-cols-2 gap-6">
          <Card className="p-6">
            <h2 className="font-semibold flex items-center gap-2 mb-4">
              <CreditCard className="h-4 w-4" /> Payment History
            </h2>

            {payments.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No payments recorded.
              </p>
            ) : (
              payments.map((p) => (
                <div key={p.id} className="p-3 border rounded-lg">
                  <p className="font-medium">₱{p.amount}</p>
                  <p className="text-xs text-muted-foreground">
                    {p.period_month}/{p.period_year}
                  </p>
                </div>
              ))
            )}
          </Card>

          <Card className="p-6">
            <h2 className="font-semibold flex items-center gap-2 mb-4">
              <Bell className="h-4 w-4 text-primary" /> Announcements
            </h2>

            {announcements.length === 0 ? (
              <p className="text-sm text-muted-foreground">No announcements.</p>
            ) : (
              announcements.map((a) => (
                <div key={a.id} className="p-3 border rounded-lg">
                  <p className="font-medium">{a.title}</p>
                  <p className="text-xs text-muted-foreground">{a.content}</p>
                </div>
              ))
            )}
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default VendorDashboard;
