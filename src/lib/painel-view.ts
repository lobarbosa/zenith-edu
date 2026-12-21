import { ETAPA_ORDER } from "@/lib/agents/journey";

// Leitura do Painel do mentor. Pura, sem acesso a banco: quem consulta é
// mentor-painel.ts, e os gráficos só recebem o que sai daqui.

export type Barra = { rotulo: string; valor: number };

export type CustoDia = {
  dia: string;
  rotulo: string;
  agenteLpUsd: number;
  plataformaUsd: number;
  conversasLp: number;
};

const FUSO = "America/Sao_Paulo";

// O dia do negócio, no formato da coluna `date` do banco (AAAA-MM-DD).
export function diaEmSaoPaulo(instante: Date | string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: FUSO,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(instante));
}

// Os `quantos` dias que terminam em `hoje`, do mais antigo para o mais recente.
export function diasAte(hoje: string, quantos: number): string[] {
  const fim = new Date(`${hoje}T12:00:00Z`).getTime();
  return Array.from({ length: quantos }, (_, i) =>
    new Date(fim - (quantos - 1 - i) * 86_400_000).toISOString().slice(0, 10)
  );
}

export function rotuloDoDia(dia: string): string {
  return `${dia.slice(8, 10)}/${dia.slice(5, 7)}`;
}

// A linha de maior versão de cada chave: o que vale de um perfil ou de um mapa
// é a versão mais recente, não a soma das versões.
export function versaoMaisRecente<T>(
  linhas: T[],
  chave: (linha: T) => string,
  versao: (linha: T) => number
): T[] {
  const atual = new Map<string, T>();
  for (const linha of linhas) {
    const anterior = atual.get(chave(linha));
    if (!anterior || versao(linha) > versao(anterior)) atual.set(chave(linha), linha);
  }
  return [...atual.values()];
}

export type LeadDoFunil = {
  desfecho: string | null;
  decisao: string | null;
  funil_status: string | null;
};

// Cada etapa conta quem chegou nela ou passou dela: um lead em proposta também
// foi agendado e teve o diagnóstico realizado.
export function funilDeLeads(conversas: number, leads: LeadDoFunil[]): Barra[] {
  const com = (...status: string[]) =>
    leads.filter((l) => l.funil_status !== null && status.includes(l.funil_status)).length;
  return [
    { rotulo: "Conversas na landing page", valor: conversas },
    { rotulo: "Leads registrados", valor: leads.length },
    { rotulo: "Qualificados", valor: leads.filter((l) => l.desfecho === "qualificado").length },
    { rotulo: "Convidados pelo mentor", valor: leads.filter((l) => l.decisao === "convidado").length },
    { rotulo: "Agendados", valor: com("agendado", "realizado", "proposta", "fechado") },
    { rotulo: "Diagnósticos realizados", valor: com("realizado", "proposta", "fechado") },
    { rotulo: "Propostas", valor: com("proposta", "fechado") },
    { rotulo: "Fechados", valor: com("fechado") },
  ];
}

// Uma barra por etapa da jornada, na ordem do programa, mesmo as vazias.
export function mentoradosPorEtapa(etapas: (string | null)[]): Barra[] {
  return ETAPA_ORDER.map((etapa) => ({
    rotulo: etapa,
    valor: etapas.filter((e) => e === etapa).length,
  }));
}

export function contar(valores: (string | null)[], rotulos: Record<string, string>): Barra[] {
  return Object.entries(rotulos).map(([chave, rotulo]) => ({
    rotulo,
    valor: valores.filter((v) => v === chave).length,
  }));
}

type CustoLp = { dia: string; custo_usd: number | string | null; conversas: number | null };
type Chamada = { criado_em: string; custo_usd: number | string | null };

// Junta o gasto do agente da LP (já vem por dia) com o da plataforma (uma
// linha por chamada ao modelo), no dia de Brasília.
export function custoPorDia(dias: string[], lp: CustoLp[], chamadas: Chamada[]): CustoDia[] {
  const lpPorDia = new Map(lp.map((l) => [l.dia, l]));
  const plataforma = new Map<string, number>();
  for (const chamada of chamadas) {
    const dia = diaEmSaoPaulo(chamada.criado_em);
    plataforma.set(dia, (plataforma.get(dia) ?? 0) + (Number(chamada.custo_usd) || 0));
  }
  return dias.map((dia) => ({
    dia,
    rotulo: rotuloDoDia(dia),
    agenteLpUsd: Number(lpPorDia.get(dia)?.custo_usd) || 0,
    plataformaUsd: plataforma.get(dia) ?? 0,
    conversasLp: Number(lpPorDia.get(dia)?.conversas) || 0,
  }));
}

// Largura ou altura de uma barra, de 0 a 100. Valor acima de zero nunca some:
// fica com pelo menos `minimo`, para um lead em 400 visitas ainda aparecer.
export function proporcao(valor: number, maximo: number, minimo = 1): number {
  if (valor <= 0 || maximo <= 0) return 0;
  return Math.min(100, Math.max(minimo, Math.round((valor / maximo) * 1000) / 10));
}
