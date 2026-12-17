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
  const url = new URL(`${API_BASE_URL}${path}`);

  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined && value !== null && value !== "") {
      url.searchParams.set(key, String(value));
    }
  }

  return url.toString();
};

const parseBody = async (response: Response): Promise<ApiPayload> => {
  const text = await response.text();
  if (!text) return {};

  try {
    const parsed = JSON.parse(text) as unknown;
    return parsed && typeof parsed === "object" ? (parsed as ApiPayload) : { data: parsed };
  } catch {
    return { message: text };
  }
};

const request = async <T = ApiPayload>(
  method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE",
  path: string,
  body?: unknown,
  options: RequestOptions = {}
): Promise<T> => {
  const isFormData = body instanceof FormData;
  const hasJsonBody = body !== undefined && !isFormData;

  const response = await fetch(buildUrl(path, options.query), {
    method,
    credentials: "include", // the auth token is an HTTP-only cookie
    headers: hasJsonBody ? { "Content-Type": "application/json" } : undefined,
    body: isFormData ? body : hasJsonBody ? JSON.stringify(body) : undefined,
    signal: options.signal,
  });

  const data = await parseBody(response);

  if (!response.ok) {
    throw new ApiError(response.status, data);
  }

  return data as T;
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
