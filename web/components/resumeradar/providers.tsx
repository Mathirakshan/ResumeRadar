"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { MotionConfig } from "motion/react";
import { Toaster } from "@/components/base/toast/toast";
import { fetchCurrentUser, fetchHealth, logoutAccount } from "@/lib/api";
import {
  clearAuthSession,
  loadAuthSession,
  saveAuthSession,
} from "@/lib/storage";
import type { AuthUser, HealthResponse } from "@/lib/types";

interface AppContextValue {
  user: AuthUser | null;
  token: string | null;
  health: HealthResponse | null;
  healthStatus: "checking" | "online" | "offline";
  refreshHealth: () => Promise<void>;
  setSession: (token: string, user: AuthUser) => void;
  signOut: () => Promise<void>;
}

const AppContext = createContext<AppContextValue>({
  user: null,
  token: null,
  health: null,
  healthStatus: "checking",
  refreshHealth: async () => {},
  setSession: () => {},
  signOut: async () => {},
});

export function useApp() {
  return useContext(AppContext);
}

export function Providers({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [healthStatus, setHealthStatus] = useState<"checking" | "online" | "offline">("checking");

  const refreshHealth = useCallback(async () => {
    try {
      const data = await fetchHealth();
      setHealth(data);
      setHealthStatus("online");
    } catch {
      setHealth(null);
      setHealthStatus("offline");
    }
  }, []);

  useEffect(() => {
    let active = true;
    const init = async () => {
      try {
        const data = await fetchHealth();
        if (active) {
          setHealth(data);
          setHealthStatus("online");
        }
      } catch {
        if (active) {
          setHealth(null);
          setHealthStatus("offline");
        }
      }

      const saved = loadAuthSession();
      if (saved.token) {
        try {
          const verifiedUser = await fetchCurrentUser(saved.token);
          if (active) {
            setToken(saved.token);
            setUser(verifiedUser);
            saveAuthSession(saved.token, verifiedUser);
          }
        } catch {
          if (active) {
            clearAuthSession();
            setToken(null);
            setUser(null);
          }
        }
      }
    };
    void init();
    return () => {
      active = false;
    };
  }, []);

  const setSession = useCallback((nextToken: string, nextUser: AuthUser) => {
    saveAuthSession(nextToken, nextUser);
    setToken(nextToken);
    setUser(nextUser);
  }, []);

  const signOut = useCallback(async () => {
    try {
      await logoutAccount();
    } catch {
      // Clear local session regardless of network outcome
    }
    clearAuthSession();
    setToken(null);
    setUser(null);
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <AppContext.Provider
        value={{
          user,
          token,
          health,
          healthStatus,
          refreshHealth,
          setSession,
          signOut,
        }}
      >
        {children}
        <Toaster position="bottom-right" />
      </AppContext.Provider>
    </MotionConfig>
  );
}
