/**
 * Utilități pentru gestionarea cache-ului în frontend
 * Ajută la rezolvarea problemelor de sincronizare
 */

// Clear local storage cache
export function clearLocalCache() {
  // Clear toate cache-urile locale relevante
  const keysToRemove = Object.keys(localStorage).filter(key => 
    key.includes('locations') || 
    key.includes('clients') || 
    key.includes('cache') ||
    key.includes('sync')
  );
  
  keysToRemove.forEach(key => localStorage.removeItem(key));
  
  console.log('🧹 Local cache cleared:', keysToRemove.length, 'keys removed');
}

// Force reload data by clearing cache and reloading
export function forceDataReload() {
  clearLocalCache();
  
  // Clear in-memory cache if available
  if (window.location.reload) {
    setTimeout(() => {
      window.location.reload();
    }, 100);
  }
}

// Check if data seems stale (simple heuristic)
export function isDataStale(lastUpdate: number, maxAge: number = 5 * 60 * 1000): boolean {
  return Date.now() - lastUpdate > maxAge;
}

// Get cached timestamp for a data type
export function getCacheTimestamp(dataType: string): number | null {
  const key = `cache_timestamp_${dataType}`;
  const timestamp = localStorage.getItem(key);
  return timestamp ? parseInt(timestamp, 10) : null;
}

// Set cached timestamp for a data type
export function setCacheTimestamp(dataType: string, timestamp: number = Date.now()): void {
  const key = `cache_timestamp_${dataType}`;
  localStorage.setItem(key, timestamp.toString());
}

// Force cache invalidation for a data type
export function invalidateDataCache(dataType: string): void {
  const patterns = [
    `cache_${dataType}`,
    `${dataType}_cache`,
    `optimized_${dataType}`,
    `sync_${dataType}`
  ];
  
  patterns.forEach(pattern => {
    Object.keys(localStorage).forEach(key => {
      if (key.includes(pattern)) {
        localStorage.removeItem(key);
      }
    });
  });
  
  // Remove timestamp
  localStorage.removeItem(`cache_timestamp_${dataType}`);
  
  console.log(`🗑️ Cache invalidated for: ${dataType}`);
}

export default {
  clearLocalCache,
  forceDataReload,
  isDataStale,
  getCacheTimestamp,
  setCacheTimestamp,
  invalidateDataCache
};
