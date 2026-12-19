import type { SupabaseClient } from "@supabase/supabase-js";
import { fetchIsInProgram } from "@/lib/mentee-access";
import { ensureJourneyState, ETAPA_MES, type JourneyState } from "./journey";
import type { ArtifactTipo } from "./artifact-schemas";
import { etapaConcluida, proximaEtapa } from "./etapa-conclusao";

export type ResultadoAvanco =
  | { ok: true; journey: { etapa_atual: string; mes: number; etapas_liberadas: string[] } }
  | { ok: false; status: number; mensagem: string };

// A versão mais recente de cada mapa, na mesma regra da Jornada: a primeira
// linha de cada tipo, ordenada por versão decrescente.
export async function statusMaisRecentePorTipo(
  admin: SupabaseClient,
  menteeId: string
): Promise<Map<ArtifactTipo, string>> {
  const { data } = await admin
    .from("artifacts")
    .select("tipo, status, versao")
    .eq("mentee_id", menteeId)
    .order("versao", { ascending: false });

  const porTipo = new Map<ArtifactTipo, string>();
  for (const linha of (data ?? []) as { tipo: ArtifactTipo; status: string }[]) {
    if (!porTipo.has(linha.tipo)) porTipo.set(linha.tipo, linha.status);
  }
  return porTipo;
}

// Único lugar que escreve etapa_atual. Chamado pela validação de mapa (avanço
// automático) e pelo botão manual do mentor. As duas entradas passam pela
// mesma regra: a etapa só fecha quando todos os seus mapas estão validados.
export async function avancarEtapa(
  admin: SupabaseClient,
  menteeId: string,
  mentorMenteeId: string
): Promise<ResultadoAvanco> {
  if (!(await fetchIsInProgram(admin, menteeId))) {
    return falha(400, "Aceite esta pessoa no programa antes de avançar a jornada.");
  }

  const journey: JourneyState = await ensureJourneyState(admin, menteeId);

  const proxima = proximaEtapa(journey.etapa_atual);
  if (!proxima) {
    return falha(400, "Mentorado já está na última etapa (MOVE).");
  }

  const statusAtuais = await statusMaisRecentePorTipo(admin, menteeId);
  if (!etapaConcluida(journey.etapa_atual, statusAtuais)) {
    return falha(409, `Valide todos os mapas de ${journey.etapa_atual} para concluir a etapa.`);
  }

  const { data: updated, error } = await admin
    .from("journey_state")
    .update({
      etapa_atual: proxima,
      mes: ETAPA_MES[proxima],
      // Set porque dois avanços concorrentes escreviam a mesma etapa duas
      // vezes, e a Jornada mostra o tamanho deste array como "N de 6".
      etapas_liberadas: [...new Set([...journey.etapas_liberadas, proxima])],
      atualizado_em: new Date().toISOString(),
      atualizado_por: mentorMenteeId,
    })
    .eq("id", journey.id)
    // Compare-and-swap: a escrita só vale se a etapa ainda for a lida. Duas
    // validações quase simultâneas da mesma etapa não avançam duas vezes.
    .eq("etapa_atual", journey.etapa_atual)
    .select("etapa_atual, mes, etapas_liberadas")
    .maybeSingle();

  if (error) return falha(500, "Falha ao avançar etapa.");
  if (!updated) return falha(409, "A etapa já havia sido avançada. Recarregue a tela.");

  return { ok: true, journey: updated };
}

function falha(status: number, mensagem: string): ResultadoAvanco {
  return { ok: false, status, mensagem };
}
