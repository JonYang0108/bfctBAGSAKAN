import {
  emailNotificationsApi,
  vendorsApi,
} from "@/integrations/mongodb/client";
import type {
  NotificationAutomationResult,
  NotificationAutomationType,
  NotificationDispatchPayload,
  NotificationDispatchResult,
  NotificationMessageType,
  VendorOption,
} from "@/types/domain";

function asBoolean(value: unknown): boolean {
  return typeof value === "boolean" ? value : false;
}

function asNumber(value: unknown): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((v) => (typeof v === "string" ? v : null))
    .filter((v): v is string => v !== null);
}

function toNotificationDispatchResult(
  raw: Record<string, unknown>,
): NotificationDispatchResult {
  return {
    success: asBoolean(raw.success),
    deliveredNotifications: asNumber(raw.deliveredNotifications),
    deliveredEmails: asNumber(raw.deliveredEmails),
    skippedEmails: asNumber(raw.skippedEmails),
    errors: asStringArray(raw.errors),
    warnings: asStringArray(raw.warnings),
  };
}

function toNotificationAutomationResult(
  raw: Record<string, unknown>,
  automationType: NotificationAutomationType,
): NotificationAutomationResult {
    return {
      ...(toNotificationDispatchResult(raw) as unknown as NotificationDispatchResult),
      automationType,
    };
}

// Email Notification Services using MongoDB API
export const emailNotificationService = {
  async getAllVendors(): Promise<VendorOption[]> {
    const vendors = await vendorsApi.getActive();
    return vendors.map((v) => ({
      accountStatus: (v as Record<string, unknown>).account_status as string,
      businessName: (v as Record<string, unknown>).business_name as
        | string
        | null,
      email: (v as Record<string, unknown>).email as string,
      fullName: (v as Record<string, unknown>).full_name as string,
      userId: (v as Record<string, unknown>).user_id as string,
    }));
  },

  async runAutomation(
    automationType: NotificationAutomationType,
  ): Promise<NotificationAutomationResult> {
    const result = await emailNotificationsApi.runAutomation(automationType);
    return toNotificationAutomationResult(
      result as Record<string, unknown>,
      automationType,
    );
  },

  async sendManualNotification(
    payload: NotificationDispatchPayload,
  ): Promise<NotificationDispatchResult> {
    const result = await emailNotificationsApi.send({
      recipientScope: payload.recipientScope,
      vendorIds: payload.vendorIds,
      title: payload.title,
      message: payload.message,
      type: payload.type,
    });

    return toNotificationDispatchResult(result as Record<string, unknown>);
  },

  async sendToAllVendors(
    title: string,
    message: string,
    type: NotificationMessageType = "system",
  ): Promise<NotificationDispatchResult> {
    return this.sendManualNotification({
      recipientScope: "all",
      title,
      message,
      type,
    });
  },

  async sendToSelectedVendors(
    vendorIds: string[],
    title: string,
    message: string,
    type: NotificationMessageType = "system",
  ): Promise<NotificationDispatchResult> {
    return this.sendManualNotification({
      recipientScope: "specific",
      vendorIds,
      title,
      message,
      type,
    });
  },

  async sendToSpecificVendor(
    vendorId: string,
    title: string,
    message: string,
    type: NotificationMessageType = "system",
  ): Promise<NotificationDispatchResult> {
    return this.sendManualNotification({
      recipientScope: "specific",
      vendorIds: [vendorId],
      title,
      message,
      type,
    });
  },
};

