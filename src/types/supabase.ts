export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      stalls: {
        Row: {
          id: string;
          stall_number: string;
          vendor_id: string;
          location: string | null;
          size: string | null;
          monthly_rent: number | null;
          notes: string | null;
          status: "occupied" | "available" | "maintenance";
          created_at: string;
        };

        Insert: {
          id?: string;
          stall_number: string;
          vendor_id: string;
          location?: string | null;
          size?: string | null;
          monthly_rent?: number | null;
          notes?: string | null;
          status?: "occupied" | "available" | "maintenance";
          created_at?: string;
        };

        Update: {
          id?: string;
          stall_number?: string;
          vendor_id?: string;
          location?: string | null;
          size?: string | null;
          monthly_rent?: number | null;
          notes?: string | null;
          status?: "occupied" | "available" | "maintenance";
          created_at?: string;
        };
      };

      payments: {
        Row: {
          id: string;
          vendor_id: string;
          stall_id: string;
          amount: number;
          payment_method: string | null;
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
        };

        Insert: {
          id?: string;
          vendor_id: string;
          stall_id: string;
          amount: number;
          payment_method?: string | null;
          payment_date?: string;
          period_month: number;
          period_year: number;
          status?: string;
          receipt_number?: string | null;
          receipt_url?: string | null;
          approved_by?: string | null;
          approved_at?: string | null;
          notes?: string | null;
          created_at?: string;
        };

        Update: {
          id?: string;
          vendor_id?: string;
          stall_id?: string;
          amount?: number;
          payment_method?: string | null;
          payment_date?: string;
          period_month?: number;
          period_year?: number;
          status?: string;
          receipt_number?: string | null;
          receipt_url?: string | null;
          approved_by?: string | null;
          approved_at?: string | null;
          notes?: string | null;
          created_at?: string;
        };
      };

      profiles: {
        Row: {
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
        };

        Insert: {
          id?: string;
          user_id: string;
          email: string;
          full_name: string;
          phone?: string | null;
          business_name?: string | null;
          address?: string | null;
          avatar_url?: string | null;
          birthdate?: string | null;
          account_status?: string;
          decline_reason?: string | null;
          created_at?: string;
          updated_at?: string;
        };

        Update: {
          id?: string;
          user_id?: string;
          email?: string;
          full_name?: string;
          phone?: string | null;
          business_name?: string | null;
          address?: string | null;
          avatar_url?: string | null;
          birthdate?: string | null;
          account_status?: string;
          decline_reason?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
    };
  };
}
