/**
 * Performance utilities for optimizing heavy operations
 */

// Declare scheduler API types for TypeScript
declare global {
  interface Window {
    scheduler?: {
      postMessage: (callback: () => void, options?: { priority?: 'user-blocking' | 'user-visible' | 'background' }) => void;
    };
  }
}

/**
 * Yields control back to the browser to prevent blocking the main thread
 * Uses the most optimal yielding method available
 */
export async function yieldToMain(): Promise<void> {
  // Use scheduler.postMessage if available (most optimal)
  if (window.scheduler?.postMessage) {
    return new Promise(resolve => {
      window.scheduler!.postMessage(() => resolve(undefined), { priority: 'user-blocking' });
    });
  }
  
  // Fallback to requestIdleCallback
  if (window.requestIdleCallback) {
    return new Promise(resolve => {
      window.requestIdleCallback(() => resolve(undefined), { timeout: 5 });
    });
  }
  
  // Final fallback to setTimeout
  return new Promise(resolve => setTimeout(resolve, 0));
}

/**
 * Processes an array in chunks with yielding to prevent blocking
 */
export async function processInChunks<T, R>(
  items: T[],
  processor: (item: T) => R,
  chunkSize: number = 10
): Promise<R[]> {
  const results: R[] = [];
  
  for (let i = 0; i < items.length; i += chunkSize) {
    const chunk = items.slice(i, i + chunkSize);
    const chunkResults = chunk.map(processor);
    results.push(...chunkResults);
    
    // Yield control if there are more items to process
    if (i + chunkSize < items.length) {
      await yieldToMain();
    }
  }
  
  return results;
}

/**
 * Creates a debounced function that delays execution
 */
export function debounce<T extends (...args: any[]) => any>(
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

/**
 * Creates a throttled function that limits execution frequency
 */
export function throttle<T extends (...args: any[]) => any>(
  func: T,
  limit: number
): T {
  let inThrottle: boolean;
  
  return ((...args: any[]) => {
    if (!inThrottle) {
      func(...args);
      inThrottle = true;
      setTimeout(() => inThrottle = false, limit);
    }
  }) as T;
}

/**
 * Performance monitoring utility
 */
export class PerformanceMonitor {
  private static instance: PerformanceMonitor;
  private metrics: Map<string, number[]> = new Map();
  
  static getInstance(): PerformanceMonitor {
    if (!PerformanceMonitor.instance) {
      PerformanceMonitor.instance = new PerformanceMonitor();
    }
    return PerformanceMonitor.instance;
  }
  
  startTiming(label: string): () => void {
    const start = performance.now();
    return () => {
      const duration = performance.now() - start;
      this.recordMetric(label, duration);
    };
  }
  
  recordMetric(label: string, value: number): void {
    if (!this.metrics.has(label)) {
      this.metrics.set(label, []);
    }
    this.metrics.get(label)!.push(value);
    
    // Keep only last 100 measurements
    const measurements = this.metrics.get(label)!;
    if (measurements.length > 100) {
      measurements.shift();
    }
  }
  
  getMetrics(label?: string): Record<string, { avg: number; min: number; max: number; count: number }> {
    if (label) {
      const measurements = this.metrics.get(label) || [];
      return {
        [label]: this.calculateStats(measurements)
      };
    }
    
    const result: Record<string, { avg: number; min: number; max: number; count: number }> = {};
    this.metrics.forEach((measurements, key) => {
      result[key] = this.calculateStats(measurements);
    });
    
    return result;
  }
  
  private calculateStats(measurements: number[]): { avg: number; min: number; max: number; count: number } {
    if (measurements.length === 0) {
      return { avg: 0, min: 0, max: 0, count: 0 };
    }
    
    const sum = measurements.reduce((a, b) => a + b, 0);
    const avg = sum / measurements.length;
    const min = Math.min(...measurements);
    const max = Math.max(...measurements);
    
    return { avg, min, max, count: measurements.length };
  }
  
  clearMetrics(): void {
    this.metrics.clear();
  }
}

/**
 * Hook for performance monitoring in React components
 */
export function usePerformanceMonitor() {
  const monitor = PerformanceMonitor.getInstance();
  
  const measure = (label: string) => monitor.startTiming(label);
  const getMetrics = (label?: string) => monitor.getMetrics(label);
  const clearMetrics = () => monitor.clearMetrics();
  
  return { measure, getMetrics, clearMetrics };
}

/**
 * Optimized array operations that yield control
 */
export class OptimizedArrayOperations {
  /**
   * Maps over an array with yielding to prevent blocking
   */
  static async map<T, R>(
    array: T[],
    mapper: (item: T, index: number) => R,
    chunkSize: number = 5
  ): Promise<R[]> {
    const results: R[] = [];
    
    for (let i = 0; i < array.length; i += chunkSize) {
      const chunk = array.slice(i, i + chunkSize);
      const chunkResults = chunk.map((item, index) => mapper(item, i + index));
      results.push(...chunkResults);
      
      // Yield control after each chunk for better responsiveness
      if (i + chunkSize < array.length) {
        await yieldToMain();
      }
    }
    
    return results;
  }
  
  /**
   * Filters an array with yielding to prevent blocking
   */
  static async filter<T>(
    array: T[],
    predicate: (item: T, index: number) => boolean,
    chunkSize: number = 10
  ): Promise<T[]> {
    const results: T[] = [];
    
    for (let i = 0; i < array.length; i += chunkSize) {
      const chunk = array.slice(i, i + chunkSize);
      const filteredChunk = chunk.filter((item, index) => predicate(item, i + index));
      results.push(...filteredChunk);
      
      if (i + chunkSize < array.length) {
        await yieldToMain();
      }
    }
    
    return results;
  }
  
  /**
   * Groups an array by a key function with yielding
   */
  static async groupBy<T, K>(
    array: T[],
    keyFn: (item: T) => K,
    chunkSize: number = 10
  ): Promise<Map<K, T[]>> {
    const groups = new Map<K, T[]>();
    
    for (let i = 0; i < array.length; i += chunkSize) {
      const chunk = array.slice(i, i + chunkSize);
      
      chunk.forEach(item => {
        const key = keyFn(item);
        if (!groups.has(key)) {
          groups.set(key, []);
        }
        groups.get(key)!.push(item);
      });
      
      if (i + chunkSize < array.length) {
        await yieldToMain();
      }
    }
    
    return groups;
  }
}

export default {
  yieldToMain,
  processInChunks,
  debounce,
  throttle,
  PerformanceMonitor,
  usePerformanceMonitor,
  OptimizedArrayOperations
};
