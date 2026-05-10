import { supabase } from "@/integrations/supabase/client";
import type { ProfileRow } from "@/types/domain";

// User Services using Supabase (no MongoDB)
export const userService = {
  // Get user profile (single by user_id, or list)
  async getProfile(userId?: string): Promise<ProfileRow | ProfileRow[] | null> {
    if (userId) {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("user_id", userId)
        .maybeSingle();

      if (error) throw error;
      return (data ?? null) as ProfileRow | null;
    }

    const { data, error } = await supabase.from("profiles").select("*");
    if (error) throw error;
    return (data ?? []) as ProfileRow[];
  },

  // Update user profile by user_id
  async updateProfile(
    updates: Partial<ProfileRow> & { user_id?: string }
  ): Promise<ProfileRow> {
    const { user_id, ...rest } = updates;
    if (!user_id) throw new Error("updateProfile requires user_id");

    // Supabase typings in this codebase sometimes infer `update` payload as `never`.
    // To keep the service functional *without* introducing `any`, we use `unknown`
    // and rely on the runtime shape being valid.
    const payload = Object.fromEntries(
      Object.entries(rest).filter(([, v]) => v !== undefined)
    ) as unknown as import("@/types/supabase").Database["public"]["Tables"]["profiles"]["Update"];

    const { data, error } = await (supabase as unknown as {
      from: (table: "profiles") => {
        update: (payload: unknown) => {
          eq: (column: "user_id", value: string) => {
            select: (columns: "*") => {
              maybeSingle: () => Promise<{
                data: import("@/types/domain").ProfileRow | null;
                error: unknown;
              }>;
            };
          };
        };
      };
    })
      .from("profiles")
      .update(payload)
      .eq("user_id", user_id)
      .select("*")
      .maybeSingle();


    if (error) throw error;
    if (!data) throw new Error("No profile returned after update");
    return data as ProfileRow;

  },


  // Get user roles (mapped from account_status)
  async getUserRoles(userId?: string): Promise<string[]> {
    if (userId) {
      const profile = await this.getProfile(userId);
      const row = Array.isArray(profile) ? profile[0] : profile;
      return row?.account_status ? [row.account_status] : [];
    }

    // If no userId, return known statuses (fallback).
    return ["active", "pending", "declined", "blocked"];
  },

  // Check if user has role
  async hasRole(role: string, userId?: string): Promise<boolean> {
    const roles = await this.getUserRoles(userId);
    return roles.includes(role);
  },

  // Check permission (fallback implementation - replace with RLS/claims if available)
  async hasPermission(_resource: string, _action: string): Promise<boolean> {
    return true;
  },
};


