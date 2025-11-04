import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { authAPI, UserPermissions } from '../services/api';
import { useAuth } from './AuthContext';

interface PermissionsContextType {
  permissions: string[];
  userRole: string | null;
  loading: boolean;
  hasPermission: (permission: string) => boolean;
  hasAnyPermission: (permissions: string[]) => boolean;
  refreshPermissions: () => Promise<void>;
}

const PermissionsContext = createContext<PermissionsContextType | undefined>(undefined);

interface PermissionsProviderProps {
  children: ReactNode;
}

export const PermissionsProvider: React.FC<PermissionsProviderProps> = ({ children }) => {
  const [permissions, setPermissions] = useState<string[]>([]);
  const [userRole, setUserRole] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  const loadPermissions = async () => {
    try {
      setLoading(true);
      const userPermissions: UserPermissions = await authAPI.getCurrentUserPermissions();
      setPermissions(userPermissions.permissions);
      setUserRole(userPermissions.user.role);
    } catch (error) {
      console.error('Error loading permissions:', error);
      setPermissions([]);
      setUserRole(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      loadPermissions();
    } else {
      setPermissions([]);
      setUserRole(null);
      setLoading(false);
    }
  }, [user]);

  const hasPermission = (permission: string): boolean => {
    return permissions.includes(permission);
  };

  const hasAnyPermission = (requiredPermissions: string[]): boolean => {
    return requiredPermissions.some(permission => permissions.includes(permission));
  };

  const refreshPermissions = async () => {
    await loadPermissions();
  };

  const value: PermissionsContextType = {
    permissions,
    userRole,
    loading,
    hasPermission,
    hasAnyPermission,
    refreshPermissions
  };

  return (
    <PermissionsContext.Provider value={value}>
      {children}
    </PermissionsContext.Provider>
  );
};

export const usePermissions = (): PermissionsContextType => {
  const context = useContext(PermissionsContext);
  if (context === undefined) {
    throw new Error('usePermissions must be used within a PermissionsProvider');
  }
  return context;
};

// Helper components pentru conditional rendering bazat pe roluri

interface RoleGuardProps {
  roles: string[];
  children: ReactNode;
  fallback?: ReactNode;
}

export const RoleGuard: React.FC<RoleGuardProps> = ({ roles, children, fallback = null }) => {
  const { userRole } = usePermissions();
  
  if (!userRole || !roles.includes(userRole)) {
    return <>{fallback}</>;
  }
  
  return <>{children}</>;
};

interface PermissionGuardProps {
  permission: string;
  children: ReactNode;
  fallback?: ReactNode;
}

export const PermissionGuard: React.FC<PermissionGuardProps> = ({ permission, children, fallback = null }) => {
  const { hasPermission } = usePermissions();
  
  if (!hasPermission(permission)) {
    return <>{fallback}</>;
  }
  
  return <>{children}</>;
};

interface AnyPermissionGuardProps {
  permissions: string[];
  children: ReactNode;
  fallback?: ReactNode;
}

export const AnyPermissionGuard: React.FC<AnyPermissionGuardProps> = ({ permissions, children, fallback = null }) => {
  const { hasAnyPermission } = usePermissions();
  
  if (!hasAnyPermission(permissions)) {
    return <>{fallback}</>;
  }
  
  return <>{children}</>;
};
