// Domain types - MongoDB API based (replacing Supabase types)

// Re-export from auth service
export { authApi } from "@/integrations/mongodb/client";

// Type definitions matching MongoDB database schema

export interface AnnouncementRow {
  id: string;
  title: string;
  content: string;
  type: string;
  status: string;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface NotificationRow {
  id: string;
  user_id: string;
  title: string;
  message: string;
  type: string;
  is_read: boolean;
  related_entity_id: string | null;
  created_at: string;
}

export interface PaymentRow {
  id: string;
  vendor_id: string;
  stall_id: string;
  amount: number;
  payment_method: string;
  payment_date: string;
  period_month: number;
  period_year: number;
  status: string;
  receipt_number: string | null;
  receipt_url: string | null;
  approved_by: string | null;
  approved_at: string | null;
  notes: string | null;
  created_at: string;
}

export interface ProfileRow {
  id: string;
  user_id: string;
  email: string;
  full_name: string;
  phone: string | null;
  business_name: string | null;
  address: string | null;
  avatar_url: string | null;
  birthdate: string | null;
  account_status: string;
  decline_reason: string | null;
  created_at: string;
  updated_at: string;
}

export interface StallRow {
  id: string;
  stall_number: string;
  size: string | null;
  location: string | null;
  monthly_rent: number;
  status: string;
  vendor_id: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface UserValidIdRow {
  id: string;
  user_id: string;
  file_url: string;
  file_name: string;
  file_type: string;
  storage_path: string;
  created_at: string;
}

export interface VendorRequestRow {
  id: string;
  user_id: string;
  email: string;
  full_name: string;
  phone: string;
  address: string;
  business_name: string | null;
  status: string;
  decline_reason: string | null;
  created_at: string;
  updated_at: string;
}

export type AnnouncementStatus = "normal" | "warning" | "urgent";
export type NotificationRecipientScope = "all" | "specific";
export type NotificationMessageType =
  | "system"
  | "payment_due"
  | "overdue"
  | "warning";
export type NotificationAutomationType =
  | "due_dates"
  | "rent_reminders"
  | "warnings";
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
