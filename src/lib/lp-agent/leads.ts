import type { SupabaseClient } from "@supabase/supabase-js";

// Leads do agente da LP para o Console do mentor. lp_leads não tem policy:
// só se lê com o client admin, e só depois da guarda de mentor na página.
//
// O registro em lp_leads É o aviso. Não há e-mail nem WhatsApp: o mentor vê
// os leads aqui. "Para contato" são os qualificados e os limítrofes; os
// demais desfechos ficam fora da lista e expiram em 90 dias.

export type LeadDaLp = {
  id: string;
  criadoEm: string;
  desfecho: "qualificado" | "limitrofe";
  revisarManual: boolean;
  nome: string | null;
  email: string | null;
  cargo: string | null;
  anosEspecialidade: string | null;
  proximaCadeira: string | null;
  lideraPessoas: string | null;
  numeroPessoas: string | null;
  trava: string | null;
  faixaRemuneracao: string | null;
  faixaAlvo: string | null;
  motivoResumo: string | null;
};

const LIMITE = 30;

export async function getLeadsDaLp(admin: SupabaseClient): Promise<LeadDaLp[]> {
  const { data } = await admin
    .from("lp_leads")
    .select(
      "id, criado_em, desfecho, revisar_manual, nome, email, cargo, anos_especialidade, proxima_cadeira, lidera_pessoas, numero_pessoas, trava, faixa_remuneracao, faixa_alvo, motivo_resumo"
    )
    .in("desfecho", ["qualificado", "limitrofe"])
    .order("criado_em", { ascending: false })
    .limit(LIMITE);

  return (data ?? []).map((row) => ({
    id: row.id as string,
    criadoEm: row.criado_em as string,
    desfecho: row.desfecho as LeadDaLp["desfecho"],
    revisarManual: row.revisar_manual as boolean,
    nome: row.nome as string | null,
    email: row.email as string | null,
    cargo: row.cargo as string | null,
    anosEspecialidade: row.anos_especialidade as string | null,
    proximaCadeira: row.proxima_cadeira as string | null,
    lideraPessoas: row.lidera_pessoas as string | null,
    numeroPessoas: row.numero_pessoas as string | null,
    trava: row.trava as string | null,
    faixaRemuneracao: row.faixa_remuneracao as string | null,
    faixaAlvo: row.faixa_alvo as string | null,
    motivoResumo: row.motivo_resumo as string | null,
  }));
}

export const FAIXA_LABEL: Record<string, string> = {
  ate_5_mil: "até R$ 5 mil",
  "5_a_10_mil": "R$ 5 a 10 mil",
  "10_a_15_mil": "R$ 10 a 15 mil",
  "15_a_20_mil": "R$ 15 a 20 mil",
  "20_a_30_mil": "R$ 20 a 30 mil",
  acima_30_mil: "acima de R$ 30 mil",
  prefere_nao_informar: "preferiu não informar",
  ate_15_mil: "até R$ 15 mil",
  "30_a_40_mil": "R$ 30 a 40 mil",
  "40_a_60_mil": "R$ 40 a 60 mil",
  acima_60_mil: "acima de R$ 60 mil",
};
