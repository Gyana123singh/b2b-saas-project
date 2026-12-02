'use client';

import { useEffect, useRef } from 'react';

/**
 * Client Socket.IO Hook
 * Safe, silent in standalone UI preview mode without console error spam
 */
export function useSocket() {
  const socketRef = useRef<any>(null);

  useEffect(() => {
    // In standalone UI mode, bypass network socket connect
    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect?.();
      }
    };
  }, []);

  return null;
}
