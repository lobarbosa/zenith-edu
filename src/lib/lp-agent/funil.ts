// Status do lead no funil comercial (depois da triagem do Console).
export const FUNIL_STATUS = ["agendado", "realizado", "proposta", "fechado"] as const;
export type FunilStatus = (typeof FUNIL_STATUS)[number];

// Rótulos em português para a tela. Fica aqui (módulo puro) e não no componente
// de cliente: a página do Console, que é servidor, também usa.
export const FUNIL_ROTULO: Record<FunilStatus, string> = {
  agendado: "Agendado",
  realizado: "Realizado",
  proposta: "Proposta",
  fechado: "Fechado",
};

export type FunilLido =
  | { ok: true; leadId: string; status: FunilStatus | null }
  | { ok: false; erro: string };

// `status: null` limpa o status e volta o lead para "sem status".
export function lerFunil(body: unknown, ehId: (valor: string) => boolean): FunilLido {
  const b = (body ?? {}) as { leadId?: unknown; status?: unknown };

  if (typeof b.leadId !== "string" || !ehId(b.leadId)) {
    return { ok: false, erro: "leadId inválido." };
  }

  if (b.status === null || b.status === undefined || b.status === "") {
    return { ok: true, leadId: b.leadId, status: null };
  }
  if (typeof b.status !== "string" || !(FUNIL_STATUS as readonly string[]).includes(b.status)) {
    return { ok: false, erro: "status inválido." };
  }
  return { ok: true, leadId: b.leadId, status: b.status as FunilStatus };
}
