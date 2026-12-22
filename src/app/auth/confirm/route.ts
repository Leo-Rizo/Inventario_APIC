import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { hasActiveMembership } from "@/lib/supabase/active-member";

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const tokenHash = params.get("token_hash");
  const type = params.get("type");
  const code = params.get("code");
  const fail = () => NextResponse.redirect(new URL("/auth/callback?error=invalid", request.url));
  if (!(tokenHash && (type === "invite" || type === "recovery")) && !code) return fail();

  const supabase = await createClient();
  const { error } = code
    ? await supabase.auth.exchangeCodeForSession(code)
    : await supabase.auth.verifyOtp({ token_hash: tokenHash!, type: type as "invite" | "recovery" });
  if (error) return fail();
  const { data: { user }, error: userError } = await supabase.auth.getUser();
  if (userError || !user || !(await hasActiveMembership(supabase, user.id))) {
    await supabase.auth.signOut();
    return NextResponse.redirect(new URL("/login?denied=1", request.url));
  }
  return NextResponse.redirect(new URL("/auth/set-password", request.url));
}
