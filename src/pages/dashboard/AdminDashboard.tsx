import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Bell,
  CreditCard,
  Store,
  TrendingUp,
  Users,
} from "lucide-react";

import AnnouncementStatusBadge from "@/components/announcements/AnnouncementStatusBadge";
import EmailNotificationPanel from "@/components/admin/EmailNotificationPanel";
import DashboardLayout from "@/components/DashboardLayout";
import RecentPaymentsList from "@/components/payments/RecentPaymentsList";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useRealtimeRefresh } from "@/hooks/use-realtime-refresh";
import { announcementService } from "@/services/announcementService";
import { paymentService } from "@/services/paymentService";
import { vendorService } from "@/services/vendorService";
import { stallsApi } from "@/integrations/mongodb/client";
import type { AnnouncementRow, DashboardRecentPayment } from "@/types/domain";

interface AdminDashboardState {
  announcements: AnnouncementRow[];
  available: number;
  maintenance: number;
  occupied: number;
  recentPayments: DashboardRecentPayment[];
  totalStalls: number;
  totalVendors: number;
}

const initialState: AdminDashboardState = {
  announcements: [],
  available: 0,
  maintenance: 0,
  occupied: 0,
  recentPayments: [],
  totalStalls: 0,
  totalVendors: 0,
};

export default function AdminDashboard() {
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [state, setState] = useState<AdminDashboardState>(initialState);

  // Debounce ref to prevent rapid consecutive reloads
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const loadDashboard = useCallback(async () => {
    try {
      setErrorMessage(null);

      const [stalls, validVendors, announcements, recentPayments] =
        await Promise.all([
          stallsApi.getAll(),
          vendorService.getValidVendors(),
          announcementService.listAnnouncements(3),
          paymentService.listRecentPayments(6),
        ]);

      setState((prev) => ({
        ...prev,
        announcements,
        available: (stalls as Array<{ status: string }>).filter(
          (stall) => stall.status === "available",
        ).length,
        maintenance: (stalls as Array<{ status: string }>).filter(
          (stall) => stall.status === "maintenance",
        ).length,
        occupied: (stalls as Array<{ status: string }>).filter(
          (stall) => stall.status === "occupied",
        ).length,
        recentPayments,
        totalStalls: stalls.length,
        totalVendors: validVendors.length,
      }));
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Failed to load admin dashboard.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  // Optimized: Debounced load function to prevent rapid successive calls
  const debouncedLoadDashboard = useCallback(() => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    debounceTimerRef.current = setTimeout(() => {
      void loadDashboard();
    }, 300);
  }, [loadDashboard]);

  useEffect(() => {
    void loadDashboard();

    // Cleanup timer on unmount
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [loadDashboard]);

  // Optimized: Use debounced function to prevent rapid refreshes
  useRealtimeRefresh({
    table: "payments"
  });

  useRealtimeRefresh({
    table: "announcements"
  });

  useRealtimeRefresh({
    table: "stalls"
  });

  // Real-time sync for vendor changes (add/approve vendors)
  useRealtimeRefresh({
    table: "profiles"
  });

  const statCards = [
    {
      color: "text-primary",
      icon: Store,
      label: "Total Stalls",
      value: state.totalStalls,
    },
    {
      color: "text-secondary",
      icon: TrendingUp,
      label: "Occupied",
      value: state.occupied,
    },
    {
      color: "text-primary",
      icon: Store,
      label: "Available",
      value: state.available,
    },
    {
      color: "text-destructive",
      icon: AlertTriangle,
      label: "Maintenance",
      value: state.maintenance,
    },
    {
      color: "text-primary",
      icon: Users,
      label: "Active Vendors",
      value: state.totalVendors,
    },
    {
      color: "text-secondary",
      icon: CreditCard,
      label: "Recent Payments",
      value: state.recentPayments.length,
    },
  ];

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold text-foreground">
              Admin Dashboard
            </h1>
            <p className="text-sm text-muted-foreground">
              Manage marketplace activity, vendor communications, and
              collections.
            </p>
          </div>
          <EmailNotificationPanel />
        </div>

        {errorMessage ? (
          <Card className="p-4 text-sm text-destructive">{errorMessage}</Card>
        ) : null}

        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
          {statCards.map((card) => (
            <Card key={card.label} className="p-4 shadow-card">
              {loading ? (
                <Skeleton className="h-16 w-full" />
              ) : (
                <>
                  <card.icon className={`mb-2 h-5 w-5 ${card.color}`} />
                  <p className="font-display text-2xl font-bold text-foreground">
                    {card.value}
                  </p>
                  <p className="text-xs text-muted-foreground">{card.label}</p>
                </>
              )}
            </Card>
          ))}
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="p-6 shadow-card">
            <h2 className="mb-4 flex items-center gap-2 font-display font-semibold text-foreground">
              <Bell className="h-4 w-4 text-primary" />
              Recent Announcements
            </h2>

            {loading ? (
              <div className="space-y-3">
                {Array.from({ length: 3 }).map((_, index) => (
                  <Skeleton key={index} className="h-20 w-full" />
                ))}
              </div>
            ) : state.announcements.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border bg-muted/30 px-6 py-10 text-center text-sm text-muted-foreground">
                No announcements available.
              </div>
            ) : (
              <div className="space-y-3">
                {state.announcements.map((announcement) => (
                  <div
                    key={announcement.id}
                    className="rounded-xl border border-border bg-muted/40 p-4"
                  >
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-foreground">
                        {announcement.title}
                      </p>
                      <AnnouncementStatusBadge
                        status={announcement.status}
                        type={announcement.type}
                      />
                    </div>
                    <p className="text-sm text-muted-foreground line-clamp-3">
                      {announcement.content}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <RecentPaymentsList
            title="Recent Payments"
            items={state.recentPayments}
            loading={loading}
            emptyCopy="No payments recorded yet."
          />
        </div>
      </div>
    </DashboardLayout>
  );
}
