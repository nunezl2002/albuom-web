import { defineStore } from "pinia";
import { getAuthToken, authHeaders } from "@/api/authHeaders";
import { invalidateAuthImage } from "@/composables/useAuthImage";

export interface Sticker {
  pkid: string | number;
  alb_code: string;
  alb_fot_page: string | number;
  alb_fot_posici: string | number;
  alb_fot_code: string | number;
  alb_fot_link: string;
  alb_fot_link1: string;
  alb_fot_tit: string;
  show: string | number | boolean;
  full_image_url: string;
  // Silhouette preview URL (admin listing)
  silhouette_image_url?: string | null;
  // From /api/album (public)
  alb_fot_niv?: string | number;
  alb_fot_tot?: string | null;
  alb_fot_des?: string;
  // From /api/collection (authenticated)
  alb_fot_desc?: string;
  fot_cons?: string;
  fot_cons1?: string;
  fot_code_apro?: string;
}

export interface AlbumPage {
  pkid: string;
  alb_fot_page: string | number;
  background_image_url: string | null;
  stickers?: Sticker[];
  // From /api/album
  alb_code?: string;
  // From /api/collection
  fot_albuom?: string;
}

export interface Album {
  pkid: string;
  alb_cli_code: string;
  alb_cli_fecinc: string;
  alb_cli_fecend: string;
  alb_cli_nroalb: string;
  alb_cli_pages: string;
  alb_cli_name: string;
  alb_cli_control: string;
  alb_cli_lan: string;
  alb_cli_que: string;
  alb_cli_wee: string;
  alb_cli_typ: string;
  stikers_count?: string;
  // From /api/collection (authenticated): stickers the user already owns/completed
  owned_stikers_count?: string | number;
  active?: boolean;
  background_image_url: string;
  front_page_image_url: string;
  back_cover_image_url: string;
  title_image_url: string;
  full_image_url: string;
  private_cover_image_url?: string | null;
  is_private?: boolean;
  // Max users allowed to add the album to their collection (null = unlimited).
  // Also present in public album responses.
  alb_cli_max_users?: number | string | null;
  // From /api/my/albums/{code}
  alb_cli_pass?: string | null;
  // From /api/my/albums/{code}: users that already have the album in their collection
  users_count?: number;
  // From /api/album detail
  pages?: AlbumPage[];
  // From /api/collection detail
  user_pages?: AlbumPage[];
}

/** Helper to get the description from a sticker (handles both API shapes) */
export function getStickerDescription(sticker: Sticker): string {
  return sticker.alb_fot_desc || sticker.alb_fot_des || "";
}

/** Resolves which image to render: silhouette when the sticker is not yet owned (`show` falsy). */
export function getStickerImageUrl(sticker: Sticker): string {
  const hidden =
    sticker.show === false || sticker.show === 0 || sticker.show === "0" || sticker.show === "false";
  return hidden && sticker.silhouette_image_url
    ? sticker.silhouette_image_url
    : sticker.full_image_url;
}

/** A unique silhouette within an album (admin): dedup of stickers sharing `alb_fot_link1`. */
export interface AlbumSilhouette {
  /** Raw path (`alb_fot_link1`) — the value sent as `silhouette_path` to reuse it. */
  path: string;
  /** Preview URL (`silhouette_image_url`), if the backend exposed one. */
  url: string | null;
  /** How many stickers of the album point to this silhouette. */
  count: number;
}

/** Helper to get pages from album detail (handles both API shapes) */
export function getAlbumPages(album: Album): AlbumPage[] {
  return album.user_pages ?? album.pages ?? [];
}

/**
 * Album state machine (`alb_cli_control`). Defines what the user can do with an album.
 * See docs/album-states-frontend.md for the full capability matrix.
 */
export const ALBUM_CONTROL = {
  DRAFT: 0,
  PRIVATE: 5,
  PREVIEW: 10,
  ACTIVE: 15,
  INACTIVE: 55,
  CLOSED: 65,
  COMPLETED: 77,
  ARCHIVED: 88,
} as const;

/** Parse `alb_cli_control` (comes from the API as a string) into a number. */
export function albumControl(album: Album | null | undefined): number {
  return album ? parseInt(String(album.alb_cli_control ?? ""), 10) || 0 : 0;
}

/** Whether the album can be added to a user's collection (states 5/10/15). */
export function canAddToCollection(control: number): boolean {
  return [ALBUM_CONTROL.PRIVATE, ALBUM_CONTROL.PREVIEW, ALBUM_CONTROL.ACTIVE].includes(
    control as 5 | 10 | 15,
  );
}

/** Whether the user can answer questions / earn stickers (states 5/15/65). */
export function canEarnStickers(control: number): boolean {
  return [ALBUM_CONTROL.PRIVATE, ALBUM_CONTROL.ACTIVE, ALBUM_CONTROL.CLOSED].includes(
    control as 5 | 15 | 65,
  );
}

/** Whether the album can still be filled: open packages / use the wall (any state except 55/88). */
export function canFillAlbum(control: number): boolean {
  return control !== ALBUM_CONTROL.INACTIVE && control !== ALBUM_CONTROL.ARCHIVED;
}

/** Human-readable label for an album state (UI badges). */
export function albumStateLabel(control: number): string {
  switch (control) {
    case ALBUM_CONTROL.DRAFT:
      return "Draft";
    case ALBUM_CONTROL.PRIVATE:
      return "Private";
    case ALBUM_CONTROL.PREVIEW:
      return "Preview";
    case ALBUM_CONTROL.ACTIVE:
      return "Active";
    case ALBUM_CONTROL.INACTIVE:
      return "Inactive";
    case ALBUM_CONTROL.CLOSED:
      return "Closed";
    case ALBUM_CONTROL.COMPLETED:
      return "Completed";
    case ALBUM_CONTROL.ARCHIVED:
      return "Archived";
    default:
      return "Unknown";
  }
}

export interface CloudPackage {
  alb_uni_alb: string;
  alb_uni_page: string;
  alb_uni_code: string;
  alb_uni_posici: string;
  alb_uni_link: string;
  alb_uni_cons: string;
  alb_uni_consec: string;
  alb_uni_cont: string | null;
  alb_uni_pkid: string | null;
  alb_uni_dates: string | null;
  alb_uni_pkidp: string;
  alb_uni_datesp: string;
  full_image_url: string;
  package_image_url: string;
}

export interface CloudAward {
  alb_pkid: string;
  alb_pre_alb: number;
  alb_pre_date: string;
  alb_pre_time: string;
  alb_pre_user: string;
  alb_pre_code: string;
  alb_pre_point: number;
  alb_pre_pointt: number;
  alb_pre_dateu: string | null;
}

export interface WallSticker {
  pla_fot_code: number;
  pla_fot_posici: number;
  pla_fot_page: number;
  pla_fot_link: string;
  amount: number;
  full_image_url: string;
}

export interface OpenedPackage {
  pkid1: string;
  pla_fot_albuom: number;
  pla_fot_code: number;
  pla_fot_posici: number;
  pla_fot_cons: number;
  pla_fot_page: number;
  pla_fot_link: string;
  pla_fot_cons1: number;
  pla_fot_cont: number;
  pla_fot_capro: string;
  pla_fot_date: string;
  full_image_url: string;
}

export interface PackageSummary {
  alb_uni_page: number;
  alb_uni_code: number;
  alb_uni_posici: number;
  total: number;
  available: number;
  assigned: number;
  opened: number;
}

export interface Question {
  alb_que_que: string;
  alb_que_alb: string;
  alb_que_date: string;
  alb_que_lan: string;
  alb_que_cons: string;
  alb_que_pre: string;
  alb_que_opc1: string;
  alb_que_opc2: string;
  alb_que_opc3: string;
  alb_que_opc4: string;
  alb_que_opc5: string;
  alb_que_res: string;
  alb_que_control: string;
  alb_que_eval: string;
  alb_que_video: string | null;
  alb_que_imagen: string | null;
  alb_que_typ: string;
  time: number;
}

export type QuizAnswerResult = "correct" | "incorrect" | "unanswered";

export type AlbumQuestionType = "text" | "image" | "video";

export interface AlbumQuestion {
  album_code: number | string;
  set_id: number | string;
  language: number | string;
  cons: number | string;
  type: AlbumQuestionType;
  text: string | null;
  image_url: string | null;
  video_url: string | null;
  option_a: string | null;
  option_b: string | null;
  option_c: string | null;
  option_d: string | null;
  option_e: string | null;
  correct_answer: "A" | "B" | "C" | "D" | "E";
}

interface AlbumQuestionsResponse {
  current_page: number;
  data: AlbumQuestion[];
  total: number;
  last_page: number;
  per_page: number;
  from: number | null;
  to: number | null;
  [key: string]: any;
}

interface WallStickerResponse {
  current_page: number;
  data: WallSticker[];
  total: number;
  last_page: number;
  [key: string]: any;
}

interface CloudPackageResponse {
  current_page: number;
  data: CloudPackage[];
  total: number;
  [key: string]: any;
}

interface AlbumResponse {
  current_page: number;
  data: Album[];
  total: number;
  [key: string]: any;
}

function appendCacheBuster<T extends string | null | undefined>(url: T, version: number): T {
  if (!url) return url;
  const sep = url.includes("?") ? "&" : "?";
  return `${url}${sep}v=${version}` as T;
}

export async function extractErrorMessage(res: Response, fallback: string): Promise<string> {
  try {
    const body = await res.json();
    // Album management is admin-only; non-admins are blocked here (the UI hides these flows,
    // so this is a safety net). Show a friendly English notice instead of the raw backend error.
    if (res.status === 403 && body?.error === "forbidden") {
      return "You don't have permission to manage albums.";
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
    // ignore parse errors
  }
  return `${fallback} (${res.status})`;
}

export const useAlbumStore = defineStore("album", {
  state: () => ({
    albums: [] as Album[],
    selectedAlbum: null as Album | null,
    albumDetail: null as Album | null,
    loading: false,
    loadingDetail: false,
    error: null as string | null,
    errorDetail: null as string | null,
    pagination: {} as Omit<AlbumResponse, "data">,
    myAlbums: [] as Album[],
    myAlbumsPagination: null as Omit<AlbumResponse, "data"> | null,
    loadingMyAlbums: false,
    errorMyAlbums: null as string | null,
    myAlbumDetail: null as Album | null,
    loadingMyAlbumDetail: false,
    errorMyAlbumDetail: null as string | null,
    albumPages: [] as AlbumPage[],
    loadingAlbumPages: false,
    errorAlbumPages: null as string | null,
    pageStickers: [] as Sticker[],
    loadingPageStickers: false,
    errorPageStickers: null as string | null,
    cloudPackages: [] as CloudPackage[],
    cloudAwards: [] as CloudAward[],
    cloudAwardsCount: 0,
    loadingCloud: false,
    openingPackage: false,
    openedPackage: null as OpenedPackage | null,
    errorCloud: null as string | null,
    wallStickers: [] as WallSticker[],
    wallPagination: null as Omit<WallStickerResponse, "data"> | null,
    loadingWall: false,
    errorWall: null as string | null,
    availableStickers: [] as WallSticker[],
    availableStickersPagination: null as Omit<WallStickerResponse, "data"> | null,
    loadingAvailableStickers: false,
    // Quiz state
    currentQuestion: null as Question | null,
    loadingQuestion: false,
    submittingAnswer: false,
    quizRound: 0,
    quizResults: [] as QuizAnswerResult[],
    errorQuiz: null as string | null,
    // Admin: album questions list
    myAlbumQuestions: [] as AlbumQuestion[],
    myAlbumQuestionsPagination: null as Omit<AlbumQuestionsResponse, "data"> | null,
    loadingMyAlbumQuestions: false,
    errorMyAlbumQuestions: null as string | null,
    // Add-to-collection flow
    availableAlbums: [] as Album[],
    loadingAvailable: false,
    errorAvailable: null as string | null,
    addingToCollection: false,
    errorAddToCollection: null as string | null,
    // Packages (sticker pools)
    albumPackages: [] as PackageSummary[],
    loadingAlbumPackages: false,
    errorAlbumPackages: null as string | null,
    mutatingPackages: false,
  }),
  actions: {
    selectAlbum(album: Album) {
      this.selectedAlbum = album;
    },
    async fetchAlbumsByCategory(categoryId: number) {
      this.loading = true;
      this.error = null;
      try {
        const baseUrl = import.meta.env.VITE_API_URL || "";
        const token = await getAuthToken();

        // Authenticated: /api/collection, Public: /api/album
        const endpoint = token ? "collection" : "album";
        const headers: Record<string, string> = token
          ? authHeaders(token, { Accept: "application/json" })
          : { Accept: "application/json" };

        const res = await fetch(`${baseUrl}/api/${endpoint}?category_id=${categoryId}`, {
          headers,
        });
        if (!res.ok) throw new Error("Error fetching albums");
        const data: AlbumResponse = await res.json();
        this.albums = data.data;
        this.pagination = { ...data, data: undefined };
      } catch (e: any) {
        this.error = e.message || "Error loading albums";
      } finally {
        this.loading = false;
      }
    },
    async fetchAvailableAlbums(categoryId: number) {
      this.loadingAvailable = true;
      this.errorAvailable = null;
      try {
        const baseUrl = import.meta.env.VITE_API_URL || "";
        const token = await getAuthToken();
        const headers: Record<string, string> = token
          ? authHeaders(token, { Accept: "application/json" })
          : { Accept: "application/json" };

        const res = await fetch(`${baseUrl}/api/album?category_id=${categoryId}`, { headers });
        if (!res.ok) throw new Error("Error fetching available albums");
        const data: AlbumResponse = await res.json();
        this.availableAlbums = data.data;
      } catch (e: any) {
        this.errorAvailable = e?.message || "Error loading available albums";
      } finally {
        this.loadingAvailable = false;
      }
    },
    async addToCollection(
      codeAlbum: string,
      password?: string,
    ): Promise<{ ok: boolean; error: string | null; code?: string }> {
      this.addingToCollection = true;
      this.errorAddToCollection = null;
      try {
        const baseUrl = import.meta.env.VITE_API_URL || "";
        const token = await getAuthToken();
        if (!token) {
          const error = "Authentication required";
          this.errorAddToCollection = error;
          return { ok: false, error };
        }

        const formData = new FormData();
        formData.append("code_album", codeAlbum);
        if (password && password.trim()) formData.append("password", password);

        const res = await fetch(`${baseUrl}/api/collection`, {
          method: "POST",
          headers: {
            Accept: "application/json",
            ...authHeaders(token),
          },
          body: formData,
        });
        if (!res.ok) {
          // 409 responses carry a machine-readable `code` (e.g. ALBUM_USER_LIMIT_REACHED)
          // so callers can branch on the reason.
          let code: string | undefined;
          try {
            const body = await res.clone().json();
            if (typeof body?.code === "string") code = body.code;
          } catch {
            // ignore parse errors
          }
          const error =
            code === "ALBUM_USER_LIMIT_REACHED"
              ? "This album has reached its maximum number of users."
              : await extractErrorMessage(res, "Could not add album");
          this.errorAddToCollection = error;
          return { ok: false, error, code };
        }
        return { ok: true, error: null };
      } catch (e: any) {
        const error = e?.message || "Could not add album";
        this.errorAddToCollection = error;
        return { ok: false, error };
      } finally {
        this.addingToCollection = false;
      }
    },
    async fetchAlbumPackages(albumCode: string): Promise<PackageSummary[] | null> {
      this.loadingAlbumPackages = true;
      this.errorAlbumPackages = null;
      try {
        const baseUrl = import.meta.env.VITE_API_URL || "";
        const token = await getAuthToken();
        if (!token) throw new Error("Authentication required");

        const res = await fetch(`${baseUrl}/api/album/${albumCode}/package`, {
          headers: {
            Accept: "application/json",
            ...authHeaders(token),
          },
        });
        if (!res.ok) {
          this.errorAlbumPackages = await extractErrorMessage(res, "Error fetching packages");
          return null;
        }
        const data: PackageSummary[] = await res.json();
        this.albumPackages = data;
        return data;
      } catch (e: any) {
        this.errorAlbumPackages = e?.message || "Error loading packages";
        return null;
      } finally {
        this.loadingAlbumPackages = false;
      }
    },
    async createPackages(
      albumCode: string,
      pageNumber: string | number,
      stickerCode: string | number,
      quantity: number,
    ): Promise<{ ok: boolean; created?: number; error: string | null }> {
      this.mutatingPackages = true;
      try {
        const baseUrl = import.meta.env.VITE_API_URL || "";
        const token = await getAuthToken();
        if (!token) return { ok: false, error: "Authentication required" };

        const res = await fetch(
          `${baseUrl}/api/album/${albumCode}/page/${pageNumber}/sticker/${stickerCode}/package`,
          {
            method: "POST",
            headers: {
              Accept: "application/json",
              "Content-Type": "application/json",
              ...authHeaders(token),
            },
            body: JSON.stringify({ quantity }),
          },
        );
        if (!res.ok) {
          const error = await extractErrorMessage(res, "Could not add packages");
          return { ok: false, error };
        }
        const data: { created: number } = await res.json();
        await this.fetchAlbumPackages(albumCode);
        return { ok: true, created: data.created, error: null };
      } catch (e: any) {
        return { ok: false, error: e?.message || "Could not add packages" };
      } finally {
        this.mutatingPackages = false;
      }
    },
    async deletePackages(
      albumCode: string,
      pageNumber: string | number,
      stickerCode: string | number,
    ): Promise<{ ok: boolean; deleted?: number; error: string | null }> {
      this.mutatingPackages = true;
      try {
        const baseUrl = import.meta.env.VITE_API_URL || "";
        const token = await getAuthToken();
        if (!token) return { ok: false, error: "Authentication required" };

        const res = await fetch(
          `${baseUrl}/api/album/${albumCode}/page/${pageNumber}/sticker/${stickerCode}/package`,
          {
            method: "DELETE",
            headers: {
              Accept: "application/json",
              ...authHeaders(token),
            },
          },
        );
        if (!res.ok) {
          const error = await extractErrorMessage(res, "Could not empty pool");
          return { ok: false, error };
        }
        const data: { deleted: number } = await res.json();
        await this.fetchAlbumPackages(albumCode);
        return { ok: true, deleted: data.deleted, error: null };
      } catch (e: any) {
        return { ok: false, error: e?.message || "Could not empty pool" };
      } finally {
        this.mutatingPackages = false;
      }
    },
    async fetchPageStickers(
      albumCode: string,
      pageNumber: string | number,
    ): Promise<Sticker[] | null> {
      this.loadingPageStickers = true;
      this.errorPageStickers = null;
      try {
        const baseUrl = import.meta.env.VITE_API_URL || "";
        const token = await getAuthToken();
        if (!token) throw new Error("Authentication required");

        const res = await fetch(`${baseUrl}/api/album/${albumCode}/page/${pageNumber}/sticker`, {
          headers: {
            Accept: "application/json",
            ...authHeaders(token),
          },
        });
        if (!res.ok) throw new Error("Error fetching stickers");
        const data: Sticker[] = await res.json();
        this.pageStickers = data;
        return data;
      } catch (e: any) {
        this.errorPageStickers = e?.message || "Error loading stickers";
        return null;
      } finally {
        this.loadingPageStickers = false;
      }
    },
    async createPageSticker(
      albumCode: string,
      pageNumber: string | number,
      payload: {
        position: string;
        title: string;
        description: string;
        image?: File | null;
        silhouette_image?: File | null;
        // Reuse an existing silhouette (`alb_fot_link1` of another sticker of the album).
        // Mutually exclusive with silhouette_image; the file wins if both are set.
        silhouette_path?: string | null;
      },
    ): Promise<{ sticker: Sticker | null; error: string | null }> {
      try {
        const baseUrl = import.meta.env.VITE_API_URL || "";
        const token = await getAuthToken();
        if (!token) throw new Error("Authentication required");

        const formData = new FormData();
        formData.append("position", payload.position);
        formData.append("title", payload.title);
        formData.append("description", payload.description);
        if (payload.image instanceof File) {
          formData.append("image", payload.image, payload.image.name);
        }
        if (payload.silhouette_image instanceof File) {
          formData.append(
            "silhouette_image",
            payload.silhouette_image,
            payload.silhouette_image.name,
          );
        } else if (payload.silhouette_path) {
          formData.append("silhouette_path", payload.silhouette_path);
        }

        const res = await fetch(`${baseUrl}/api/album/${albumCode}/page/${pageNumber}/sticker`, {
          method: "POST",
          headers: {
            Accept: "application/json",
            ...authHeaders(token),
          },
          body: formData,
        });
        if (!res.ok) {
          throw new Error(await extractErrorMessage(res, "Error creating sticker"));
        }
        const data: Sticker = await res.json();
        const version = Date.now();
        const bumped: Sticker = {
          ...data,
          full_image_url: appendCacheBuster(data.full_image_url, version) ?? data.full_image_url,
        };
        this.pageStickers = [...this.pageStickers, bumped];
        return { sticker: bumped, error: null };
      } catch (e: any) {
        return { sticker: null, error: e?.message || "Error creating sticker" };
      }
    },
    async updatePageSticker(
      albumCode: string,
      pageNumber: string | number,
      stickerCode: string | number,
      payload: {
        position: string;
        title: string;
        description: string;
        image?: File | null;
        silhouette_image?: File | null;
        // Reuse an existing silhouette (`alb_fot_link1` of another sticker of the album).
        // Mutually exclusive with silhouette_image; the file wins if both are set.
        silhouette_path?: string | null;
      },
    ): Promise<{ sticker: Sticker | null; error: string | null }> {
      try {
        const baseUrl = import.meta.env.VITE_API_URL || "";
        const token = await getAuthToken();
        if (!token) throw new Error("Authentication required");

        const formData = new FormData();
        formData.append("position", payload.position);
        formData.append("title", payload.title);
        formData.append("description", payload.description);
        if (payload.image instanceof File) {
          formData.append("image", payload.image, payload.image.name);
        }
        if (payload.silhouette_image instanceof File) {
          formData.append(
            "silhouette_image",
            payload.silhouette_image,
            payload.silhouette_image.name,
          );
        } else if (payload.silhouette_path) {
          formData.append("silhouette_path", payload.silhouette_path);
        }

        const res = await fetch(
          `${baseUrl}/api/album/${albumCode}/page/${pageNumber}/sticker/${stickerCode}`,
          {
            method: "POST",
            headers: {
              Accept: "application/json",
              ...authHeaders(token),
            },
            body: formData,
          },
        );
        if (!res.ok) {
          throw new Error(await extractErrorMessage(res, "Error updating sticker"));
        }
        const data: Sticker = await res.json();

        const prev = this.pageStickers.find((s) => String(s.alb_fot_code) === String(stickerCode));
        if (prev?.full_image_url) invalidateAuthImage(prev.full_image_url);
        // Uploading a silhouette file overwrites the same path, so the old cached blob is stale
        // (for this sticker and any other one sharing the silhouette).
        if (prev?.silhouette_image_url) invalidateAuthImage(prev.silhouette_image_url);

        const version = Date.now();
        const bumped: Sticker = {
          ...data,
          full_image_url: appendCacheBuster(data.full_image_url, version) ?? data.full_image_url,
          silhouette_image_url: appendCacheBuster(data.silhouette_image_url ?? null, version),
        };
        const idx = this.pageStickers.findIndex(
          (s) => String(s.alb_fot_code) === String(stickerCode),
        );
        if (idx !== -1) this.pageStickers[idx] = bumped;
        else this.pageStickers = [...this.pageStickers, bumped];
        return { sticker: bumped, error: null };
      } catch (e: any) {
        return { sticker: null, error: e?.message || "Error updating sticker" };
      }
    },
    async deletePageSticker(
      albumCode: string,
      pageNumber: string | number,
      stickerCode: string | number,
    ): Promise<{ ok: boolean; error: string | null }> {
      try {
        const baseUrl = import.meta.env.VITE_API_URL || "";
        const token = await getAuthToken();
        if (!token) throw new Error("Authentication required");

        const res = await fetch(
          `${baseUrl}/api/album/${albumCode}/page/${pageNumber}/sticker/${stickerCode}`,
          {
            method: "DELETE",
            headers: {
              Accept: "application/json",
              ...authHeaders(token),
            },
          },
        );
        if (!res.ok && res.status !== 204) {
          throw new Error(await extractErrorMessage(res, "Error deleting sticker"));
        }

        const removed = this.pageStickers.find(
          (s) => String(s.alb_fot_code) === String(stickerCode),
        );
        if (removed?.full_image_url) invalidateAuthImage(removed.full_image_url);
        this.pageStickers = this.pageStickers.filter(
          (s) => String(s.alb_fot_code) !== String(stickerCode),
        );
        return { ok: true, error: null };
      } catch (e: any) {
        return { ok: false, error: e?.message || "Error deleting sticker" };
      }
    },
    /**
     * Collect every unique silhouette of an album (admin): fetches the stickers of all
     * pages and dedups them by `alb_fot_link1`. Does NOT touch `pageStickers` so the
     * currently open page listing is preserved.
     */
    async fetchAlbumSilhouettes(
      albumCode: string,
    ): Promise<{ silhouettes: AlbumSilhouette[] | null; error: string | null }> {
      try {
        const baseUrl = import.meta.env.VITE_API_URL || "";
        const token = await getAuthToken();
        if (!token) throw new Error("Authentication required");
        const headers = { Accept: "application/json", ...authHeaders(token) };

        const pagesRes = await fetch(`${baseUrl}/api/album/${albumCode}/page`, { headers });
        if (!pagesRes.ok) {
          throw new Error(await extractErrorMessage(pagesRes, "Error fetching album pages"));
        }
        const pages: AlbumPage[] = await pagesRes.json();

        const stickerLists = await Promise.all(
          pages.map(async (page) => {
            const res = await fetch(
              `${baseUrl}/api/album/${albumCode}/page/${page.alb_fot_page}/sticker`,
              { headers },
            );
            if (!res.ok) return [] as Sticker[];
            return (await res.json()) as Sticker[];
          }),
        );

        const byPath = new Map<string, AlbumSilhouette>();
        for (const sticker of stickerLists.flat()) {
          const path = sticker.alb_fot_link1;
          if (!path) continue;
          const entry = byPath.get(path);
          if (entry) {
            entry.count += 1;
            if (!entry.url && sticker.silhouette_image_url) {
              entry.url = sticker.silhouette_image_url;
            }
          } else {
            byPath.set(path, {
              path,
              url: sticker.silhouette_image_url ?? null,
              count: 1,
            });
          }
        }
        return { silhouettes: [...byPath.values()], error: null };
      } catch (e: any) {
        return { silhouettes: null, error: e?.message || "Error loading silhouettes" };
      }
    },
    async fetchAlbumPages(albumCode: string): Promise<AlbumPage[] | null> {
      this.loadingAlbumPages = true;
      this.errorAlbumPages = null;
      try {
        const baseUrl = import.meta.env.VITE_API_URL || "";
        const token = await getAuthToken();
        if (!token) throw new Error("Authentication required");

        const res = await fetch(`${baseUrl}/api/album/${albumCode}/page`, {
          headers: {
            Accept: "application/json",
            ...authHeaders(token),
          },
        });
        if (!res.ok) throw new Error("Error fetching pages");
        const data: AlbumPage[] = await res.json();
        this.albumPages = data;
        return data;
      } catch (e: any) {
        this.errorAlbumPages = e?.message || "Error loading pages";
        return null;
      } finally {
        this.loadingAlbumPages = false;
      }
    },
    async deleteAlbumPage(
      albumCode: string,
      pageNumber: string | number,
    ): Promise<{ ok: boolean; error: string | null }> {
      try {
        const baseUrl = import.meta.env.VITE_API_URL || "";
        const token = await getAuthToken();
        if (!token) throw new Error("Authentication required");

        const res = await fetch(`${baseUrl}/api/album/${albumCode}/page/${pageNumber}`, {
          method: "DELETE",
          headers: {
            Accept: "application/json",
            ...authHeaders(token),
          },
        });
        if (!res.ok && res.status !== 204) {
          throw new Error(await extractErrorMessage(res, "Error deleting page"));
        }

        const removed = this.albumPages.find((p) => String(p.alb_fot_page) === String(pageNumber));
        if (removed?.background_image_url) invalidateAuthImage(removed.background_image_url);
        this.albumPages = this.albumPages.filter(
          (p) => String(p.alb_fot_page) !== String(pageNumber),
        );

        const dec = (album: Album): Album => {
          const current = parseInt(String(album.alb_cli_pages ?? "0"), 10) || 0;
          return { ...album, alb_cli_pages: String(Math.max(0, current - 1)) };
        };
        const idx = this.myAlbums.findIndex((a) => a.alb_cli_code === albumCode);
        if (idx !== -1) this.myAlbums[idx] = dec(this.myAlbums[idx]!);
        if (this.myAlbumDetail?.alb_cli_code === albumCode) {
          this.myAlbumDetail = dec(this.myAlbumDetail);
        }
        if (this.albumDetail?.alb_cli_code === albumCode) {
          this.albumDetail = dec(this.albumDetail);
        }
        return { ok: true, error: null };
      } catch (e: any) {
        return { ok: false, error: e?.message || "Error deleting page" };
      }
    },
    async updateAlbumPageBackground(
      albumCode: string,
      pageNumber: string | number,
      file: File | null,
    ): Promise<{ page: AlbumPage | null; error: string | null }> {
      try {
        const baseUrl = import.meta.env.VITE_API_URL || "";
        const token = await getAuthToken();
        if (!token) throw new Error("Authentication required");

        const formData = new FormData();
        if (file instanceof File) {
          formData.append("background_image", file, file.name);
        }

        const res = await fetch(`${baseUrl}/api/album/${albumCode}/page/${pageNumber}`, {
          method: "POST",
          headers: {
            Accept: "application/json",
            ...authHeaders(token),
          },
          body: formData,
        });
        if (!res.ok) {
          throw new Error(await extractErrorMessage(res, "Error updating page"));
        }
        const data: AlbumPage = await res.json();

        // Cache-bust + invalidate previous blob
        const prev = this.albumPages.find((p) => String(p.alb_fot_page) === String(pageNumber));
        if (prev?.background_image_url) invalidateAuthImage(prev.background_image_url);
        const version = Date.now();
        const bumped: AlbumPage = {
          ...data,
          background_image_url: appendCacheBuster(data.background_image_url, version),
        };
        const idx = this.albumPages.findIndex((p) => String(p.alb_fot_page) === String(pageNumber));
        if (idx !== -1) this.albumPages[idx] = { ...this.albumPages[idx]!, ...bumped };
        else this.albumPages = [...this.albumPages, bumped];
        return { page: bumped, error: null };
      } catch (e: any) {
        return { page: null, error: e?.message || "Error updating page" };
      }
    },
    async createAlbumPage(
      albumCode: string,
    ): Promise<{ page: AlbumPage | null; error: string | null }> {
      try {
        const baseUrl = import.meta.env.VITE_API_URL || "";
        const token = await getAuthToken();
        if (!token) throw new Error("Authentication required");

        const res = await fetch(`${baseUrl}/api/album/${albumCode}/page`, {
          method: "POST",
          headers: {
            Accept: "application/json",
            ...authHeaders(token),
          },
        });
        if (!res.ok) {
          throw new Error(await extractErrorMessage(res, "Error creating page"));
        }
        const page: AlbumPage = await res.json();

        // Sync local pages list and album page count
        this.albumPages = [...this.albumPages, page];
        const bumpPages = (album: Album): Album => {
          const current = parseInt(String(album.alb_cli_pages ?? "0"), 10) || 0;
          return { ...album, alb_cli_pages: String(current + 1) };
        };
        const idx = this.myAlbums.findIndex((a) => a.alb_cli_code === albumCode);
        if (idx !== -1) this.myAlbums[idx] = bumpPages(this.myAlbums[idx]!);
        if (this.myAlbumDetail?.alb_cli_code === albumCode) {
          this.myAlbumDetail = bumpPages(this.myAlbumDetail);
        }
        if (this.albumDetail?.alb_cli_code === albumCode) {
          this.albumDetail = bumpPages(this.albumDetail);
        }
        return { page, error: null };
      } catch (e: any) {
        return { page: null, error: e?.message || "Error creating page" };
      }
    },
    async createMyAlbum(payload: {
      name: string;
      category: string;
      start_date: string;
      end_date: string;
      language: string;
      // Max users allowed to add the album (integer >= 1). Omit for unlimited access.
      max_users?: string;
    }): Promise<{ album: Album | null; error: string | null }> {
      try {
        const baseUrl = import.meta.env.VITE_API_URL || "";
        const token = await getAuthToken();
        if (!token) throw new Error("Authentication required");

        const formData = new FormData();
        formData.append("name", payload.name);
        formData.append("category", payload.category);
        formData.append("start_date", payload.start_date);
        formData.append("end_date", payload.end_date);
        formData.append("language", payload.language);
        if (payload.max_users && payload.max_users.trim() !== "") {
          formData.append("max_users", payload.max_users.trim());
        }

        const res = await fetch(`${baseUrl}/api/album`, {
          method: "POST",
          headers: {
            Accept: "application/json",
            ...authHeaders(token),
          },
          body: formData,
        });
        if (!res.ok) {
          throw new Error(await extractErrorMessage(res, "Error creating album"));
        }
        const data: Album = await res.json();
        this.myAlbums = [data, ...this.myAlbums];
        if (this.myAlbumsPagination) {
          this.myAlbumsPagination = {
            ...this.myAlbumsPagination,
            total: (this.myAlbumsPagination.total ?? 0) + 1,
          };
        }
        return { album: data, error: null };
      } catch (e: any) {
        return { album: null, error: e?.message || "Error creating album" };
      }
    },
    async deleteMyAlbum(albumCode: string): Promise<{ ok: boolean; error: string | null }> {
      try {
        const baseUrl = import.meta.env.VITE_API_URL || "";
        const token = await getAuthToken();
        if (!token) throw new Error("Authentication required");

        const res = await fetch(`${baseUrl}/api/album/${albumCode}`, {
          method: "DELETE",
          headers: {
            Accept: "application/json",
            ...authHeaders(token),
          },
        });
        if (!res.ok) {
          throw new Error(await extractErrorMessage(res, "Error deleting album"));
        }

        const removed = this.myAlbums.find((a) => a.alb_cli_code === albumCode);
        if (removed) {
          for (const url of [
            removed.background_image_url,
            removed.front_page_image_url,
            removed.back_cover_image_url,
            removed.title_image_url,
            removed.full_image_url,
            removed.private_cover_image_url,
          ])
            invalidateAuthImage(url);
        }
        this.myAlbums = this.myAlbums.filter((a) => a.alb_cli_code !== albumCode);
        if (this.myAlbumsPagination) {
          const prevTotal = this.myAlbumsPagination.total ?? 0;
          this.myAlbumsPagination = {
            ...this.myAlbumsPagination,
            total: Math.max(0, prevTotal - 1),
          };
        }
        if (this.albumDetail?.alb_cli_code === albumCode) this.albumDetail = null;
        if (this.myAlbumDetail?.alb_cli_code === albumCode) this.myAlbumDetail = null;
        if (this.selectedAlbum?.alb_cli_code === albumCode) this.selectedAlbum = null;
        return { ok: true, error: null };
      } catch (e: any) {
        return { ok: false, error: e?.message || "Error deleting album" };
      }
    },
    async fetchMyAlbumDetail(albumCode: string): Promise<Album | null> {
      this.loadingMyAlbumDetail = true;
      this.errorMyAlbumDetail = null;
      try {
        const baseUrl = import.meta.env.VITE_API_URL || "";
        const token = await getAuthToken();
        if (!token) throw new Error("Authentication required");

        const res = await fetch(`${baseUrl}/api/my/albums/${albumCode}`, {
          headers: {
            Accept: "application/json",
            ...authHeaders(token),
          },
        });
        if (!res.ok) throw new Error("Error fetching album detail");
        const data: Album = await res.json();
        this.myAlbumDetail = data;
        return data;
      } catch (e: any) {
        this.errorMyAlbumDetail = e.message || "Error loading album detail";
        return null;
      } finally {
        this.loadingMyAlbumDetail = false;
      }
    },
    async updateMyAlbum(
      albumCode: string,
      payload: {
        name: string;
        category: string;
        start_date: string;
        end_date: string;
        language: string;
        password: string;
        control?: number | string;
        // Max users: undefined = leave the current limit untouched; null = remove the
        // limit (unlimited); numeric string = set/change it.
        max_users?: string | null;
        background_image?: File | null;
        title_image?: File | null;
        front_page_image?: File | null;
        back_cover_image?: File | null;
        private_cover_image?: File | null;
      },
    ): Promise<{ album: Album | null; error: string | null }> {
      try {
        const baseUrl = import.meta.env.VITE_API_URL || "";
        const token = await getAuthToken();
        if (!token) throw new Error("Authentication required");

        const formData = new FormData();
        formData.append("name", payload.name);
        formData.append("category", payload.category);
        formData.append("start_date", payload.start_date);
        formData.append("end_date", payload.end_date);
        formData.append("language", payload.language);
        formData.append("password", payload.password);
        // Privacy (state 5) is derived from the password on the backend, so we only send
        // `control` for the non-private states (10/15/55/65/77/88).
        if (payload.control !== undefined && String(payload.control).trim() !== "") {
          formData.append("control", String(payload.control));
        }
        // An empty string reaches Laravel as null (ConvertEmptyStringsToNull), removing the limit.
        if (payload.max_users !== undefined) {
          formData.append("max_users", payload.max_users ?? "");
        }

        const imageFields: Array<keyof typeof payload> = [
          "background_image",
          "title_image",
          "front_page_image",
          "back_cover_image",
          "private_cover_image",
        ];
        for (const field of imageFields) {
          const file = payload[field];
          if (file instanceof File) {
            formData.append(field, file, file.name);
          }
        }

        const res = await fetch(`${baseUrl}/api/album/${albumCode}`, {
          method: "POST",
          headers: {
            Accept: "application/json",
            ...authHeaders(token),
          },
          body: formData,
        });
        if (!res.ok) {
          throw new Error(await extractErrorMessage(res, "Error updating album"));
        }
        const data: Album = await res.json();

        // Drop blob cache for the original URLs so the next fetch hits the server
        const originalUrls = [
          data.background_image_url,
          data.front_page_image_url,
          data.back_cover_image_url,
          data.title_image_url,
          data.full_image_url,
          data.private_cover_image_url,
        ];
        for (const url of originalUrls) invalidateAuthImage(url);

        // Cache-bust query so Vue keys re-render and any other consumers re-fetch
        const version = Date.now();
        const bumped: Album = {
          ...data,
          background_image_url: appendCacheBuster(data.background_image_url, version),
          front_page_image_url: appendCacheBuster(data.front_page_image_url, version),
          back_cover_image_url: appendCacheBuster(data.back_cover_image_url, version),
          title_image_url: appendCacheBuster(data.title_image_url, version),
          full_image_url: appendCacheBuster(data.full_image_url, version),
          private_cover_image_url: appendCacheBuster(data.private_cover_image_url, version),
        };
        const idx = this.myAlbums.findIndex((a) => a.alb_cli_code === albumCode);
        if (idx !== -1) this.myAlbums[idx] = { ...this.myAlbums[idx]!, ...bumped };
        if (this.albumDetail?.alb_cli_code === albumCode) {
          this.albumDetail = { ...this.albumDetail, ...bumped };
        }
        if (this.myAlbumDetail?.alb_cli_code === albumCode) {
          this.myAlbumDetail = { ...this.myAlbumDetail, ...bumped };
        }
        return { album: bumped, error: null };
      } catch (e: any) {
        return { album: null, error: e?.message || "Error updating album" };
      }
    },
    async fetchMyAlbumQuestion(
      albumCode: string,
      language: string | number,
      cons: string | number,
    ): Promise<AlbumQuestion | null> {
      try {
        const baseUrl = import.meta.env.VITE_API_URL || "";
        const token = await getAuthToken();
        if (!token) throw new Error("Authentication required");

        const res = await fetch(
          `${baseUrl}/api/my/albums/${albumCode}/question/${language}/${cons}`,
          {
            headers: {
              Accept: "application/json",
              ...authHeaders(token),
            },
          },
        );
        if (!res.ok) {
          throw new Error(await extractErrorMessage(res, "Error fetching question"));
        }
        return (await res.json()) as AlbumQuestion;
      } catch {
        return null;
      }
    },
    async updateMyAlbumQuestion(
      albumCode: string,
      language: string | number,
      cons: string | number,
      payload: {
        type: AlbumQuestionType;
        text: string;
        option_a: string;
        option_b: string;
        option_c: string;
        option_d: string;
        option_e: string;
        correct_answer: "A" | "B" | "C" | "D" | "E";
        image?: File | null;
        video?: File | null;
      },
    ): Promise<{ question: AlbumQuestion | null; error: string | null }> {
      try {
        const baseUrl = import.meta.env.VITE_API_URL || "";
        const token = await getAuthToken();
        if (!token) throw new Error("Authentication required");

        const formData = new FormData();
        formData.append("type", payload.type);
        formData.append("text", payload.text);
        formData.append("option_a", payload.option_a);
        formData.append("option_b", payload.option_b);
        formData.append("option_c", payload.option_c);
        formData.append("option_d", payload.option_d);
        formData.append("option_e", payload.option_e);
        formData.append("correct_answer", payload.correct_answer);
        formData.append("cons", String(cons));
        if (payload.image instanceof File) {
          formData.append("image", payload.image, payload.image.name);
        }
        if (payload.video instanceof File) {
          formData.append("video", payload.video, payload.video.name);
        }

        const res = await fetch(
          `${baseUrl}/api/my/albums/${albumCode}/question/${language}/${cons}`,
          {
            method: "POST",
            headers: {
              Accept: "application/json",
              ...authHeaders(token),
            },
            body: formData,
          },
        );
        if (!res.ok) {
          throw new Error(await extractErrorMessage(res, "Error updating question"));
        }
        const data = (await res.json()) as AlbumQuestion;

        const prev = this.myAlbumQuestions.find(
          (q) => String(q.cons) === String(cons) && String(q.language) === String(language),
        );
        if (prev?.image_url) invalidateAuthImage(prev.image_url);
        if (prev?.video_url) invalidateAuthImage(prev.video_url);

        const version = Date.now();
        const bumped: AlbumQuestion = {
          ...data,
          image_url: appendCacheBuster(data.image_url, version),
          video_url: appendCacheBuster(data.video_url, version),
        };
        const idx = this.myAlbumQuestions.findIndex(
          (q) => String(q.cons) === String(cons) && String(q.language) === String(language),
        );
        if (idx !== -1) this.myAlbumQuestions[idx] = bumped;
        return { question: bumped, error: null };
      } catch (e: any) {
        return { question: null, error: e?.message || "Error updating question" };
      }
    },
    async createMyAlbumQuestion(
      albumCode: string,
      language: string | number,
      payload: {
        type: AlbumQuestionType;
        text: string;
        option_a: string;
        option_b: string;
        option_c: string;
        option_d: string;
        option_e: string;
        correct_answer: "A" | "B" | "C" | "D" | "E";
        cons: string | number;
        image?: File | null;
        video?: File | null;
      },
    ): Promise<{ question: AlbumQuestion | null; error: string | null }> {
      try {
        const baseUrl = import.meta.env.VITE_API_URL || "";
        const token = await getAuthToken();
        if (!token) throw new Error("Authentication required");

        const formData = new FormData();
        formData.append("type", payload.type);
        formData.append("text", payload.text);
        formData.append("option_a", payload.option_a);
        formData.append("option_b", payload.option_b);
        formData.append("option_c", payload.option_c);
        formData.append("option_d", payload.option_d);
        formData.append("option_e", payload.option_e);
        formData.append("correct_answer", payload.correct_answer);
        formData.append("cons", String(payload.cons));
        if (payload.image instanceof File) {
          formData.append("image", payload.image, payload.image.name);
        }
        if (payload.video instanceof File) {
          formData.append("video", payload.video, payload.video.name);
        }

        const res = await fetch(`${baseUrl}/api/my/albums/${albumCode}/question/${language}`, {
          method: "POST",
          headers: {
            Accept: "application/json",
            ...authHeaders(token),
          },
          body: formData,
        });
        if (!res.ok) {
          throw new Error(await extractErrorMessage(res, "Error creating question"));
        }
        const data = (await res.json()) as AlbumQuestion;

        const version = Date.now();
        const bumped: AlbumQuestion = {
          ...data,
          image_url: appendCacheBuster(data.image_url, version),
          video_url: appendCacheBuster(data.video_url, version),
        };
        this.myAlbumQuestions = [...this.myAlbumQuestions, bumped];
        if (this.myAlbumQuestionsPagination) {
          this.myAlbumQuestionsPagination = {
            ...this.myAlbumQuestionsPagination,
            total: (this.myAlbumQuestionsPagination.total ?? 0) + 1,
          };
        }
        return { question: bumped, error: null };
      } catch (e: any) {
        return { question: null, error: e?.message || "Error creating question" };
      }
    },
    async deleteMyAlbumQuestion(
      albumCode: string,
      language: string | number,
      cons: string | number,
    ): Promise<{ ok: boolean; error: string | null }> {
      try {
        const baseUrl = import.meta.env.VITE_API_URL || "";
        const token = await getAuthToken();
        if (!token) throw new Error("Authentication required");

        const res = await fetch(
          `${baseUrl}/api/my/albums/${albumCode}/question/${language}/${cons}`,
          {
            method: "DELETE",
            headers: {
              Accept: "application/json",
              ...authHeaders(token),
            },
          },
        );
        if (!res.ok && res.status !== 204) {
          throw new Error(await extractErrorMessage(res, "Error deleting question"));
        }

        const removed = this.myAlbumQuestions.find(
          (q) => String(q.cons) === String(cons) && String(q.language) === String(language),
        );
        if (removed?.image_url) invalidateAuthImage(removed.image_url);
        if (removed?.video_url) invalidateAuthImage(removed.video_url);

        this.myAlbumQuestions = this.myAlbumQuestions.filter(
          (q) => !(String(q.cons) === String(cons) && String(q.language) === String(language)),
        );
        if (this.myAlbumQuestionsPagination) {
          const prevTotal = this.myAlbumQuestionsPagination.total ?? 0;
          this.myAlbumQuestionsPagination = {
            ...this.myAlbumQuestionsPagination,
            total: Math.max(0, prevTotal - 1),
          };
        }
        return { ok: true, error: null };
      } catch (e: any) {
        return { ok: false, error: e?.message || "Error deleting question" };
      }
    },
    async fetchMyAlbumQuestions(
      albumCode: string,
      language: string | number,
      page: number = 1,
    ): Promise<AlbumQuestion[] | null> {
      this.loadingMyAlbumQuestions = true;
      this.errorMyAlbumQuestions = null;
      try {
        const baseUrl = import.meta.env.VITE_API_URL || "";
        const token = await getAuthToken();
        if (!token) throw new Error("Authentication required");

        const res = await fetch(
          `${baseUrl}/api/my/albums/${albumCode}/question/${language}?page=${page}`,
          {
            headers: {
              Accept: "application/json",
              ...authHeaders(token),
            },
          },
        );
        if (!res.ok) {
          throw new Error(await extractErrorMessage(res, "Error fetching questions"));
        }
        const data: AlbumQuestionsResponse = await res.json();
        this.myAlbumQuestions = data.data;
        const { data: _, ...pagination } = data;
        this.myAlbumQuestionsPagination = pagination;
        return data.data;
      } catch (e: any) {
        this.errorMyAlbumQuestions = e?.message || "Error loading questions";
        return null;
      } finally {
        this.loadingMyAlbumQuestions = false;
      }
    },
    async fetchMyAlbums(page: number = 1, perPage: number = 15) {
      this.loadingMyAlbums = true;
      this.errorMyAlbums = null;
      try {
        const baseUrl = import.meta.env.VITE_API_URL || "";
        const token = await getAuthToken();
        if (!token) throw new Error("Authentication required");

        const res = await fetch(`${baseUrl}/api/my/albums?per_page=${perPage}&page=${page}`, {
          headers: {
            Accept: "application/json",
            ...authHeaders(token),
          },
        });
        if (!res.ok) throw new Error("Error fetching my albums");
        const data: AlbumResponse = await res.json();
        this.myAlbums = data.data;
        const { data: _, ...pagination } = data;
        this.myAlbumsPagination = pagination;
      } catch (e: any) {
        this.errorMyAlbums = e.message || "Error loading my albums";
      } finally {
        this.loadingMyAlbums = false;
      }
    },
    async fetchAlbumDetail(albumCode: string, password?: string): Promise<boolean> {
      this.loadingDetail = true;
      this.errorDetail = null;
      try {
        const baseUrl = import.meta.env.VITE_API_URL || "";
        const token = await getAuthToken();

        // Authenticated: /api/collection/{code}, Public: /api/album/{code}
        const endpoint = token ? `collection/${albumCode}` : `album/${albumCode}`;
        const headers: Record<string, string> = token
          ? authHeaders(token, { Accept: "application/json" })
          : { Accept: "application/json" };

        const query = password ? `?password=${encodeURIComponent(password)}` : "";
        const res = await fetch(`${baseUrl}/api/${endpoint}${query}`, { headers });
        if (!res.ok) throw new Error("Error fetching album detail");
        const data: Album = await res.json();
        this.albumDetail = data;
        if (!this.selectedAlbum || this.selectedAlbum.alb_cli_code !== albumCode) {
          this.selectedAlbum = data;
        }
        return true;
      } catch (e: any) {
        this.errorDetail = e.message || "Error loading album detail";
        return false;
      } finally {
        this.loadingDetail = false;
      }
    },
    async fetchCloudAwards(albumCode: string) {
      try {
        const baseUrl = import.meta.env.VITE_API_URL || "";
        const token = await getAuthToken();
        if (!token) return;

        const res = await fetch(`${baseUrl}/api/user/album/${albumCode}/cloud/awards`, {
          headers: {
            Accept: "application/json",
            ...authHeaders(token),
          },
        });
        if (!res.ok) return;
        const data = await res.json();
        this.cloudAwards = Array.isArray(data) ? data : [];
        this.cloudAwardsCount = this.cloudAwards.length;
      } catch {
        this.cloudAwards = [];
        this.cloudAwardsCount = 0;
      }
    },
    async shuffleCloudPackages(albumCode: string) {
      this.loadingCloud = true;
      this.errorCloud = null;
      try {
        const baseUrl = import.meta.env.VITE_API_URL || "";
        const token = await getAuthToken();
        if (!token) throw new Error("Authentication required");

        const res = await fetch(`${baseUrl}/api/user/album/${albumCode}/cloud/shuffle`, {
          headers: {
            Accept: "application/json",
            ...authHeaders(token),
          },
        });
        if (!res.ok) {
          throw new Error(await extractErrorMessage(res, "Error shuffling cloud packages"));
        }
        const data: CloudPackageResponse = await res.json();
        this.cloudPackages = data.data;
      } catch (e: any) {
        this.errorCloud = e.message || "Error shuffling cloud packages";
      } finally {
        this.loadingCloud = false;
      }
    },
    async fetchCloudPackages(albumCode: string) {
      this.loadingCloud = true;
      this.errorCloud = null;
      try {
        const baseUrl = import.meta.env.VITE_API_URL || "";
        const token = await getAuthToken();
        if (!token) throw new Error("Authentication required");

        const res = await fetch(`${baseUrl}/api/user/album/${albumCode}/cloud/packages`, {
          headers: {
            Accept: "application/json",
            ...authHeaders(token),
          },
        });
        if (!res.ok) {
          throw new Error(await extractErrorMessage(res, "Error fetching cloud packages"));
        }
        const data: CloudPackageResponse = await res.json();
        this.cloudPackages = data.data;
      } catch (e: any) {
        this.errorCloud = e.message || "Error loading cloud packages";
      } finally {
        this.loadingCloud = false;
      }
    },
    async fetchWallStickers(albumCode: string, page: number = 1) {
      this.loadingWall = true;
      this.errorWall = null;
      try {
        const baseUrl = import.meta.env.VITE_API_URL || "";
        const token = await getAuthToken();
        if (!token) throw new Error("Authentication required");

        const res = await fetch(`${baseUrl}/api/user/album/${albumCode}/wall?page=${page}`, {
          headers: {
            Accept: "application/json",
            ...authHeaders(token),
          },
        });
        if (!res.ok) throw new Error("Error fetching wall stickers");
        const data: WallStickerResponse = await res.json();
        this.wallStickers = data.data;
        const { data: _, ...pagination } = data;
        this.wallPagination = pagination;
      } catch (e: any) {
        this.errorWall = e.message || "Error loading wall stickers";
      } finally {
        this.loadingWall = false;
      }
    },
    async fetchAvailableStickers(albumCode: string, page: number = 1) {
      this.loadingAvailableStickers = true;
      try {
        const baseUrl = import.meta.env.VITE_API_URL || "";
        const token = await getAuthToken();
        if (!token) throw new Error("Authentication required");

        const res = await fetch(`${baseUrl}/api/user/album/${albumCode}/sticker?page=${page}`, {
          headers: {
            Accept: "application/json",
            ...authHeaders(token),
          },
        });
        if (!res.ok) throw new Error("Error fetching available stickers");
        const data: WallStickerResponse = await res.json();
        this.availableStickers = data.data;
        const { data: _, ...pagination } = data;
        this.availableStickersPagination = pagination;
      } catch {
        this.availableStickers = [];
      } finally {
        this.loadingAvailableStickers = false;
      }
    },
    async addWallSticker(
      albumCode: string,
      sticker: WallSticker,
    ): Promise<{ ok: boolean; error: string | null }> {
      try {
        const baseUrl = import.meta.env.VITE_API_URL || "";
        const token = await getAuthToken();
        if (!token) throw new Error("Authentication required");

        const formData = new FormData();
        formData.append("code_sticker", String(sticker.pla_fot_code));
        formData.append("position", String(sticker.pla_fot_posici));
        formData.append("page", String(sticker.pla_fot_page));

        const res = await fetch(`${baseUrl}/api/user/album/${albumCode}/wall/add`, {
          method: "POST",
          headers: {
            Accept: "application/json",
            ...authHeaders(token),
          },
          body: formData,
        });
        if (!res.ok) {
          return {
            ok: false,
            error: await extractErrorMessage(res, "Error adding sticker to wall"),
          };
        }
        return { ok: true, error: null };
      } catch (e: any) {
        return { ok: false, error: e?.message || "Error adding sticker to wall" };
      }
    },
    async removeWallSticker(
      albumCode: string,
      sticker: WallSticker,
    ): Promise<{ ok: boolean; error: string | null }> {
      try {
        const baseUrl = import.meta.env.VITE_API_URL || "";
        const token = await getAuthToken();
        if (!token) throw new Error("Authentication required");

        const formData = new FormData();
        formData.append("code_sticker", String(sticker.pla_fot_code));
        formData.append("position", String(sticker.pla_fot_posici));
        formData.append("page", String(sticker.pla_fot_page));

        const res = await fetch(`${baseUrl}/api/user/album/${albumCode}/wall/remove`, {
          method: "POST",
          headers: {
            Accept: "application/json",
            ...authHeaders(token),
          },
          body: formData,
        });
        if (!res.ok) {
          return { ok: false, error: await extractErrorMessage(res, "Error removing sticker") };
        }

        // Update local state: decrement amount or remove
        const idx = this.wallStickers.findIndex(
          (s) =>
            s.pla_fot_code === sticker.pla_fot_code && s.pla_fot_posici === sticker.pla_fot_posici,
        );
        if (idx !== -1) {
          const found = this.wallStickers[idx]!;
          if (found.amount > 1) {
            found.amount--;
          } else {
            this.wallStickers.splice(idx, 1);
          }
        }
        return { ok: true, error: null };
      } catch (e: any) {
        return { ok: false, error: e?.message || "Error removing sticker" };
      }
    },
    async openCloudPackage(albumCode: string, pkg: CloudPackage) {
      if (this.cloudAwards.length === 0) return null;

      this.openingPackage = true;
      this.openedPackage = null;
      try {
        const baseUrl = import.meta.env.VITE_API_URL || "";
        const token = await getAuthToken();
        if (!token) throw new Error("Authentication required");

        const award = this.cloudAwards[0];
        if (!award) throw new Error("No awards available");
        const formData = new FormData();
        formData.append("code_sticker", pkg.alb_uni_code);
        formData.append("position", pkg.alb_uni_posici);
        formData.append("page", pkg.alb_uni_page);
        formData.append("cons", pkg.alb_uni_cons);
        formData.append("consec", pkg.alb_uni_consec);
        formData.append("awards_code", award.alb_pre_code);

        const res = await fetch(`${baseUrl}/api/user/album/${albumCode}/cloud/packages/open`, {
          method: "POST",
          headers: {
            Accept: "application/json",
            ...authHeaders(token),
          },
          body: formData,
        });
        if (!res.ok) {
          throw new Error(await extractErrorMessage(res, "Error opening package"));
        }
        const data = await res.json();

        if (data.success && data.package) {
          this.openedPackage = data.package;
          // Remove the used award and update count
          this.cloudAwards.shift();
          this.cloudAwardsCount = this.cloudAwards.length;
          // Remove the opened package from the list
          this.cloudPackages = this.cloudPackages.filter(
            (p) => p.alb_uni_pkidp !== pkg.alb_uni_pkidp,
          );
          return data.package as OpenedPackage;
        }
        throw new Error(data.message || "Error opening package");
      } catch (e: any) {
        this.errorCloud = e.message || "Error opening package";
        return null;
      } finally {
        this.openingPackage = false;
      }
    },
    async fetchQuestion(albumCode: string) {
      this.loadingQuestion = true;
      this.errorQuiz = null;
      try {
        const baseUrl = import.meta.env.VITE_API_URL || "";
        const token = await getAuthToken();
        if (!token) throw new Error("Authentication required");

        const res = await fetch(`${baseUrl}/api/user/album/${albumCode}/question`, {
          headers: {
            Accept: "application/json",
            ...authHeaders(token),
          },
        });
        if (res.status === 403) {
          const data = await res.json();
          throw new Error(data.message || "No more uses available");
        }
        if (!res.ok) throw new Error("Error fetching question");
        const data: Question = await res.json();
        if (data.alb_que_imagen && !/^https?:\/\//i.test(data.alb_que_imagen)) {
          data.alb_que_imagen = `${baseUrl}/api/image/auth/images/${data.alb_que_imagen.replace(/^\/+/, "")}`;
        }
        if (data.alb_que_video && !/^https?:\/\//i.test(data.alb_que_video)) {
          data.alb_que_video = `${baseUrl}/api/image/auth/images/${data.alb_que_video.replace(/^\/+/, "")}`;
        }
        this.currentQuestion = data;
      } catch (e: any) {
        this.errorQuiz = e.message || "Error loading question";
      } finally {
        this.loadingQuestion = false;
      }
    },
    async submitAnswer(albumCode: string, answer: string): Promise<QuizAnswerResult | null> {
      if (!this.currentQuestion) return null;
      this.submittingAnswer = true;
      try {
        const baseUrl = import.meta.env.VITE_API_URL || "";
        const token = await getAuthToken();
        if (!token) throw new Error("Authentication required");

        const formData = new FormData();
        formData.append("alb_que_cons", this.currentQuestion.alb_que_cons);
        formData.append("alb_que_control", this.currentQuestion.alb_que_control);
        formData.append("answer", answer);

        const res = await fetch(`${baseUrl}/api/user/album/${albumCode}/question/answer`, {
          method: "POST",
          headers: {
            Accept: "application/json",
            ...authHeaders(token),
          },
          body: formData,
        });

        if (res.status === 201) return "correct";
        if (res.status === 400) return "incorrect";
        throw new Error("Unexpected response");
      } catch (e: any) {
        this.errorQuiz = e.message || "Error submitting answer";
        return null;
      } finally {
        this.submittingAnswer = false;
      }
    },
    resetQuiz() {
      this.currentQuestion = null;
      this.quizRound = 0;
      this.quizResults = [];
      this.errorQuiz = null;
    },
  },
});
