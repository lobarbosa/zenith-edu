import type { SupabaseClient } from "@supabase/supabase-js";

export type UltimaConversa = {
  agentKey: string;
  titulo: string | null;
  etapa: string | null;
  ultimaAtividade: string;
  trecho: string;
};

const TRECHO_MAX = 140;

// A conversa do copiloto mais recente do mentorado, com um trecho da última
// mensagem. Lê só o que a RLS já libera à própria pessoa.
export async function getUltimaConversa(
  supabase: SupabaseClient,
  menteeId: string
): Promise<UltimaConversa | null> {
  const { data: conversa } = await supabase
    .from("conversations")
    .select("id, agent_key, titulo, etapa, ultima_atividade")
    .eq("mentee_id", menteeId)
    .order("ultima_atividade", { ascending: false, nullsFirst: false })
    .limit(1)
    .maybeSingle();

  if (!conversa) return null;

  const { data: ultima } = await supabase
    .from("messages")
    .select("content")
    .eq("conversation_id", conversa.id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  const texto = (ultima?.content ?? "").replace(/\s+/g, " ").trim();

  return {
    agentKey: conversa.agent_key as string,
    titulo: (conversa.titulo as string | null) ?? null,
    etapa: (conversa.etapa as string | null) ?? null,
    ultimaAtividade: conversa.ultima_atividade as string,
    trecho: texto.length > TRECHO_MAX ? `${texto.slice(0, TRECHO_MAX).trimEnd()}…` : texto,
  };
}
