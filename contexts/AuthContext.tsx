/**
 * Authentication Context
 * Client-side auth state management with JWT storage
 */

import React, { createContext, useContext, useState, useEffect } from 'react';
import { UserRole, UserStatus } from '@prisma/client';
import toast from 'react-hot-toast';

interface User {
  id: string;
  role: UserRole;
  name: string;
  email?: string;
  phone: string;
  status: UserStatus;
  profilePic?: string;
}

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (accessToken: string, refreshToken: string, userData?: User) => void;
  logout: () => Promise<void>;
  refreshAuth: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

interface AuthProviderProps {
  children: React.ReactNode;
  initialUser?: User | null;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children, initialUser = null }) => {
  const [user, setUser] = useState<User | null>(initialUser);
  const [isLoading, setIsLoading] = useState(!initialUser);

  // Load user from token on mount (only if no initial user provided)
  useEffect(() => {
    if (!initialUser) {
      loadUser();
    }
  }, [initialUser]);

  const loadUser = async () => {
    try {
      // Try to fetch from server first (more reliable)
      const response = await fetch('/api/auth/me', {
        credentials: 'include',
      });

      if (response.ok) {
        const data = await response.json();
        if (data.user) {
          // Extract profilePic from meta or directly from user object
          let profilePic: string | undefined;
          if (data.user.profilePic) {
            profilePic = data.user.profilePic;
          } else if (data.user.meta) {
            const meta = data.user.meta;
            const metaObj = typeof meta === 'string' ? JSON.parse(meta) : meta;
            profilePic = metaObj?.profilePic;
          }

          setUser({
            id: data.user.id,
            role: data.user.role,
            name: data.user.name,
            email: data.user.email,
            phone: data.user.phone,
            status: data.user.status,
            profilePic: profilePic,
          });
          setIsLoading(false);
          return;
        }
      }

      // Fallback: try to decode token from localStorage
      const token = localStorage.getItem('accessToken');
      if (!token) {
        setIsLoading(false);
        return;
      }

      // Decode JWT to get user info (client-side only, verify on server)
      const payload = JSON.parse(atob(token.split('.')[1]));
      setUser({
        id: payload.userId,
        role: payload.role,
        name: payload.name || 'User',
        email: payload.email,
        phone: payload.phone || '',
        status: payload.status,
        profilePic: payload.profilePic,
      });
    } catch (error) {
      console.error('Failed to load user:', error);
      localStorage.removeItem('accessToken');
    } finally {
      setIsLoading(false);
    }
  };

  const login = (accessToken: string, refreshToken: string, userData?: User) => {
    localStorage.setItem('accessToken', accessToken);
    // Refresh token stored in httpOnly cookie by server
    if (userData) {
      setUser(userData);
    } else {
      loadUser();
    }
    toast.success('Login successful!');
  };

  const logout = async () => {
    try {
      // Get access token for logout API
      const token = localStorage.getItem('accessToken');
      
      // Call logout API to revoke refresh token
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: token ? {
          'Authorization': `Bearer ${token}`,
        } : {},
        credentials: 'include',
      });
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      localStorage.removeItem('accessToken');
      setUser(null);
      toast.success('Logged out successfully');
      // Redirect to login page
      if (typeof window !== 'undefined') {
        window.location.href = '/login';
      }
    }
  };

  const refreshAuth = async () => {
    try {
      const response = await fetch('/api/auth/refresh', {
        method: 'POST',
        credentials: 'include',
      });

      if (response.ok) {
        const data = await response.json();
        localStorage.setItem('accessToken', data.accessToken);
        await loadUser();
      } else {
        throw new Error('Refresh failed');
      }
    } catch (error) {
      console.error('Refresh error:', error);
      await logout();
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: !!user,
        login,
        logout,
        refreshAuth,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

