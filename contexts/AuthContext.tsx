"use client";

import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  signIn,
  signInWithGoogle,
  signOutSession,
  signUp,
} from "@/lib/auth";
import type { User } from "@/lib/types/auth";

export type { User } from "@/lib/types/auth";

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, name: string) => Promise<void>;
  loginWithGoogle: (token: string) => Promise<void>;
  logout: () => void;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const STORAGE_KEY = "user";

export function useAuth(): AuthContextType {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within an AuthProvider");
  return ctx;
}

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Profile is mirrored to localStorage; access/refresh stay in HttpOnly cookies.
  useEffect(() => {
    // Clear stale legacy token (pre-cookie auth)
    localStorage.removeItem("token");
    localStorage.removeItem("po_access_token");
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        setUser(JSON.parse(stored) as User);
      } catch {
        localStorage.removeItem(STORAGE_KEY);
      }
    }
    setIsLoading(false);
  }, []);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== STORAGE_KEY || e.storageArea !== localStorage) return;
      if (e.newValue) {
        try {
          setUser(JSON.parse(e.newValue) as User);
        } catch {
          /* ignore */
        }
      } else {
        setUser(null);
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const persistUser = useCallback((next: User) => {
    setUser(next);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      setIsLoading(true);
      try {
        persistUser(await signIn({ email, password }));
      } finally {
        setIsLoading(false);
      }
    },
    [persistUser],
  );

  const register = useCallback(
    async (email: string, password: string, name: string) => {
      setIsLoading(true);
      try {
        persistUser(await signUp({ email, password, name }));
      } finally {
        setIsLoading(false);
      }
    },
    [persistUser],
  );

  const loginWithGoogle = useCallback(
    async (token: string) => {
      setIsLoading(true);
      try {
        persistUser(await signInWithGoogle({ token }));
      } finally {
        setIsLoading(false);
      }
    },
    [persistUser],
  );

  const logout = useCallback(() => {
    void signOutSession();
    setUser(null);
    localStorage.removeItem(STORAGE_KEY);
  }, []);

  const value = useMemo<AuthContextType>(
    () => ({
      user,
      isLoading,
      login,
      register,
      loginWithGoogle,
      logout,
      isAuthenticated: !!user,
    }),
    [user, isLoading, login, register, loginWithGoogle, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
