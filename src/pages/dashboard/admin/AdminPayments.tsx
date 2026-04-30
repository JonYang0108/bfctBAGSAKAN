import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import DashboardLayout from "@/components/DashboardLayout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { Plus, Search, CreditCard, TrendingUp, AlertTriangle, Clock } from "lucide-react";
import type { Tables } from "@/integrations/supabase/types";

type Payment = Tables<"payments">;
type Profile = Tables<"profiles">;
type Stall = Tables<"stalls">;

const statusColors: Record<string, string> = {
  paid: "bg-primary/10 text-primary",
  pending: "bg-secondary/10 text-secondary",
  overdue: "bg-destructive/10 text-destructive",
};

const AdminPayments = () => {
  const { toast } = useToast();
  const [payments, setPayments] = useState<Payment[]>([]);
  const [vendors, setVendors] = useState<Profile[]>([]);
  const [stalls, setStalls] = useState<Stall[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const now = new Date();
  const [form, setForm] = useState({
    vendor_id: "",
    stall_id: "",
    amount: "",
    period_month: String(now.getMonth() + 1),
    period_year: String(now.getFullYear()),
    status: "paid",
    notes: "",
  });

  const fetchData = async () => {
    setLoading(true);
    const [paymentsRes, vendorsRes, stallsRes] = await Promise.all([
      supabase.from("payments").select("*").order("payment_date", { ascending: false }),
      supabase.from("profiles").select("*"),
      supabase.from("stalls").select("*"),
    ]);
    setPayments(paymentsRes.data || []);
    setVendors(vendorsRes.data || []);
    setStalls(stallsRes.data || []);
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, []);

  const openAdd = () => {
    setForm({ vendor_id: "", stall_id: "", amount: "", period_month: String(now.getMonth() + 1), period_year: String(now.getFullYear()), status: "paid", notes: "" });
    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (!form.vendor_id || !form.stall_id || !form.amount) {
      toast({ title: "Error", description: "Vendor, stall, and amount are required", variant: "destructive" });
      return;
    }
    setSaving(true);
    const { error } = await supabase.from("payments").insert({
      vendor_id: form.vendor_id,
      stall_id: form.stall_id,
      amount: parseFloat(form.amount),
      period_month: parseInt(form.period_month),
      period_year: parseInt(form.period_year),
      status: form.status,
      notes: form.notes || null,
    });
    setSaving(false);
    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Payment recorded" });
      setDialogOpen(false);
      fetchData();
    }
  };

  const updateStatus = async (id: string, status: string) => {
    const { error } = await supabase.from("payments").update({ status }).eq("id", id);
    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      toast({ title: `Status updated to ${status}` });
      fetchData();
    }
  };

  const vendorMap = Object.fromEntries(vendors.map(v => [v.user_id, v]));
  const stallMap = Object.fromEntries(stalls.map(s => [s.id, s]));

  const filtered = payments.filter(p => {
    if (statusFilter !== "all" && p.status !== statusFilter) return false;
    if (search) {
      const vendor = vendorMap[p.vendor_id];
      const q = search.toLowerCase();
      if (!vendor?.full_name.toLowerCase().includes(q)) return false;
    }
    return true;
  });

  const totalCollected = payments.filter(p => p.status === "paid").reduce((s, p) => s + Number(p.amount), 0);
  const totalPending = payments.filter(p => p.status === "pending").reduce((s, p) => s + Number(p.amount), 0);
  const totalOverdue = payments.filter(p => p.status === "overdue").reduce((s, p) => s + Number(p.amount), 0);

  const summaryCards = [
    { label: "Collected", value: `₱${totalCollected.toLocaleString()}`, icon: TrendingUp, color: "text-primary" },
    { label: "Pending", value: `₱${totalPending.toLocaleString()}`, icon: Clock, color: "text-secondary" },
    { label: "Overdue", value: `₱${totalOverdue.toLocaleString()}`, icon: AlertTriangle, color: "text-destructive" },
  ];

  const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-foreground">Payment Tracking</h1>
            <p className="text-sm text-muted-foreground">Record and track vendor payments</p>
          </div>
          <Button onClick={openAdd} className="bg-gradient-primary text-primary-foreground gap-2">
            <Plus className="h-4 w-4" /> Record Payment
          </Button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {summaryCards.map(c => (
            <Card key={c.label} className="p-4 shadow-card flex items-center gap-3">
              <c.icon className={`h-5 w-5 ${c.color}`} />
              <div>
                <p className="text-xl font-bold font-display text-foreground">{c.value}</p>
                <p className="text-xs text-muted-foreground">{c.label}</p>
              </div>
            </Card>
          ))}
        </div>

        <Card className="p-4 shadow-card space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input placeholder="Search by vendor name..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
            </div>
            <Tabs value={statusFilter} onValueChange={setStatusFilter}>
              <TabsList>
                <TabsTrigger value="all">All</TabsTrigger>
                <TabsTrigger value="paid">Paid</TabsTrigger>
                <TabsTrigger value="pending">Pending</TabsTrigger>
                <TabsTrigger value="overdue">Overdue</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>

          {loading ? (
            <div className="space-y-3">{[...Array(5)].map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}</div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <CreditCard className="h-10 w-10 mx-auto mb-3 opacity-40" />
              <p>No payments found</p>
            </div>
          ) : (
            <div className="overflow-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Vendor</TableHead>
                    <TableHead>Stall</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Period</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Method</TableHead>
                    <TableHead>Receipt #</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map(p => (
                    <TableRow key={p.id}>
                      <TableCell className="font-medium">{vendorMap[p.vendor_id]?.full_name || "Unknown"}</TableCell>
                      <TableCell>{stallMap[p.stall_id]?.stall_number || "—"}</TableCell>
                      <TableCell>₱{Number(p.amount).toLocaleString()}</TableCell>
                      <TableCell>{months[p.period_month - 1]} {p.period_year}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className={statusColors[p.status] || ""}>{p.status}</Badge>
                      </TableCell>
                      <TableCell>{new Date(p.payment_date).toLocaleDateString()}</TableCell>
                      <TableCell className="capitalize text-sm">{(p.payment_method || "f2f").replace("_", " ")}</TableCell>
                      <TableCell>{p.receipt_number || "—"}</TableCell>
                      <TableCell className="text-right">
                        <Select value={p.status} onValueChange={v => updateStatus(p.id, v)}>
                          <SelectTrigger className="w-24 h-8 text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="paid">Paid</SelectItem>
                            <SelectItem value="pending">Pending</SelectItem>
                            <SelectItem value="overdue">Overdue</SelectItem>
                          </SelectContent>
                        </Select>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </Card>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Record Payment</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-2">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Vendor *</Label>
                <Select value={form.vendor_id} onValueChange={v => setForm(f => ({ ...f, vendor_id: v }))}>
                  <SelectTrigger><SelectValue placeholder="Select vendor" /></SelectTrigger>
                  <SelectContent>
                    {vendors.map(v => (
                      <SelectItem key={v.user_id} value={v.user_id}>{v.full_name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Stall *</Label>
                <Select value={form.stall_id} onValueChange={v => setForm(f => ({ ...f, stall_id: v }))}>
                  <SelectTrigger><SelectValue placeholder="Select stall" /></SelectTrigger>
                  <SelectContent>
                    {stalls.map(s => (
                      <SelectItem key={s.id} value={s.id}>{s.stall_number}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label>Amount (₱) *</Label>
                <Input type="number" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} />
              </div>
              <div className="space-y-2">
                <Label>Month</Label>
                <Select value={form.period_month} onValueChange={v => setForm(f => ({ ...f, period_month: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {months.map((m, i) => (
                      <SelectItem key={i} value={String(i + 1)}>{m}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Year</Label>
                <Input type="number" value={form.period_year} onChange={e => setForm(f => ({ ...f, period_year: e.target.value }))} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Status</Label>
                <Select value={form.status} onValueChange={v => setForm(f => ({ ...f, status: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="paid">Paid</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="overdue">Overdue</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Notes</Label>
                <Input value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleSave} disabled={saving} className="bg-gradient-primary text-primary-foreground">
              {saving ? "Saving..." : "Record Payment"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
};

export default AdminPayments;
