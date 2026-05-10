import { vendorsApi } from "@/integrations/mongodb/client";
import type { ProfileRow, VendorOption } from "@/types/domain";

// Vendor Services using MongoDB API
export const vendorService = {
  async getValidVendors(): Promise<ProfileRow[]> {
    const vendors = await vendorsApi.getActive();
    return (vendors as unknown) as ProfileRow[];
  },

  async getAllVendorProfiles(): Promise<ProfileRow[]> {
    const vendors = await vendorsApi.getAll();
    return (vendors as unknown) as ProfileRow[];
  },

  async getVendorProfiles(statuses?: string[]): Promise<ProfileRow[]> {
    const statusParam = statuses?.join(",");
    const vendors = await vendorsApi.getAll(statusParam);
    return (vendors as unknown) as ProfileRow[];
  },

  async listActiveVendors(): Promise<VendorOption[]> {
    const vendors = await vendorsApi.getActive();
    return vendors.map((vendor) => ({
      accountStatus: (vendor as Record<string, unknown>)
        .account_status as string,
      businessName: (vendor as Record<string, unknown>).business_name as
        | string
        | null,
      email: (vendor as Record<string, unknown>).email as string,
      fullName: (vendor as Record<string, unknown>).full_name as string,
      userId: (vendor as Record<string, unknown>).user_id as string,
    }));
  },
};
