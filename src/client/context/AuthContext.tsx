import React, { createContext, useContext, useState, useEffect, useCallback, ReactNode } from 'react';
import { User, LoginPayload, RegisterPayload } from '../../shared/types';
import { api, setAuthToken, clearAuthToken, getAuthToken } from '../utils/api';

export interface ExtendedUser extends User {
  fullName?: string;
}

export interface AuthContextType {
  user: ExtendedUser | null;
  token: string | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  isLoading: boolean;
  login: (emailOrPayload: string | LoginPayload, password?: string) => Promise<ExtendedUser>;
  register: (payload: RegisterPayload & { fullName?: string }) => Promise<ExtendedUser>;
  logout: () => void;
  updateProfile: (data: Partial<ExtendedUser>) => Promise<ExtendedUser>;
  refreshProfile: () => Promise<ExtendedUser | null>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [token, setTokenState] = useState<string | null>(() => getAuthToken());
  const [user, setUserState] = useState<ExtendedUser | null>(() => {
    if (typeof window !== 'undefined') {
      const cached = localStorage.getItem('sagat_user');
      if (cached) {
        try {
          return JSON.parse(cached);
        } catch {
          return null;
        }
      }
    }
    return null;
  });
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Sync token to api & state
  const handleSetAuth = (newToken: string, newUser: ExtendedUser) => {
    setTokenState(newToken);
    setUserState(newUser);
    setAuthToken(newToken);
    if (typeof window !== 'undefined') {
      localStorage.setItem('sagat_user', JSON.stringify(newUser));
    }
  };

  const logout = useCallback(() => {
    setTokenState(null);
    setUserState(null);
    clearAuthToken();
  }, []);

  const refreshProfile = useCallback(async (): Promise<ExtendedUser | null> => {
    const currentToken = getAuthToken();
    if (!currentToken) {
      setUserState(null);
      setIsLoading(false);
      return null;
    }

    try {
      const profile = await api.get<ExtendedUser>('/auth/profile');
      if (profile && profile.id) {
        // Normalize name / fullName
        if (!profile.fullName && profile.name) profile.fullName = profile.name;
        if (!profile.name && profile.fullName) profile.name = profile.fullName;
        setUserState(profile);
        if (typeof window !== 'undefined') {
          localStorage.setItem('sagat_user', JSON.stringify(profile));
        }
        return profile;
      }
      return null;
    } catch (err: any) {
      if (err.status === 401) {
        logout();
      }
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [logout]);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  const login = async (
    emailOrPayload: string | LoginPayload,
    maybePassword?: string
  ): Promise<ExtendedUser> => {
    let payload: LoginPayload;
    if (typeof emailOrPayload === 'string') {
      payload = { email: emailOrPayload, password: maybePassword || '' };
    } else {
      payload = emailOrPayload;
    }

    const res = await api.post<{ token?: string; accessToken?: string; user: ExtendedUser }>(
      '/auth/login',
      payload
    );

    const authToken = res.token || res.accessToken;
    if (!authToken || !res.user) {
      throw new Error('Invalid authentication response from server');
    }

    const normalizedUser: ExtendedUser = {
      ...res.user,
      fullName: res.user.fullName || res.user.name || '',
      name: res.user.name || res.user.fullName || '',
    };

    handleSetAuth(authToken, normalizedUser);
    return normalizedUser;
  };

  const register = async (
    payload: RegisterPayload & { fullName?: string }
  ): Promise<ExtendedUser> => {
    const normalizedPayload = {
      ...payload,
      fullName: payload.fullName || payload.name,
      name: payload.name || payload.fullName,
    };

    const res = await api.post<{ token?: string; accessToken?: string; user: ExtendedUser }>(
      '/auth/register',
      normalizedPayload
    );

    const authToken = res.token || res.accessToken;
    if (!authToken || !res.user) {
      throw new Error('Invalid registration response from server');
    }

    const normalizedUser: ExtendedUser = {
      ...res.user,
      fullName: res.user.fullName || res.user.name || '',
      name: res.user.name || res.user.fullName || '',
    };

    handleSetAuth(authToken, normalizedUser);
    return normalizedUser;
  };

  const updateProfile = async (data: Partial<ExtendedUser>): Promise<ExtendedUser> => {
    const res = await api.put<ExtendedUser>('/auth/profile', data);
    const updated: ExtendedUser = {
      ...res,
      fullName: res.fullName || res.name || '',
      name: res.name || res.fullName || '',
    };
    setUserState(updated);
    if (typeof window !== 'undefined') {
      localStorage.setItem('sagat_user', JSON.stringify(updated));
    }
    return updated;
  };

  const isAuthenticated = Boolean(user && token);
  const isAdmin = Boolean(user && user.role?.toUpperCase() === 'ADMIN');

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated,
        isAdmin,
        isLoading,
        login,
        register,
        logout,
        updateProfile,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

export default AuthContext;
