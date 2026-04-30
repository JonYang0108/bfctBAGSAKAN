import type { Tables } from "@/integrations/supabase/types";

export type AnnouncementRow = Tables<"announcements">;
export type NotificationRow = Tables<"notifications">;
export type PaymentRow = Tables<"payments">;
export type ProfileRow = Tables<"profiles">;
export type StallRow = Tables<"stalls">;
export type UserValidIdRow = Tables<"user_valid_ids">;
export type VendorRequestRow = Tables<"vendor_requests">;

export type AnnouncementStatus = "normal" | "warning" | "urgent";
export type NotificationRecipientScope = "all" | "specific";
export type NotificationMessageType = "system" | "payment_due" | "overdue" | "warning";
export type NotificationAutomationType = "due_dates" | "rent_reminders" | "warnings";
export type PaymentMethodKey = "cash" | "e-wallet" | "bank-transfer";
export type VendorRequestStatus = "pending" | "approved" | "declined";

export interface VendorOption {
  accountStatus: string;
  businessName: string | null;
  email: string;
  fullName: string;
  userId: string;
}

export interface PaymentRecord extends PaymentRow {
  businessName: string | null;
  stallNumber: string | null;
  vendorEmail: string | null;
  vendorName: string;
}

export interface DashboardRecentPayment {
  amount: number;
  createdAt: string;
  id: string;
  paymentDate: string;
  paymentMethod: string | null;
  status: string;
  vendorName: string;
}

export interface AnnouncementFormValues {
  content: string;
  status: AnnouncementStatus;
  title: string;
}

export interface AccountRequestRecord extends VendorRequestRow {
  profile: ProfileRow | null;
  validIds: UserValidIdRow[];
}

export interface CreatePaymentInput {
  amount: number;
  notes?: string | null;
  paymentDate: string;
  paymentMethod: string;
  periodMonth: number;
  periodYear: number;
  receiptNumber?: string | null;
  stallId: string;
  status?: string;
  vendorId: string;
}

export interface NotificationDispatchPayload {
  message: string;
  recipientScope: NotificationRecipientScope;
  title: string;
  type: NotificationMessageType;
  vendorIds?: string[];
}

export interface NotificationDispatchResult {
  deliveredEmails: number;
  deliveredNotifications: number;
  errors: string[];
  skippedEmails: number;
  success: boolean;
  warnings: string[];
}

export interface NotificationAutomationResult extends NotificationDispatchResult {
  automationType: NotificationAutomationType;
}
