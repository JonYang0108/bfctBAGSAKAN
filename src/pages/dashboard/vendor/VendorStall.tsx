import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Store, MapPin, Ruler, CreditCard, FileText, CheckCircle, Clock, AlertTriangle } from "lucide-react";
import type { Tables } from "@/integrations/supabase/types";

const statusConfig: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline"; icon: any }> = {
  occupied: { label: "Occupied", variant: "default", icon: CheckCircle },
  available: { label: "Available", variant: "secondary", icon: Clock },
  maintenance: { label: "Maintenance", variant: "destructive", icon: AlertTriangle },
};

const VendorStall = () => {
  const { user } = useAuth();
  const [stall, setStall] = useState<Tables<"stalls"> | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const fetch = async () => {
      setLoading(true);
      const { data } = await supabase
        .from("stalls")
        .select("*")
        .eq("vendor_id", user.id)
        .single();
      setStall(data);
      setLoading(false);
    };
    fetch();
  }, [user]);

  const status = statusConfig[stall?.status || "available"];

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-foreground">My Stall</h1>
          <p className="text-muted-foreground text-sm">View your assigned stall details</p>
        </div>

        {loading ? (
          <Card className="p-6">
            <div className="animate-pulse space-y-4">
              <div className="h-4 bg-muted rounded w-1/3" />
              <div className="h-4 bg-muted rounded w-1/2" />
              <div className="h-4 bg-muted rounded w-1/4" />
            </div>
          </Card>
        ) : !stall ? (
          <Card className="p-8 text-center">
            <Store className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="font-semibold text-foreground mb-1">No Stall Assigned</h3>
            <p className="text-sm text-muted-foreground">You don't have a stall assigned yet. Please contact the admin for stall assignment.</p>
          </Card>
        ) : (
          <div className="grid gap-6">
            {/* Main Info Card */}
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Store className="h-5 w-5 text-primary" />
                  Stall #{stall.stall_number}
                </CardTitle>
                <Badge variant={status.variant} className="flex items-center gap-1">
                  <status.icon className="h-3 w-3" />
                  {status.label}
                </Badge>
              </CardHeader>
              <CardContent>
                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 pt-2">
                  <div className="flex items-start gap-3">
                    <div className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                      <MapPin className="h-4 w-4 text-primary" />
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Location</p>
                      <p className="font-medium text-foreground text-sm">{stall.location || "Not specified"}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                      <Ruler className="h-4 w-4 text-primary" />
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Size</p>
                      <p className="font-medium text-foreground text-sm capitalize">{stall.size || "Standard"}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                      <CreditCard className="h-4 w-4 text-primary" />
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Monthly Rent</p>
                      <p className="font-medium text-foreground text-sm">₱{Number(stall.monthly_rent).toLocaleString()}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                      <FileText className="h-4 w-4 text-primary" />
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">Notes</p>
                      <p className="font-medium text-foreground text-sm">{stall.notes || "None"}</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default VendorStall;
