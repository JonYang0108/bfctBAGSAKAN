export { supabase, supabaseAuth, setAuthToken, getAuthToken } from "@/integrations/supabase/client";

// `supabaseAdmin` uses the service-role key and must remain server-only.
// Frontend builds must not import it.
