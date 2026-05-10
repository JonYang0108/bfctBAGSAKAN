// Base types matching the Supabase schema
export interface Profile {
  _id?: string;
  id: string;
  user_id: string;
  email: string;
  full_name: string;
  phone: string | null;
  business_name: string | null;
  address: string | null;
  avatar_url: string | null;
  birthdate: string | null;
  contact_number: string | null;
  account_status: string;
  decline_reason: string | null;
  created_at: string;
  updated_at: string;
}

export interface UserRole {
  _id?: string;
  id: string;
  user_id: string;
  role: "admin" | "staff" | "vendor";
}

export interface Payment {
  _id?: string;
  id: string;
  vendor_id: string;
  stall_id: string;
  amount: number;
  status: string;
  payment_method: string;
  payment_date: string;
  period_month: number;
  period_year: number;
  receipt_number: string | null;
  receipt_url: string | null;
  notes: string | null;
  approved_by: string | null;
  approved_at: string | null;
  created_at: string;
}

export interface Stall {
  _id?: string;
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

export interface Announcement {
  _id?: string;
  id: string;
  title: string;
  content: string;
  type: string;
  status: string;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface Notification {
  _id?: string;
  id: string;
  user_id: string;
  title: string;
  message: string;
  type: string;
  is_read: boolean;
  related_entity_id: string | null;
  created_at: string;
}

export interface VendorRequest {
  _id?: string;
  id: string;
  user_id: string;
  email: string;
  full_name: string;
  phone: string;
  business_name: string | null;
  address: string;
  status: string;
  decline_reason: string | null;
  created_at: string;
  updated_at: string;
}

export interface UserValidId {
  _id?: string;
  id: string;
  user_id: string;
  file_name: string;
  file_type: string;
  file_url: string;
  storage_path: string;
  created_at: string;
}

// Request body types
export interface RegisterRequest {
  email: string;
  password: string;
  fullName: string;
  phone?: string;
  businessName?: string;
  businessType?: string;
  address?: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface CreatePaymentRequest {
  vendorId: string;
  stallId: string;
  amount: number;
  paymentMethod: string;
  periodMonth: number;
  periodYear: number;
  paymentDate?: string;
  receiptNumber?: string;
  notes?: string;
  status?: string;
}

export interface CreateStallRequest {
  stallNumber: string;
  size?: string;
  location?: string;
  monthlyRent: number;
  notes?: string;
}

export interface CreateAnnouncementRequest {
  title: string;
  content: string;
  status?: string;
}

export interface SendNotificationRequest {
  recipientScope: "all" | "specific";
  vendorIds?: string[];
  title: string;
  message: string;
  type: string;
}

// API Response types
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}

export interface AuthResponse {
  user: {
    id: string;
    email: string;
    role: string;
  };
  token: string;
}
