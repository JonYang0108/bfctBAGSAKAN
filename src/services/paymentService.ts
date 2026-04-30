import { supabase } from "@/integrations/supabase/client";
import type { Tables, TablesUpdate } from "@/integrations/supabase/types";
import type { CreatePaymentInput, DashboardRecentPayment, PaymentRecord } from "@/types/domain";

type PaymentRow = Tables<"payments">;
type ProfileRow = Tables<"profiles">;
type StallRow = Tables<"stalls">;

function mapPaymentsWithDetails(
  payments: PaymentRow[],
  profiles: ProfileRow[],
  stalls: StallRow[],
): PaymentRecord[] {
  const profileMap = new Map(profiles.map((profile) => [profile.user_id, profile]));
  const stallMap = new Map(stalls.map((stall) => [stall.id, stall]));

  return payments.map((payment) => {
    const profile = profileMap.get(payment.vendor_id);
    const stall = stallMap.get(payment.stall_id);

    return {
      ...payment,
      businessName: profile?.business_name ?? null,
      stallNumber: stall?.stall_number ?? null,
      vendorEmail: profile?.email ?? null,
      vendorName: profile?.full_name ?? "Unknown Vendor",
    };
  });
}

async function fetchPaymentDetails(payments: PaymentRow[]): Promise<PaymentRecord[]> {
  if (payments.length === 0) {
    return [];
  }

  const vendorIds = Array.from(new Set(payments.map((payment) => payment.vendor_id)));
  const stallIds = Array.from(new Set(payments.map((payment) => payment.stall_id)));

  const [{ data: profiles, error: profilesError }, { data: stalls, error: stallsError }] =
    await Promise.all([
      supabase.from("profiles").select("*").in("user_id", vendorIds),
      supabase.from("stalls").select("*").in("id", stallIds),
    ]);

  if (profilesError) {
    throw profilesError;
  }

  if (stallsError) {
    throw stallsError;
  }

  return mapPaymentsWithDetails(payments, profiles ?? [], stalls ?? []);
}

export const paymentService = {
  async addPayment(input: CreatePaymentInput): Promise<PaymentRecord> {
    const { data, error } = await supabase
      .from("payments")
      .insert({
        amount: input.amount,
        notes: input.notes ?? null,
        payment_date: input.paymentDate,
        payment_method: input.paymentMethod,
        period_month: input.periodMonth,
        period_year: input.periodYear,
        receipt_number: input.receiptNumber ?? null,
        stall_id: input.stallId,
        status: input.status ?? "paid",
        vendor_id: input.vendorId,
      })
      .select()
      .single();

    if (error) {
      throw error;
    }

    const [payment] = await fetchPaymentDetails([data]);

    return payment;
  },

  async createPayment(paymentData: {
    amount: number;
    notes?: string;
    paymentMethod: string;
    periodMonth: number;
    periodYear: number;
    referenceNumber?: string;
    stallId: string;
  }) {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      throw new Error("Not authenticated");
    }

    const trimmedNotes = paymentData.notes?.trim() ?? "";
    const trimmedReference = paymentData.referenceNumber?.trim() ?? "";
    const combinedNotes = trimmedReference
      ? trimmedNotes
        ? `${trimmedNotes}\nReference: ${trimmedReference}`
        : `Reference: ${trimmedReference}`
      : trimmedNotes || null;

    return this.addPayment({
      amount: paymentData.amount,
      notes: combinedNotes,
      paymentDate: new Date().toISOString(),
      paymentMethod: paymentData.paymentMethod,
      periodMonth: paymentData.periodMonth,
      periodYear: paymentData.periodYear,
      stallId: paymentData.stallId,
      status: paymentData.paymentMethod.toLowerCase() === "cash" ? "pending" : "paid",
      vendorId: user.id,
    });
  },

  async downloadReceipt(receiptUrl: string) {
    const response = await fetch(receiptUrl);

    if (!response.ok) {
      throw new Error("Failed to download receipt");
    }

    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const anchor = document.createElement("a");

    anchor.href = url;
    anchor.download = `receipt-${Date.now()}`;
    document.body.appendChild(anchor);
    anchor.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(anchor);
  },

  async getUserPayments(userId?: string): Promise<PaymentRecord[]> {
    const targetUserId = userId || (await supabase.auth.getUser()).data.user?.id;

    if (!targetUserId) {
      throw new Error("No user ID available");
    }

    return this.listPayments({ vendorId: targetUserId });
  },

  async listPayments(options?: {
    limit?: number;
    status?: string;
    vendorId?: string;
  }): Promise<PaymentRecord[]> {
    let query = supabase
      .from("payments")
      .select("*")
      .order("payment_date", { ascending: false });

    if (options?.vendorId) {
      query = query.eq("vendor_id", options.vendorId);
    }

    if (options?.status) {
      query = query.eq("status", options.status);
    }

    if (typeof options?.limit === "number") {
      query = query.limit(options.limit);
    }

    const { data, error } = await query;

    if (error) {
      throw error;
    }

    return fetchPaymentDetails(data ?? []);
  },

  async listRecentPayments(limit = 5): Promise<DashboardRecentPayment[]> {
    const payments = await this.listPayments({ limit });

    return payments.map((payment) => ({
      amount: Number(payment.amount || 0),
      createdAt: payment.created_at,
      id: payment.id,
      paymentDate: payment.payment_date,
      paymentMethod: payment.payment_method,
      status: payment.status,
      vendorName: payment.vendorName,
    }));
  },

  async updatePayment(paymentId: string, updates: TablesUpdate<"payments">) {
    const { data, error } = await supabase
      .from("payments")
      .update(updates)
      .eq("id", paymentId)
      .select()
      .single();

    if (error) {
      throw error;
    }

    return data;
  },

  async uploadReceipt(paymentId: string, file: File) {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      throw new Error("Not authenticated");
    }

    const extension = file.name.split(".").pop();
    const path = `${user.id}/receipt_${paymentId}_${Date.now()}.${extension}`;

    const { error: uploadError } = await supabase.storage.from("receipts").upload(path, file);

    if (uploadError) {
      throw uploadError;
    }

    const {
      data: { publicUrl },
    } = supabase.storage.from("receipts").getPublicUrl(path);

    const { data, error } = await supabase
      .from("payments")
      .update({ receipt_url: publicUrl })
      .eq("id", paymentId)
      .eq("vendor_id", user.id)
      .select()
      .single();

    if (error) {
      throw error;
    }

    return data;
  },
};
