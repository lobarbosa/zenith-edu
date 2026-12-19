// Próximo passo entregue ao visitante qualificado. Decisão do Leo (18/12): o
// qualificado NÃO vê número de WhatsApp; ele deixa nome e e-mail e a mentoria
// responde por e-mail em até 24 horas úteis. O único contato possível é uma
// agenda externa (LP_LINK_AGENDAMENTO), quando o Leo fornecer a URL.
//
// Só https: o valor vira um link clicável na LP.

export type Contato = { tipo: "agendamento"; url: string } | null;

export function contatoPublico(env: Record<string, string | undefined> = process.env): Contato {
  const agenda = env.LP_LINK_AGENDAMENTO?.trim();
  if (agenda && agenda.startsWith("https://")) return { tipo: "agendamento", url: agenda };
  return null;
}
