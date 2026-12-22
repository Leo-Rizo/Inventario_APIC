import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import type { Database } from "@/lib/supabase/database.types";
import { supabaseConfig } from "@/lib/supabase/config";

export async function proxy(request: NextRequest) {
  const path = request.nextUrl.pathname;
  if (path === "/demo") {
    return NextResponse.next({ request });
  }
  let response = NextResponse.next({ request });
  const { url, key } = supabaseConfig();
  const supabase = createServerClient<Database>(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(items) {
        items.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        items.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
      },
    },
  });
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user && path !== "/login") {
    const destination = request.nextUrl.clone();
    destination.pathname = "/login";
    destination.search = "";
    return NextResponse.redirect(destination);
  }
  if (user && user.app_metadata.apic_managed_account !== true && path !== "/login") {
    return NextResponse.redirect(new URL("/login?denied=1", request.url));
  }
  if (user?.app_metadata.password_reset_required !== false &&
      path !== "/auth/set-password" && path !== "/login") {
    return NextResponse.redirect(new URL("/auth/set-password", request.url));
  }
  return response;
}

export const config = {
  // Archivos públicos de la PWA (manifest, service worker e íconos) no contienen datos.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|branding/|icons/|manifest.webmanifest|sw.js).*)"],
};
