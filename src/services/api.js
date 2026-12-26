const configuredApiBaseUrl = import.meta.env.VITE_API_BASE_URL;
export const API_BASE_URL = configuredApiBaseUrl
  ? configuredApiBaseUrl.replace(/\/+$/, '')
  : import.meta.env.DEV
    ? ''
    : 'https://realestate.nexovatechzone.com/api/v1';

const API_VERSION_PATH = '/api/v1';

export const buildApiUrl = (path) => {
  if (/^https?:\/\//i.test(path)) return path;

  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  if (!API_BASE_URL) return normalizedPath;

  const baseUrl = API_BASE_URL.replace(/\/+$/, '');
  if (
    baseUrl.endsWith(API_VERSION_PATH) &&
    (normalizedPath === API_VERSION_PATH || normalizedPath.startsWith(`${API_VERSION_PATH}/`))
  ) {
    return `${baseUrl}${normalizedPath.slice(API_VERSION_PATH.length)}`;
  }

  return `${baseUrl}${normalizedPath}`;
};

export const resolveResourceUrl = (path) => {
  if (/^https?:\/\//i.test(path)) return path;
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const origin = API_BASE_URL.replace(/\/api\/v1\/?$/, '');
  return `${origin}${normalizedPath}`;
};

const ACCESS_TOKEN_KEY = 'asalowner_access_token';
const REFRESH_TOKEN_KEY = 'asalowner_refresh_token';
const USER_KEY = 'asalowner_user';

const LEGACY_JEEVA_ACCESS_TOKEN_KEY = 'jeeva_access_token';
const LEGACY_JEEVA_REFRESH_TOKEN_KEY = 'jeeva_refresh_token';
const LEGACY_JEEVA_USER_KEY = 'jeeva_user';
const LEGACY_ACCESS_TOKEN_KEY = 'propdeal_access_token';
const LEGACY_REFRESH_TOKEN_KEY = 'propdeal_refresh_token';
const LEGACY_USER_KEY = 'propdeal_user';
const LEGACY_TRUE_OWNER_ACCESS_TOKEN_KEY = 'trueowner_access_token';
const LEGACY_TRUE_OWNER_REFRESH_TOKEN_KEY = 'trueowner_refresh_token';
const LEGACY_TRUE_OWNER_USER_KEY = 'trueowner_user';

let authFailureHandler = null;
let tokensUpdatedHandler = null;
let refreshPromise = null;

export class ApiError extends Error {
  constructor(message, status, data = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

const getMigratedStorageValue = (key, ...legacyKeys) => {
  const currentValue = localStorage.getItem(key);
  if (currentValue !== null) return currentValue;

  for (const legacyKey of legacyKeys) {
    const legacyValue = localStorage.getItem(legacyKey);
    if (legacyValue !== null) {
      localStorage.setItem(key, legacyValue);
      return legacyValue;
    }
  }

  return null;
};

export const tokenStorage = {
  getAccessToken: () => getMigratedStorageValue(
    ACCESS_TOKEN_KEY,
    LEGACY_TRUE_OWNER_ACCESS_TOKEN_KEY,
    LEGACY_JEEVA_ACCESS_TOKEN_KEY,
    LEGACY_ACCESS_TOKEN_KEY
  ),
  getRefreshToken: () => getMigratedStorageValue(
    REFRESH_TOKEN_KEY,
    LEGACY_TRUE_OWNER_REFRESH_TOKEN_KEY,
    LEGACY_JEEVA_REFRESH_TOKEN_KEY,
    LEGACY_REFRESH_TOKEN_KEY
  ),
  getUser: () => {
    try {
      const raw = getMigratedStorageValue(
        USER_KEY,
        LEGACY_TRUE_OWNER_USER_KEY,
        LEGACY_JEEVA_USER_KEY,
        LEGACY_USER_KEY
      );
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  },
  setSession: ({ accessToken, refreshToken, user }) => {
    if (accessToken) localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
    if (refreshToken) localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
    if (user !== undefined) {
      if (user) {
        localStorage.setItem(USER_KEY, JSON.stringify(user));
      } else {
        localStorage.removeItem(USER_KEY);
      }
    }
  },
  clear: () => {
    localStorage.removeItem(ACCESS_TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem(LEGACY_ACCESS_TOKEN_KEY);
    localStorage.removeItem(LEGACY_REFRESH_TOKEN_KEY);
    localStorage.removeItem(LEGACY_USER_KEY);
    localStorage.removeItem(LEGACY_JEEVA_ACCESS_TOKEN_KEY);
    localStorage.removeItem(LEGACY_JEEVA_REFRESH_TOKEN_KEY);
    localStorage.removeItem(LEGACY_JEEVA_USER_KEY);
    localStorage.removeItem(LEGACY_TRUE_OWNER_ACCESS_TOKEN_KEY);
    localStorage.removeItem(LEGACY_TRUE_OWNER_REFRESH_TOKEN_KEY);
    localStorage.removeItem(LEGACY_TRUE_OWNER_USER_KEY);
  }
};

export const setAuthCallbacks = ({ onAuthFailure, onTokensUpdated }) => {
  authFailureHandler = onAuthFailure || null;
  tokensUpdatedHandler = onTokensUpdated || null;
};

const extractErrorMessage = (payload, fallbackStatus) => {
  if (!payload) return `Request failed (${fallbackStatus})`;
  if (typeof payload === 'string') return payload;
  if (Array.isArray(payload.errors) && payload.errors.length > 0) {
    const first = payload.errors[0];
    if (typeof first === 'string') return first;
    if (first?.message) return first.message;
  }
  if (payload.error?.message) return payload.error.message;
  if (typeof payload.error === 'string') return payload.error;
  if (payload.message) return payload.message;
  return `Request failed (${fallbackStatus})`;
};

const parseResponseBody = async (response) => {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
};

const extractSessionTokens = (payload) => {
  const data = payload?.data ?? payload ?? {};
  return {
    accessToken: data.accessToken || data.token || null,
    refreshToken: data.refreshToken || null,
    user: data.user || null
  };
};

export const rotateRefreshToken = async () => {
  if (refreshPromise) return refreshPromise;

  const currentRefreshToken = tokenStorage.getRefreshToken();
  if (!currentRefreshToken) {
    throw new ApiError('No refresh token available', 401);
  }

  refreshPromise = (async () => {
    const response = await fetch(buildApiUrl('/api/v1/auth/refresh'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: currentRefreshToken })
    });

    const payload = await parseResponseBody(response);
    if (!response.ok) {
      tokenStorage.clear();
      if (authFailureHandler) authFailureHandler();
      throw new ApiError(extractErrorMessage(payload, response.status), response.status, payload);
    }

    const tokens = extractSessionTokens(payload);
    if (!tokens.accessToken) {
      tokenStorage.clear();
      if (authFailureHandler) authFailureHandler();
      throw new ApiError('Invalid refresh response', 401, payload);
    }

    tokenStorage.setSession({
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken || currentRefreshToken,
      user: tokens.user || undefined
    });

    if (tokensUpdatedHandler) {
      tokensUpdatedHandler(tokens);
    }

    return tokens.accessToken;
  })();

  try {
    return await refreshPromise;
  } finally {
    refreshPromise = null;
  }
};

const AUTH_NO_REFRESH_PATHS = [
  '/api/v1/auth/login',
  '/api/v1/auth/buyer/login',
  '/api/v1/auth/register',
  '/api/v1/auth/buyer/register',
  '/api/v1/auth/refresh',
  '/api/v1/auth/forgot-password',
  '/api/v1/auth/reset-password'
];

export const apiRequest = async (path, options = {}) => {
  const {
    method = 'GET',
    body,
    query,
    headers = {},
    auth = true,
    retry = true,
    signal
  } = options;

  let url = buildApiUrl(path);
  if (query && typeof query === 'object') {
    const params = new URLSearchParams();
    Object.entries(query).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        params.append(key, String(value));
      }
    });
    const qs = params.toString();
    if (qs) url += `?${qs}`;
  }

  const reqHeaders = { ...headers };
  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;
  if (body !== undefined && !isFormData && !reqHeaders['Content-Type']) {
    reqHeaders['Content-Type'] = 'application/json';
  }

  if (auth) {
    const token = tokenStorage.getAccessToken();
    if (token) {
      reqHeaders.Authorization = `Bearer ${token}`;
    }
  }

  const response = await fetch(url, {
    method,
    headers: reqHeaders,
    body: body === undefined ? undefined : isFormData ? body : JSON.stringify(body),
    signal
  });

  const payload = await parseResponseBody(response);

  if (
    response.status === 401 &&
    auth &&
    retry &&
    !AUTH_NO_REFRESH_PATHS.includes(path) &&
    tokenStorage.getRefreshToken()
  ) {
    const newToken = await rotateRefreshToken();
    return apiRequest(path, {
      ...options,
      retry: false,
      headers: {
        ...headers,
        Authorization: `Bearer ${newToken}`
      }
    });
  }

  if (!response.ok || payload?.success === false) {
    const status = response.status || payload?.error?.code || 500;
    throw new ApiError(extractErrorMessage(payload, status), status, payload);
  }

  return payload;
};
