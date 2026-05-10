import {
  vendorRequestsApi,
  vendorsApi,
  paymentsApi,
} from "@/integrations/mongodb/client";
import type { AccountRequestRecord } from "@/types/domain";

// Admin Services using MongoDB API
export const adminService = {
  // Get pending vendor requests
  async getPendingRequests() {
    return vendorRequestsApi.getAll("pending");
  },

  // Approve vendor request
  async approveRequest(requestId: string) {
    return vendorsApi.approve(requestId);
  },

  // Decline vendor request
  async declineRequest(requestId: string, reason: string) {
    return vendorsApi.decline(requestId, reason);
  },

  // Get all users with profiles
  async getAllUsers() {
    return vendorsApi.getAll();
  },

  // Update user role (simplified - would need additional endpoint)
  async updateUserRole(_userId: string, _role: string) {
    // This would need a separate admin endpoint
    throw new Error("Update user role not implemented in MongoDB API yet");
  },

  // Get all pending payments for review
  async getPendingPayments() {
    return paymentsApi.getAll({ status: "pending" });
  },

  // Approve payment
  async approvePayment(paymentId: string) {
    return paymentsApi.approve(paymentId);
  },
};
