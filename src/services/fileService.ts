import { supabase } from '@/integrations/supabase/client';

// File Upload Services
export const fileService = {
  // Upload valid ID
  async uploadValidId(file: File) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    // Check file type
    if (!file.type.startsWith('image/')) {
      throw new Error('Only image files are allowed');
    }

    // Check file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      throw new Error('File size must be less than 5MB');
    }

    // Generate unique filename
    const fileExt = file.name.split('.').pop();
    const fileName = `${user.id}_${Date.now()}.${fileExt}`;
    const storagePath = `valid-ids/${user.id}/${fileName}`;

    // Upload to Supabase Storage
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from('valid-ids')
      .upload(storagePath, file);

    if (uploadError) throw uploadError;

    // Get public URL
    const { data: { publicUrl } } = supabase.storage
      .from('valid-ids')
      .getPublicUrl(storagePath);

    // Save to database
    const { data, error } = await supabase.rpc('upload_valid_id', {
      _user_id: user.id,
      _file_url: publicUrl,
      _file_name: file.name,
      _storage_path: storagePath,
    });

    if (error) throw error;
    return data;
  },

  // Get user's valid IDs
  async getValidIds() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    const { data, error } = await supabase
      .from('user_valid_ids')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return data;
  },

  // Delete valid ID
  async deleteValidId(id: string) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not authenticated');

    // Get the storage path first
    const { data: validId, error: fetchError } = await supabase
      .from('user_valid_ids')
      .select('storage_path')
      .eq('id', id)
      .eq('user_id', user.id)
      .single();

    if (fetchError) throw fetchError;

    // Delete from storage
    const { error: storageError } = await supabase.storage
      .from('valid-ids')
      .remove([validId.storage_path]);

    if (storageError) throw storageError;

    // Delete from database
    const { error } = await supabase
      .from('user_valid_ids')
      .delete()
      .eq('id', id)
      .eq('user_id', user.id);

    if (error) throw error;
  },

  // Preview image
  async getImageUrl(storagePath: string) {
    const { data: { publicUrl } } = supabase.storage
      .from('valid-ids')
      .getPublicUrl(storagePath);

    return publicUrl;
  },
};