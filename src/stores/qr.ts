import { defineStore } from "pinia";
import { authHeaders, getAuthToken } from "@/api/authHeaders";
import { extractErrorMessage } from "@/stores/album";

export type QrPrizeType = "specific" | "random";
export type QrStatus = "available" | "redeemed";

export interface QrRedeemer {
  pkid: string | number;
  username: string;
}

export interface QrStickerInfo {
  alb_fot_tit: string;
  full_image_url: string;
}

export interface AlbumQr {
  pkid: number;
  token: string;
  prize_type: QrPrizeType;
  sticker_page: number | null;
  sticker_position: number | null;
  sticker_code: number | null;
  redeemed_at: string | null;
  redeemer: QrRedeemer | null;
  created_at: string;
  /** Prize sticker info (specific only); null when random or the sticker was deleted. */
  sticker: QrStickerInfo | null;
}

interface AlbumQrsResponse {
  current_page: number;
  data: AlbumQr[];
  last_page: number;
  from: number | null;
  to: number | null;
  total: number;
  [key: string]: any;
}

export interface CreateQrsPayload {
  quantity: number;
  prize_type: QrPrizeType;
  page?: number;
  position?: number;
  sticker_code?: number;
}

export interface QrPreview {
  prize_type: QrPrizeType;
  status: QrStatus;
  in_collection: boolean;
  can_redeem: boolean;
  album: {
    code: string | number;
    name: string;
    full_image_url: string | null;
  };
}

export interface RedeemedSticker {
  alb_fot_tit?: string;
  full_image_url: string;
  [key: string]: any;
}

export type RedeemErrorCode =
  | "ALBUM_NOT_IN_COLLECTION"
  | "QR_ALREADY_REDEEMED"
  | "PRIZE_UNAVAILABLE"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "UNKNOWN";

export type RedeemResult =
  | { ok: true; message: string; sticker: RedeemedSticker }
  | { ok: false; code: RedeemErrorCode; message: string; albumCode?: string | number };

export const useQrStore = defineStore("qr", {
  state: () => ({
    qrs: [] as AlbumQr[],
    qrsPagination: {} as Omit<AlbumQrsResponse, "data">,
    loadingQrs: false,
    errorQrs: null as string | null,
    creatingQrs: false,
  }),
  actions: {
    async fetchAlbumQrs(
      albumCode: string,
      status: QrStatus,
      page: number = 1,
    ): Promise<AlbumQr[] | null> {
      this.loadingQrs = true;
      this.errorQrs = null;
      try {
        const baseUrl = import.meta.env.VITE_API_URL || "";
        const token = await getAuthToken();
        if (!token) throw new Error("Authentication required");

        const res = await fetch(
          `${baseUrl}/api/album/${albumCode}/qr?status=${status}&page=${page}`,
          {
            headers: {
              Accept: "application/json",
              ...authHeaders(token),
            },
          },
        );
        if (!res.ok) {
          throw new Error(await extractErrorMessage(res, "Error fetching QR codes"));
        }
        const data: AlbumQrsResponse = await res.json();
        this.qrs = data.data;
        const { data: _, ...pagination } = data;
        this.qrsPagination = pagination;
        return data.data;
      } catch (e: any) {
        this.errorQrs = e?.message || "Error loading QR codes";
        return null;
      } finally {
        this.loadingQrs = false;
      }
    },

    async createAlbumQrs(
      albumCode: string,
      payload: CreateQrsPayload,
    ): Promise<{ ok: boolean; qrs: AlbumQr[] | null; error: string | null }> {
      this.creatingQrs = true;
      try {
        const baseUrl = import.meta.env.VITE_API_URL || "";
        const token = await getAuthToken();
        if (!token) return { ok: false, qrs: null, error: "Authentication required" };

        const res = await fetch(`${baseUrl}/api/album/${albumCode}/qr`, {
          method: "POST",
          headers: {
            Accept: "application/json",
            "Content-Type": "application/json",
            ...authHeaders(token),
          },
          body: JSON.stringify(payload),
        });
        if (!res.ok) {
          const error = await extractErrorMessage(res, "Could not create QR codes");
          return { ok: false, qrs: null, error };
        }
        const data = await res.json();
        return { ok: true, qrs: (data?.qrs as AlbumQr[]) ?? [], error: null };
      } catch (e: any) {
        return { ok: false, qrs: null, error: e?.message || "Could not create QR codes" };
      } finally {
        this.creatingQrs = false;
      }
    },

    async deleteAlbumQr(
      albumCode: string,
      pkid: number,
    ): Promise<{ ok: boolean; error: string | null }> {
      try {
        const baseUrl = import.meta.env.VITE_API_URL || "";
        const token = await getAuthToken();
        if (!token) return { ok: false, error: "Authentication required" };

        const res = await fetch(`${baseUrl}/api/album/${albumCode}/qr/${pkid}`, {
          method: "DELETE",
          headers: {
            Accept: "application/json",
            ...authHeaders(token),
          },
        });
        if (res.status === 409) {
          return { ok: false, error: "This QR was already redeemed and cannot be deleted." };
        }
        if (!res.ok) {
          const error = await extractErrorMessage(res, "Could not delete QR code");
          return { ok: false, error };
        }
        this.qrs = this.qrs.filter((qr) => qr.pkid !== pkid);
        if (typeof this.qrsPagination.total === "number" && this.qrsPagination.total > 0) {
          this.qrsPagination.total -= 1;
        }
        return { ok: true, error: null };
      } catch (e: any) {
        return { ok: false, error: e?.message || "Could not delete QR code" };
      }
    },

    async fetchQrPreview(
      token: string,
    ): Promise<{ preview: QrPreview | null; notFound: boolean; error: string | null }> {
      try {
        const baseUrl = import.meta.env.VITE_API_URL || "";
        const authToken = await getAuthToken();
        if (!authToken) return { preview: null, notFound: false, error: "Authentication required" };

        const res = await fetch(`${baseUrl}/api/qr/${token}`, {
          headers: {
            Accept: "application/json",
            ...authHeaders(authToken),
          },
        });
        if (res.status === 404) {
          return { preview: null, notFound: true, error: null };
        }
        if (!res.ok) {
          const error = await extractErrorMessage(res, "Could not load this QR code");
          return { preview: null, notFound: false, error };
        }
        const data: QrPreview = await res.json();
        return { preview: data, notFound: false, error: null };
      } catch (e: any) {
        return {
          preview: null,
          notFound: false,
          error: e?.message || "Could not load this QR code",
        };
      }
    },

    async redeemQr(token: string): Promise<RedeemResult> {
      try {
        const baseUrl = import.meta.env.VITE_API_URL || "";
        const authToken = await getAuthToken();
        if (!authToken) {
          return { ok: false, code: "UNKNOWN", message: "Authentication required" };
        }

        const res = await fetch(`${baseUrl}/api/qr/${token}/redeem`, {
          method: "POST",
          headers: {
            Accept: "application/json",
            ...authHeaders(authToken),
          },
        });

        let body: any = null;
        try {
          body = await res.json();
        } catch {
          // ignore parse errors (e.g. empty body)
        }

        if (res.ok && body?.success && body?.sticker) {
          return {
            ok: true,
            message: body.message ?? "",
            sticker: body.sticker as RedeemedSticker,
          };
        }

        const backendCode = typeof body?.code === "string" ? body.code : null;
        const message = typeof body?.message === "string" && body.message ? body.message : null;

        if (res.status === 409 && backendCode === "ALBUM_NOT_IN_COLLECTION") {
          return {
            ok: false,
            code: "ALBUM_NOT_IN_COLLECTION",
            message: message ?? "This album is not in your collection yet.",
            albumCode: body?.album_code,
          };
        }
        if (res.status === 410 && backendCode === "QR_ALREADY_REDEEMED") {
          return {
            ok: false,
            code: "QR_ALREADY_REDEEMED",
            message: message ?? "This QR has already been redeemed.",
          };
        }
        if (res.status === 410 && backendCode === "PRIZE_UNAVAILABLE") {
          return {
            ok: false,
            code: "PRIZE_UNAVAILABLE",
            message: message ?? "The prize for this QR is no longer available.",
          };
        }
        if (res.status === 403) {
          return {
            ok: false,
            code: "FORBIDDEN",
            message: message ?? "This album can't collect stickers right now.",
          };
        }
        if (res.status === 404) {
          return { ok: false, code: "NOT_FOUND", message: message ?? "This QR code is not valid." };
        }
        return {
          ok: false,
          code: "UNKNOWN",
          message: message ?? "Could not redeem this QR code. Please try again.",
        };
      } catch (e: any) {
        return {
          ok: false,
          code: "UNKNOWN",
          message: e?.message || "Could not redeem this QR code. Please try again.",
        };
      }
    },
  },
});
