import { notificationsApi } from "@/integrations/mongodb/client";

// Notification Services using MongoDB API
export const notificationService = {
  async getNotifications() {
    return notificationsApi.get();
  },

  async markAsRead(id: string) {
    return notificationsApi.markAsRead(id);
  },

  async markAllAsRead() {
    return notificationsApi.markAllAsRead();
  },

  async deleteNotification(id: string) {
    return notificationsApi.delete(id);
  },
};
