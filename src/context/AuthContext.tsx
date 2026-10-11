import React, { createContext, useContext, useState, useMemo, type ReactNode } from "react";

export interface AuthUser {
  username: string;
  name: string;
  role: string;
  operatorId: string;
}

export interface AuthContextValue {
  user: AuthUser | null;
  isAuthenticated: boolean;
  hasSeenWelcome: boolean;
  login: (username: string, password: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
  markWelcomeSeen: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [hasSeenWelcome, setHasSeenWelcome] = useState<boolean>(false);

  const login = async (
    username: string,
    password: string,
  ): Promise<{ success: boolean; error?: string }> => {
    // Mimic the prototype credential validation (Lakki / Lakki1234)
    const trimmedUser = username.trim();
    if (trimmedUser === "Lakki" && password === "Lakki1234") {
      setUser({
        username: "Lakki",
        name: "Lakki",
        role: "Chief Logistics Officer",
        operatorId: "OP—1",
      });
      return { success: true };
    }
    return { success: false, error: "Invalid credentials. Please try again." };
  };

  const logout = () => {
    setUser(null);
    setHasSeenWelcome(false);
  };

  const markWelcomeSeen = () => {
    setHasSeenWelcome(true);
  };

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      hasSeenWelcome,
      login,
      logout,
      markWelcomeSeen,
    }),
    [user, hasSeenWelcome],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}

