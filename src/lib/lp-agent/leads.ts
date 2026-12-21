import type { SupabaseClient } from "@supabase/supabase-js";
import type { FunilStatus } from "./funil";

// Leads do agente da LP para o Console do mentor. lp_leads não tem policy:
// só se lê com o client admin, e só depois da guarda de mentor na página.
//
// O registro em lp_leads é o aviso oficial; o e-mail é um extra, e
// `notificadoEm` diz se ele saiu. "Para contato" são os qualificados e os
// limítrofes; os demais desfechos ficam fora da lista e expiram em 90 dias.

export type FalaDaConversa = { role: "user" | "assistant"; content: string };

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
  notificadoEm: string | null;
  // Vazia quando a conversa tocou em tema sensível: nesse caso nada é guardado.
  transcricao: FalaDaConversa[];
};

const LIMITE_DA_LEITURA = 500;
const ENCERRADOS_NA_TELA = 30;

type Ordenavel = Pick<LeadDaLp, "criadoEm" | "tratadoEm" | "decisao" | "funilStatus">;

// Três grupos, nesta ordem: sem decisão, do mais antigo para o mais recente (é
// o mais antigo que vence o prazo primeiro); convidados com a venda em aberto;
// e os encerrados, só os mais recentes. Antes a lista cortava em 30 com o mais
// recente no topo, e o lead que o Painel contava como vencendo podia não
// aparecer aqui.
export function ordenarLeads<T extends Ordenavel>(leads: T[]): T[] {
  const maisAntigoPrimeiro = (a: T, b: T) => a.criadoEm.localeCompare(b.criadoEm);
  const maisRecentePrimeiro = (a: T, b: T) => b.criadoEm.localeCompare(a.criadoEm);
  const semDecisao = leads.filter((l) => !l.tratadoEm);
  const emAberto = leads.filter((l) => l.tratadoEm && l.decisao === "convidado" && l.funilStatus !== "fechado");
  const encerrados = leads.filter(
    (l) => l.tratadoEm && !(l.decisao === "convidado" && l.funilStatus !== "fechado")
  );
  return [
    ...semDecisao.sort(maisAntigoPrimeiro),
    ...emAberto.sort(maisRecentePrimeiro),
    ...encerrados.sort(maisRecentePrimeiro).slice(0, ENCERRADOS_NA_TELA),
  ];
}

function lerTranscricao(valor: unknown): FalaDaConversa[] {
  if (!Array.isArray(valor)) return [];
  return valor.filter(
    (fala): fala is FalaDaConversa =>
      fala !== null &&
      typeof fala === "object" &&
      (fala.role === "user" || fala.role === "assistant") &&
      typeof fala.content === "string"
  );
}

export async function getLeadsDaLp(admin: SupabaseClient): Promise<LeadDaLp[]> {
  const { data, error } = await admin
    .from("lp_leads")
    .select(
      "id, criado_em, desfecho, revisar_manual, nome, email, cargo, anos_especialidade, proxima_cadeira, lidera_pessoas, numero_pessoas, trava, motivo_resumo, tratado_em, decisao, decisao_motivo, funil_status, notificado_em, transcricao"
    )
    .in("desfecho", ["qualificado", "limitrofe"])
    .order("criado_em", { ascending: false })
    .limit(LIMITE_DA_LEITURA);

  if (error) throw new Error(`Falha ao ler os leads da landing page: ${error.message}`);

  const leads = (data ?? []).map((row) => ({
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
    notificadoEm: row.notificado_em as string | null,
    transcricao: lerTranscricao(row.transcricao),
  }));
  return ordenarLeads(leads);
}
