import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { useSyncDetection } from './useSyncDetection';
import { usePagination, UsePaginationOptions, extractPaginatedData, PaginationData } from './usePagination';

// Simple debounce implementation to avoid external dependencies
function debounce<T extends (...args: any[]) => any>(
  func: T,
  delay: number
): T & { cancel: () => void } {
  let timeoutId: NodeJS.Timeout;
  
  const debouncedFunction = ((...args: any[]) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => func(...args), delay);
  }) as T & { cancel: () => void };
  
  debouncedFunction.cancel = () => {
    clearTimeout(timeoutId);
  };
  
  return debouncedFunction;
}

// Enhanced API hook with caching, debouncing, and optimizations for better performance

interface CacheItem<T> {
  data: T;
  timestamp: number;
  expiry: number;
}

interface APICache {
  [key: string]: CacheItem<any>;
}

interface UseOptimizedAPIOptions extends UsePaginationOptions {
  cacheKey?: string;
  cacheDuration?: number; // in milliseconds
  debounceDelay?: number;
  enableCache?: boolean;
  enableDebounce?: boolean;
  dependencies?: any[];
  staleWhileRevalidate?: boolean;
  syncDataType?: string; // For multi-user sync detection
  enableSync?: boolean;
  enablePagination?: boolean; // Enable pagination support
}

// Global cache to share between components
const globalCache: APICache = {};

// Cache management utilities
const CacheManager = {
  get<T>(key: string): T | null {
    const item = globalCache[key];
    if (!item) return null;
    
    if (Date.now() > item.expiry) {
      delete globalCache[key];
      return null;
    }
    
    return item.data;
  },
  
  set<T>(key: string, data: T, duration: number): void {
    globalCache[key] = {
      data,
      timestamp: Date.now(),
      expiry: Date.now() + duration
    };
  },
  
  invalidate(pattern: string): void {
    Object.keys(globalCache).forEach(key => {
      if (key.includes(pattern)) {
        delete globalCache[key];
      }
    });
  },
  
  clear(): void {
    Object.keys(globalCache).forEach(key => {
      delete globalCache[key];
    });
  },
  
  getStats() {
    const now = Date.now();
    const valid = Object.values(globalCache).filter(item => now <= item.expiry).length;
    const expired = Object.values(globalCache).filter(item => now > item.expiry).length;
    
    return {
      total: Object.keys(globalCache).length,
      valid,
      expired,
      size: JSON.stringify(globalCache).length
    };
  }
};

export function useOptimizedAPI<T>(
  apiFunction: (queryParams?: URLSearchParams) => Promise<T>,
  options: UseOptimizedAPIOptions = {}
) {
  const {
    cacheKey,
    cacheDuration = 5 * 60 * 1000, // 5 minutes default
    debounceDelay = 100, // Reduced to 100ms for better responsiveness
    enableCache = true,
    enableDebounce = true,
    dependencies = [],
    staleWhileRevalidate = true,
    syncDataType,
    enableSync = true,
    enablePagination = false
  } = options;

  // Pagination support
  const pagination = usePagination({
    initialPage: options.initialPage,
    initialLimit: options.initialLimit,
    enabled: enablePagination
  });

  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<number | null>(null);
  
  const abortControllerRef = useRef<AbortController | null>(null);
  const mountedRef = useRef(true);

  // Create a stable cache key first (including pagination)
  const stableCacheKey = useMemo(() => {
    if (!cacheKey) return null;
    const depsHash = JSON.stringify(dependencies);
    // Use a safer hash function that handles Unicode characters
    const hash = depsHash.split('').reduce((a, b) => {
      a = ((a << 5) - a) + b.charCodeAt(0);
      return a & a;
    }, 0);
    const paginationKey = enablePagination ? `_page_${pagination.page}_limit_${pagination.limit}` : '';
    return `${cacheKey}_${Math.abs(hash)}${paginationKey}`;
  }, [cacheKey, dependencies, enablePagination, pagination.page, pagination.limit]);

  // Fetch function with caching
  const fetchData = useCallback(async (force = false) => {
    // Cancel previous request
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    // Check cache first
    if (enableCache && stableCacheKey && !force) {
      const cachedData = CacheManager.get<T>(stableCacheKey);
      if (cachedData) {
        setData(cachedData);
        setLastUpdated(Date.now());
        
        // If stale-while-revalidate is enabled, fetch fresh data in background
        if (staleWhileRevalidate) {
          setTimeout(() => fetchData(true), 0);
        }
        return cachedData;
      }
    }

    setLoading(true);
    setError(null);
    
    const abortController = new AbortController();
    abortControllerRef.current = abortController;

    try {
      // Prepare query parameters for pagination and search
      let queryParams: URLSearchParams | undefined;
      
      if (enablePagination) {
        queryParams = pagination.getQueryParams();
      } else {
        queryParams = new URLSearchParams();
      }
      
      // Add search parameters from dependencies
      if (dependencies && dependencies.length > 0) {
        // Extract search parameters from dependencies
        const searchParam = dependencies[0]; // search term
        const statusParam = dependencies[1]; // status filter
        const categoryParam = dependencies[2]; // category filter
        
        if (searchParam) queryParams.set('search', searchParam);
        if (statusParam) queryParams.set('status', statusParam);
        if (categoryParam) queryParams.set('category', categoryParam);
      }
      
      const result = await apiFunction(queryParams);
      
      if (!mountedRef.current || abortController.signal.aborted) {
        return result;
      }

      setData(result);
      setLastUpdated(Date.now());
      
      // Debug logging for response
      if (enablePagination) {
        console.log('📊 Pagination response:', {
          hasData: !!result,
          isArray: Array.isArray(result),
          hasPagination: typeof result === 'object' && result && 'pagination' in result,
          dataLength: Array.isArray(result) ? result.length : (typeof result === 'object' && result && 'data' in result ? (result as any).data?.length : 'unknown'),
          paginationInfo: typeof result === 'object' && result && 'pagination' in result ? (result as any).pagination : null
        });
      }
      
      // Cache the result
      if (enableCache && stableCacheKey) {
        CacheManager.set(stableCacheKey, result, cacheDuration);
      }
      
      return result;
    } catch (err: any) {
      if (!mountedRef.current || abortController.signal.aborted) {
        return;
      }
      
      const errorMessage = err?.response?.data?.error || err?.message || 'Unknown error';
      setError(errorMessage);
      console.error('API Error:', errorMessage, err);
      throw err;
    } finally {
      if (mountedRef.current && !abortController.signal.aborted) {
        setLoading(false);
      }
      abortControllerRef.current = null;
    }
  }, [apiFunction, enableCache, stableCacheKey, cacheDuration, staleWhileRevalidate]);

  // Debounced fetch function
  const debouncedFetch = useMemo(() => {
    if (enableDebounce) {
      return debounce(fetchData, debounceDelay);
    }
    // Return fetchData with cancel method for consistency
    const nonDebouncedFunction = fetchData as typeof fetchData & { cancel: () => void };
    nonDebouncedFunction.cancel = () => {}; // No-op for non-debounced function
    return nonDebouncedFunction;
  }, [fetchData, enableDebounce, debounceDelay]);

  // Refresh function
  const refresh = useCallback(() => {
    return fetchData(true);
  }, [fetchData]);

  // Invalidate cache function
  const invalidateCache = useCallback(() => {
    if (stableCacheKey) {
      CacheManager.invalidate(stableCacheKey);
    }
  }, [stableCacheKey]);

  // Multi-user sync detection
  const { isDataStale } = useSyncDetection({
    enabled: enableSync && !!syncDataType,
    onDataChange: useCallback((dataType: string) => {
      if (dataType === syncDataType && stableCacheKey) {
        // Invalidate local cache when server data changes
        CacheManager.invalidate(stableCacheKey);
        // Force refresh with fresh data
        fetchData(true);
      }
    }, [syncDataType, stableCacheKey, fetchData])
  });

  // Initial fetch - include pagination dependencies when enabled
  useEffect(() => {
    mountedRef.current = true;
    debouncedFetch();

    return () => {
      mountedRef.current = false;
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      if (enableDebounce && debouncedFetch.cancel) {
        debouncedFetch.cancel();
      }
    };
  }, enablePagination ? [...dependencies, pagination.page, pagination.limit] : dependencies);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      mountedRef.current = false;
    };
  }, []);

  return {
    data,
    loading,
    error,
    lastUpdated,
    refresh,
    invalidateCache,
    isStale: lastUpdated && (Date.now() - lastUpdated) > cacheDuration,
    // Pagination controls (only when enabled)
    ...(enablePagination && {
      pagination: {
        page: pagination.page,
        limit: pagination.limit,
        enabled: pagination.enabled,
        setPage: pagination.setPage,
        setLimit: pagination.setLimit,
        nextPage: pagination.nextPage,
        prevPage: pagination.prevPage,
        goToFirstPage: pagination.goToFirstPage,
        goToLastPage: pagination.goToLastPage,
        togglePagination: pagination.togglePagination
      }
    })
  };
}

// Specialized hooks for common use cases

// Stable function outside hook to prevent re-creation on each render
const getLocationsAPI = (queryParams?: URLSearchParams) => 
  import('../services/api').then(api => api.locationsAPI.getAll(queryParams));

export function useOptimizedLocations(enablePagination = false, initialPage = 1, initialLimit = 25, forceLoadAll = false, searchParams?: {search?: string, status?: string, category?: string}) {
  // Create cache key that includes search parameters
  const searchKey = searchParams ? `_search_${searchParams.search || ''}_status_${searchParams.status || ''}_category_${searchParams.category || ''}` : '';
  const baseCacheKey = forceLoadAll ? 'locations_all' : 'locations';
  const cacheKey = `${baseCacheKey}${searchKey}`;

  const result = useOptimizedAPI(
    getLocationsAPI,
    {
      cacheKey,
      cacheDuration: 10 * 60 * 1000, // 10 minutes
      debounceDelay: 100, // Reduced to 100ms for better responsiveness
      staleWhileRevalidate: true,
      syncDataType: 'locations',
      enableSync: true,
      enablePagination: enablePagination && !forceLoadAll, // Disable pagination when loading all
      initialPage,
      initialLimit,
      dependencies: searchParams ? [searchParams.search, searchParams.status, searchParams.category] : []
    }
  );

  // Transform data to handle both paginated and non-paginated responses
  const transformedData = useMemo(() => {
    if (!result.data) return null;
    
    // Check if response is paginated
    if (enablePagination && typeof result.data === 'object' && 'data' in result.data && 'pagination' in result.data) {
      return (result.data as any).data; // Extract locations array from paginated response
    }
    
    return result.data; // Return direct array for non-paginated response
  }, [result.data, enablePagination]);

  // Extract pagination metadata from backend response
  const paginationMetadata = useMemo(() => {
    if (!result.data || !enablePagination) return null;
    
    // Check if response has pagination metadata
    if (typeof result.data === 'object' && 'data' in result.data && 'pagination' in result.data) {
      return (result.data as any).pagination;
    }
    
    return null;
  }, [result.data, enablePagination]);

  // Extract statistics metadata from backend response
  const statisticsMetadata = useMemo(() => {
    if (!result.data || !enablePagination) return null;
    
    // Check if response has statistics metadata
    if (typeof result.data === 'object' && 'data' in result.data && 'statistics' in result.data) {
      return (result.data as any).statistics;
    }
    
    return null;
  }, [result.data, enablePagination]);

  return {
    ...result,
    data: transformedData,
    paginationMetadata,
    statisticsMetadata,
    // Ensure pagination controls are available when pagination is enabled
    pagination: enablePagination ? result.pagination : undefined,
    // Expose cache invalidation function
    invalidateCache: result.invalidateCache
  };
}

// Stable function for clients API
const getClientsAPI = () => 
  import('../services/api').then(api => api.clientsAPI.getAll());

export function useOptimizedClients() {
  return useOptimizedAPI(
    getClientsAPI,
    {
      cacheKey: 'clients',
      cacheDuration: 15 * 60 * 1000, // 15 minutes
      debounceDelay: 300,
      staleWhileRevalidate: true,
      syncDataType: 'clients',
      enableSync: true
    }
  );
}

export function useOptimizedReservations() {
  return useOptimizedAPI(
    () => import('../services/api').then(api => api.reservationsAPI.getAll()),
    {
      cacheKey: 'reservations',
      cacheDuration: 5 * 60 * 1000, // 5 minutes
      debounceDelay: 300,
      staleWhileRevalidate: true,
      syncDataType: 'reservations',
      enableSync: true
    }
  );
}

export function useOptimizedDashboard() {
  return useOptimizedAPI(
    async () => {
      const api = await import('../services/api');
      
      // Fetch critical data first
      const [stats, approvals] = await Promise.all([
        api.dashboardAPI.getStats(),
        api.approvalsAPI.getPendingStats().catch(() => null)
      ]);
      
      return { stats, approvals };
    },
    {
      cacheKey: 'dashboard',
      cacheDuration: 2 * 60 * 1000, // 2 minutes
      debounceDelay: 1000,
      staleWhileRevalidate: true
    }
  );
}

// Batch API hook for multiple requests
export function useBatchAPI<T extends Record<string, () => Promise<any>>>(
  apiCalls: T,
  options: UseOptimizedAPIOptions = {}
): {
  data: { [K in keyof T]: Awaited<ReturnType<T[K]>> | null };
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
} {
  const [data, setData] = useState<{ [K in keyof T]: any }>({} as any);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      // Execute all API calls in parallel
      const promises = Object.entries(apiCalls).map(async ([key, apiCall]) => {
        try {
          const result = await apiCall();
          return [key, result];
        } catch (err) {
          console.error(`Error in ${key}:`, err);
          return [key, null];
        }
      });

      const results = await Promise.all(promises);
      
      const newData = {} as { [K in keyof T]: any };
      results.forEach(([key, result]) => {
        newData[key as keyof T] = result;
      });

      setData(newData);
    } catch (err: any) {
      setError(err?.message || 'Batch API error');
    } finally {
      setLoading(false);
    }
  }, [apiCalls]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  return {
    data,
    loading,
    error,
    refresh: fetchAll
  };
}

// Performance monitoring hook
export function useAPIPerformance() {
  const [metrics, setMetrics] = useState({
    cacheStats: CacheManager.getStats(),
    lastUpdate: Date.now()
  });

  const updateMetrics = useCallback(() => {
    setMetrics({
      cacheStats: CacheManager.getStats(),
      lastUpdate: Date.now()
    });
  }, []);

  useEffect(() => {
    const interval = setInterval(updateMetrics, 30000); // Update every 30 seconds
    return () => clearInterval(interval);
  }, [updateMetrics]);

  return {
    ...metrics,
    clearCache: CacheManager.clear,
    updateMetrics
  };
}

export default useOptimizedAPI;
