'use client';

import { useEffect } from 'react';

/**
 * Suppresses Next.js performance measurement errors that occur during redirects
 * This is a known issue where Next.js tries to measure performance but gets
 * negative timestamps when redirects happen
 */
export function PerformanceErrorSuppress() {
  useEffect(() => {
    if (typeof window !== 'undefined' && window.performance) {
      const originalMeasure = performance.measure.bind(performance);
      
      performance.measure = function(name: string, startMark?: string, endMark?: string) {
        try {
          return originalMeasure(name, startMark, endMark);
        } catch (e: any) {
          // Suppress negative timestamp errors from Next.js redirects
          if (e?.message && e.message.includes('cannot have a negative time stamp')) {
            // Silently ignore - this is a known Next.js issue with redirects
            return {} as PerformanceMeasure;
          }
          throw e;
        }
      };
    }
  }, []);

  return null;
}

