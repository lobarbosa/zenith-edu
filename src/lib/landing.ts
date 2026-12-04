// A landing page do programa é um HTML estático em public/lp, servido pelo
// mesmo projeto do portal. O que separa os dois é o domínio: o principal
// mostra a landing page, o subdomínio app. é o portal com login.
const LANDING_HOSTS = new Set([
  "tshapedexecutive.com.br",
  "www.tshapedexecutive.com.br",
]);

export const LANDING_DOCUMENT = "/lp/index.html";
export const APP_ORIGIN = "https://app.tshapedexecutive.com.br";

export type LandingRoute = "serve" | "static" | "to-app" | "none";

export function landingRoute(host: string | null, pathname: string): LandingRoute {
  if (pathname.startsWith("/lp/")) return "static";

  const hostname = (host ?? "").toLowerCase().split(":")[0];
  if (!LANDING_HOSTS.has(hostname)) return "none";

  return pathname === "/" ? "serve" : "to-app";
}
