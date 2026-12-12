import { apiRequest, tokenStorage, rotateRefreshToken } from './api';

const normalizeAuthResponse = (res) => {
  const data = res?.data ?? res ?? {};
  const user = data.user ?? data.account ?? null;
  const accessToken = data.accessToken || data.token || null;
  const refreshToken = data.refreshToken || null;
  return { user, accessToken, refreshToken, raw: res };
};

export const normalizeUser = (rawUser, fallbackRole = null) => {
  if (!rawUser) return null;
  const role = (rawUser.role || rawUser.accountType || fallbackRole || 'BUYER').toUpperCase();
  const isSeller = role === 'SELLER' || role === 'BROKER' || role === 'OWNER';
  return {
    ...rawUser,
    id: rawUser.id || rawUser._id,
    name: rawUser.name || rawUser.fullName || rawUser.email?.split('@')[0] || 'User',
    email: rawUser.email || '',
    phone: rawUser.phone || rawUser.mobileNumber || '',
    mobileNumber: rawUser.mobileNumber || rawUser.phone || '',
    role,
    type: isSeller ? 'seller' : 'buyer'
  };
};

// POST /api/v1/auth/register — Register a seller account
export const registerSeller = async ({
  name,
  email,
  phone,
  password,
  address,
  state,
  district,
  city,
  pincode
}) => {
  const res = await apiRequest('/api/v1/auth/register', {
    method: 'POST',
    auth: false,
    body: { name, email, phone, password, address, state, district, city, pincode }
  });
  return normalizeAuthResponse(res);
};

// POST /api/v1/auth/buyer/register — Register a buyer account
export const registerBuyer = async ({
  name,
  email,
  mobileNumber,
  password,
  confirmPassword
}) => {
  const res = await apiRequest('/api/v1/auth/buyer/register', {
    method: 'POST',
    auth: false,
    body: { name, email, mobileNumber, password, confirmPassword }
  });
  return normalizeAuthResponse(res);
};

// POST /api/v1/auth/login — Log in with email and password (seller/general)
export const loginSeller = async ({ email, password }) => {
  const res = await apiRequest('/api/v1/auth/login', {
    method: 'POST',
    auth: false,
    body: { email, password }
  });
  return normalizeAuthResponse(res);
};

// POST /api/v1/auth/buyer/login — Log in to a buyer account
export const loginBuyer = async ({ email, password }) => {
  const res = await apiRequest('/api/v1/auth/buyer/login', {
    method: 'POST',
    auth: false,
    body: { email, password }
  });
  return normalizeAuthResponse(res);
};

// POST /api/v1/auth/forgot-password — Send a password reset link
export const forgotPassword = async (email) => {
  return apiRequest('/api/v1/auth/forgot-password', {
    method: 'POST',
    auth: false,
    body: { email }
  });
};

// POST /api/v1/auth/reset-password — Reset the password using a one-time token
export const resetPassword = async ({ token, newPassword, confirmPassword }) => {
  const body = { token, newPassword };
  if (confirmPassword) body.confirmPassword = confirmPassword;
  return apiRequest('/api/v1/auth/reset-password', {
    method: 'POST',
    auth: false,
    body
  });
};

// POST /api/v1/auth/refresh — Rotate a refresh token
export const refreshAuthToken = async () => {
  return rotateRefreshToken();
};

// POST /api/v1/auth/logout — Revoke a refresh token
export const logoutAccount = async () => {
  const refreshToken = tokenStorage.getRefreshToken();
  try {
    await apiRequest('/api/v1/auth/logout', {
      method: 'POST',
      auth: true,
      retry: false,
      body: refreshToken ? { refreshToken } : {}
    });
  } finally {
    tokenStorage.clear();
  }
};

// GET /api/v1/auth/me — Get the authenticated account profile
export const getAuthenticatedProfile = async () => {
  const res = await apiRequest('/api/v1/auth/me', {
    method: 'GET',
    auth: true
  });
  const data = res?.data ?? res ?? {};
  return data.user ?? data;
};
