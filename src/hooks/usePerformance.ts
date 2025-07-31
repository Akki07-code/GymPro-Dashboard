import { useCallback, useRef, useEffect } from 'react';

// Debounce hook for search inputs and API calls
export function useDebounce<T extends (...args: any[]) => any>(
  callback: T,
  delay: number
): T {
  const timeoutRef = useRef<NodeJS.Timeout | undefined>(undefined);

  return useCallback(
    ((...args: Parameters<T>) => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
      timeoutRef.current = setTimeout(() => callback(...args), delay);
    }) as T,
    [callback, delay]
  );
}

// Throttle hook for scroll events and frequent updates
export function useThrottle<T extends (...args: any[]) => any>(
  callback: T,
  delay: number
): T {
  const lastCall = useRef(0);
  const lastCallTimer = useRef<NodeJS.Timeout | undefined>(undefined);

  return useCallback(
    ((...args: Parameters<T>) => {
      const now = Date.now();
      if (now - lastCall.current >= delay) {
        callback(...args);
        lastCall.current = now;
      } else {
        if (lastCallTimer.current) {
          clearTimeout(lastCallTimer.current);
        }
        lastCallTimer.current = setTimeout(() => {
          callback(...args);
          lastCall.current = Date.now();
        }, delay - (now - lastCall.current));
      }
    }) as T,
    [callback, delay]
  );
}

// Cache hook for expensive calculations
export function useCache<T>(
  key: string,
  factory: () => T,
  dependencies: any[] = []
): T {
  const cacheRef = useRef<Map<string, { value: T; deps: any[] }>>(new Map());
  
  const depsString = JSON.stringify(dependencies);
  const cacheKey = `${key}-${depsString}`;
  
  const cached = cacheRef.current.get(cacheKey);
  if (cached && JSON.stringify(cached.deps) === depsString) {
    return cached.value;
  }
  
  const value = factory();
  cacheRef.current.set(cacheKey, { value, deps: dependencies });
  
  return value;
}

// Intersection Observer hook for lazy loading
export function useIntersectionObserver(
  callback: (entries: IntersectionObserverEntry[]) => void,
  options: IntersectionObserverInit = {}
) {
  const observerRef = useRef<IntersectionObserver | null>(null);

  useEffect(() => {
    observerRef.current = new IntersectionObserver(callback, options);
    
    return () => {
      if (observerRef.current) {
        observerRef.current.disconnect();
      }
    };
  }, [callback, options]);

  const observe = useCallback((element: Element | null) => {
    if (observerRef.current && element) {
      observerRef.current.observe(element);
    }
  }, []);

  const unobserve = useCallback((element: Element | null) => {
    if (observerRef.current && element) {
      observerRef.current.unobserve(element);
    }
  }, []);

  return { observe, unobserve };
}

// Request deduplication hook
export function useRequestDeduplication() {
  const pendingRequests = useRef<Map<string, Promise<any>>>(new Map());

  const deduplicateRequest = useCallback(
    async <T>(key: string, requestFn: () => Promise<T>): Promise<T> => {
      if (pendingRequests.current.has(key)) {
        return pendingRequests.current.get(key)!;
      }

      const promise = requestFn();
      pendingRequests.current.set(key, promise);

      try {
        const result = await promise;
        return result;
      } finally {
        pendingRequests.current.delete(key);
      }
    },
    []
  );

  return { deduplicateRequest };
}

// Performance monitoring hook
export function usePerformanceMonitor(componentName: string) {
  const renderCount = useRef(0);
  const lastRenderTime = useRef(performance.now());

  useEffect(() => {
    renderCount.current += 1;
    const currentTime = performance.now();
    const timeSinceLastRender = currentTime - lastRenderTime.current;
    
    if (process.env.NODE_ENV === 'development') {
      console.log(`${componentName} rendered ${renderCount.current} times, ${timeSinceLastRender.toFixed(2)}ms since last render`);
    }
    
    lastRenderTime.current = currentTime;
  });

  return {
    renderCount: renderCount.current,
    timeSinceLastRender: performance.now() - lastRenderTime.current
  };
} 