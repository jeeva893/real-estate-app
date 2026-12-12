import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { setAuthCallbacks, tokenStorage } from '../services/api';
import {
  registerSeller as apiRegisterSeller,
  registerBuyer as apiRegisterBuyer,
  loginSeller as apiLoginSeller,
  loginBuyer as apiLoginBuyer,
  logoutAccount as apiLogoutAccount,
  getAuthenticatedProfile,
  normalizeUser
} from '../services/authService';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => normalizeUser(tokenStorage.getUser()));
  const [authLoading, setAuthLoading] = useState(() => Boolean(tokenStorage.getAccessToken()));

  const persistSession = useCallback(({ user: rawUser, accessToken, refreshToken }, fallbackRole) => {
    const normalized = normalizeUser(rawUser, fallbackRole);
    tokenStorage.setSession({
      accessToken,
      refreshToken,
      user: normalized
    });
    setUser(normalized);
    return normalized;
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!tokenStorage.getAccessToken()) return null;
    const rawProfile = await getAuthenticatedProfile();
    const normalized = normalizeUser(rawProfile);
    tokenStorage.setSession({ user: normalized });
    setUser(normalized);
    return normalized;
  }, []);

  useEffect(() => {
    setAuthCallbacks({
      onAuthFailure: () => {
        setUser(null);
      },
      onTokensUpdated: ({ user: updatedUser }) => {
        if (updatedUser) {
          const normalized = normalizeUser(updatedUser);
          tokenStorage.setSession({ user: normalized });
          setUser(normalized);
        }
      }
    });

    const initSession = async () => {
      if (!tokenStorage.getAccessToken()) {
        setAuthLoading(false);
        return;
      }
      try {
        await refreshProfile();
      } catch {
        tokenStorage.clear();
        setUser(null);
      } finally {
        setAuthLoading(false);
      }
    };

    initSession();
  }, [refreshProfile]);

  const loginSeller = async (credentials) => {
    const result = await apiLoginSeller(credentials);
    let sessionUser = result.user;
    tokenStorage.setSession({
      accessToken: result.accessToken,
      refreshToken: result.refreshToken
    });
    if (!sessionUser) {
      sessionUser = await getAuthenticatedProfile();
    }
    return persistSession(
      { user: sessionUser, accessToken: result.accessToken, refreshToken: result.refreshToken },
      'SELLER'
    );
  };

  const loginBuyer = async (credentials) => {
    const result = await apiLoginBuyer(credentials);
    let sessionUser = result.user;
    tokenStorage.setSession({
      accessToken: result.accessToken,
      refreshToken: result.refreshToken
    });
    if (!sessionUser) {
      sessionUser = await getAuthenticatedProfile();
    }
    return persistSession(
      { user: sessionUser, accessToken: result.accessToken, refreshToken: result.refreshToken },
      'BUYER'
    );
  };

  const registerSeller = async (payload) => {
    const result = await apiRegisterSeller(payload);
    let sessionUser = result.user;
    if (result.accessToken) {
      tokenStorage.setSession({
        accessToken: result.accessToken,
        refreshToken: result.refreshToken
      });
      if (!sessionUser) {
        try {
          sessionUser = await getAuthenticatedProfile();
        } catch {
          sessionUser = { name: payload.name, email: payload.email, phone: payload.phone, role: 'SELLER' };
        }
      }
      return persistSession(
        { user: sessionUser, accessToken: result.accessToken, refreshToken: result.refreshToken },
        'SELLER'
      );
    }
    return { requiresLogin: true, result };
  };

  const registerBuyer = async (payload) => {
    const result = await apiRegisterBuyer(payload);
    let sessionUser = result.user;
    if (result.accessToken) {
      tokenStorage.setSession({
        accessToken: result.accessToken,
        refreshToken: result.refreshToken
      });
      if (!sessionUser) {
        try {
          sessionUser = await getAuthenticatedProfile();
        } catch {
          sessionUser = {
            name: payload.name,
            email: payload.email,
            mobileNumber: payload.mobileNumber,
            role: 'BUYER'
          };
        }
      }
      return persistSession(
        { user: sessionUser, accessToken: result.accessToken, refreshToken: result.refreshToken },
        'BUYER'
      );
    }
    return { requiresLogin: true, result };
  };

  const logout = async () => {
    try {
      await apiLogoutAccount();
    } finally {
      setUser(null);
    }
  };

  const isSeller = user?.role === 'SELLER' || user?.type === 'seller';
  const isBuyer = user?.role === 'BUYER' || user?.type === 'buyer';

  return (
    <AuthContext.Provider
      value={{
        user,
        authLoading,
        isAuthenticated: Boolean(user),
        isSeller,
        isBuyer,
        login: loginSeller,
        loginSeller,
        loginBuyer,
        register: registerSeller,
        registerSeller,
        registerBuyer,
        logout,
        refreshProfile
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
