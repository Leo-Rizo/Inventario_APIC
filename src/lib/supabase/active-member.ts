import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "./database.types";

export async function hasActiveMembership(supabase: SupabaseClient<Database>, userId: string) {
  const { data, error } = await supabase
    .from("apic_members")
    .select("user_id")
    .eq("user_id", userId)
    .eq("is_active", true)
    .maybeSingle();
  return !error && !!data;
}
