import type { SupabaseClient } from "@supabase/supabase-js";
import { isUniqueViolation } from "@/lib/mentees";

// A conversa do agente da LP no servidor (lp_conversas, migration 0014). O
// navegador manda só a mensagem nova; o histórico vem daqui, e é por isso que
// não dá para forjar um desfecho e que recarregar a página não apaga nada.

// `em` é o horário ISO da mensagem no servidor. Mensagens antigas não o têm.
export type MensagemDaConversa = { role: "user" | "assistant"; content: string; em?: string };

export type Conversa = {
  sessionId: string;
  mensagens: MensagemDaConversa[];
  turnos: number;
  etapa: number | null;
  encerrada: boolean;
  desfecho: string | null;
  temEmail: boolean;
  custoUsd: number;
};

const COLUNAS = "session_id, mensagens, turnos, etapa, encerrada, desfecho, tem_email, custo_usd";

function lerLinha(row: Record<string, unknown>): Conversa {
  const bruto = Array.isArray(row.mensagens) ? row.mensagens : [];
  const mensagens = bruto.filter(
    (m): m is MensagemDaConversa =>
      !!m &&
      typeof m === "object" &&
      ((m as { role?: unknown }).role === "user" || (m as { role?: unknown }).role === "assistant") &&
      typeof (m as { content?: unknown }).content === "string"
  );
  return {
    sessionId: row.session_id as string,
    mensagens,
    turnos: Number(row.turnos) || 0,
    etapa: typeof row.etapa === "number" ? row.etapa : null,
    encerrada: row.encerrada === true,
    desfecho: (row.desfecho as string | null) ?? null,
    temEmail: row.tem_email === true,
    custoUsd: Number(row.custo_usd) || 0,
  };
}

export async function lerConversa(admin: SupabaseClient, sessionId: string): Promise<Conversa | null> {
  const { data } = await admin.from("lp_conversas").select(COLUNAS).eq("session_id", sessionId).maybeSingle();
  return data ? lerLinha(data) : null;
}

export type TurnoGravado = {
  sessionId: string;
  // null quando a conversa ainda não existe: é o primeiro turno.
  turnosAnteriores: number | null;
  mensagens: MensagemDaConversa[];
  etapa: number | null;
  encerrada: boolean;
  desfecho: string | null;
  temEmail: boolean;
  custoUsd: number;
  // Só no primeiro turno.
  inicio?: {
    ipHash: string;
    origem: unknown;
    consentimentoVersao: string;
  };
};

export type ResultadoDaGravacao = "ok" | "ocupada" | "erro";

// Grava o turno com trava otimista: o update só vale se `turnos` ainda é o que
// esta requisição leu. Duas mensagens da mesma sessão ao mesmo tempo não
// intercalam o histórico: a segunda recebe "ocupada" e o visitante reenvia.
export async function gravarTurno(admin: SupabaseClient, t: TurnoGravado): Promise<ResultadoDaGravacao> {
  const agora = new Date().toISOString();
  const turnos = t.mensagens.filter((m) => m.role === "user").length;

  if (t.turnosAnteriores === null) {
    const { error } = await admin.from("lp_conversas").insert({
      session_id: t.sessionId,
      mensagens: t.mensagens,
      turnos,
      etapa: t.etapa,
      encerrada: t.encerrada,
      desfecho: t.desfecho,
      tem_email: t.temEmail,
      custo_usd: t.custoUsd,
      ip_hash: t.inicio?.ipHash ?? null,
      origem: t.inicio?.origem ?? null,
      consentimento_em: agora,
      consentimento_versao: t.inicio?.consentimentoVersao ?? "desconhecida",
    });
    if (!error) return "ok";
    return isUniqueViolation(error) ? "ocupada" : "erro";
  }

  const { data, error } = await admin
    .from("lp_conversas")
    .update({
      atualizado_em: agora,
      mensagens: t.mensagens,
      turnos,
      etapa: t.etapa,
      encerrada: t.encerrada,
      desfecho: t.desfecho,
      tem_email: t.temEmail,
      custo_usd: t.custoUsd,
    })
    .eq("session_id", t.sessionId)
    .eq("turnos", t.turnosAnteriores)
    .select("session_id");
  if (error) return "erro";
  return data && data.length > 0 ? "ok" : "ocupada";
}
