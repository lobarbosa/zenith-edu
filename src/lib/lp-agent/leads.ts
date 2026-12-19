import type { SupabaseClient } from "@supabase/supabase-js";
import type { FunilStatus } from "./funil";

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
  motivoResumo: string | null;
  tratadoEm: string | null;
  decisao: "convidado" | "nao_seguir" | null;
  decisaoMotivo: string | null;
  funilStatus: FunilStatus | null;
};

const LIMITE = 30;

export async function getLeadsDaLp(admin: SupabaseClient): Promise<LeadDaLp[]> {
  const { data } = await admin
    .from("lp_leads")
    .select(
      "id, criado_em, desfecho, revisar_manual, nome, email, cargo, anos_especialidade, proxima_cadeira, lidera_pessoas, numero_pessoas, trava, motivo_resumo, tratado_em, decisao, decisao_motivo, funil_status"
    )
    .in("desfecho", ["qualificado", "limitrofe"])
    // Quem ainda não foi tratado vem primeiro; dentro de cada grupo, o mais recente.
    .order("tratado_em", { ascending: true, nullsFirst: true })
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
    motivoResumo: row.motivo_resumo as string | null,
    tratadoEm: row.tratado_em as string | null,
    decisao: (row.decisao as LeadDaLp["decisao"]) ?? null,
    decisaoMotivo: row.decisao_motivo as string | null,
    funilStatus: (row.funil_status as FunilStatus | null) ?? null,
  }));
}
