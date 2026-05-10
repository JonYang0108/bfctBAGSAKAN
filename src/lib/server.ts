// Server-side utilities for MongoDB API (replacing Supabase SSR)
// This file provides server-side client initialization for SSR scenarios

import { setAuthToken, getAuthToken } from "@/integrations/mongodb/client";

// API base URL from environment
const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:3001/api";

/**
 * Create a server client for SSR scenarios
 * This replaces the Supabase SSR client functionality
 */
export function createServerClient(request: Request) {
  const headers = new Headers();

  // Extract token from request headers if present
  const authHeader = request.headers.get("Authorization");
  if (authHeader?.startsWith("Bearer ")) {
    const token = authHeader.substring(7);
    setAuthToken(token);
    headers.set("Authorization", authHeader);
  }

  // Return client and headers
  return {
    supabase: {
      auth: {
        getSession: async () => {
          const token = getAuthToken();
          if (!token) return { data: { session: null }, error: null };

          try {
            const response = await fetch(`${API_BASE_URL}/auth/me`, {
              headers: { Authorization: `Bearer ${token}` },
            });

            if (!response.ok) {
              return { data: { session: null }, error: null };
            }

            const userData = await response.json();
            return {
              data: {
                session: {
                  access_token: token,
                  user: { id: userData.user.id, email: userData.user.email },
                },
              },
              error: null,
            };
          } catch {
            return { data: { session: null }, error: null };
          }
        },
        getUser: async () => {
          const token = getAuthToken();
          if (!token) return { data: { user: null }, error: null };

          try {
            const response = await fetch(`${API_BASE_URL}/auth/me`, {
              headers: { Authorization: `Bearer ${token}` },
            });

            if (!response.ok) {
              return { data: { user: null }, error: null };
            }

            const userData = await response.json();
            return {
              data: {
                user: { id: userData.user.id, email: userData.user.email },
              },
              error: null,
            };
          } catch {
            return { data: { user: null }, error: null };
          }
        },
      },
      from: (table: string) => {
        const createQuery = () => ({
          select: (columns?: string) => createQuery(),
          eq: (field: string, value: unknown) => createQuery(),
          order: (field: string, options?: unknown) => createQuery(),
          maybeSingle: async () => ({ data: null, error: null }),
          single: async () => ({ data: null, error: null }),
        });
        return {
          select: (columns?: string) => createQuery(),
        };
      },
    },
    headers,
  };
}

// Re-export types for backward compatibility
export type Database = Record<string, unknown>;

export default createServerClient;
