import { z } from "zod";

// Validação da requisição pública. Tudo que vem do visitante é dado, não
// instrução: o limite de tamanho e de turnos é aplicado aqui, antes de o
// modelo ser chamado.

export const LIMITES = {
  TURNOS_MAX: 20,
  CARACTERES_POR_MENSAGEM: 1000,
  REQUISICOES_POR_IP_POR_HORA: 30,
} as const;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Origem da visita (UTMs), no mesmo formato que a LP já guarda. Nenhum dado
// pessoal entra aqui (padrão de UTMs, regra 7).
const utm = z.string().max(120).optional();
const toqueSchema = z.object({
  source: utm, medium: utm, campaign: utm, content: utm, term: utm,
  at: z.string().max(40).optional(),
  referrer: z.string().max(300).optional(),
  landing: z.string().max(300).optional(),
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
    .optional(),
  mensagens: z
    .array(
      z.object({
        role: z.union([z.literal("user"), z.literal("assistant")]),
        content: z.string().min(1).max(LIMITES.CARACTERES_POR_MENSAGEM * 2),
      })
    )
    .min(1)
    .max(LIMITES.TURNOS_MAX * 2),
});

export type Requisicao = z.infer<typeof requisicaoSchema>;

export type ErroValidacao = { status: number; mensagem: string };

// Retorna null quando a requisição pode seguir. Caso contrário, o status e a
// mensagem que a rota deve devolver.
export function validarRequisicao(corpo: unknown): { ok: true; dados: Requisicao } | { ok: false; erro: ErroValidacao } {
  const parse = requisicaoSchema.safeParse(corpo);
  if (!parse.success) {
    return { ok: false, erro: { status: 400, mensagem: "Requisição inválida." } };
  }

  const dados = parse.data;
  const ultima = dados.mensagens[dados.mensagens.length - 1];

  if (ultima.role !== "user") {
    return { ok: false, erro: { status: 400, mensagem: "A última mensagem precisa ser do visitante." } };
  }

  const turnosDoVisitante = dados.mensagens.filter((m) => m.role === "user").length;
  if (turnosDoVisitante > LIMITES.TURNOS_MAX) {
    return { ok: false, erro: { status: 429, mensagem: "Esta conversa atingiu o limite de mensagens." } };
  }

  // Sem aceite, nenhuma mensagem vai ao modelo e nada é gravado. Vale para
  // toda requisição: checar só a primeira deixava pular o aceite mandando um
  // histórico pronto.
  if (!dados.aceite) {
    return { ok: false, erro: { status: 403, mensagem: "Leia o aviso de privacidade para continuar." } };
  }

  return { ok: true, dados };
}
