import axiosClient from "@/lib/axios-client";

export interface NotificationResponse {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateNotificationRequest {
  userId: string;
  title: string;
  message: string;
  type: string;
}

export const notificationService = {
  getUserNotifications: async () => {
    try {
      const response = await axiosClient.get<{
        statusCode: number;
        message: string;
        data: NotificationResponse[];
      }>("/notifications");
      return response.data;
    } catch (error: any) {
      console.warn("Notification endpoint not available:", error.message);
      return {
        statusCode: error.response?.status || 500,
        message: "Notification feature is not yet available.",
        data: [],
      };
    }
  },

  getUnreadCount: async () => {
    try {
      const response = await axiosClient.get<{
        statusCode: number;
        message: string;
        data: { count: number };
      }>("/notifications/unread-count");
      return response.data;
    } catch (error: any) {
      // Silently return 0 when endpoint doesn't exist
      return {
        statusCode: 200,
        message: "",
        data: { count: 0 },
      };
    }
  },

  markAsRead: async (notificationId: string) => {
    const response = await axiosClient.put<{
      statusCode: number;
      message: string;
      data: NotificationResponse;
    }>(`/notifications/${notificationId}/read`);
    return response.data;
  },

  markAllAsRead: async () => {
    const response = await axiosClient.put<{
      statusCode: number;
      message: string;
    }>("/notifications/mark-all-read");
    return response.data;
  },

  deleteNotification: async (notificationId: string) => {
    const response = await axiosClient.delete<{
      statusCode: number;
      message: string;
    }>(`/notifications/${notificationId}`);
    return response.data;
  },

  createNotification: async (data: CreateNotificationRequest) => {
    const response = await axiosClient.post<{
      statusCode: number;
      message: string;
      data: NotificationResponse;
    }>("/notifications", data);
    return response.data;
  },
};
