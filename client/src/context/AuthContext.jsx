import { createContext, useContext, useState, useEffect, useCallback } from "react";
import { jwtDecode } from "jwt-decode";
import api, { setAccessToken } from "../api/axios";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Silent refresh on mount
  useEffect(() => {
    api.post("/auth/refresh")
      .then(({ data }) => {
        const token = data.data.accessToken;
        setAccessToken(token);
        setUser(jwtDecode(token));
      })
      .catch(() => { /* no session */ })
      .finally(() => setLoading(false));
  }, []);

  const login = useCallback(async (email, password) => {
    const { data } = await api.post("/auth/login", { email, password });
    const token = data.data.accessToken;
    setAccessToken(token);
    setUser(jwtDecode(token));
  }, []);

  const register = useCallback(async (name, email, password, role) => {
    const { data } = await api.post("/auth/register", { name, email, password, role });
    const token = data.data.accessToken;
    setAccessToken(token);
    setUser(jwtDecode(token));
  }, []);

  const logout = useCallback(async () => {
    await api.post("/auth/logout");
    setAccessToken(null);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, isAuthenticated: !!user }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
