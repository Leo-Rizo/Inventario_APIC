import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import SetPasswordForm from "./set-password-form";

export default async function SetPasswordPage() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect("/login");
  if (user.app_metadata.apic_managed_account !== true) redirect("/login?denied=1");
  const admin = createAdminClient();
  const { data: member } = await admin.from("apic_members").select("user_id").eq("user_id", user.id).eq("is_active", true).maybeSingle();
  if (!member) redirect("/login?denied=1");
  return <SetPasswordForm required={user.app_metadata.password_reset_required === true} />;
}
