// Pontos de partida para a primeira conversa com o copiloto: os três gaps do
// Perfil Executivo validado. O botão só preenche o campo, com a frase na voz
// da pessoa; ela edita e envia. Nada vai ao modelo sem o envio dela.

const MAX_STARTERS = 3;
const MAX_TITLE_LENGTH = 120;

export function conversationStarters(perfil: unknown): string[] {
  const gaps = (perfil as { gaps?: unknown } | null)?.gaps;
  if (!Array.isArray(gaps)) return [];
  return gaps
    .map((gap) => (gap as { titulo?: unknown } | null)?.titulo)
    .filter((titulo): titulo is string => typeof titulo === "string")
    .map((titulo) => titulo.trim())
    .filter((titulo) => titulo.length > 0 && titulo.length <= MAX_TITLE_LENGTH)
    .slice(0, MAX_STARTERS);
}

export function starterMessage(titulo: string): string {
  return `Quero trabalhar este ponto do meu Perfil Executivo: ${titulo}. `;
}
