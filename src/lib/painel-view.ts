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
  // Quem tem etapa de funil marcada foi convidado, e o limítrofe que o mentor
  // convidou passou pela qualificação dele: sem isso a tela mostrava
  // "Convidados 1 de 0".
  const convidado = (l: LeadDoFunil) => l.decisao === "convidado" || l.funil_status !== null;
  return [
    { rotulo: "Conversas na landing page", valor: conversas },
    { rotulo: "Leads registrados", valor: leads.length },
    { rotulo: "Qualificados", valor: leads.filter((l) => l.desfecho === "qualificado" || convidado(l)).length },
    { rotulo: "Convidados pelo mentor", valor: leads.filter(convidado).length },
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

// O funil só é desenhado até a última etapa com alguém. O resto vira uma frase:
// seis linhas de zero não informam nada e escondem onde a fila parou.
export function funilVisivel(funil: Barra[]): { etapas: Barra[]; parouEm: string | null } {
  let ultima = -1;
  funil.forEach((etapa, i) => {
    if (etapa.valor > 0) ultima = i;
  });
  if (ultima === -1) return { etapas: [], parouEm: null };
  return {
    etapas: funil.slice(0, ultima + 1),
    parouEm: ultima < funil.length - 1 ? funil[ultima].rotulo : null,
  };
}

export type Canal = { canal: string; rotulo: string; conversas: number; leads: number; qualificados: number };

const CANAL_DIRETO = "direto";
const ROTULO_DO_CANAL: Record<string, string> = {
  meta: "Meta",
  linkedin: "LinkedIn",
  instagram: "Instagram",
  whatsapp: "WhatsApp",
  email: "E-mail",
  google: "Google",
  [CANAL_DIRETO]: "Acesso direto",
};
// Os canais de mídia paga aparecem sempre, mesmo zerados: um canal ligado que
// não traz conversa é a informação.
const CANAIS_FIXOS = ["meta", "linkedin"];

// O canal é o `utm_source` do primeiro toque, como em todo relatório de
// aquisição do projeto (migration 0010). Sem UTM, é acesso direto. Valor fora
// do vocabulário aparece como chegou, em vez de sumir.
export function canalDaOrigem(origem: unknown): string {
  const toque = (chave: "first" | "last") => {
    const valor = (origem as Record<string, { source?: unknown } | null> | null)?.[chave]?.source;
    return typeof valor === "string" && valor.trim() ? valor.trim().toLowerCase() : null;
  };
  return toque("first") ?? toque("last") ?? CANAL_DIRETO;
}

export function porCanal(
  conversas: { origem: unknown }[],
  leads: { origem: unknown; desfecho: string | null }[]
): Canal[] {
  const canais = new Map<string, Canal>();
  const de = (canal: string) => {
    let linha = canais.get(canal);
    if (!linha) {
      linha = { canal, rotulo: ROTULO_DO_CANAL[canal] ?? canal, conversas: 0, leads: 0, qualificados: 0 };
      canais.set(canal, linha);
    }
    return linha;
  };
  CANAIS_FIXOS.forEach(de);
  for (const conversa of conversas) de(canalDaOrigem(conversa.origem)).conversas += 1;
  for (const lead of leads) {
    const linha = de(canalDaOrigem(lead.origem));
    linha.leads += 1;
    if (lead.desfecho === "qualificado") linha.qualificados += 1;
  }
  const fixo = (c: Canal) => (CANAIS_FIXOS.includes(c.canal) ? CANAIS_FIXOS.indexOf(c.canal) : CANAIS_FIXOS.length);
  return [...canais.values()].sort(
    (a, b) => fixo(a) - fixo(b) || b.conversas - a.conversas || b.leads - a.leads || a.rotulo.localeCompare(b.rotulo)
  );
}

export type Ritmo = {
  hoje: number;
  ontem: number;
  seteDias: number;
  // Dia mais recente e dia mais antigo com conversa, dentro da janela lida.
  ultimoDia: string | null;
  primeiroDia: string | null;
};

// O pulso da captação: quantas conversas o agente da LP teve hoje, ontem e na
// semana, e quando foi a última. `dias` termina em hoje.
export function ritmoDeConversas(dias: string[], lp: CustoLp[]): Ritmo {
  const porDia = new Map(lp.map((l) => [l.dia, Number(l.conversas) || 0]));
  const de = (dia: string | undefined) => (dia ? (porDia.get(dia) ?? 0) : 0);
  const comConversa = dias.filter((dia) => de(dia) > 0);
  return {
    hoje: de(dias[dias.length - 1]),
    ontem: de(dias[dias.length - 2]),
    seteDias: dias.slice(-7).reduce((soma, dia) => soma + de(dia), 0),
    ultimoDia: comConversa[comConversa.length - 1] ?? null,
    primeiroDia: comConversa[0] ?? null,
  };
}

const HORA_MS = 3_600_000;
const DIA_MS = 24 * HORA_MS;
// Brasília não tem horário de verão desde 2019: UTC-3 o ano inteiro.
const BRASILIA_MS = 3 * HORA_MS;

// O agente da LP diz ao lead qualificado que a mentoria responde em até 24
// horas úteis. Aqui, hora útil é qualquer hora de segunda a sexta, no horário
// de Brasília: sábado e domingo não contam, e feriado conta como dia comum.
export const PRAZO_RESPOSTA_HORAS = 24;

export function prazoDeResposta(criadoEm: Date | string, horas = PRAZO_RESPOSTA_HORAS): Date {
  // O relógio de Brasília escrito nos campos UTC, para ler dia da semana e
  // meia-noite sem depender do fuso do servidor.
  let cursor = new Date(criadoEm).getTime() - BRASILIA_MS;
  let restante = horas * HORA_MS;
  for (;;) {
    const d = new Date(cursor);
    const meiaNoite = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
    const diaDaSemana = d.getUTCDay();
    if (diaDaSemana === 6 || diaDaSemana === 0) {
      cursor = meiaNoite + (diaDaSemana === 6 ? 2 : 1) * DIA_MS;
      continue;
    }
    const sabado = meiaNoite + (6 - diaDaSemana) * DIA_MS;
    if (restante <= sabado - cursor) return new Date(cursor + restante + BRASILIA_MS);
    restante -= sabado - cursor;
    cursor = sabado + 2 * DIA_MS;
  }
}

export function horaEmSaoPaulo(instante: Date | string): string {
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: FUSO,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  })
    .format(new Date(instante))
    .replace(":", "h");
}

// "hoje", "ontem", "amanhã" ou "em 18/12": o dia de `instante` visto de `agora`.
export function diaRelativo(dia: string, hoje: string): string {
  const distancia = Math.round(
    (new Date(`${dia}T12:00:00Z`).getTime() - new Date(`${hoje}T12:00:00Z`).getTime()) / DIA_MS
  );
  if (distancia === 0) return "hoje";
  if (distancia === -1) return "ontem";
  if (distancia === 1) return "amanhã";
  return `em ${rotuloDoDia(dia)}`;
}

// O prazo em hora de relógio, não em horas corridas: "vence hoje às 14h32" não
// pede conta de quem lê.
export function rotuloDoPrazo(prazo: Date | string, agora: Date | string) {
  const vencido = new Date(agora).getTime() > new Date(prazo).getTime();
  const quando = `${diaRelativo(diaEmSaoPaulo(prazo), diaEmSaoPaulo(agora))} às ${horaEmSaoPaulo(prazo)}`;
  return { vencido, texto: `${vencido ? "venceu" : "vence"} ${quando}` };
}

// Largura ou altura de uma barra, de 0 a 100. Valor acima de zero nunca some:
// fica com pelo menos `minimo`, para um lead em 400 visitas ainda aparecer.
export function proporcao(valor: number, maximo: number, minimo = 1): number {
  if (valor <= 0 || maximo <= 0) return 0;
  return Math.min(100, Math.max(minimo, Math.round((valor / maximo) * 1000) / 10));
}
