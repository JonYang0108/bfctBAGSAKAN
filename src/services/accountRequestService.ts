import {
  vendorRequestsApi,
  vendorsApi,
  profilesApi,
} from "@/integrations/mongodb/client";
import type { AccountRequestRecord, VendorRequestStatus } from "@/types/domain";

interface UpsertAccountRequestInput {
  address: string;
  businessName?: string;
  email: string;
  fullName: string;
  phone: string;
  userId: string;
}

// Account Request Services using MongoDB API
export const accountRequestService = {
  async approveAccountRequest(requestId: string): Promise<void> {
    await vendorsApi.approve(requestId);
  },

  async declineAccountRequest(
    requestId: string,
    declineReason: string,
  ): Promise<void> {
    await vendorsApi.decline(requestId, declineReason);
  },

  async listAccountRequests(): Promise<AccountRequestRecord[]> {
    const requests = await vendorRequestsApi.getAll();
    // Map to include profile and validIds if needed
    return requests as unknown as AccountRequestRecord[];
  },

  async upsertAccountRequest(input: UpsertAccountRequestInput): Promise<void> {
    // This would need a separate endpoint
    throw new Error(
      "Upsert account request not implemented in MongoDB API yet",
    );
  },
};
