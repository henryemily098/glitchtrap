import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";

const API_DOMAIN = process.env.API_DOMAIN;
const API_PATH = process.env.API_PATH;

if (!API_DOMAIN || !API_PATH) {
  console.warn(
    "[lib/api] API_DOMAIN atau API_PATH belum diset di environment variables."
  );
}

// PENTING: API_PATH di .env (mis. "/api/v1") SUDAH mengandung leading slash.
// Sebelumnya di sini ditambahkan "/" lagi secara manual, jadi hasilnya
// "http://host//api/v1" (double slash). Path dengan double slash di awal
// ("//api/v1/auth") TIDAK match pattern permitAll ("/api/v1/auth/**") di
// Spring Security backend (SecurityConfig.java) - request jatuh ke
// `anyRequest().authenticated()` dan langsung ditolak 401, PADAHAL endpoint
// itu memang sengaja publik (mis. getAuthorizeUrl, getPublicLeaderboard,
// getPublicArticles, getPublicMinigames - semua kena bug yang sama karena
// semuanya lewat BASE_URL ini). Endpoint yang butuh Bearer token tetap lolos
// kebetulan, karena JwtAuthenticationFilter berjalan di semua path apapun
// bentuk URL-nya, jadi bug ini "tersamar" - cuma request TANPA token yang
// kelihatan diblokir. Normalisasi di bawah ini bikin BASE_URL selalu benar
// satu slash, apapun format API_DOMAIN/API_PATH di .env (ada trailing slash
// atau tidak, ada leading slash atau tidak).
const normalizedDomain = (API_DOMAIN ?? "").replace(/\/+$/, "");
const normalizedPath = API_PATH ? (API_PATH.startsWith("/") ? API_PATH : `/${API_PATH}`) : "";
const BASE_URL = `${normalizedDomain}${normalizedPath}`;
const DEFAULT_TIMEOUT_MS = 8000;

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
    this.name = "ApiError";
  }
}

interface RequestOptions extends Omit<RequestInit, "body"> {
  token?: string;
  body?: unknown;
  timeoutMs?: number;
  responseType?: "json" | "text";
}

async function apiFetch<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { token, body, timeoutMs = DEFAULT_TIMEOUT_MS, headers, responseType = "json", ...rest } = options;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  // FormData (dipakai upload gambar Welcome/Goodbye) TIDAK boleh di-JSON.stringify
  // dan TIDAK boleh dikasih header Content-Type manual - biarkan fetch() sendiri
  // yang nyusun header multipart/form-data; boundary=... yang benar.
  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;

  try {
    const res = await fetch(`${BASE_URL}${path}`, {
      ...rest,
      headers: {
        ...(isFormData ? {} : { "Content-Type": "application/json" }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
      body: isFormData ? (body as FormData) : (body !== undefined ? JSON.stringify(body) : undefined),
      signal: controller.signal,
      cache: "no-store",
    });

    if (!res.ok) {
      let message = `Request ke ${path} gagal (${res.status})`;
      try {
        const errBody = await res.json();
        if (errBody?.message) message = errBody.message;
      } catch {
        // body bukan JSON / kosong - pakai pesan generik di atas
      }
      throw new ApiError(message, res.status);
    }

    if (res.status === 204) return undefined as T;
    if (responseType === "text") return (await res.text()) as T;
    const text = await res.text();
    return (text ? JSON.parse(text) : undefined) as T;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (error instanceof Error && error.name === "AbortError") {
      throw new ApiError(`Request ke ${path} timeout setelah ${timeoutMs}ms`, 504);
    }
    throw new ApiError(`Request ke ${path} gagal: ${(error as Error).message}`, 502);
  } finally {
    clearTimeout(timeout);
  }
}

/** Ambil token dari cookie di server - dipakai Server Component & Server Action, TIDAK PERNAH dioper sebagai prop ke Client Component. */
export async function getSessionToken(): Promise<string | undefined> {
    const cookieStore = await cookies();
    return cookieStore.get("session_token")?.value;
}

export const api = {
  getUser: (token: string) => apiFetch<any>("/user", { token }),
  getUserGuilds: (token: string) => apiFetch<any[]>("/user/guilds", { token }),
  getBotGuilds: (token: string) => apiFetch<any[]>("/user/guilds-client", { token }),
  getGuild: (token: string, guildId: string) => apiFetch<any>(`/user/guilds/${guildId}`, { token }),
  getConfiguration: (token: string, guildId: string) => apiFetch<any>(`/configuration/${guildId}`, { token }),
  saveConfiguration: (token: string, guildId: string, body: unknown) => apiFetch<any>(`/configuration/${guildId}`, { method: "POST", token, body }),
  getModeration: (token: string, guildId: string) => apiFetch<any>(`/moderation/${guildId}`, { token }),
  saveModeration: (token: string, guildId: string, body: unknown) => apiFetch<void>(`/moderation/${guildId}`, { method: "POST", token, body }),
  saveModerationBadwords: (token: string, guildId: string, badwords: string[]) => apiFetch<void>(`/moderation/${guildId}/badwords`, { method: "POST", token, body: badwords }),
  getLeveling: (token: string, guildId: string) => apiFetch<any>(`/leveling/${guildId}`, { token }),
  saveLeveling: (token: string, guildId: string, body: unknown) => apiFetch<void>(`/leveling/${guildId}`, { method: "POST", token, body }),
  getLevelingLeaderboard: (token: string, guildId: string, page = 0, size = 50) => apiFetch<any>(`/leveling/${guildId}/leaderboard?page=${page}&size=${size}`, { token }),
  // Publik - TIDAK butuh token, dipanggil dari halaman /leaderboard/:id yang
  // bisa diakses siapapun termasuk yang bukan anggota server.
  getPublicLeaderboard: (guildId: string, page = 0, size = 10, userId?: string) =>
    apiFetch<any>(`/public/leveling/${encodeURIComponent(guildId)}?page=${page}&size=${size}${userId ? `&userId=${encodeURIComponent(userId)}` : ""}`, {}),
  getMinigames: (token: string, guildId: string) => apiFetch<any>(`/minigames/${guildId}`, { token }),
  saveMinigames: (token: string, guildId: string, body: unknown) => apiFetch<void>(`/minigames/${guildId}`, { method: "POST", token, body }),
  getStarboard: (token: string, guildId: string) => apiFetch<any>(`/starboard/${guildId}`, { token }),
  saveStarboard: (token: string, guildId: string, body: unknown) => apiFetch<any>(`/starboard/${guildId}`, { method: "POST", token, body }),
  getWelcome: (token: string, guildId: string) => apiFetch<any>(`/welcome/${guildId}`, { token }),
  saveWelcomeTab: (token: string, guildId: string, formData: FormData) => apiFetch<any>(`/welcome/${guildId}/welcome`, { method: "POST", token, body: formData }),
  saveGoodbyeTab: (token: string, guildId: string, formData: FormData) => apiFetch<any>(`/welcome/${guildId}/goodbye`, { method: "POST", token, body: formData }),
  saveAutoRoles: (token: string, guildId: string, autoRoles: string[], roleAssignEnabled: boolean) => apiFetch<void>(`/welcome/${guildId}/autorole`, { method: "POST", token, body: { autoRoles, roleAssignEnabled } }),
  // Publik - dipakai halaman /minigames/:id/:gameId yang bisa diakses siapapun
  // (member server, bahkan yang belum login) - jadi TIDAK butuh token, sama
  // seperti getPublicLeaderboard di bawah.
  getPublicMinigames: (guildId: string) => apiFetch<any>(`/public/minigames/${guildId}`, {}),
  // Publik - dipakai halaman /player/:id (read-only player & queue).
  getPublicMusic: (guildId: string) => apiFetch<any>(`/public/music/${encodeURIComponent(guildId)}`, {}),
  getNotificationFeeds: (token: string, guildId: string) => apiFetch<{ feeds: any[] }>(`/notification/${guildId}`, { token }),
  createNotificationFeed: (token: string, guildId: string, body: unknown) => apiFetch<any>(`/notification/${guildId}`, { method: "POST", token, body }),
  deleteNotificationFeed: (token: string, guildId: string, feedId: number) => apiFetch<void>(`/notification/${guildId}/${feedId}`, { method: "DELETE", token }),
  sendAnnouncement: (token: string, guildId: string, formData: FormData) =>
    apiFetch<any>(`/announcement/${guildId}/send`, { method: "POST", token, body: formData }),
  getAnnouncementHistory: (token: string, guildId: string, page = 0, size = 10) =>
    apiFetch<any>(`/announcement/${guildId}/history?page=${page}&size=${size}`, { token }),
  getAnnouncementMessage: (token: string, guildId: string, announcementId: number) =>
    apiFetch<any>(`/announcement/${guildId}/${announcementId}/message`, { token }),
  deleteAnnouncement: (token: string, guildId: string, announcementId: number) =>
    apiFetch<void>(`/announcement/${guildId}/${announcementId}`, { method: "DELETE", token }),
  searchMusic: (token: string, guildId: string, query: string) => apiFetch<any[]>(`/music/${guildId}/search?q=${encodeURIComponent(query)}`, { token }),
  getPlayableVoiceChannels: (token: string, guildId: string) => apiFetch<any[]>(`/music/${guildId}/voice-channels`, { token }),
  getPlayableTextChannels: (token: string, guildId: string) => apiFetch<any[]>(`/music/${guildId}/text-channels`, { token }),
  sendMusicAction: (token: string, guildId: string, action: string, payload?: unknown) => apiFetch<void>(`/music/${guildId}/action`, { method: "POST", token, body: { action, payload } }),
  getAuthorizeUrl: () => apiFetch<string>("/auth", { responseType: "text" }),
  getInviteUrl: (guildId?: string) => apiFetch<string>(guildId ? `/auth/invite/${guildId}` : "/auth/invite", { responseType: "text" }),
  exchangeCode: (code: string) => apiFetch<{ token: string }>("/auth/callback", { method: "POST", body: { code } }),
  logout: (token: string) => apiFetch<void>("/auth/logout", { method: "POST", token }),
  createMusicTicket: (token: string, guildId: string) =>
    apiFetch<{ ticket: string }>(`/music/${guildId}/ws-ticket`, { method: "POST", token }),

  // --- Articles (publik - tanpa token, halaman /articles & /articles/:id) ---
  getPublicArticles: (category?: string, search?: string, page = 0, size = 12) =>
    apiFetch<any>(`/public/articles?page=${page}&size=${size}${category ? `&category=${category}` : ""}${search ? `&search=${encodeURIComponent(search)}` : ""}`, {}),
  getPublicArticle: (id: string) => apiFetch<any>(`/public/articles/${id}`, {}),

  // --- Articles (admin - wajib token + role) ---
  getAdminArticles: (token: string, category?: string, search?: string, page = 0, size = 20) =>
    apiFetch<any>(`/admin/articles?page=${page}&size=${size}${category ? `&category=${category}` : ""}${search ? `&search=${encodeURIComponent(search)}` : ""}`, { token }),
  getAdminArticle: (token: string, id: string) => apiFetch<any>(`/admin/articles/${id}`, { token }),
  createArticle: (token: string, formData: FormData) => apiFetch<any>("/admin/articles", { method: "POST", token, body: formData }),
  updateArticle: (token: string, id: string, formData: FormData) => apiFetch<any>(`/admin/articles/${id}`, { method: "POST", token, body: formData }),
  deleteArticle: (token: string, id: string) => apiFetch<void>(`/admin/articles/${id}`, { method: "DELETE", token }),

  // --- Admin dashboard (stats & staff/role) ---
  getAdminStats: (token: string) => apiFetch<any>("/admin/stats", { token }),
  getAdminStaff: (token: string) => apiFetch<any[]>("/admin/staff", { token }),
  assignAdminStaff: (token: string, body: { discordId: string; username: string; avatar?: string; role: string }) =>
    apiFetch<any>("/admin/staff", { method: "POST", token, body }),
  revokeAdminStaff: (token: string, discordId: string) => apiFetch<void>(`/admin/staff/${discordId}`, { method: "DELETE", token }),

  // --- Admin database management (owner/admin only) ---
  getDatabaseTables: (token: string) => apiFetch<any[]>("/admin/database/tables", { token }),
  getDatabaseTableRows: (token: string, tableName: string, page = 0, size = 25) =>
    apiFetch<any>(`/admin/database/tables/${tableName}?page=${page}&size=${size}`, { token }),

  // --- Moderation warnings (DB) & bans (live Discord API) ---
  getModerationWarnings: (token: string, guildId: string, params?: { page?: number; size?: number; search?: string }) => {
    const query = new URLSearchParams();
    query.set("page", String(params?.page ?? 0));
    query.set("size", String(params?.size ?? 10));
    if (params?.search) query.set("search", params.search);
    return apiFetch<{
      items: any[];
      page: number;
      size: number;
      totalItems: number;
      totalPages: number;
    }>(`/moderation/${guildId}/warnings?${query.toString()}`, { token });
  },
  deleteModerationWarning: (token: string, guildId: string, warningId: number) =>
    apiFetch<void>(`/moderation/${guildId}/warnings/${warningId}`, { method: "DELETE", token }),
  getModerationBans: (token: string, guildId: string, params?: { page?: number; size?: number; search?: string }) => {
    const query = new URLSearchParams();
    query.set("page", String(params?.page ?? 0));
    query.set("size", String(params?.size ?? 10));
    if (params?.search) query.set("search", params.search);
    return apiFetch<{
      bans: any[];
      auditLogAvailable: boolean;
      page: number;
      size: number;
      totalItems: number;
      totalPages: number;
    }>(`/moderation/${guildId}/bans?${query.toString()}`, { token });
  },
  unbanModerationMember: (token: string, guildId: string, userId: string) =>
    apiFetch<void>(`/moderation/${guildId}/bans/${userId}`, { method: "DELETE", token }),

  // --- AI Moderation (Gemini API + early warning alerts) ---
  getAiModerationConfig: (token: string, guildId: string) =>
    apiFetch<any>(`/moderation/${guildId}/ai`, { token }),
  saveAiModerationConfig: (token: string, guildId: string, body: unknown) =>
    apiFetch<any>(`/moderation/${guildId}/ai`, { method: "PUT", token, body }),
  getAiModerationAlerts: (token: string, guildId: string, params?: { status?: string; page?: number; size?: number }) => {
    const query = new URLSearchParams();
    query.set("page", String(params?.page ?? 0));
    query.set("size", String(params?.size ?? 10));
    if (params?.status) query.set("status", params.status);
    return apiFetch<{
      items: any[];
      page: number;
      size: number;
      totalItems: number;
      totalPages: number;
    }>(`/moderation/${guildId}/ai/alerts?${query.toString()}`, { token });
  },
  updateAiModerationAlertStatus: (token: string, guildId: string, alertId: number, body: { status: string; actorName?: string; note?: string }) =>
    apiFetch<any>(`/moderation/${guildId}/ai/alerts/${alertId}/status`, { method: "POST", token, body }),

  // --- Admin subscriptions management (owner/admin only) ---
  getAdminSubscriptions: (token: string, params?: { status?: string; targetType?: string; search?: string }) => {
    const query = new URLSearchParams();
    if (params?.status) query.set("status", params.status);
    if (params?.targetType) query.set("targetType", params.targetType);
    if (params?.search) query.set("search", params.search);
    const qs = query.toString();
    return apiFetch<any[]>(`/admin/subscriptions${qs ? `?${qs}` : ""}`, { token });
  },
  getAdminSubscriptionSummary: (token: string) => apiFetch<{
    total: number;
    active: number;
    lifetime: number;
    expired: number;
    revoked: number;
  }>("/admin/subscriptions/summary", { token }),
  createAdminSubscription: (token: string, body: {
    targetType: "GUILD" | "USER";
    targetId: string;
    plan: string;
    source?: string;
    durationDays?: number;
    lifetime?: boolean;
    expiresAt?: string;
    note?: string;
  }) => apiFetch<any>("/admin/subscriptions", { method: "POST", token, body }),
  updateAdminSubscription: (token: string, id: number, body: {
    plan?: string;
    status?: string;
    source?: string;
    extendDays?: number;
    lifetime?: boolean;
    expiresAt?: string;
    note?: string;
  }) => apiFetch<any>(`/admin/subscriptions/${id}`, { method: "PATCH", token, body }),
  deleteAdminSubscription: (token: string, id: number) =>
    apiFetch<void>(`/admin/subscriptions/${id}`, { method: "DELETE", token }),
};

// Di-wrap pakai React cache() supaya server component MANAPUN (page,
// layout, generateMetadata, dst) yang manggil ini dengan (token, guildId)
// yang sama, dalam 1 request/render yang sama, cukup benar-benar fetch ke
// backend SEKALI - panggilan berikutnya langsung dikasih hasil yang sama.
// Cache ini otomatis dibuang begitu request selesai (bukan cache
// persisten lintas-request), jadi data guild tetap selalu fresh tiap kali
// halaman dibuka/refresh - apalagi apiFetch sendiri sudah pakai
// cache: "no-store" di level fetch().
export const getGuildCached = cache((token: string, guildId: string) => api.getGuild(token, guildId));
