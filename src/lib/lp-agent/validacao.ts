import { z } from "zod";

// Validação da requisição pública. Tudo que vem do visitante é dado, não
// instrução: o limite de tamanho e de turnos é aplicado aqui, antes de o
// modelo ser chamado.

export const LIMITES = {
  TURNOS_MAX: 20,
  CARACTERES_POR_MENSAGEM: 1000,
  REQUISICOES_POR_IP_POR_HORA: 30,
  REQUISICOES_POR_IP_POR_DIA: 100,
} as const;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Origem da visita (UTMs), no mesmo formato que a LP já guarda. Nenhum dado
// pessoal entra aqui (padrão de UTMs, regra 7).
// Campo de origem longo demais é cortado, nunca recusado: uma URL de anúncio
// com utm_content comprido devolvia 400 em toda mensagem da conversa.
const cortado = (max: number) =>
  z.preprocess((v) => (typeof v === "string" ? v.slice(0, max) : undefined), z.string().optional());
const utm = cortado(120);
const toqueSchema = z.object({
  source: utm, medium: utm, campaign: utm, content: utm, term: utm,
  at: cortado(40),
  referrer: cortado(300),
  landing: cortado(300),
});

export const requisicaoSchema = z.object({
  sessionId: z.string().regex(UUID),
  aceite: z.boolean(),
  origem: z
    .object({
      first: toqueSchema.nullable().optional(),
      last: toqueSchema.nullable().optional(),
    })
    .nullable()
    .optional()
    // A origem é medição: malformada, fica sem origem e a conversa segue.
    .catch(null),
  // O navegador manda só a mensagem nova. O histórico vive no servidor
  // (lp_conversas): quem manda o histórico pode forjar um desfecho.
  mensagem: z.string().trim().min(1).max(LIMITES.CARACTERES_POR_MENSAGEM),
});

export type Requisicao = z.infer<typeof requisicaoSchema>;

export type ErroValidacao = { status: number; mensagem: string };

// Retorna o que a rota deve devolver quando a requisição não pode seguir. O
// limite de turnos não está aqui: depende do que já foi gravado da conversa.
export function validarRequisicao(corpo: unknown): { ok: true; dados: Requisicao } | { ok: false; erro: ErroValidacao } {
  const parse = requisicaoSchema.safeParse(corpo);
  if (!parse.success) {
    return { ok: false, erro: { status: 400, mensagem: "Requisição inválida." } };
  }

  const dados = parse.data;

  // Sem aceite, nenhuma mensagem vai ao modelo e nada é gravado. Vale para
  // toda requisição, não só para a primeira.
  if (!dados.aceite) {
    return { ok: false, erro: { status: 403, mensagem: "Leia o aviso de privacidade para continuar." } };
  }

  return { ok: true, dados };
}

export function atingiuLimiteDeTurnos(turnosJaFeitos: number): boolean {
  return turnosJaFeitos >= LIMITES.TURNOS_MAX;
}

export function ehSessionId(valor: unknown): valor is string {
  return typeof valor === "string" && UUID.test(valor);
}
