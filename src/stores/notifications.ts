import { defineStore } from "pinia";
import { getAuthToken, authHeaders } from "@/api/authHeaders";

export interface AppNotification {
  id: number;
  type: string;
  to_user_id: string;
  from_user_id: string;
  message: string;
  read_at: string | null;
  created_at: string;
  updated_at: string;
}

interface NotificationsResponse {
  current_page: number;
  data: AppNotification[];
  total: number;
  last_page: number;
  [key: string]: any;
}

export function timeAgo(dateStr: string): string {
  const now = new Date();
  const date = new Date(dateStr);
  const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (seconds < 60) return "Just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `Approximately ${minutes} minute${minutes > 1 ? "s" : ""} ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `Approximately ${hours} hour${hours > 1 ? "s" : ""} ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `Approximately ${days} day${days > 1 ? "s" : ""} ago`;
  const months = Math.floor(days / 30);
  return `Approximately ${months} month${months > 1 ? "s" : ""} ago`;
}

export const useNotificationsStore = defineStore("notifications", {
  state: () => ({
    notifications: [] as AppNotification[],
    pagination: null as Omit<NotificationsResponse, "data"> | null,
    loading: false,
    error: null as string | null,
  }),
  getters: {
    newNotifications: (state) => state.notifications.filter((n) => n.read_at === null),
    oldNotifications: (state) => state.notifications.filter((n) => n.read_at !== null),
  },
  actions: {
    async fetchNotifications(page: number = 1) {
      this.loading = true;
      this.error = null;
      try {
        const baseUrl = import.meta.env.VITE_API_URL || "";
        const token = await getAuthToken();
        if (!token) throw new Error("Authentication required");

        const res = await fetch(`${baseUrl}/api/notifications?page=${page}`, {
          headers: authHeaders(token, { Accept: "application/json" }),
        });
        if (!res.ok) throw new Error("Error fetching notifications");
        const data: NotificationsResponse = await res.json();
        this.notifications = data.data;
        const { data: _, ...pagination } = data;
        this.pagination = pagination;
      } catch (e: any) {
        this.error = e.message || "Error loading notifications";
      } finally {
        this.loading = false;
      }
    },
  },
});
