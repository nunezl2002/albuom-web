import { defineStore } from "pinia";
import { getAuthToken, authHeaders } from "@/api/authHeaders";

export type AdminRequestStatus = "pending" | "approved" | "rejected";

export interface AdminRequestUser {
  pkid: string;
  name: string | null;
  username: string;
  email: string;
}

export interface AdminRequest {
  pkid: string;
  user_id: string;
  status: AdminRequestStatus;
  reason: string | null;
  reviewed_by: string | null;
  rejection_reason: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
  // Solo presentes en items del endpoint de listado (GET /admin-requests), nunca en
  // las respuestas de "my request" (POST /admin-requests, GET /admin-requests/me).
  requester?: AdminRequestUser;
  reviewer?: { pkid: string; name: string | null; username: string } | null;
}

interface AdminRequestsResponse {
  current_page: number;
  data: AdminRequest[];
  total: number;
  last_page: number;
  from: number | null;
  to: number | null;
  [key: string]: any;
}

// Helper local (no el `extractErrorMessage` de stores/album.ts): ese hardcodea un mensaje
// de 403 específico de álbumes que sería incorrecto acá. Mismo esqueleto, mensaje propio.
async function extractAdminRequestError(res: Response, fallback: string): Promise<string> {
  try {
    const body = await res.json();
    if (res.status === 403 && body?.error === "forbidden") {
      return "Only the superadministrator can perform this action.";
    }
    if (typeof body?.message === "string" && body.message.trim()) {
      return body.message;
    }
    if (body?.errors && typeof body.errors === "object") {
      const messages = Object.values(body.errors)
        .flat()
        .filter((m): m is string => typeof m === "string" && m.length > 0);
      if (messages.length) return messages.join(" ");
    }
  } catch {
    // ignore parse errors (e.g. empty body)
  }
  return `${fallback} (${res.status})`;
}

export const useAdminRequestsStore = defineStore("adminRequests", {
  state: () => ({
    // Autoservicio ("mi solicitud")
    myRequest: null as AdminRequest | null,
    loadingMyRequest: false,
    errorMyRequest: null as string | null,
    submitting: false,
    submitError: null as string | null,

    // Revisión superadmin
    requests: [] as AdminRequest[],
    pagination: null as Omit<AdminRequestsResponse, "data"> | null,
    loadingRequests: false,
    errorRequests: null as string | null,
    currentStatus: "pending" as AdminRequestStatus,
    currentPage: 1,

    // Estado en vuelo por fila, indexado por pkid de la solicitud
    approving: new Set<string>(),
    rejecting: new Set<string>(),
  }),
  actions: {
    async submitRequest(reason?: string): Promise<{ ok: boolean; error: string | null }> {
      this.submitting = true;
      this.submitError = null;
      try {
        const baseUrl = import.meta.env.VITE_API_URL || "";
        const token = await getAuthToken();
        if (!token) throw new Error("Authentication required");

        const res = await fetch(`${baseUrl}/api/admin-requests`, {
          method: "POST",
          headers: authHeaders(token, {
            Accept: "application/json",
            "Content-Type": "application/json",
          }),
          body: JSON.stringify(reason?.trim() ? { reason: reason.trim() } : {}),
        });

        if (!res.ok) {
          const error = await extractAdminRequestError(res, "Could not submit request");
          this.submitError = error;
          return { ok: false, error };
        }

        const body = await res.json();
        this.myRequest = body.data;
        return { ok: true, error: null };
      } catch (e: any) {
        const error = e?.message || "Could not submit request";
        this.submitError = error;
        return { ok: false, error };
      } finally {
        this.submitting = false;
      }
    },

    async fetchMyRequest() {
      this.loadingMyRequest = true;
      this.errorMyRequest = null;
      try {
        const baseUrl = import.meta.env.VITE_API_URL || "";
        const token = await getAuthToken();
        if (!token) throw new Error("Authentication required");

        const res = await fetch(`${baseUrl}/api/admin-requests/me`, {
          headers: authHeaders(token, { Accept: "application/json" }),
        });
        if (!res.ok) {
          this.errorMyRequest = await extractAdminRequestError(res, "Could not load your request");
          return;
        }
        const body = await res.json();
        // body.data puede ser null: significa "nunca solicitó", no es un error.
        this.myRequest = body.data;
      } catch (e: any) {
        this.errorMyRequest = e?.message || "Could not load your request";
      } finally {
        this.loadingMyRequest = false;
      }
    },

    async fetchRequests(status: AdminRequestStatus = "pending", page = 1) {
      this.loadingRequests = true;
      this.errorRequests = null;
      this.currentStatus = status;
      this.currentPage = page;
      try {
        const baseUrl = import.meta.env.VITE_API_URL || "";
        const token = await getAuthToken();
        if (!token) throw new Error("Authentication required");

        const res = await fetch(`${baseUrl}/api/admin-requests?status=${status}&page=${page}`, {
          headers: authHeaders(token, { Accept: "application/json" }),
        });
        if (!res.ok) {
          this.errorRequests = await extractAdminRequestError(res, "Could not load requests");
          return;
        }
        // Paginador crudo de Laravel, no envuelto en {data: ...} (a diferencia de los demás
        // endpoints de este store) — misma forma que friends.ts/notifications.ts.
        const data: AdminRequestsResponse = await res.json();
        this.requests = data.data;
        const { data: _drop, ...pagination } = data;
        this.pagination = pagination;
      } catch (e: any) {
        this.errorRequests = e?.message || "Could not load requests";
      } finally {
        this.loadingRequests = false;
      }
    },

    async approveRequest(id: string): Promise<{ ok: boolean; error: string | null }> {
      this.approving.add(id);
      try {
        const baseUrl = import.meta.env.VITE_API_URL || "";
        const token = await getAuthToken();
        if (!token) throw new Error("Authentication required");

        const res = await fetch(`${baseUrl}/api/admin-requests/${id}/approve`, {
          method: "POST",
          headers: authHeaders(token, { Accept: "application/json" }),
        });
        if (!res.ok) {
          const error = await extractAdminRequestError(res, "Could not approve request");
          return { ok: false, error };
        }
        await this.fetchRequests(this.currentStatus, this.currentPage);
        return { ok: true, error: null };
      } catch (e: any) {
        return { ok: false, error: e?.message || "Could not approve request" };
      } finally {
        this.approving.delete(id);
      }
    },

    async rejectRequest(
      id: string,
      reason?: string,
    ): Promise<{ ok: boolean; error: string | null }> {
      this.rejecting.add(id);
      try {
        const baseUrl = import.meta.env.VITE_API_URL || "";
        const token = await getAuthToken();
        if (!token) throw new Error("Authentication required");

        const res = await fetch(`${baseUrl}/api/admin-requests/${id}/reject`, {
          method: "POST",
          headers: authHeaders(token, {
            Accept: "application/json",
            "Content-Type": "application/json",
          }),
          body: JSON.stringify(reason?.trim() ? { reason: reason.trim() } : {}),
        });
        if (!res.ok) {
          const error = await extractAdminRequestError(res, "Could not reject request");
          return { ok: false, error };
        }
        await this.fetchRequests(this.currentStatus, this.currentPage);
        return { ok: true, error: null };
      } catch (e: any) {
        return { ok: false, error: e?.message || "Could not reject request" };
      } finally {
        this.rejecting.delete(id);
      }
    },
  },
});
