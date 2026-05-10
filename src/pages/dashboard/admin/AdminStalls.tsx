import { useEffect, useState } from "react";
import { stallsApi, profilesApi } from "@/integrations/mongodb/client";
import DashboardLayout from "@/components/DashboardLayout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { Plus, Pencil, Trash2, Search, Store } from "lucide-react";

type Stall = {
  id: string;
  stall_number: string;
  location: string | null;
  size: string | null;
  monthly_rent: number;
  status: string;
  vendor_id: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

type Profile = {
  user_id: string;
  full_name: string;
  business_name: string | null;
  email: string;
  account_status: string;
};

const statusColors: Record<string, string> = {
  available: "bg-primary/10 text-primary",
  occupied: "bg-secondary/10 text-secondary",
  maintenance: "bg-destructive/10 text-destructive",
};

const AdminStalls = () => {
  const { toast } = useToast();
  const [stalls, setStalls] = useState<Stall[]>([]);
  const [vendors, setVendors] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Stall | null>(null);
  const [deleting, setDeleting] = useState<Stall | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    stall_number: "",
    location: "",
    size: "standard",
    monthly_rent: "0",
    status: "available",
    vendor_id: "",
    notes: "",
  });

  const fetchData = async () => {
    setLoading(true);
    const [stallsData, vendorsData] = await Promise.all([
      stallsApi.getAll(),
      profilesApi.get(),
    ]);
    setStalls((stallsData ?? []) as Stall[]);
    setVendors((vendorsData ?? []) as unknown as Profile[]);
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const openAdd = () => {
    setEditing(null);
    setForm({
      stall_number: "",
      location: "",
      size: "standard",
      monthly_rent: "0",
      status: "available",
      vendor_id: "",
      notes: "",
    });
    setDialogOpen(true);
  };

  const openEdit = (stall: Stall) => {
    setEditing(stall);
    setForm({
      stall_number: stall.stall_number,
      location: stall.location || "",
      size: stall.size || "standard",
      monthly_rent: String(stall.monthly_rent),
      status: stall.status,
      vendor_id: stall.vendor_id || "",
      notes: stall.notes || "",
    });
    setDialogOpen(true);
  };

  const handleSave = async () => {
    if (!form.stall_number.trim()) {
      toast({
        title: "Error",
        description: "Stall number is required",
        variant: "destructive",
      });
      return;
    }
    setSaving(true);
    const payload = {
      stall_number: form.stall_number,
      location: form.location || undefined,
      size: form.size || undefined,
      monthly_rent: parseFloat(form.monthly_rent) || 0,
      status: form.status,
      vendor_id: form.vendor_id || undefined,
      notes: form.notes || undefined,
    };

    try {
      if (editing) {
        await stallsApi.update(editing.id, payload);
      } else {
        await stallsApi.create(payload);
      }
      toast({ title: editing ? "Stall updated" : "Stall added" });
      setDialogOpen(false);
      fetchData();
    } catch (error) {
      toast({
        title: "Error",
        description:
          error instanceof Error ? error.message : "Failed to save stall",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleting) return;
    try {
      await stallsApi.delete(deleting.id);
      toast({ title: "Stall deleted" });
      fetchData();
    } catch (error) {
      toast({
        title: "Error",
        description:
          error instanceof Error ? error.message : "Failed to delete stall",
        variant: "destructive",
      });
    }
    setDeleteDialogOpen(false);
    setDeleting(null);
  };

  const vendorMap = Object.fromEntries(vendors.map((v) => [v.user_id, v]));

  const filtered = stalls.filter((s) => {
    if (statusFilter !== "all" && s.status !== statusFilter) return false;
    if (search && !s.stall_number.toLowerCase().includes(search.toLowerCase()))
      return false;
    return true;
  });

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-foreground">
              Stall Management
            </h1>
            <p className="text-sm text-muted-foreground">
              Manage all market stalls
            </p>
          </div>
          <Button
            onClick={openAdd}
            className="bg-gradient-primary text-primary-foreground gap-2"
          >
            <Plus className="h-4 w-4" /> Add Stall
          </Button>
        </div>

        <Card className="p-4 shadow-card space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search stall number..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9"
              />
            </div>
            <Tabs value={statusFilter} onValueChange={setStatusFilter}>
              <TabsList>
                <TabsTrigger value="all">All</TabsTrigger>
                <TabsTrigger value="available">Available</TabsTrigger>
                <TabsTrigger value="occupied">Occupied</TabsTrigger>
                <TabsTrigger value="maintenance">Maintenance</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>

          {loading ? (
            <div className="space-y-3">
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Store className="h-10 w-10 mx-auto mb-3 opacity-40" />
              <p>No stalls found</p>
            </div>
          ) : (
            <div className="overflow-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Stall #</TableHead>
                    <TableHead>Location</TableHead>
                    <TableHead>Size</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Rent</TableHead>
                    <TableHead>Vendor</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((s) => (
                    <TableRow key={s.id}>
                      <TableCell className="font-medium">
                        {s.stall_number}
                      </TableCell>
                      <TableCell>{s.location || "—"}</TableCell>
                      <TableCell>{s.size || "—"}</TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={statusColors[s.status] || ""}
                        >
                          {s.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        ₱{Number(s.monthly_rent).toLocaleString()}
                      </TableCell>
                      <TableCell>
                        {s.vendor_id && vendorMap[s.vendor_id]
                          ? vendorMap[s.vendor_id].full_name
                          : "—"}
                      </TableCell>
                      <TableCell className="text-right space-x-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openEdit(s)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => {
                            setDeleting(s);
                            setDeleteDialogOpen(true);
                          }}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </Card>
      </div>

      {/* Add/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editing ? "Edit Stall" : "Add New Stall"}
            </DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-2">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Stall Number *</Label>
                <Input
                  value={form.stall_number}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, stall_number: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-2">
                <Label>Monthly Rent (₱)</Label>
                <Input
                  type="number"
                  value={form.monthly_rent}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, monthly_rent: e.target.value }))
                  }
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Location</Label>
                <Input
                  value={form.location}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, location: e.target.value }))
                  }
                />
              </div>
              <div className="space-y-2">
                <Label>Size</Label>
                <Select
                  value={form.size}
                  onValueChange={(v) => setForm((f) => ({ ...f, size: v }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="small">Small</SelectItem>
                    <SelectItem value="standard">Standard</SelectItem>
                    <SelectItem value="large">Large</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Status</Label>
                <Select
                  value={form.status}
                  onValueChange={(v) => setForm((f) => ({ ...f, status: v }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="available">Available</SelectItem>
                    <SelectItem value="occupied">Occupied</SelectItem>
                    <SelectItem value="maintenance">Maintenance</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Assign Vendor</Label>
                <Select
                  value={form.vendor_id || "none"}
                  onValueChange={(v) =>
                    setForm((f) => ({ ...f, vendor_id: v === "none" ? "" : v }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="None" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">None</SelectItem>
                    {vendors.map((v) => (
                      <SelectItem key={v.user_id} value={v.user_id}>
                        {v.full_name}{" "}
                        {v.business_name ? `(${v.business_name})` : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Notes</Label>
              <Textarea
                value={form.notes}
                onChange={(e) =>
                  setForm((f) => ({ ...f, notes: e.target.value }))
                }
                rows={2}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              disabled={saving}
              className="bg-gradient-primary text-primary-foreground"
            >
              {saving ? "Saving..." : editing ? "Update" : "Add Stall"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Stall</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            Are you sure you want to delete stall{" "}
            <strong>{deleting?.stall_number}</strong>? This action cannot be
            undone.
          </p>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeleteDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDelete}>
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
};

export default AdminStalls;
