import { createContext, useCallback, useContext, useEffect, useState, ReactNode } from "react";

const ADMIN_EMAIL = "engraage@gmail.com";
const DEFAULT_PASSWORD = "raage6883";
const KEY = "nile_admin_auth_v1";
const PWD_KEY = "nile_admin_pwd_v1";
export const ADMIN_PHONE = "+2520771883469";

type Ctx = {
  isAuthed: boolean;
  adminEmail: string;
  adminPhone: string;
  login: (email: string, password: string) => boolean;
  logout: () => void;
  setPassword: (newPassword: string) => void;
};

const AuthContext = createContext<Ctx | null>(null);

const readPwd = () => {
  try {
    return localStorage.getItem(PWD_KEY) || DEFAULT_PASSWORD;
  } catch {
    return DEFAULT_PASSWORD;
  }
};

export const AdminAuthProvider = ({ children }: { children: ReactNode }) => {
  const [isAuthed, setIsAuthed] = useState<boolean>(() => {
    try {
      return localStorage.getItem(KEY) === "1";
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      if (isAuthed) localStorage.setItem(KEY, "1");
      else localStorage.removeItem(KEY);
    } catch {}
  }, [isAuthed]);

  const login = useCallback((email: string, password: string) => {
    if (email.trim().toLowerCase() === ADMIN_EMAIL && password === readPwd()) {
      setIsAuthed(true);
      return true;
    }
    return false;
  }, []);

  const logout = useCallback(() => setIsAuthed(false), []);

  const setPassword = useCallback((newPassword: string) => {
    try {
      localStorage.setItem(PWD_KEY, newPassword);
    } catch {}
    setIsAuthed(true);
  }, []);

  return (
    <AuthContext.Provider
      value={{ isAuthed, adminEmail: ADMIN_EMAIL, adminPhone: ADMIN_PHONE, login, logout, setPassword }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAdminAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAdminAuth must be used within AdminAuthProvider");
  return ctx;
};
