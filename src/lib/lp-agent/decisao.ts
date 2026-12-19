import { ehSessionId } from "./validacao";

// Decisão do mentor sobre um lead da LP. "desfazer" volta o lead para a fila.
export const DECISOES = ["convidado", "nao_seguir"] as const;
export type Decisao = (typeof DECISOES)[number];

const MAX_MOTIVO = 300;

export type DecisaoLida =
  | { ok: true; leadId: string; decisao: Decisao | null; motivo: string | null }
  | { ok: false; erro: string };

export function lerDecisao(body: unknown): DecisaoLida {
  const b = (body ?? {}) as { leadId?: unknown; decisao?: unknown; motivo?: unknown };

  if (typeof b.leadId !== "string" || !ehSessionId(b.leadId)) {
    return { ok: false, erro: "leadId inválido." };
  }

  let decisao: Decisao | null = null;
  if (b.decisao !== null && b.decisao !== undefined) {
    if (typeof b.decisao !== "string" || !(DECISOES as readonly string[]).includes(b.decisao)) {
      return { ok: false, erro: "decisao inválida." };
    }
    decisao = b.decisao as Decisao;
  }

  let motivo: string | null = null;
  if (typeof b.motivo === "string" && b.motivo.trim()) {
    motivo = b.motivo.trim();
    if (motivo.length > MAX_MOTIVO) return { ok: false, erro: `O motivo passa de ${MAX_MOTIVO} caracteres.` };
  }

  // O motivo só existe junto de "não seguir".
  return { ok: true, leadId: b.leadId, decisao, motivo: decisao === "nao_seguir" ? motivo : null };
}
