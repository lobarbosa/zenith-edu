// Teto de mensagens da pessoa numa sessão de diagnóstico. A maior conversa
// real até 21/12 teve 33, contando a abertura; o teto é mais que o dobro. Ele
// não existe para encurtar o diagnóstico, e sim para uma conta não chamar o
// modelo sem fim pela rota (ARCHITECTURE §66).
export const MAX_USER_TURNS = 80;

export const LIMITE_DE_TURNOS_MENSAGEM =
  "Esta conversa chegou ao limite de mensagens. O que você respondeu está guardado; fale com o mentor para continuar.";

export function atingiuLimiteDeTurnos(historico: { role: string }[]): boolean {
  return historico.filter((m) => m.role === "user").length >= MAX_USER_TURNS;
}
