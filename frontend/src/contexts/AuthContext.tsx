import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import apiClient from '../services/api';

interface User {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  full_name: string;
  avatar?: string;
  avatar_url?: string;
  bio?: string;
  interests?: string;
  is_verified: boolean;
  date_joined: string;
  last_login?: string;
  social_accounts?: any[];
  question_count?: number;
  answer_count?: number;
}

interface AuthTokens {
  access: string;
  refresh: string;
}

interface AuthContextType {
  user: User | null;
  setUser: (user: User | null) => void;
  tokens: AuthTokens | null;
  login: (username: string, password: string) => Promise<void>;
  loginWithGoogle: (tokenData: { access_token?: string; id_token?: string; code?: string }) => Promise<void>;
  register: (userData: RegisterData) => Promise<void>;
  logout: () => void;
  refreshToken: () => Promise<void>;
  isAuthenticated: boolean;
  isLoading: boolean;
}

interface RegisterData {
  username: string;
  email: string;
  password: string;
  password_confirm: string;
  first_name?: string;
  last_name?: string;
  bio?: string;
  interests?: string;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [tokens, setTokens] = useState<AuthTokens | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Setup axios interceptors and load stored auth on mount
  useEffect(() => {
    const loadStoredAuth = () => {
      try {
        const storedTokens = localStorage.getItem('authTokens');
        const storedUser = localStorage.getItem('authUser');

        if (storedTokens && storedUser) {
          const parsedTokens = JSON.parse(storedTokens);
          const parsedUser = JSON.parse(storedUser);

          setTokens(parsedTokens);
          setUser(parsedUser);
          
          // Set auth header for future requests
          apiClient.setAuthToken(parsedTokens.access);
        }
      } catch (error) {
        console.error('Error loading stored auth:', error);
        localStorage.removeItem('authTokens');
        localStorage.removeItem('authUser');
      } finally {
        setIsLoading(false);
      }
    };

    loadStoredAuth();

    // Setup axios interceptor for automatic token refresh
    const interceptor = apiClient.getClient().interceptors.response.use(
      (response) => response,
      async (error) => {
        const originalRequest = error.config;

        const storedTokensStr = localStorage.getItem('authTokens');
        let currentRefreshToken = null;
        if (storedTokensStr) {
          try {
            currentRefreshToken = JSON.parse(storedTokensStr).refresh;
          } catch (e) {}
        }
        // Prevent infinite loop if the refresh token endpoint itself fails
        if (originalRequest.url?.includes('/auth/token/refresh/')) {
          return Promise.reject(error);
        }

        if (error.response?.status === 401 && !originalRequest._retry && currentRefreshToken) {
          originalRequest._retry = true;
          try {
            const response = await apiClient.refreshToken({ refresh: currentRefreshToken });
            const newTokens = {
              access: response.access,
              refresh: currentRefreshToken,
            };
            setTokens(newTokens);
            localStorage.setItem('authTokens', JSON.stringify(newTokens));
            apiClient.setAuthToken(newTokens.access);
            
            originalRequest.headers.Authorization = `Bearer ${newTokens.access}`;
            return apiClient.getClient()(originalRequest);
          } catch (refreshError) {
            logout();
            return Promise.reject(refreshError);
          }
        }
        return Promise.reject(error);
      }
    );

    return () => {
      apiClient.getClient().interceptors.response.eject(interceptor);
    };
  }, []);

  const login = async (username: string, password: string) => {
    try {
      const response = await apiClient.login({ username, password });
      const { user: userData, tokens: newTokens } = response;

      setUser(userData);
      setTokens(newTokens);
      apiClient.setAuthToken(newTokens.access);

      localStorage.setItem('authTokens', JSON.stringify(newTokens));
      localStorage.setItem('authUser', JSON.stringify(userData));
    } catch (error: any) {
      console.error('Login error:', error);
      throw error;
    }
  };

  const loginWithGoogle = async (tokenData: { access_token?: string; id_token?: string; code?: string }) => {
    try {
      const response = await apiClient.loginWithGoogle(tokenData);
      const { user: userData, tokens: newTokens } = response;
      
      setUser(userData);
      setTokens(newTokens);
      apiClient.setAuthToken(newTokens.access);

      localStorage.setItem('authTokens', JSON.stringify(newTokens));
      localStorage.setItem('authUser', JSON.stringify(userData));
    } catch (error: any) {
      console.error('Google login error:', error);
      throw error;
    }
  };

  const register = async (userData: RegisterData) => {
    try {
      const response = await apiClient.register(userData);
      const { user: newUser, tokens: newTokens } = response;

      setUser(newUser);
      setTokens(newTokens);
      apiClient.setAuthToken(newTokens.access);

      localStorage.setItem('authTokens', JSON.stringify(newTokens));
      localStorage.setItem('authUser', JSON.stringify(newUser));
    } catch (error: any) {
      console.error('Registration error:', error);
      throw error;
    }
  };

  const logout = () => {
    if (tokens?.refresh) {
      apiClient.logout({ refresh_token: tokens.refresh }).catch(() => {
        // Ignore logout API errors
      });
    }

    setUser(null);
    setTokens(null);
    apiClient.setAuthToken('');

    localStorage.removeItem('authTokens');
    localStorage.removeItem('authUser');
  };

  const refreshToken = async () => {
    if (!tokens?.refresh) {
      throw new Error('No refresh token available');
    }

    try {
      const response = await apiClient.refreshToken({ refresh: tokens.refresh });
      const newTokens = {
        access: response.access,
        refresh: tokens.refresh,
      };

      setTokens(newTokens);
      apiClient.setAuthToken(newTokens.access);
      localStorage.setItem('authTokens', JSON.stringify(newTokens));
    } catch (error) {
      logout();
      throw error;
    }
  };

  const value: AuthContextType = {
    user,
    setUser,
    tokens,
    login,
    loginWithGoogle,
    register,
    logout,
    refreshToken,
    isAuthenticated: !!user,
    isLoading,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
