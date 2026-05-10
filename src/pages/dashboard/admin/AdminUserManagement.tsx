import { useCallback, useEffect, useState } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { Search, Trash2, Eye, UserPlus, Users } from "lucide-react";

import { vendorService } from "@/services/vendorService";
import { supabase } from "@/integrations/supabase/client";

const statusStyles: Record<string, string> = {
  active: "border-primary/20 bg-primary/10 text-primary",
  approved: "border-primary/20 bg-primary/10 text-primary",
  suspended: "border-destructive/20 bg-destructive/10 text-destructive",
  inactive: "border-muted/20 bg-muted/10 text-muted-foreground",
};

function AccountStatusBadge({
  status,
}: {
  status: string | null;
}) {
  const displayStatus = status ?? "pending";

  const label =
    status === "inactive"
      ? "Inactive"
      : status === "suspended"
        ? "Suspended"
        : status === "approved"
          ? "Approved"
          : "Active";

  return (
    <Badge
      variant="outline"
      className={
        statusStyles[displayStatus] ||
        "border-muted/20 bg-muted/10"
      }
    >
      {label}
    </Badge>
  );
}

interface VendorProfile {
  user_id: string;
  email: string;
  full_name: string;
  phone: string | null;
  business_name: string | null;
  address: string | null;
  role?: string;
  account_status: string | null;
  created_at: string;
}

type ProfileInsert = {
  user_id: string;
  email: string;
  full_name: string;
  phone: string | null;
  business_name: string | null;
  address: string | null;
  role: string;
  account_status: string;
};

const AdminUserManagement = () => {
  const { toast } = useToast();

  const [vendors, setVendors] = useState<VendorProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  const [addDialogOpen, setAddDialogOpen] =
    useState(false);

  const [adding, setAdding] = useState(false);

  const [addForm, setAddForm] = useState({
    full_name: "",
    email: "",
    password: "",
    phone: "",
    business_name: "",
    address: "",
  });

  const [viewDialogOpen, setViewDialogOpen] =
    useState(false);

  const [viewingVendor, setViewingVendor] =
    useState<VendorProfile | null>(null);

  const [deleteDialogOpen, setDeleteDialogOpen] =
    useState(false);

  const [deleting, setDeleting] = useState(false);

  const [deletingVendor, setDeletingVendor] =
    useState<VendorProfile | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);

    try {
      const validProfiles =
        await vendorService.getValidVendors();

      // vendorService may return untyped data (Mongo projections). Ensure TS sees this as VendorProfile[].
      // Note: the original TS error was caused by an overly-narrow inferred array type in some toolchains.
      setVendors(
        Array.isArray(validProfiles)
          ? (validProfiles as VendorProfile[])
          : [],
      );
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to fetch vendors",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    void fetchData();
  }, [fetchData]);

  const handleAddVendor = async () => {
    if (adding) return;

    if (!addForm.full_name || !addForm.email) {
      toast({
        title: "Error",
        description: "Name and email are required",
        variant: "destructive",
      });
      return;
    }

    if (
      !addForm.password ||
      addForm.password.length < 6
    ) {
      toast({
        title: "Error",
        description:
          "Password must be at least 6 characters",
        variant: "destructive",
      });
      return;
    }

    setAdding(true);

    try {
      /**
       * CREATE AUTH USER
       */
      const {
        data: authData,
        error: authError,
      } = await supabase.auth.signUp({
        email: addForm.email.trim(),
        password: addForm.password,
      });

      if (authError) {
        throw authError;
      }

      if (!authData.user) {
        throw new Error(
          "Failed to create vendor account"
        );
      }

      /**
       * INSERT PROFILE
       */
      const profileRow = {
        user_id: authData.user.id,
        email: addForm.email.trim(),
        full_name: addForm.full_name.trim(),
        phone: addForm.phone.trim() || null,
        business_name:
          addForm.business_name.trim() || null,
        address:
          addForm.address.trim() || null,
        role: "vendor",
        account_status: "approved",
      };

      const { error: profileError } = await supabase
        .from("profiles")
        .insert([profileRow] as unknown as never[]);

      if (profileError) {
        throw profileError;
      }

      toast({
        title: "Vendor added successfully",
        description:
          "The vendor account has been created.",
      });

      setAddDialogOpen(false);

      setAddForm({
        full_name: "",
        email: "",
        password: "",
        phone: "",
        business_name: "",
        address: "",
      });

      fetchData();
    } catch (error) {
      toast({
        title: "Error",
        description:
          error instanceof Error
            ? error.message
            : "Failed to add vendor",
        variant: "destructive",
      });
    } finally {
      setAdding(false);
    }
  };

  const handleDeleteVendor = async () => {
    if (!deletingVendor) return;

    setDeleting(true);

    try {
      const { error } = await supabase
        .from("profiles")
        .delete()
        .eq("user_id", deletingVendor.user_id);

      if (error) {
        throw error;
      }

      toast({
        title: "Vendor deleted",
        description: `${deletingVendor.full_name} has been removed`,
      });

      setDeleteDialogOpen(false);
      setDeletingVendor(null);

      fetchData();
    } catch (error) {
      toast({
        title: "Error",
        description:
          error instanceof Error
            ? error.message
            : "Failed to delete vendor",
        variant: "destructive",
      });
    } finally {
      setDeleting(false);
    }
  };

  const filteredVendors = vendors.filter((v) => {
    if (!search) return true;

    const q = search.toLowerCase();

    return (
      v.full_name.toLowerCase().includes(q) ||
      (v.business_name || "")
        .toLowerCase()
        .includes(q) ||
      v.email.toLowerCase().includes(q)
    );
  });

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-foreground">
              User Management
            </h1>

            <p className="text-sm text-muted-foreground">
              Manage vendor accounts
            </p>
          </div>

          <Button
            onClick={() => setAddDialogOpen(true)}
            className="bg-gradient-primary text-primary-foreground gap-2"
          >
            <UserPlus className="h-4 w-4" />
            Add Vendor
          </Button>
        </div>

        <Card className="p-4 shadow-card space-y-4">
          <div className="relative max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />

            <Input
              placeholder="Search vendors..."
              value={search}
              onChange={(e) =>
                setSearch(e.target.value)
              }
              className="pl-9"
            />
          </div>

          {loading ? (
            <div className="space-y-3">
              {[...Array(5)].map((_, i) => (
                <Skeleton
                  key={i}
                  className="h-12 w-full"
                />
              ))}
            </div>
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
                    <TableHead className="text-right">
                      Actions
                    </TableHead>
                  </TableRow>
                </TableHeader>

                <TableBody>
                  {filteredVendors.map((v) => (
                    <TableRow key={v.user_id}>
                      <TableCell className="font-medium">
                        {v.full_name}
                      </TableCell>

                      <TableCell>
                        {v.email}
                      </TableCell>

                      <TableCell>
                        {v.phone || "—"}
                      </TableCell>

                      <TableCell>
                        {v.business_name || "—"}
                      </TableCell>

                      <TableCell>
                        {new Date(
                          v.created_at
                        ).toLocaleDateString()}
                      </TableCell>

                      <TableCell>
                        <AccountStatusBadge
                          status={v.account_status}
                        />
                      </TableCell>

                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => {
                              setViewingVendor(v);
                              setViewDialogOpen(true);
                            }}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>

                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-destructive"
                            onClick={() => {
                              setDeletingVendor(v);
                              setDeleteDialogOpen(true);
                            }}
                          >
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

      {/* ADD VENDOR */}
      <Dialog
        open={addDialogOpen}
        onOpenChange={setAddDialogOpen}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>
              Add New Vendor
            </DialogTitle>

            <DialogDescription>
              Create a new vendor account
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-2">
            <div className="space-y-2">
              <Label>Full Name *</Label>

              <Input
                value={addForm.full_name}
                onChange={(e) =>
                  setAddForm((f) => ({
                    ...f,
                    full_name: e.target.value,
                  }))
                }
                placeholder="Juan Dela Cruz"
              />
            </div>

            <div className="space-y-2">
              <Label>Email *</Label>

              <Input
                type="email"
                value={addForm.email}
                onChange={(e) =>
                  setAddForm((f) => ({
                    ...f,
                    email: e.target.value,
                  }))
                }
                placeholder="vendor@example.com"
              />
            </div>

            <div className="space-y-2">
              <Label>Password *</Label>

              <Input
                type="password"
                value={addForm.password}
                onChange={(e) =>
                  setAddForm((f) => ({
                    ...f,
                    password: e.target.value,
                  }))
                }
                placeholder="Minimum 6 characters"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Phone</Label>

                <Input
                  value={addForm.phone}
                  onChange={(e) =>
                    setAddForm((f) => ({
                      ...f,
                      phone: e.target.value,
                    }))
                  }
                />
              </div>

              <div className="space-y-2">
                <Label>Business Name</Label>

                <Input
                  value={addForm.business_name}
                  onChange={(e) =>
                    setAddForm((f) => ({
                      ...f,
                      business_name: e.target.value,
                    }))
                  }
                />
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() =>
                setAddDialogOpen(false)
              }
            >
              Cancel
            </Button>

            <Button
              onClick={handleAddVendor}
              disabled={adding}
              className="bg-gradient-primary text-primary-foreground"
            >
              {adding
                ? "Creating..."
                : "Add Vendor"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardLayout>
  );
};

export default AdminUserManagement;