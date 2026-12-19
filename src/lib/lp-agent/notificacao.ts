import type { Qualificacao } from "./qualificacao";

// E-mail OPCIONAL para desfecho "qualificado". Decisão de 19/12/2026: o aviso
// oficial é o registro em lp_leads, lido no Console do mentor. Este envio só
// acontece se RESEND_API_KEY, LP_AVISO_PARA e LP_AVISO_DE existirem; sem
// eles, devolve false e nada falha.

export type LeadParaAviso = Qualificacao & { sessionId: string };

export async function avisarLeoSobreQualificado(lead: LeadParaAviso): Promise<boolean> {
  const chave = process.env.RESEND_API_KEY;
  const para = process.env.LP_AVISO_PARA;
  const de = process.env.LP_AVISO_DE;
  if (!chave || !para || !de) return false;

  const linhas = [
    `Desfecho: ${lead.desfecho}`,
    `Cargo: ${lead.cargo ?? "—"}`,
    `Anos na especialidade: ${lead.anos_especialidade ?? "—"}`,
    `Próxima cadeira: ${lead.proxima_cadeira ?? "—"}`,
    `Lidera pessoas: ${lead.lidera_pessoas ?? "—"}${lead.numero_pessoas ? ` (${lead.numero_pessoas})` : ""}`,
    `Trava: ${lead.trava ?? "—"}`,
    `Faixa de remuneração (opcional): ${lead.faixa_remuneracao ?? "não informada"}`,
    `Nome: ${lead.nome ?? "—"}`,
    `E-mail: ${lead.email ?? "—"}`,
    `Resumo: ${lead.motivo_resumo ?? "—"}`,
    ``,
    `Responder em até 24 horas úteis.`,
    `Registro: lp_leads, session ${lead.sessionId}`,
  ];

  try {
    const resposta = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${chave}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: de,
        to: [para],
        subject: "Lead qualificado na LP do T-Shaped Executive",
        text: linhas.join("\n"),
      }),
    });
    return resposta.ok;
  } catch {
    return false;
  }
}
