// Leitura rápida da atividade de uma pessoa da turma, para o Pulso do Console.
// Os limites são de leitura, não de regra do produto: até 7 dias é ritmo
// normal, até 30 está esfriando, acima disso está parado.
export type PulseTone = "good" | "warning" | "bad" | "neutral";

export type PulseStatus = { tone: PulseTone; label: string; detail: string };

export function pulseStatus(diasSemAtividade: number | null): PulseStatus {
  if (diasSemAtividade === null) {
    return { tone: "neutral", label: "Sem atividade", detail: "" };
  }
  if (diasSemAtividade <= 7) {
    return { tone: "good", label: "Em ritmo", detail: diasSemAtividade === 0 ? "ativo hoje" : `há ${diasSemAtividade}d` };
  }
  if (diasSemAtividade <= 30) {
    return { tone: "warning", label: "Esfriando", detail: `há ${diasSemAtividade}d` };
  }
  return { tone: "bad", label: "Parado", detail: `há ${diasSemAtividade}d` };
}

// Iniciais para o avatar: duas letras do nome, ou a inicial do e-mail.
export function initials(nome: string): string {
  // E-mail não tem nome e sobrenome: vale o começo do endereço.
  if (nome.includes("@")) return nome.split("@")[0].replace(/[^a-zA-Z]/g, "").slice(0, 2).toUpperCase() || "?";
  const base = nome;
  const partes = base.trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return "?";
  const letras = partes.length === 1 ? partes[0].slice(0, 2) : partes[0][0] + partes[partes.length - 1][0];
  return letras.toUpperCase();
}
