import type { SupabaseClient } from "@supabase/supabase-js";
import { fetchAllRows } from "@/lib/supabase/fetch-all";
import { tetoDiarioUsd } from "@/lib/lp-agent/uso";
import {
  custoPorDia,
  diaEmSaoPaulo,
  diasAte,
  funilDeLeads,
  mentoradosPorEtapa,
  porCanal,
  prazoDeResposta,
  ritmoDeConversas,
  type Barra,
  type Canal,
  type CustoDia,
  type LeadDoFunil,
  type Ritmo,
} from "@/lib/painel-view";

// Painel do mentor: as contagens que resumem captação, turma e custo. Só
// agregados, nenhum nome. Lê com o client admin, sempre depois da guarda de
// mentor na página, como o Console.

export const JANELA_FUNIL_DIAS = 30;
export const JANELA_CUSTO_DIAS = 14;
// lp_conversas guarda a conversa, e com ela a origem da visita, por 7 dias.
export const JANELA_CANAL_DIAS = 7;

export type Painel = {
  // Quando a leitura foi feita: a tela é renderizada no servidor e não se
  // atualiza sozinha, então a hora fica escrita.
  geradoEm: string;
  leads: {
    qualificados: number;
    limitrofes: number;
    // Fim do prazo de resposta do lead qualificado que espera há mais tempo.
    prazoMaisAntigo: string | null;
    convidadosSemAgenda: number;
  };
  pendencias: { perfis: number; mapas: number; sinais: number };
  pessoas: { mentorados: number; prospects: number };
  conversas: Ritmo;
  // Dia da primeira conversa, quando ela é mais recente que a janela do funil:
  // "últimos 30 dias" seria falso para uma captação que começou há três.
  funilDesde: string | null;
  funil: Barra[];
  // Conversas dos últimos 7 dias e leads da janela do funil, por canal de origem.
  canais: Canal[];
  etapas: Barra[];
  custo: { dias: CustoDia[]; hoje: CustoDia; tetoLpUsd: number };
  // Blocos cuja leitura falhou. Um zero que vem de erro não é "nada pendente":
  // a tela precisa dizer que não conseguiu ler.
  falhas: BlocoDoPainel[];
};

export type BlocoDoPainel = "leads" | "fila de validação" | "sinais" | "captação" | "turma" | "custo";

type LeadNaFila = { criado_em: string; desfecho: string };
type Chamada = { criado_em: string; custo_usd: number | string | null };

export async function getPainel(admin: SupabaseClient, agora = new Date()): Promise<Painel> {
  const hoje = diaEmSaoPaulo(agora);
  const diasDoCusto = diasAte(hoje, JANELA_CUSTO_DIAS);
  const diasDoFunil = diasAte(hoje, JANELA_FUNIL_DIAS);
  // Brasília não tem horário de verão desde 2019: o dia começa às 03:00 UTC.
  const inicioDoCusto = `${diasDoCusto[0]}T00:00:00-03:00`;
  const inicioDoFunil = `${diasDoFunil[0]}T00:00:00-03:00`;
  const inicioDosCanais = `${diasAte(hoje, JANELA_CANAL_DIAS)[0]}T00:00:00-03:00`;

  const falhas = new Set<BlocoDoPainel>();
  async function ler<T extends { error: unknown }>(bloco: BlocoDoPainel, consulta: PromiseLike<T>): Promise<T> {
    const resposta = await consulta;
    if (resposta.error) {
      falhas.add(bloco);
      console.error(JSON.stringify({ evento: "painel_leitura_falhou", bloco, erro: String((resposta.error as { message?: unknown }).message ?? resposta.error) }));
    }
    return resposta;
  }

  const [
    { data: mentees },
    { data: jornadas },
    { data: leads },
    { data: custoLp },
    { data: conversasRecentes },
    { data: leadsNaFila },
    convidadosSemAgenda,
    perfisEmRevisao,
    mapasEmRevisao,
    sinaisNaoLidos,
    chamadas,
  ] = await Promise.all([
    ler("turma", admin.from("mentees").select("id, papel")),
    ler("turma", admin.from("journey_state").select("mentee_id, etapa_atual")),
    ler(
      "captação",
      admin.from("lp_leads").select("desfecho, decisao, funil_status, origem").gte("criado_em", inicioDoFunil)
    ),
    ler("captação", admin.from("lp_custo_dia").select("dia, custo_usd, conversas").gte("dia", diasDoFunil[0])),
    // Só a origem: a conversa em si não sai do banco para esta tela.
    ler("captação", admin.from("lp_conversas").select("origem").gte("criado_em", inicioDosCanais)),
    // As pendências usam a mesma definição das telas para onde levam: a fila
    // de leads do Console (sem `tratado_em`) e a fila de validação de /mentor.
    ler(
      "leads",
      admin
        .from("lp_leads")
        .select("criado_em, desfecho")
        .in("desfecho", ["qualificado", "limitrofe"])
        .is("tratado_em", null)
        .order("criado_em", { ascending: true })
    ),
    // Convidado que ainda não tem conversa marcada: a venda parada depois da
    // decisão, que a fila de leads já não mostra.
    ler(
      "leads",
      admin
        .from("lp_leads")
        .select("id", { count: "exact", head: true })
        .eq("decisao", "convidado")
        .is("funil_status", null)
    ),
    ler(
      "fila de validação",
      admin
        .from("executive_profiles")
        .select("id", { count: "exact", head: true })
        .eq("status", "rascunho_agente")
    ),
    ler(
      "fila de validação",
      admin.from("artifacts").select("id", { count: "exact", head: true }).eq("status", "rascunho_agente")
    ),
    ler("sinais", admin.from("mentor_flags").select("id", { count: "exact", head: true }).eq("lido", false)),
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
  const fila = (leadsNaFila ?? []) as LeadNaFila[];
  const qualificados = fila.filter((l) => l.desfecho === "qualificado");
  const custoLpPorDia = (custoLp ?? []) as { dia: string; custo_usd: number | string | null; conversas: number | null }[];
  const conversas = custoLpPorDia.reduce((soma, d) => soma + (Number(d.conversas) || 0), 0);
  const dias = custoPorDia(diasDoCusto, custoLpPorDia, chamadas);
  const ritmo = ritmoDeConversas(diasDoFunil, custoLpPorDia);

  return {
    geradoEm: agora.toISOString(),
    leads: {
      qualificados: qualificados.length,
      limitrofes: fila.length - qualificados.length,
      prazoMaisAntigo: qualificados[0] ? prazoDeResposta(qualificados[0].criado_em).toISOString() : null,
      convidadosSemAgenda: convidadosSemAgenda.count ?? 0,
    },
    pendencias: {
      perfis: perfisEmRevisao.count ?? 0,
      mapas: mapasEmRevisao.count ?? 0,
      sinais: sinaisNaoLidos.count ?? 0,
    },
    pessoas: {
      mentorados: mentorados.size,
      prospects: pessoas.filter((m) => m.papel === "prospect").length,
    },
    conversas: ritmo,
    funilDesde: ritmo.primeiroDia && ritmo.primeiroDia > diasDoFunil[0] ? ritmo.primeiroDia : null,
    funil: funilDeLeads(conversas, (leads ?? []) as LeadDoFunil[]),
    canais: porCanal(
      (conversasRecentes ?? []) as { origem: unknown }[],
      (leads ?? []) as { origem: unknown; desfecho: string | null }[]
    ),
    etapas: mentoradosPorEtapa(
      (jornadas ?? [])
        .filter((j) => mentorados.has(j.mentee_id as string))
        .map((j) => j.etapa_atual as string | null)
    ),
    custo: { dias, hoje: dias[dias.length - 1], tetoLpUsd: tetoDiarioUsd() },
    falhas: [...falhas],
  };
}
