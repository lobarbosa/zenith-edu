import { NextResponse, type NextRequest } from "next/server";
import { APP_ORIGIN, LANDING_DOCUMENT, landingRoute } from "@/lib/landing";
import { updateSession } from "@/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const route = landingRoute(request.headers.get("host"), pathname);

  // A landing page é pública: não passa pela sessão nem cai no login.
  if (route === "static") return NextResponse.next();
  if (route === "serve") {
    return NextResponse.rewrite(new URL(LANDING_DOCUMENT, request.url));
  }
  if (route === "to-app") {
    return NextResponse.redirect(new URL(pathname + search, APP_ORIGIN));
  }

  return updateSession(request);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
