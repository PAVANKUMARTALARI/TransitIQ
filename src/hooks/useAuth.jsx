import React, { createContext, useContext, useEffect, useState } from 'react';
import { transitService } from '../services/api';

const TOKEN_KEY = 'transitiq_token_v1';
const USER_KEY = 'transitiq_user_v1';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem(USER_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [checking, setChecking] = useState(Boolean(localStorage.getItem(TOKEN_KEY)));

  useEffect(() => {
    if (!token) {
      setChecking(false);
      return;
    }
    let active = true;
    transitService
      .getMeApi(token)
      .then((me) => {
        if (!active) return;
        setUser(me);
        localStorage.setItem(USER_KEY, JSON.stringify(me));
      })
      .catch(() => {
        if (!active) return;
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(USER_KEY);
        setToken(null);
        setUser(null);
      })
      .finally(() => {
        if (active) setChecking(false);
      });
    return () => {
      active = false;
    };
  }, [token]);

  const setSession = (authData) => {
    localStorage.setItem(TOKEN_KEY, authData.access_token);
    localStorage.setItem(USER_KEY, JSON.stringify(authData.user));
    setToken(authData.access_token);
    setUser(authData.user);
  };

  const login = async (credentials) => {
    const res = await transitService.loginApi(credentials);
    setSession(res);
    return res;
  };

  const register = async (payload) => {
    const res = await transitService.registerApi(payload);
    // Do not auto-authenticate after registration; user must sign in on /login
    return res;
  };

  const updateProfile = async ({ fullName }) => {
    if (!token) throw new Error('Not authenticated.');
    const updatedUser = await transitService.updateProfileApi(token, { fullName });
    localStorage.setItem(USER_KEY, JSON.stringify(updatedUser));
    setUser(updatedUser);
    return updatedUser;
  };

  const logout = () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        role: user?.role || 'USER',
        isAdmin: user?.role === 'ADMIN',
        isAuthenticated: Boolean(token && user),
        checking,
        login,
        register,
        updateProfile,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
