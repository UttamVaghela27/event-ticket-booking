import axios from 'axios';

export const AUTH_TOKEN_KEY = 'auth_token';
export const AUTH_USER_KEY = 'auth_user';

let unauthorizedHandler: (() => void) | null = null;

/**
 * Registers a callback triggered whenever an authenticated API call returns 401.
 */
export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

/**
 * Clears stored authentication credentials from localStorage.
 */
export function clearStoredAuth(): void {
  localStorage.removeItem(AUTH_TOKEN_KEY);
  localStorage.removeItem(AUTH_USER_KEY);
}

/**
 * Handles an expired or invalid session by clearing credentials and notifying the app router.
 */
export function handleUnauthorizedSession(): void {
  clearStoredAuth();
  if (unauthorizedHandler) {
    unauthorizedHandler();
  } else {
    window.location.assign('/login');
  }
}

export function triggerUnauthorizedForTest(): void {
  handleUnauthorizedSession();
}

const DEFAULT_PRODUCTION_API_URL = 'https://event-ticket-booking-eaf3.onrender.com';

/**
 * Resolves the API base URL, falling back to the Render backend in production builds
 * if VITE_API_URL is unset or blank (prevents same-origin Vercel 405 errors on POST).
 */
export function resolveApiBaseUrl(viteApiUrl: string | undefined, mode: string): string {
  const trimmed = viteApiUrl?.trim();
  if (trimmed) {
    return trimmed.replace(/\/+$/, '');
  }
  return mode === 'production' ? DEFAULT_PRODUCTION_API_URL : '';
}

/**
 * Shared Axios instance configured with VITE_API_URL, Bearer token injection, and 401 handling.
 */
export const apiClient = axios.create({
  baseURL: resolveApiBaseUrl(import.meta.env.VITE_API_URL, import.meta.env.MODE),
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem(AUTH_TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const requestUrl: string = error?.config?.url ?? '';
    const isAuthEndpoint =
      requestUrl.includes('/api/auth/login') || requestUrl.includes('/api/auth/register');

    if (status === 401 && !isAuthEndpoint) {
      handleUnauthorizedSession();
    }

    return Promise.reject(error);
  },
);

/**
 * Extracts a user-friendly error message from an Axios/unknown error response.
 */
export function getApiErrorMessage(error: unknown, fallback = 'Something went wrong'): string {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as { message?: string } | undefined;
    if (data?.message) {
      return data.message;
    }
    if (error.message) {
      return error.message;
    }
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallback;
}
