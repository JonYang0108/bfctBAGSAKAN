// API Services
export { authService } from './authService';
export { userService } from './userService';
export { adminService } from './adminService';
export { paymentService } from './paymentService';
export { fileService } from './fileService';
export { notificationService } from './notificationService';
export { announcementService } from './announcementService';
export { accountRequestService } from './accountRequestService';
export { emailNotificationService } from './emailNotificationService';
export { vendorService } from './vendorService';

// Re-export Supabase client for convenience
export { supabase } from '@/integrations/supabase/client';
