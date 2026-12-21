import type { SupabaseClient } from "@supabase/supabase-js";
import { fetchAllRows } from "@/lib/supabase/fetch-all";
import { tetoDiarioUsd } from "@/lib/lp-agent/uso";
import {
  contar,
  custoPorDia,
  diaEmSaoPaulo,
  diasAte,
  funilDeLeads,
  mentoradosPorEtapa,
  versaoMaisRecente,
  type Barra,
  type CustoDia,
  type LeadDoFunil,
} from "@/lib/painel-view";

// Painel do mentor: as contagens que resumem captação, turma e custo. Só
// agregados, nenhum nome. Lê com o client admin, sempre depois da guarda de
// mentor na página, como o Console.

export const JANELA_FUNIL_DIAS = 30;
export const JANELA_CUSTO_DIAS = 14;

export type Painel = {
  pendencias: { leads: number; perfis: number; mapas: number; sinais: number };
  pessoas: { mentorados: number; prospects: number };
  funil: Barra[];
  etapas: Barra[];
  diagnosticos: Barra[];
  perfis: Barra[];
  custo: { dias: CustoDia[]; hoje: CustoDia; tetoLpUsd: number };
};

type Perfil = { mentee_id: string; status: string; version: number };
type Chamada = { criado_em: string; custo_usd: number | string | null };

export async function getPainel(admin: SupabaseClient, agora = new Date()): Promise<Painel> {
  const hoje = diaEmSaoPaulo(agora);
  const diasDoCusto = diasAte(hoje, JANELA_CUSTO_DIAS);
  const diasDoFunil = diasAte(hoje, JANELA_FUNIL_DIAS);
  // Brasília não tem horário de verão desde 2019: o dia começa às 03:00 UTC.
  const inicioDoCusto = `${diasDoCusto[0]}T00:00:00-03:00`;
  const inicioDoFunil = `${diasDoFunil[0]}T00:00:00-03:00`;

  const [
    { data: mentees },
    { data: sessoes },
    { data: perfis },
    { data: jornadas },
    { data: leads },
    { data: custoLp },
    leadsSemDecisao,
    perfisEmRevisao,
    mapasEmRevisao,
    sinaisNaoLidos,
    chamadas,
  ] = await Promise.all([
    admin.from("mentees").select("id, papel"),
    admin.from("diagnostic_sessions").select("status"),
    admin.from("executive_profiles").select("mentee_id, status, version"),
    admin.from("journey_state").select("mentee_id, etapa_atual"),
    admin.from("lp_leads").select("desfecho, decisao, funil_status").gte("criado_em", inicioDoFunil),
    admin.from("lp_custo_dia").select("dia, custo_usd, conversas").gte("dia", diasDoFunil[0]),
    // As quatro pendências usam a mesma definição das telas para onde levam:
    // o contador de leads do Console e a fila de validação de /mentor.
    admin
      .from("lp_leads")
      .select("id", { count: "exact", head: true })
      .in("desfecho", ["qualificado", "limitrofe"])
      .is("tratado_em", null),
    admin
      .from("executive_profiles")
      .select("id", { count: "exact", head: true })
      .eq("status", "rascunho_agente"),
    admin.from("artifacts").select("id", { count: "exact", head: true }).eq("status", "rascunho_agente"),
    admin.from("mentor_flags").select("id", { count: "exact", head: true }).eq("lido", false),
    fetchAllRows<Chamada>((from, to) =>
      admin
        .from("agent_runs")
        .select("criado_em, custo_usd")
        .gte("criado_em", inicioDoCusto)
        .order("id", { ascending: true })
        .range(from, to)
    ),
  ]);

  const pessoas = mentees ?? [];
  const mentorados = new Set(pessoas.filter((m) => m.papel === "mentorado").map((m) => m.id as string));
  const perfisAtuais = versaoMaisRecente(
    (perfis ?? []) as Perfil[],
    (p) => p.mentee_id,
    (p) => p.version
  );
  const custoLpPorDia = (custoLp ?? []) as { dia: string; custo_usd: number | string | null; conversas: number | null }[];
  const conversas = custoLpPorDia.reduce((soma, d) => soma + (Number(d.conversas) || 0), 0);
  const dias = custoPorDia(diasDoCusto, custoLpPorDia, chamadas);

  return {
    pendencias: {
      leads: leadsSemDecisao.count ?? 0,
      perfis: perfisEmRevisao.count ?? 0,
      mapas: mapasEmRevisao.count ?? 0,
      sinais: sinaisNaoLidos.count ?? 0,
    },
    pessoas: {
      mentorados: mentorados.size,
      prospects: pessoas.filter((m) => m.papel === "prospect").length,
    },
    funil: funilDeLeads(conversas, (leads ?? []) as LeadDoFunil[]),
    etapas: mentoradosPorEtapa(
      (jornadas ?? [])
        .filter((j) => mentorados.has(j.mentee_id as string))
        .map((j) => j.etapa_atual as string | null)
    ),
    diagnosticos: contar(
      (sessoes ?? []).map((s) => s.status as string),
      { concluida: "Concluídos", em_andamento: "Em andamento" }
    ),
    perfis: contar(
      perfisAtuais.map((p) => p.status),
      { validado: "Validados", rascunho_agente: "Em revisão", rejeitado: "Rejeitados" }
    ),
    custo: { dias, hoje: dias[dias.length - 1], tetoLpUsd: tetoDiarioUsd() },
  };
}
