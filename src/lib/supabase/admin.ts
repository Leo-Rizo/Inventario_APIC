import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";
import { supabaseConfig } from "./config";

export function createAdminClient() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error("Falta la credencial administrativa del servidor.");
  return createClient<Database>(supabaseConfig().url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
