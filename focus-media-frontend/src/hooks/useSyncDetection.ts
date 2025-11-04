import { useState, useEffect, useRef, useCallback } from 'react';
import api from '../services/api';

interface SyncState {
  lastSync: number;
  invalidations: Record<string, any>;
  isOnline: boolean;
}

interface UseSyncDetectionOptions {
  enabled?: boolean;
  pollInterval?: number; // milliseconds
  onDataChange?: (dataType: string, entityId?: number) => void;
}

// Global sync state to share between components
let globalSyncState: SyncState = {
  lastSync: Date.now(),
  invalidations: {},
  isOnline: navigator.onLine
};

let syncListeners: Set<(state: SyncState) => void> = new Set();

/**
 * Hook pentru detectarea modificărilor de date în timp real
 * Detectează când alți utilizatori modifică date și notifică componenta
 */
export function useSyncDetection(options: UseSyncDetectionOptions = {}) {
  const {
    enabled = true,
    pollInterval = 30000, // 30 secunde default
    onDataChange
  } = options;

  const [syncState, setSyncState] = useState<SyncState>(globalSyncState);
  const [hasChanges, setHasChanges] = useState(false);
  const [lastChecked, setLastChecked] = useState<number>(Date.now());
  
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const onDataChangeRef = useRef(onDataChange);
  onDataChangeRef.current = onDataChange;

  // Actualizează state-ul local când se schimbă global state
  useEffect(() => {
    const listener = (newState: SyncState) => {
      setSyncState(newState);
    };
    
    syncListeners.add(listener);
    return () => {
      syncListeners.delete(listener);
    };
  }, []);

  // Verifică invalidările server-ului cu procesare asincronă pentru a preveni blocarea thread-ului
  const checkForUpdates = useCallback(async () => {
    if (!enabled || !syncState.isOnline) {
      return;
    }

    try {
      const response = await api.get('/cache/sync');
      const { invalidations, server_time } = response.data;
      
      let hasNewChanges = false;
      
      // Procesează invalidările în chunks pentru a preveni blocarea thread-ului principal
      const invalidationEntries = Object.entries(invalidations);
      const CHUNK_SIZE = 5; // Procesează 5 invalidări la un moment dat
      
      for (let i = 0; i < invalidationEntries.length; i += CHUNK_SIZE) {
        const chunk = invalidationEntries.slice(i, i + CHUNK_SIZE);
        
        // Procesează chunk-ul sincron
        chunk.forEach(([dataType, invalidation]: [string, any]) => {
          const lastInvalidation = globalSyncState.invalidations[dataType];
          
          if (!lastInvalidation || invalidation.timestamp > lastInvalidation.timestamp) {
            hasNewChanges = true;
            
            // Notifică componenta despre schimbare
            if (onDataChangeRef.current) {
              onDataChangeRef.current(dataType, invalidation.entity_id);
            }
          }
        });
        
        // Yield control back to the browser after each chunk
        if (i + CHUNK_SIZE < invalidationEntries.length) {
          await new Promise(resolve => setTimeout(resolve, 0));
        }
      }
      
      // Actualizează global state
      const newState: SyncState = {
        lastSync: server_time * 1000, // Convert to milliseconds
        invalidations,
        isOnline: true
      };
      
      globalSyncState = newState;
      
      // Procesează listener-ii în chunks pentru a preveni blocarea thread-ului principal
      const listenersArray = Array.from(syncListeners);
      const LISTENER_CHUNK_SIZE = 3; // Procesează 3 listener-ii la un moment dat
      
      for (let i = 0; i < listenersArray.length; i += LISTENER_CHUNK_SIZE) {
        const chunk = listenersArray.slice(i, i + LISTENER_CHUNK_SIZE);
        
        // Procesează chunk-ul de listener-ii sincron
        chunk.forEach(listener => listener(newState));
        
        // Yield control back to the browser after each chunk
        if (i + LISTENER_CHUNK_SIZE < listenersArray.length) {
          await new Promise(resolve => setTimeout(resolve, 0));
        }
      }
      
      if (hasNewChanges) {
        setHasChanges(true);
      }
      
      setLastChecked(Date.now());
      
    } catch (error) {
      console.error('Sync check failed:', error);
      
      // Actualizează status online
      const newState: SyncState = {
        ...globalSyncState,
        isOnline: false
      };
      
      globalSyncState = newState;
      
      // Procesează listener-ii în chunks pentru a preveni blocarea thread-ului principal
      const listenersArray = Array.from(syncListeners);
      const LISTENER_CHUNK_SIZE = 3; // Procesează 3 listener-ii la un moment dat
      
      for (let i = 0; i < listenersArray.length; i += LISTENER_CHUNK_SIZE) {
        const chunk = listenersArray.slice(i, i + LISTENER_CHUNK_SIZE);
        
        // Procesează chunk-ul de listener-ii sincron
        chunk.forEach(listener => listener(newState));
        
        // Yield control back to the browser after each chunk
        if (i + LISTENER_CHUNK_SIZE < listenersArray.length) {
          await new Promise(resolve => setTimeout(resolve, 0));
        }
      }
    }
  }, [enabled, syncState.isOnline]);

  // Setup polling
  useEffect(() => {
    if (!enabled) {
      return;
    }

    // Check immediately
    checkForUpdates();
    
    // Setup interval
    intervalRef.current = setInterval(checkForUpdates, pollInterval);
    
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [enabled, pollInterval, checkForUpdates]);

  // Online/offline detection cu procesare asincronă
  useEffect(() => {
    const handleOnline = async () => {
      const newState: SyncState = {
        ...globalSyncState,
        isOnline: true
      };
      
      globalSyncState = newState;
      
      // Procesează listener-ii în chunks pentru a preveni blocarea thread-ului principal
      const listenersArray = Array.from(syncListeners);
      const LISTENER_CHUNK_SIZE = 3; // Procesează 3 listener-ii la un moment dat
      
      for (let i = 0; i < listenersArray.length; i += LISTENER_CHUNK_SIZE) {
        const chunk = listenersArray.slice(i, i + LISTENER_CHUNK_SIZE);
        
        // Procesează chunk-ul de listener-ii sincron
        chunk.forEach(listener => listener(newState));
        
        // Yield control back to the browser after each chunk
        if (i + LISTENER_CHUNK_SIZE < listenersArray.length) {
          await new Promise(resolve => setTimeout(resolve, 0));
        }
      }
      
      // Check for updates immediately when coming back online
      setTimeout(checkForUpdates, 1000);
    };
    
    const handleOffline = async () => {
      const newState: SyncState = {
        ...globalSyncState,
        isOnline: false
      };
      
      globalSyncState = newState;
      
      // Procesează listener-ii în chunks pentru a preveni blocarea thread-ului principal
      const listenersArray = Array.from(syncListeners);
      const LISTENER_CHUNK_SIZE = 3; // Procesează 3 listener-ii la un moment dat
      
      for (let i = 0; i < listenersArray.length; i += LISTENER_CHUNK_SIZE) {
        const chunk = listenersArray.slice(i, i + LISTENER_CHUNK_SIZE);
        
        // Procesează chunk-ul de listener-ii sincron
        chunk.forEach(listener => listener(newState));
        
        // Yield control back to the browser after each chunk
        if (i + LISTENER_CHUNK_SIZE < listenersArray.length) {
          await new Promise(resolve => setTimeout(resolve, 0));
        }
      }
    };
    
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [checkForUpdates]);

  // Manual refresh function
  const forceRefresh = useCallback(() => {
    checkForUpdates();
    setHasChanges(false);
  }, [checkForUpdates]);

  // Clear changes notification
  const clearChanges = useCallback(() => {
    setHasChanges(false);
  }, []);

  // Get specific data invalidation
  const isDataStale = useCallback((dataType: string, localTimestamp: number) => {
    const invalidation = syncState.invalidations[dataType];
    if (!invalidation) {
      return false;
    }
    
    return invalidation.timestamp * 1000 > localTimestamp;
  }, [syncState.invalidations]);

  return {
    // State
    hasChanges,
    isOnline: syncState.isOnline,
    lastSync: syncState.lastSync,
    lastChecked,
    
    // Functions
    forceRefresh,
    clearChanges,
    isDataStale,
    
    // Manual check
    checkForUpdates
  };
}

/**
 * Hook pentru componente care au nevoie doar de notificări de refresh
 */
export function useAutoRefresh(
  refreshFunction: () => void | Promise<void>,
  dataTypes: string[] = [],
  options: { enabled?: boolean; debounceMs?: number } = {}
) {
  const { enabled = true, debounceMs = 1000 } = options;
  const refreshRef = useRef(refreshFunction);
  const debounceRef = useRef<NodeJS.Timeout | null>(null);
  
  refreshRef.current = refreshFunction;

  const handleDataChange = useCallback((dataType: string) => {
    if (!enabled || !dataTypes.includes(dataType)) {
      return;
    }
    
    // Debounce multiple rapid changes
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
    }
    
    debounceRef.current = setTimeout(() => {
      refreshRef.current();
    }, debounceMs);
    
  }, [enabled, dataTypes, debounceMs]);

  const { hasChanges, isOnline, forceRefresh, clearChanges } = useSyncDetection({
    enabled,
    onDataChange: handleDataChange
  });

  return {
    hasChanges,
    isOnline,
    forceRefresh,
    clearChanges
  };
}

export default useSyncDetection;
