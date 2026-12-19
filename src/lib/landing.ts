// A landing page do programa é um HTML estático em public/lp, servido pelo
// mesmo projeto do portal. O que separa os dois é o domínio: o principal
// mostra a landing page, o subdomínio app. é o portal com login.
const LANDING_HOSTS = new Set([
  "tshapedexecutive.com.br",
  "www.tshapedexecutive.com.br",
]);

const LP_PUBLIC_API = new Set(["/api/lp-agent", "/api/lp-agent/status"]);

export const LANDING_DOCUMENT = "/lp/index.html";
// Página própria da conversa do agente de qualificação (conselho de 19/12, 5 a 0):
// a conversa sai de dentro da LP e ganha endereço, com as UTMs na URL.
export const CONVERSA_PATH = "/conversa";
export const CONVERSA_DOCUMENT = "/lp/conversa.html";
export const APP_ORIGIN = "https://app.tshapedexecutive.com.br";

export type LandingRoute = "serve" | "static" | "to-app" | "none";

export function landingRoute(host: string | null, pathname: string): LandingRoute {
  if (pathname.startsWith("/lp/")) return "static";

  const hostname = (host ?? "").toLowerCase().split(":")[0];

  // O agente de qualificação é chamado pela própria landing page. Se caísse no
  // redirecionamento para app., o POST viraria chamada entre origens e o
  // navegador a bloquearia. Só estes caminhos exatos, só no domínio da LP.
  if (LANDING_HOSTS.has(hostname) && LP_PUBLIC_API.has(pathname)) return "static";

  if (!LANDING_HOSTS.has(hostname)) return "none";

  return pathname === "/" || pathname === CONVERSA_PATH ? "serve" : "to-app";
}

// Qual arquivo de /lp responde a um caminho servido no domínio da LP.
export function landingDocument(pathname: string): string {
  return pathname === CONVERSA_PATH ? CONVERSA_DOCUMENT : LANDING_DOCUMENT;
}
