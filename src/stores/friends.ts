import { defineStore } from "pinia";
import { getAuthToken, authHeaders } from "@/api/authHeaders";

export interface Friendship {
  fot_fri_con: number;
  fot_fri_typ: string;
  fot_fri_pkid: string;
  fot_fri_pkid1: string;
  fot_fri_alb: number;
  fot_fri_cot: number;
  fot_fri_dat: string;
  fot_fri_daa: string | null;
  fot_fri_dad: string | null;
  fot_fri_ema: string;
}

export type FriendshipRole = "sender" | "receiver" | "user" | "friend";

export interface SearchUser {
  pkid: string;
  username: string;
  email: string;
  name: string | null;
  avatar: string | null;
  picture: string | null;
  phone: string | null;
  firebase_uid: string | null;
  created_at: string;
  updated_at: string;
  friendship: Friendship | null;
}

export interface Friend {
  pkid: string;
  username: string;
  email: string;
  name: string | null;
  avatar: string | null;
  picture: string | null;
  phone: string | null;
  firebase_uid: string | null;
  created_at: string;
  updated_at: string;
  friendship: Friendship;
}

export function getFriendshipRole(friend: Friend): FriendshipRole {
  const status = friend.friendship.fot_fri_cot;
  if (status === 1 && friend.friendship.fot_fri_pkid1 === friend.pkid) {
    return "sender";
  } else if (status === 1 && friend.friendship.fot_fri_pkid === friend.pkid) {
    return "receiver";
  } else if (status === 2 || status === 3) {
    return "user";
  } else if (status === 4) {
    return "friend";
  }
  return "user";
}

interface FriendsResponse {
  current_page: number;
  data: Friend[];
  total: number;
  last_page: number;
  [key: string]: any;
}

export const useFriendsStore = defineStore("friends", {
  state: () => ({
    friends: [] as Friend[],
    pagination: null as Omit<FriendsResponse, "data"> | null,
    loading: false,
    error: null as string | null,
    searchResults: [] as SearchUser[],
    searchLoading: false,
    sendingRequest: new Set<string>(),
    sentRequests: new Set<string>(),
    cancellingRequest: new Set<string>(),
  }),
  actions: {
    async searchUsers(query: string) {
      if (!query.trim()) {
        this.searchResults = [];
        return;
      }
      this.searchLoading = true;
      try {
        const baseUrl = import.meta.env.VITE_API_URL || "";
        const token = await getAuthToken();
        if (!token) throw new Error("Authentication required");

        const res = await fetch(`${baseUrl}/api/user/search?query=${encodeURIComponent(query)}`, {
          headers: authHeaders(token, { Accept: "application/json" }),
        });
        if (!res.ok) throw new Error("Error searching users");
        this.searchResults = await res.json();
      } catch {
        this.searchResults = [];
      } finally {
        this.searchLoading = false;
      }
    },
    async sendFriendRequest(friendId: string): Promise<boolean> {
      this.sendingRequest.add(friendId);
      try {
        const baseUrl = import.meta.env.VITE_API_URL || "";
        const token = await getAuthToken();
        if (!token) throw new Error("Authentication required");

        const res = await fetch(`${baseUrl}/api/friends`, {
          method: "POST",
          headers: authHeaders(token, {
            Accept: "application/json",
            "Content-Type": "application/json",
          }),
          body: JSON.stringify({ friend_id: friendId }),
        });
        if (!res.ok) throw new Error("Error sending friend request");
        this.sentRequests.add(friendId);
        return true;
      } catch {
        return false;
      } finally {
        this.sendingRequest.delete(friendId);
      }
    },
    async cancelFriendRequest(friendId: string): Promise<boolean> {
      this.cancellingRequest.add(friendId);
      try {
        const baseUrl = import.meta.env.VITE_API_URL || "";
        const token = await getAuthToken();
        if (!token) throw new Error("Authentication required");

        const res = await fetch(`${baseUrl}/api/friends/${friendId}`, {
          method: "POST",
          headers: authHeaders(token, {
            Accept: "application/json",
            "Content-Type": "application/json",
          }),
          body: JSON.stringify({ state: 3 }),
        });
        if (!res.ok) throw new Error("Error cancelling request");
        this.friends = this.friends.filter((f) => f.pkid !== friendId);
        return true;
      } catch {
        return false;
      } finally {
        this.cancellingRequest.delete(friendId);
      }
    },
    async fetchFriends(page: number = 1) {
      this.loading = true;
      this.error = null;
      try {
        const baseUrl = import.meta.env.VITE_API_URL || "";
        const token = await getAuthToken();
        if (!token) throw new Error("Authentication required");

        const res = await fetch(`${baseUrl}/api/friends?page=${page}`, {
          headers: authHeaders(token, { Accept: "application/json" }),
        });
        if (!res.ok) throw new Error("Error fetching friends");
        const data: FriendsResponse = await res.json();
        this.friends = data.data;
        const { data: _, ...pagination } = data;
        this.pagination = pagination;
      } catch (e: any) {
        this.error = e.message || "Error loading friends";
      } finally {
        this.loading = false;
      }
    },
  },
});
