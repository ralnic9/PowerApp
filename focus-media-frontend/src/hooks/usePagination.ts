import { useState, useCallback, useMemo } from 'react';

export interface PaginationData<T> {
  data: T[];
  pagination: {
    current_page: number;
    per_page: number;
    total: number;
    total_pages: number;
    has_more: boolean;
  };
}

export interface UsePaginationOptions {
  initialPage?: number;
  initialLimit?: number;
  enabled?: boolean; // Allow disabling pagination for backwards compatibility
}

export interface UsePaginationResult {
  page: number;
  limit: number;
  enabled: boolean;
  
  // Actions
  setPage: (page: number) => void;
  setLimit: (limit: number) => void;
  nextPage: () => void;
  prevPage: () => void;
  goToFirstPage: () => void;
  goToLastPage: (totalPages: number) => void;
  
  // Query parameters for API
  getQueryParams: () => URLSearchParams;
  
  // Toggle pagination
  togglePagination: () => void;
}

/**
 * Custom hook for managing pagination state
 * Backwards compatible - can be disabled to load all data at once
 */
export function usePagination(options: UsePaginationOptions = {}): UsePaginationResult {
  const {
    initialPage = 1,
    initialLimit = 25,
    enabled: initialEnabled = false // Default disabled for backwards compatibility
  } = options;

  const [page, setPageState] = useState<number>(initialPage);
  const [limit, setLimitState] = useState<number>(initialLimit);
  const [enabled, setEnabled] = useState<boolean>(initialEnabled);

  const setPage = useCallback((newPage: number) => {
    if (newPage >= 1) {
      setPageState(newPage);
    }
  }, []);

  const setLimit = useCallback((newLimit: number) => {
    if (newLimit >= 10 && newLimit <= 200) {
      setLimitState(newLimit);
      setPageState(1); // Reset to first page when changing limit
    }
  }, []);

  const nextPage = useCallback(() => {
    setPageState(prev => prev + 1);
  }, []);

  const prevPage = useCallback(() => {
    setPageState(prev => Math.max(1, prev - 1));
  }, []);

  const goToFirstPage = useCallback(() => {
    setPageState(1);
  }, []);

  const goToLastPage = useCallback((totalPages: number) => {
    setPageState(Math.max(1, totalPages));
  }, []);

  const getQueryParams = useCallback((): URLSearchParams => {
    const params = new URLSearchParams();
    
    // Only add pagination params if enabled
    if (enabled) {
      params.set('page', page.toString());
      params.set('limit', limit.toString());
    }
    
    return params;
  }, [page, limit, enabled]);

  const togglePagination = useCallback(() => {
    setEnabled(prev => !prev);
    setPageState(1); // Reset to first page when toggling
  }, []);

  return useMemo(() => ({
    page,
    limit,
    enabled,
    setPage,
    setLimit,
    nextPage,
    prevPage,
    goToFirstPage,
    goToLastPage,
    getQueryParams,
    togglePagination
  }), [
    page,
    limit,
    enabled,
    setPage,
    setLimit,
    nextPage,
    prevPage,
    goToFirstPage,
    goToLastPage,
    getQueryParams,
    togglePagination
  ]);
}

/**
 * Helper function to extract data from paginated response
 * Handles both paginated and non-paginated responses
 */
export function extractPaginatedData<T>(response: T[] | PaginationData<T>): {
  data: T[];
  pagination?: PaginationData<T>['pagination'];
} {
  // Check if response is paginated
  if (Array.isArray(response)) {
    // Non-paginated response (backwards compatibility)
    return { data: response };
  } else if (response && typeof response === 'object' && 'data' in response && 'pagination' in response) {
    // Paginated response
    return {
      data: (response as PaginationData<T>).data,
      pagination: (response as PaginationData<T>).pagination
    };
  }
  
  // Fallback
  return { data: [] };
}
