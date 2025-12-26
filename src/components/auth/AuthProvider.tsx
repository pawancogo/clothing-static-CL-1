'use client';

// Auth Provider Component
// Provides authentication context to the app

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { getSession, User, AuthSession } from '@/lib/auth/client';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  authenticated: boolean;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  loading: true,
  authenticated: false,
  refresh: async () => {},
});

export function useAuth() {
  return useContext(AuthContext);
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession>({
    authenticated: false,
    user: null,
  });
  const [loading, setLoading] = useState(true);

  const refresh = async () => {
    try {
      const newSession = await getSession();
      setSession(newSession);
    } catch (error) {
      console.error('Failed to refresh session:', error);
      setSession({ authenticated: false, user: null });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refresh();
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user: session.user,
        loading,
        authenticated: session.authenticated,
        refresh,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}




