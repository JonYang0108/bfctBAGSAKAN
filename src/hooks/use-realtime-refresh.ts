import { useEffect } from "react";

import { supabase } from "@/integrations/supabase/client";

interface UseRealtimeRefreshOptions {
  channelName: string;
  enabled?: boolean;
  filter?: string;
  onChange: () => void;
  table: string;
}

export function useRealtimeRefresh({
  channelName,
  enabled = true,
  filter,
  onChange,
  table,
}: UseRealtimeRefreshOptions) {
  useEffect(() => {
    if (!enabled) {
      return undefined;
    }

    const channel = supabase
      .channel(channelName)
      .on(
        "postgres_changes",
        {
          event: "*",
          filter,
          schema: "public",
          table,
        },
        () => onChange(),
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [channelName, enabled, filter, onChange, table]);
}
