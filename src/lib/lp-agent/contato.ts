// Próximo passo entregue ao visitante qualificado. Interino: WhatsApp da
// mentoria (LP_CONTATO_WHATSAPP). Quando houver link de agendamento,
// LP_LINK_AGENDAMENTO tem prioridade.
//
// Só https em domínios esperados: o valor vira um link clicável na LP.

const WHATSAPP = /^https:\/\/(wa\.me|api\.whatsapp\.com)\//;

export type Contato = { tipo: "agendamento" | "whatsapp"; url: string } | null;

export function contatoPublico(env: Record<string, string | undefined> = process.env): Contato {
  const agenda = env.LP_LINK_AGENDAMENTO?.trim();
  if (agenda && agenda.startsWith("https://")) return { tipo: "agendamento", url: agenda };

  const whatsapp = env.LP_CONTATO_WHATSAPP?.trim();
  if (whatsapp && WHATSAPP.test(whatsapp)) return { tipo: "whatsapp", url: whatsapp };

  return null;
}
