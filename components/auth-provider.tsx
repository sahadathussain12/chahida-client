"use client";
import { createContext, useContext, useEffect, useState } from "react";
import { API_URL } from "@/lib/api";
import { AuthUser, clearAuth, loadToken, loadUser, saveAuth } from "@/lib/auth";

interface AuthState {
  user: AuthUser | null;
  ready: boolean;
  login: (token: string, user: AuthUser) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthState>({
  user: null,
  ready: false,
  login: () => {},
  logout: () => {},
});

export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [ready, setReady] = useState(false);

  // Restore session, then verify the token with the server (/api/auth/me).
  useEffect(() => {
    const token = loadToken();
    const saved = loadUser();
    if (token && saved) setUser(saved);
    if (!token) {
      setReady(true);
      return;
    }
    fetch(`${API_URL}/api/auth/me`, { headers: { Authorization: `Bearer ${token}` } })
      .then(async (res) => {
        if (res.status === 401) {
          clearAuth();
          setUser(null);
          return;
        }
        if (!res.ok) throw new Error("server error");
        const data = await res.json();
        setUser(data.user);
        saveAuth(token, data.user);
      })
      .catch(() => {
        // Network error (server offline): keep the saved preview session.
      })
      .finally(() => setReady(true));
  }, []);

  const login = (token: string, nextUser: AuthUser) => {
    saveAuth(token, nextUser);
    setUser(nextUser);
  };

  const logout = () => {
    clearAuth();
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, ready, login, logout }}>{children}</AuthContext.Provider>
  );
}
