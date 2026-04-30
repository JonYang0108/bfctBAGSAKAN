import { supabase } from "@/integrations/supabase/client";
import type { AccountRequestRecord, VendorRequestStatus } from "@/types/domain";

interface UpsertAccountRequestInput {
  address: string;
  businessName?: string;
  email: string;
  fullName: string;
  phone: string;
  userId: string;
}

export const accountRequestService = {
  async approveAccountRequest(requestId: string): Promise<void> {
    const { data: request, error: rErr } = await supabase
      .from("vendor_requests")
      .update({ status: "approved" })
      .eq("id", requestId)
      .select()
      .single();

    if (rErr) throw rErr;
    if (!request) throw new Error("The account request could not be approved.");

    const { error: pErr } = await supabase
      .from("profiles")
      .update({ account_status: "active" })
      .eq("user_id", request.user_id);

    if (pErr) throw pErr;

    const { error: roleErr } = await supabase
      .from("user_roles")
      .upsert({ user_id: request.user_id, role: "vendor" }, { onConflict: 'user_id,role' });

    if (roleErr) throw roleErr;
  },

  async declineAccountRequest(requestId: string, declineReason: string): Promise<void> {
    const { data: request, error: rErr } = await supabase
      .from("vendor_requests")
      .update({ status: "declined", decline_reason: declineReason.trim() })
      .eq("id", requestId)
      .select()
      .single();

    if (rErr) throw rErr;
    if (!request) throw new Error("The account request could not be declined.");

    const { error: pErr } = await supabase
      .from("profiles")
      .update({ decline_reason: declineReason.trim() })
      .eq("user_id", request.user_id);

    if (pErr) throw pErr;
  },

  async listAccountRequests(): Promise<AccountRequestRecord[]> {
    const { data: requests, error: requestsError } = await supabase
      .from("vendor_requests")
      .select("*")
      .order("created_at", { ascending: false });

    if (requestsError) {
      throw requestsError;
    }

    if (!requests || requests.length === 0) {
      return [];
    }

    const userIds = requests.map((request) => request.user_id);

    const [{ data: profiles, error: profilesError }, { data: validIds, error: validIdsError }] =
      await Promise.all([
        supabase.from("profiles").select("*").in("user_id", userIds),
        supabase.from("user_valid_ids").select("*").in("user_id", userIds),
      ]);

    if (profilesError) {
      throw profilesError;
    }

    if (validIdsError) {
      throw validIdsError;
    }

    const profileMap = new Map((profiles ?? []).map((profile) => [profile.user_id, profile]));
    const validIdsMap = new Map<string, typeof validIds>();

    (validIds ?? []).forEach((validId) => {
      const entries = validIdsMap.get(validId.user_id) ?? [];
      entries.push(validId);
      validIdsMap.set(validId.user_id, entries);
    });

    return requests.map((request) => ({
      ...request,
      profile: profileMap.get(request.user_id) ?? null,
      validIds: validIdsMap.get(request.user_id) ?? [],
    }));
  },

  async upsertAccountRequest(input: UpsertAccountRequestInput): Promise<void> {
    const { error } = await supabase.from("vendor_requests").upsert(
      {
        address: input.address.trim(),
        business_name: input.businessName?.trim() || null,
        email: input.email.trim(),
        full_name: input.fullName.trim(),
        phone: input.phone.trim(),
        status: "pending" satisfies VendorRequestStatus,
        user_id: input.userId,
      },
      {
        onConflict: "user_id",
      },
    );

    if (error) {
      throw error;
    }
  },
};
