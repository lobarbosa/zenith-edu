import { LIMITES } from "./validacao";

// Limite de requisições por IP. É MEMÓRIA DO PROCESSO: na Vercel, instâncias
// diferentes não compartilham o contador. É proteção de melhor esforço para
// o dia 1, não um teto garantido. O teto real de custo é o de turnos por
// conversa (validacao.ts). A versão com armazenamento compartilhado entra na
// v2.

const janelaMs = 60 * 60 * 1000;
const contadores = new Map<string, { inicio: number; total: number }>();

export function dentroDoLimiteDeIp(ip: string, agora = Date.now()): boolean {
  const atual = contadores.get(ip);
  if (!atual || agora - atual.inicio >= janelaMs) {
    contadores.set(ip, { inicio: agora, total: 1 });
    limparExpirados(agora);
    return true;
  }
  atual.total += 1;
  return atual.total <= LIMITES.REQUISICOES_POR_IP_POR_HORA;
}

function limparExpirados(agora: number) {
  if (contadores.size < 5000) return;
  for (const [ip, c] of contadores) {
    if (agora - c.inicio >= janelaMs) contadores.delete(ip);
  }
}

// IP do visitante. Na Vercel o primeiro valor de x-forwarded-for é o cliente.
export function ipDoRequest(request: Request): string {
  const encaminhado = request.headers.get("x-forwarded-for");
  if (encaminhado) return encaminhado.split(",")[0].trim();
  return request.headers.get("x-real-ip") ?? "desconhecido";
}
