import { supabase } from '@/integrations/supabase/client';
import type { Database } from '@/integrations/supabase/types';

// Auth Services
export const authService = {
  // Register (creates vendor request, not direct login)
  async register(data: {
    email: string;
    password: string;
    fullName: string;
    phone?: string;
    businessName?: string;
    businessType?: string;
    address?: string;
  }) {
    const { data: authData, error } = await supabase.auth.signUp({
      email: data.email,
      password: data.password,
      options: {
        data: {
          full_name: data.fullName,
          phone: data.phone,
          business_name: data.businessName,
          business_type: data.businessType,
          address: data.address,
        },
      },
    });

    if (error) throw error;

    // Note: User will be in pending state, cannot login until approved
    return {
      message: 'Registration submitted for approval. You will be notified once approved.',
      user: authData.user,
    };
  },

  // Login (only approved users)
  async login(email: string, password: string) {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) throw error;

    // Check if user has approved profile
    const { data: profile } = await supabase
      .from('profiles')
      .select('id')
      .eq('user_id', data.user.id)
      .single();

    if (!profile) {
      await supabase.auth.signOut();
      throw new Error('Account not yet approved. Please wait for admin approval.');
    }

    return data;
  },

  async logout() {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  },

  async getCurrentUser() {
    const { data: { user } } = await supabase.auth.getUser();
    return user;
  },
};