import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import DashboardLayout from "@/components/DashboardLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { Search, Trash2, Eye, UserPlus, Users } from "lucide-react";
import { vendorService } from "@/services/vendorService";
import type { Tables } from "@/integrations/supabase/types";

// Status badge styling
const statusStyles: Record<string, string> = {
  active: "border-primary/20 bg-primary/10 text-primary",
  approved: "border-primary/20 bg-primary/10 text-primary",
  suspended: "border-destructive/20 bg-destructive/10 text-destructive",
  inactive: "border-muted/20 bg-muted/10 text-muted-foreground",
};

function AccountStatusBadge({ status }: { status: string | null }) {
  const displayStatus = status ?? "pending";
  const label = status === "inactive" ? "Inactive" : status === "suspended" ? "Suspended" : status === "approved" ? "Approved" : "Active";
  
  return (
    <Badge variant="outline" className={statusStyles[displayStatus] || "border-muted/20 bg-muted/10"}>
      {label}
    </Badge>
  );
}

type Profile = Tables<"profiles">;

const AdminUserManagement = () => {
  const { toast } = useToast();
  const [vendors, setVendors] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [adding, setAdding] = useState(false);
  const [addForm, setAddForm] = useState({
    full_name: "",
    email: "",
    password: "",
    phone: "",
    business_name: "",
    address: "",
  });

  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [viewingVendor, setViewingVendor] = useState<Profile | null>(null);

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deletingVendor, setDeletingVendor] = useState<Profile | null>(null);

const fetchData = async () => {
    setLoading(true);
    // Use vendorService to get ALL vendor profiles with vendor role
    const allProfiles = await vendorService.getAllVendorProfiles();
    
    // Filter out pending status - only show active, approved, suspended, inactive
    const filteredProfiles = allProfiles.filter((profile: Profile) => 
      profile.account_status && profile.account_status !== "pending"
    );
    
    setVendors(filteredProfiles);
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, []);

  const handleAddVendor = async () => {
    if (!addForm.full_name || !addForm.email || !addForm.password) {
      toast({ title: "Error", description: "Name, email, and password are required", variant: "destructive" });
      return;
    }
    setAdding(true);
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email: addForm.email,
      password: addForm.password,
      options: { data: { full_name: addForm.full_name, role: "vendor" } },
    });
    setAdding(false);
    if (authError) {
      toast({ title: "Error", description: authError.message, variant: "destructive" });
      return;
    }
    if (authData.user) {
      toast({ title: "Vendor added successfully" });
      setAddDialogOpen(false);
      setAddForm({ full_name: "", email: "", password: "", phone: "", business_name: "", address: "" });
      fetchData();
    }
  };

  const handleDeleteVendor = async () => {
    if (!deletingVendor) return;
    setDeleting(true);
    const { error } = await supabase.from("profiles").delete().eq("user_id", deletingVendor.user_id);
    setDeleting(false);
    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Vendor deleted", description: `${deletingVendor.full_name} has been removed` });
      setDeleteDialogOpen(false);
      setDeletingVendor(null);
      fetchData();
    }
  };

  const filteredVendors = vendors.filter(v => {
    if (!search) return true;
    const q = search.toLowerCase();
    return v.full_name.toLowerCase().includes(q) || (v.business_name || "").toLowerCase().includes(q) || v.email.toLowerCase().includes(q);
  });

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-foreground">User Management</h1>
            <p className="text-sm text-muted-foreground">Manage vendor accounts</p>
          </div>
          <Button onClick={() => setAddDialogOpen(true)} className="bg-gradient-primary text-primary-foreground gap-2">
            <UserPlus className="h-4 w-4" /> Add Vendor
          </Button>
        </div>

        <Card className="p-4 shadow-card space-y-4">
          <div className="relative max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search vendors..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
          </div>

          {loading ? (
            <div className="space-y-3">{[...Array(5)].map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}</div>
          ) : filteredVendors.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Users className="h-10 w-10 mx-auto mb-3 opacity-40" />
              <p>No vendors found</p>
            </div>
          ) : (
            <div className="overflow-auto">
              <Table>
<TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Phone</TableHead>
                    <TableHead>Business</TableHead>
                    <TableHead>Joined</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredVendors.map(v => (
                    <TableRow key={v.id}>
                      <TableCell className="font-medium">{v.full_name}</TableCell>
                      <TableCell>{v.email}</TableCell>
                      <TableCell>{v.phone || "—"}</TableCell>
                      <TableCell>{v.business_name || "—"}</TableCell>
<TableCell>{new Date(v.created_at).toLocaleDateString()}</TableCell>
                      <TableCell>
                        <AccountStatusBadge status={v.account_status} />
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button variant="ghost" size="icon" onClick={() => { setViewingVendor(v); setViewDialogOpen(true); }}>
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" className="text-destructive" onClick={() => { setDeletingVendor(v); setDeleteDialogOpen(true); }}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </Card>
      </div>

      {/* Add Vendor Dialog */}
      <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Add New Vendor</DialogTitle>
            <DialogDescription>Create a new vendor account</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-2">
            <div className="space-y-2">
              <Label>Full Name *</Label>
              <Input value={addForm.full_name} onChange={e => setAddForm(f => ({ ...f, full_name: e.target.value }))} placeholder="Juan Dela Cruz" />
            </div>
            <div className="space-y-2">
              <Label>Email *</Label>
              <Input type="email" value={addForm.email} onChange={e => setAddForm(f => ({ ...f, email: e.target.value }))} placeholder="vendor@example.com" />
            </div>
            <div className="space-y-2">
              <Label>Password *</Label>
              <Input type="password" value={addForm.password} onChange={e => setAddForm(f => ({ ...f, password: e.target.value }))} placeholder="Minimum 6 characters" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Phone</Label>
                <Input value={addForm.phone} onChange={e => setAddForm(f => ({ ...f, phone: e.target.value }))} />
              </div>
              <div className="space-y-2">
                <Label>Business Name</Label>
                <Input value={addForm.business_name} onChange={e => setAddForm(f => ({ ...f, business_name: e.target.value }))} />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddDialogOpen(false)}>Cancel</Button>
            <Button onClick={handleAddVendor} disabled={adding} className="bg-gradient-primary text-primary-foreground">
              {adding ? "Creating..." : "Add Vendor"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* View Vendor Dialog */}
      <Dialog open={viewDialogOpen} onOpenChange={setViewDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Vendor Details</DialogTitle>
          </DialogHeader>
          {viewingVendor && (
            <div className="grid gap-3 text-sm">
              <div><span className="text-muted-foreground">Name:</span> <span className="font-medium">{viewingVendor.full_name}</span></div>
              <div><span className="text-muted-foreground">Email:</span> <span className="font-medium">{viewingVendor.email}</span></div>
              <div><span className="text-muted-foreground">Phone:</span> <span className="font-medium">{viewingVendor.phone || "—"}</span></div>
              <div><span className="text-muted-foreground">Business:</span> <span className="font-medium">{viewingVendor.business_name || "—"}</span></div>
              <div><span className="text-muted-foreground">Address:</span> <span className="font-medium">{viewingVendor.address || "—"}</span></div>
              <div><span className="text-muted-foreground">Joined:</span> <span className="font-medium">{new Date(viewingVendor.created_at).toLocaleDateString()}</span></div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Vendor</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">Are you sure you want to delete <strong>{deletingVendor?.full_name}</strong>? This action cannot be undone.</p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>Cancel</Button>
            <Button variant="destructive" onClick={handleDeleteVendor} disabled={deleting}>
              {deleting ? "Deleting..." : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
};

export default AdminUserManagement;
