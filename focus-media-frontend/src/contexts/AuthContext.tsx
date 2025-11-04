import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { User, authAPI } from '../services/api';

interface AuthContextType {
  user: User | null;
  login: (username: string, password: string) => Promise<boolean>;
  logout: () => void;
  loading: boolean;
  initialized: boolean;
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
  const [loading, setLoading] = useState(true);
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    // Check if user is already logged in
    const checkAuth = async () => {
      try {
        // Check if there's a stored token
        const token = localStorage.getItem('authToken');
        if (token) {
          // Try to get current user info using the stored token
          const user = await authAPI.getCurrentUser();
          if (user) {
            setUser(user);
            console.log('User restored from token:', user);
          } else {
            // Token is invalid, remove it
            localStorage.removeItem('authToken');
            console.log('Invalid token removed');
          }
        }
      } catch (error) {
        console.error('Auth check error:', error);
        // Remove invalid token if any
        localStorage.removeItem('authToken');
      } finally {
        setLoading(false);
        setInitialized(true);
      }
    };

    checkAuth();
  }, []);

  const login = async (username: string, password: string): Promise<boolean> => {
    try {
      setLoading(true);
      console.log('Attempting login for user:', username);
      const response = await authAPI.login(username, password);
      console.log('Login response:', response);
      
      if (response.success && response.user) {
        setUser(response.user);
        console.log('Login successful, user set:', response.user);
        return true;
      }
      console.log('Login failed - no success or user in response');
      return false;
    } catch (error: any) {
      console.error('Login error:', error);
      if (error?.response) {
        console.error('Error response:', error.response.data);
        console.error('Error status:', error.response.status);
      }
      return false;
    } finally {
      setLoading(false);
      setInitialized(true);
    }
  };

  const logout = async () => {
    try {
      await authAPI.logout();
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      setUser(null);
      // Clear token from localStorage
      localStorage.removeItem('authToken');
      setInitialized(true);
    }
  };

  const value = {
    user,
    login,
    logout,
    loading,
    initialized,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}; 