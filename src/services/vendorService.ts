import { supabase } from "@/integrations/supabase/client";
import type { ProfileRow, VendorOption } from "@/types/domain";

// Optimized: Single combined query with join instead of sequential calls
async function getActiveVendorProfiles(): Promise<ProfileRow[]> {
  // Use a more efficient approach - get profiles directly with role join via RPC
  // or simple query. Here we fetch vendors who have active/approved status in profiles
  // and have vendor role - combined in one query using outer join
  const { data, error } = await supabase
    .from("profiles")
    .select(`
      *,
      user_roles!inner(role)
    `)
    .eq("user_roles.role", "vendor")
    .in("account_status", ["active", "approved"])
    .order("full_name", { ascending: true });

  if (error) {
    console.warn("Vendor query with join failed, falling back to simpler query:", error.message);
    // Fallback: Simple query without join (still faster than sequential)
    const { data: profiles, error: profileError } = await supabase
      .from("profiles")
      .select("*")
      .in("account_status", ["active", "approved"])
      .order("full_name", { ascending: true });
    
    if (profileError) throw profileError;
    return (profiles ?? []) as ProfileRow[];
  }

  return (data ?? []) as ProfileRow[];
}

export const vendorService = {
  async getVendorProfiles(statuses?: string[]): Promise<ProfileRow[]> {
    // Optimized: Single query instead of two sequential calls
    let query = supabase
      .from("profiles")
      .select("*")
      .order("full_name", { ascending: true });

    if (statuses && statuses.length > 0) {
      query = query.in("account_status", statuses);
    }

    const { data, error } = await query;

    if (error) {
      throw error;
    }

    return data ?? [];
  },

  async listActiveVendors(): Promise<VendorOption[]> {
    // Optimized: Single optimized call instead of sequential queries
    const profiles = await getActiveVendorProfiles();

    return profiles.map((profile) => ({
      accountStatus: profile.account_status,
      businessName: profile.business_name,
      email: profile.email,
      fullName: profile.full_name,
      userId: profile.user_id,
    }));
  },
};
