import { API_BASE_URL } from "./config";

export type ApiPayload = Record<string, unknown>;

/** Thrown for any response outside 2xx. `serverMessage` is the backend's `message`, if it sent one. */
export class ApiError extends Error {
  readonly status: number;
  readonly data: ApiPayload;
  readonly serverMessage?: string;

  constructor(status: number, data: ApiPayload) {
    const serverMessage =
      typeof data.message === "string" && data.message.trim() ? data.message : undefined;
    super(serverMessage ?? `Request failed with status ${status}`);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
    this.serverMessage = serverMessage;
  }
}

/** The backend's message for an ApiError, otherwise `fallback` (also used for network errors). */
export const getErrorMessage = (error: unknown, fallback: string) =>
  error instanceof ApiError && error.serverMessage ? error.serverMessage : fallback;

type QueryValue = string | number | boolean | null | undefined;

export type RequestOptions = {
  query?: Record<string, QueryValue>;
  signal?: AbortSignal;
};

const buildUrl = (path: string, query?: Record<string, QueryValue>) => {
  // Relative to this site unless VITE_API_URL is an absolute URL.
  const url = new URL(`${API_BASE_URL}${path}`, window.location.origin);

  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined && value !== null && value !== "") {
      url.searchParams.set(key, String(value));
    }
  }

  return url.toString();
};

/**
 * Messages for answers without the backend's own message, e.g. from Render or Vercel.
 * Undefined for other statuses, so callers keep their own fallback text.
 */
const fallbackMessage = (status: number): string | undefined => {
  if (status === 413) return "That file is too large. The limit is 5 MB.";
  if (status === 415) return "That file type isn't supported.";
  if (status === 502 || status === 503 || status === 504 || status === 0)
    return "The server is starting up or unavailable. Please try again in a moment.";
  return undefined;
};

const NOT_JSON = Symbol("not-json");

/** The JSON body, {} when empty, or NOT_JSON (e.g. an HTML page while the server wakes up). */
const parseBody = async (response: Response): Promise<ApiPayload | typeof NOT_JSON> => {
  const text = await response.text();
  if (!text) return {};

  const type = response.headers.get("content-type") ?? "";
  if (!type.includes("json")) return NOT_JSON;

  try {
    const parsed = JSON.parse(text) as unknown;
    return parsed && typeof parsed === "object" ? (parsed as ApiPayload) : { data: parsed };
  } catch {
    return NOT_JSON;
  }
};

/*
  Render's free plan sleeps the backend; the first request then takes up to a minute.
  Requests still running after SLOW_AFTER_MS are counted here so the UI can explain the
  wait (see ServerWakeNotice). There is deliberately no client-side timeout.
*/
const SLOW_AFTER_MS = 5_000;
let slowRequests = 0;
const slowListeners = new Set<() => void>();
const setSlow = (delta: number) => {
  slowRequests = Math.max(0, slowRequests + delta);
  slowListeners.forEach((listener) => listener());
};
export const slowRequestStore = {
  subscribe: (listener: () => void) => {
    slowListeners.add(listener);
    return () => slowListeners.delete(listener);
  },
  /** True while at least one request has been waiting longer than 5 seconds. */
  getSnapshot: () => slowRequests > 0,
};

const request = async <T = ApiPayload>(
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE",
  path: string,
  body?: unknown,
  options: RequestOptions = {}
): Promise<T> => {
  const isFormData = body instanceof FormData;
  const hasJsonBody = body !== undefined && !isFormData;

  let markedSlow = false;
  const slowTimer = window.setTimeout(() => {
    markedSlow = true;
    setSlow(1);
  }, SLOW_AFTER_MS);

  try {
    let response: Response;
    try {
      response = await fetch(buildUrl(path, options.query), {
        method,
        credentials: "include", // the auth token is an HTTP-only cookie
        headers: hasJsonBody ? { "Content-Type": "application/json" } : undefined,
        body: isFormData ? body : hasJsonBody ? JSON.stringify(body) : undefined,
        signal: options.signal,
      });
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") throw error;
      // Offline, DNS, or the connection dropped while the server restarted.
      throw new ApiError(0, { message: "Can't reach the server. Check your connection and try again." });
    }

    const data = await parseBody(response);

    if (data === NOT_JSON) {
      // An HTML error page or similar: never show it, and never treat it as success.
      const status = response.ok ? 503 : response.status;
      throw new ApiError(status, { message: fallbackMessage(status) });
    }

    if (!response.ok) {
      const hasMessage = typeof data.message === "string" && data.message.trim();
      throw new ApiError(response.status, hasMessage ? data : { ...data, message: fallbackMessage(response.status) });
    }

    return data as T;
  } finally {
    window.clearTimeout(slowTimer);
    if (markedSlow) setSlow(-1);
  }
};

export const api = {
  get: <T = ApiPayload>(path: string, options?: RequestOptions) =>
    request<T>("GET", path, undefined, options),
  post: <T = ApiPayload>(path: string, body?: unknown, options?: RequestOptions) =>
    request<T>("POST", path, body, options),
  put: <T = ApiPayload>(path: string, body?: unknown, options?: RequestOptions) =>
    request<T>("PUT", path, body, options),
  patch: <T = ApiPayload>(path: string, body?: unknown, options?: RequestOptions) =>
    request<T>("PATCH", path, body, options),
  /** `body` is sent as JSON, e.g. the password for deleting an account. */
  delete: <T = ApiPayload>(path: string, body?: unknown, options?: RequestOptions) =>
    request<T>("DELETE", path, body, options),
};
