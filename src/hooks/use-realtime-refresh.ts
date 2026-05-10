// Custom hook for realtime refresh (replacing Supabase realtime)
// Uses polling-based approach instead of WebSocket connections

import { useEffect, useCallback, useRef } from "react";

interface UseRealtimeRefreshOptions {
  interval?: number; // Polling interval in milliseconds (default: 30000 = 30s)
  enabled?: boolean;

  // Legacy/compat: many pages were migrated from a Supabase realtime hook
  // and still pass these options. They don't affect polling-based refresh,
  // but need to exist for TypeScript.
  channelName?: string;
  table?: string;
  onChange?: () => void | Promise<void>;

  // Current name used by the hook implementation
  onRefresh?: () => void | Promise<void>;
}

/**
 * Custom hook to periodically refresh data
 * Replaces Supabase realtime with polling-based approach
 */
export function useRealtimeRefresh({
  interval = 30000,
  enabled = true,
  onRefresh,
  onChange,
}: UseRealtimeRefreshOptions = {}) {
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isMountedRef = useRef(true);

  const refresh = useCallback(async () => {
    const handler = onRefresh ?? onChange;

    if (handler && isMountedRef.current) {
      try {
        await handler();
      } catch (error) {
        console.error("Realtime refresh error:", error);
      }
    }
  }, [onRefresh, onChange]);

  useEffect(() => {
    isMountedRef.current = true;

    if (!enabled || !onRefresh) {
      return;
    }

    // Initial refresh
    void refresh();

    // Set up polling interval
    timeoutRef.current = setInterval(() => {
      void refresh();
    }, interval);

    return () => {
      isMountedRef.current = false;
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
        timeoutRef.current = null;
      }
    };
  }, [enabled, interval, refresh, onRefresh]);

  return {
    refresh,
    // legacy API: some callers expect `onChange`-style callback naming
    onChange,
  };
}

/**
 * Create a channel for simulated realtime (no-op for backward compatibility)
 * This replaced Supabase channels
 */
export function createRealtimeChannel(channelName: string) {
  console.log(`[Realtime] Channel "${channelName}" created (using polling)`);

  return {
    on: (event: string, callback: (payload: unknown) => void) => {
      console.log(
        `[Realtime] Subscribed to "${event}" on channel "${channelName}"`,
      );
      return { on: () => {} };
    },
    subscribe: () => {
      console.log(`[Realtime] Channel "${channelName}" subscribed`);
      return { status: "SUBSCRIBED" };
    },
    unsubscribe: () => {
      console.log(`[Realtime] Channel "${channelName}" unsubscribed`);
    },
  };
}

export default useRealtimeRefresh;
