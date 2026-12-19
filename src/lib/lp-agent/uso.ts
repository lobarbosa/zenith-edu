import { createHmac } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { LIMITES } from "./validacao";

// Limite de uso e teto de gasto do agente público, guardados no banco
// (migration 0014) para valer entre instâncias. O cliente admin vem de quem
// chama: este módulo não cria o seu.

const HORA_MS = 60 * 60 * 1000;
const DIA_MS = 24 * HORA_MS;

// IP é dado pessoal. O banco guarda só um HMAC dele, com a chave de serviço
// como segredo: serve para contar e investigar abuso, não para identificar.
export function hashDoIp(ip: string, segredo = process.env.SUPABASE_SERVICE_ROLE_KEY ?? ""): string {
  return createHmac("sha256", segredo).update(ip).digest("hex").slice(0, 32);
}

// Janela fixa: a chave é o início da hora ou do dia (UTC).
export function inicioDaJanela(agora: number, tamanhoMs: number): string {
  return new Date(Math.floor(agora / tamanhoMs) * tamanhoMs).toISOString();
}

export const TETO_PADRAO_USD_DIA = 10;

// LP_TETO_USD_DIA muda o teto sem novo código. Valor ausente ou inválido volta
// ao padrão: um teto zerado por engano desligaria o agente em silêncio.
export function tetoDiarioUsd(valor = process.env.LP_TETO_USD_DIA): number {
  const n = Number(valor);
  return Number.isFinite(n) && n > 0 ? n : TETO_PADRAO_USD_DIA;
}

export function tetoEstourado(custoDeHoje: number, teto = tetoDiarioUsd()): boolean {
  return custoDeHoje >= teto;
}

export type ResultadoDoLimite = "ok" | "excedido" | "erro";

// Conta a requisição na hora e no dia. Se o banco falha, o resultado é "erro" e
// a rota recusa: sem contagem não há como garantir o teto.
export async function registrarUsoDoIp(
  admin: SupabaseClient,
  ipHash: string,
  agora = Date.now()
): Promise<ResultadoDoLimite> {
  const janelas = [
    { chave: `ip-hora:${ipHash}`, janela: inicioDaJanela(agora, HORA_MS), limite: LIMITES.REQUISICOES_POR_IP_POR_HORA },
    { chave: `ip-dia:${ipHash}`, janela: inicioDaJanela(agora, DIA_MS), limite: LIMITES.REQUISICOES_POR_IP_POR_DIA },
  ];
  let excedido = false;
  for (const j of janelas) {
    const { data, error } = await admin.rpc("lp_registrar_uso", {
      p_chave: j.chave,
      p_janela: j.janela,
      p_limite: j.limite,
    });
    if (error) return "erro";
    if (data === false) excedido = true;
  }
  return excedido ? "excedido" : "ok";
}

export async function custoDeHoje(admin: SupabaseClient): Promise<number | null> {
  const { data, error } = await admin.rpc("lp_custo_de_hoje");
  if (error) return null;
  const n = Number(data);
  return Number.isFinite(n) ? n : null;
}

export async function somarCusto(admin: SupabaseClient, usd: number, conversaNova: boolean): Promise<void> {
  if (!(usd > 0) && !conversaNova) return;
  const { error } = await admin.rpc("lp_somar_custo", { p_custo: Math.max(0, usd), p_conversa_nova: conversaNova });
  // O gasto já aconteceu: falhar em somar não derruba a resposta, só entra no log.
  if (error) console.error(JSON.stringify({ evento: "lp_agent_erro_custo", erro: error.message }));
}
