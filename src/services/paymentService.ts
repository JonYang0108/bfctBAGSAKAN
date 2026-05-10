import { paymentsApi } from "@/integrations/mongodb/client";
import type {
  CreatePaymentInput,
  DashboardRecentPayment,
  PaymentRecord,
} from "@/types/domain";

// Payment Services using MongoDB API
export const paymentService = {
  async addPayment(input: CreatePaymentInput): Promise<PaymentRecord> {
    const result = await paymentsApi.create(
      input as unknown as Parameters<typeof paymentsApi.create>[0],
    );
    return result as unknown as PaymentRecord;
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
    const { user } = await import("@/integrations/mongodb/client")
      .then((m) => m.authApi.getCurrentUser())
      .catch(() => ({ user: null }));

    if (!user) {
      throw new Error("Not authenticated");
    }

    return this.addPayment({
      amount: paymentData.amount,
      notes: paymentData.notes,
      paymentDate: new Date().toISOString(),
      paymentMethod: paymentData.paymentMethod,
      periodMonth: paymentData.periodMonth,
      periodYear: paymentData.periodYear,
      stallId: paymentData.stallId,
      status:
        paymentData.paymentMethod.toLowerCase() === "cash" ? "pending" : "paid",
      vendorId: (user as unknown as { id: string }).id,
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
    let targetUserId = userId;

    if (!targetUserId) {
      const user = await import("@/integrations/mongodb/client")
        .then((m) => m.authApi.getCurrentUser())
        .catch(() => null);
      targetUserId = user?.user?.id;
    }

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
    return paymentsApi.getAll(options) as unknown as Promise<PaymentRecord[]>;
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

  async updatePayment(paymentId: string, updates: Record<string, unknown>) {
    return paymentsApi.update(paymentId, updates);
  },

  async uploadReceipt(paymentId: string, file: File) {
    // For file upload, we would need a separate endpoint
    // This is a placeholder - implement if needed
    throw new Error("File upload not implemented in MongoDB API yet");
  },
};
