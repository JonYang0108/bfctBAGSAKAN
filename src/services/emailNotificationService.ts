import { supabase } from "@/integrations/supabase/client";
import { vendorService } from "@/services/vendorService";
import type {
  NotificationAutomationResult,
  NotificationAutomationType,
  NotificationDispatchPayload,
  NotificationDispatchResult,
  NotificationMessageType,
  VendorOption,
} from "@/types/domain";

async function invokeNotificationsFunction<T>(payload: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke<T>("vendor-notifications", {
    body: payload,
  });

  if (error) {
    throw new Error(error.message || "The vendor notification function failed.");
  }

  if (!data) {
    throw new Error("The vendor notification function returned no data.");
  }

  return data;
}

export const emailNotificationService = {
  async getAllVendors(): Promise<VendorOption[]> {
    return vendorService.listActiveVendors();
  },

  async runAutomation(
    automationType: NotificationAutomationType,
  ): Promise<NotificationAutomationResult> {
    return invokeNotificationsFunction<NotificationAutomationResult>({
      action: "automation",
      automationType,
    });
  },

  async sendManualNotification(
    payload: NotificationDispatchPayload,
  ): Promise<NotificationDispatchResult> {
    return invokeNotificationsFunction<NotificationDispatchResult>({
      action: "manual",
      message: payload.message,
      recipientScope: payload.recipientScope,
      title: payload.title,
      type: payload.type,
      vendorIds: payload.vendorIds ?? [],
    });
  },

  async sendToAllVendors(
    title: string,
    message: string,
    type: NotificationMessageType = "system",
  ) {
    return this.sendManualNotification({
      message,
      recipientScope: "all",
      title,
      type,
    });
  },

  async sendToSelectedVendors(
    vendorIds: string[],
    title: string,
    message: string,
    type: NotificationMessageType = "system",
  ) {
    return this.sendManualNotification({
      message,
      recipientScope: "specific",
      title,
      type,
      vendorIds,
    });
  },

  async sendToSpecificVendor(
    vendorId: string,
    title: string,
    message: string,
    type: NotificationMessageType = "system",
  ) {
    const result = await this.sendManualNotification({
      message,
      recipientScope: "specific",
      title,
      type,
      vendorIds: [vendorId],
    });

    return {
      error: result.errors[0],
      success: result.success,
    };
  },
};
