import { supabase } from '@/integrations/supabase/client';
import type { Database } from '@/integrations/supabase/types';

type VendorRequest = Database['public']['Tables']['vendor_requests']['Row'];

// Admin Services (requires admin role)
export const adminService = {
  // Get pending vendor requests
  async getPendingRequests() {
    const { data, error } = await supabase
      .from('vendor_requests')
      .select('*')
      .eq('status', 'pending')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data;
  },

  // Approve vendor request
  async approveRequest(requestId: string) {
    const { data, error } = await supabase.rpc('approve_vendor_request', {
      _request_id: requestId,
    });

    if (error) throw error;
    return data;
  },

  // Decline vendor request
  async declineRequest(requestId: string, reason: string) {
    const { data, error } = await supabase.rpc('decline_vendor_request', {
      _request_id: requestId,
      _decline_reason: reason,
    });

    if (error) throw error;
    return data;
  },

  // Get all users with profiles
  async getAllUsers() {
    const { data, error } = await supabase
      .from('profiles')
      .select(`
        *,
        user_roles (role)
      `)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data;
  },

  // Update user role
  async updateUserRole(userId: string, role: string) {
    // First remove existing roles
    await supabase
      .from('user_roles')
      .delete()
      .eq('user_id', userId);

    // Add new role
    const { data, error } = await supabase
      .from('user_roles')
      .insert({ user_id: userId, role: role as 'admin' | 'staff' | 'vendor' })
      .select()
      .single();

    if (error) throw error;
    return data;
  },

  // Get all payments for review
  async getPendingPayments() {
    const { data, error } = await supabase
      .from('payments')
      .select(`
        *,
        profiles!payments_vendor_id_fkey (full_name, business_name),
        stalls (stall_number)
      `)
      .eq('status', 'pending')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data;
  },

  // Approve payment
  async approvePayment(paymentId: string) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const { data, error } = await supabase.rpc('approve_payment', {
      _payment_id: paymentId,
      _approved_by: user.id,
    });

    if (error) throw error;
    return data;
  },
};
