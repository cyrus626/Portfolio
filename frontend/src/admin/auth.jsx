import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { api } from "../api";

const Ctx = createContext(null);
const KEY = "admin_token";

// sessionStorage: the login ends when the browser tab is closed.
const read = () => {
  try {
    return sessionStorage.getItem(KEY) || "";
  } catch {
    return "";
  }
};

export function AuthProvider({ children }) {
  const [token, setToken] = useState(read);

  const logout = useCallback(() => {
    try {
      sessionStorage.removeItem(KEY);
    } catch {
      /* ignore */
    }
    setToken("");
  }, []);

  const login = useCallback(async (username, password) => {
    const r = await api("/auth/login", { method: "POST", body: { username, password } });
    try {
      sessionStorage.setItem(KEY, r.access_token);
    } catch {
      /* ignore */
    }
    setToken(r.access_token);
  }, []);

  // Authenticated request; an expired or invalid token logs you out.
  const call = useCallback(
    async (path, opts = {}) => {
      try {
        return await api(path, { ...opts, token });
      } catch (e) {
        if (e.status === 401) logout();
        throw e;
      }
    },
    [token, logout]
  );

  const value = useMemo(() => ({ token, login, logout, call }), [token, login, logout, call]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useAuth = () => useContext(Ctx);
