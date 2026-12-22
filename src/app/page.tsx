import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import RealInventory from "@/components/real-inventory";

export default async function Home() {
  const supabase = await createClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();
  if (error || !user) redirect("/login");
  const { data: member, error: memberError } = await supabase
    .from("apic_members")
    .select("user_id")
    .eq("user_id", user.id)
    .eq("is_active", true)
    .maybeSingle();
  if (memberError || !member) redirect("/login?denied=1");
  return <RealInventory />;
}
