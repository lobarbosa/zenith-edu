import { NextResponse, type NextRequest } from "next/server";
import { APP_ORIGIN, landingDocument, landingRoute } from "@/lib/landing";
import {
  ORIGEM_COOKIE,
  ORIGEM_COOKIE_MAX_AGE,
  encodeOrigem,
  origemFromParams,
  temOrigem,
} from "@/lib/origem";
import { updateSession } from "@/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const route = landingRoute(request.headers.get("host"), pathname);

  // A landing page é pública: não passa pela sessão nem cai no login.
  if (route === "static") return NextResponse.next();
  if (route === "serve") {
    return NextResponse.rewrite(new URL(landingDocument(pathname), request.url));
  }
  if (route === "to-app") {
    return NextResponse.redirect(new URL(pathname + search, APP_ORIGIN));
  }

  const response = await updateSession(request);

  // Quem chega ao portal com parâmetros de origem (vindos da landing page
  // ou de um link de follow-up) pode trocar de aba, de navegador ou sair
  // para o e-mail antes de existir cadastro. O cookie leva a origem até lá.
  if (request.method === "GET" && !pathname.startsWith("/api/")) {
    const origem = origemFromParams(request.nextUrl.searchParams);
    if (temOrigem(origem)) {
      const agora = new Date().toISOString();
      if (origem.first && !origem.first.at) origem.first.at = agora;
      if (origem.last && !origem.last.at) origem.last.at = agora;
      response.cookies.set(ORIGEM_COOKIE, encodeOrigem(origem), {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: ORIGEM_COOKIE_MAX_AGE,
      });
    }
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
