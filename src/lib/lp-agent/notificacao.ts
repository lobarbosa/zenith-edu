import type { Qualificacao } from "./qualificacao";

// E-mail OPCIONAL para os desfechos que pedem contato: "qualificado" e
// "limitrofe" (este último o mentor precisa decidir). Decisão de 19/12/2026: o
// aviso oficial é o registro em lp_leads, lido no Console do mentor. Este envio
// só acontece se RESEND_API_KEY, LP_AVISO_PARA e LP_AVISO_DE existirem; sem
// eles, devolve false e nada falha.

export type LeadParaAviso = Qualificacao & { sessionId: string };

export const CONSOLE_URL = "https://app.tshapedexecutive.com.br/mentor/console#leads";

export function assuntoDoAviso(desfecho: Qualificacao["desfecho"]): string {
  return desfecho === "limitrofe"
    ? "Lead limítrofe na LP: você decide se chama"
    : "Lead qualificado na LP do T-Shaped Executive";
}

export function pedeAviso(desfecho: Qualificacao["desfecho"]): boolean {
  return desfecho === "qualificado" || desfecho === "limitrofe";
}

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
    `Nome: ${lead.nome ?? "—"}`,
    `E-mail: ${lead.email ?? "—"}`,
    `Resumo: ${lead.motivo_resumo ?? "—"}`,
    ``,
    lead.desfecho === "limitrofe"
      ? `Perfil limítrofe: você decide se chama. Decida no Console.`
      : `Responder em até 24 horas úteis.`,
    `Console: ${CONSOLE_URL}`,
    `Registro: lp_leads, session ${lead.sessionId}`,
  ];

  try {
    const resposta = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${chave}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: de,
        to: [para],
        subject: assuntoDoAviso(lead.desfecho),
        text: linhas.join("\n"),
      }),
    });
    // Só o status e o desfecho: nenhum dado do lead vai para o log.
    if (!resposta.ok) {
      console.error(
        JSON.stringify({ evento: "lp_aviso_falhou", status: resposta.status, desfecho: lead.desfecho })
      );
    }
    return resposta.ok;
  } catch (erro) {
    console.error(JSON.stringify({ evento: "lp_aviso_falhou", status: null, erro: String(erro) }));
    return false;
  }
}
