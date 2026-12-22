// USD por 1M tokens, conferidos na página de preços da Anthropic em
// 03/12/2026. Atualize se os preços dos modelos mudarem.
//
// São quatro classes de token, não duas. Com cache de prompt ligado, a parte
// do input que foi lida do cache custa um décimo do preço cheio, e a parte
// que foi gravada nele custa 25% a mais (TTL de 5 minutos, o único que o
// sistema usa — ver CACHE_BREAKPOINT em chat-request.ts). Cobrar tudo pelo
// preço cheio de input registraria um custo maior que o real e faria o teto
// de custo do console disparar à toa.
type Rates = { input: number; cacheWrite: number; cacheRead: number; output: number };

const PRICING: Record<string, Rates> = {
  "claude-sonnet-5": { input: 2, cacheWrite: 2.5, cacheRead: 0.2, output: 10 },
  "claude-haiku-4-5": { input: 1, cacheWrite: 1.25, cacheRead: 0.1, output: 5 },
  "claude-opus-5": { input: 5, cacheWrite: 6.25, cacheRead: 0.5, output: 25 },
  // Geração 5.6 com as taxas da 5.x: a tabela de preços da 5.6 não foi conferida
  // nesta migração. Confirmar na página de preços antes de dar o custo como exato.
  "claude-sonnet-5-6": { input: 2, cacheWrite: 2.5, cacheRead: 0.2, output: 10 },
  "claude-opus-5-6": { input: 5, cacheWrite: 6.25, cacheRead: 0.5, output: 25 },
};

// O formato de `usage` que a API devolve. `input_tokens` é só a parte NÃO
// cacheada: o input total da chamada é a soma dos três campos.
export type ModelUsage = {
  input_tokens: number;
  output_tokens: number;
  cache_creation_input_tokens?: number | null;
  cache_read_input_tokens?: number | null;
};

export type PricedUsage = {
  // Input total (cheio + gravado em cache + lido do cache): é o que vai para
  // `agent_runs.input_tokens`, que sempre significou "quanto entrou".
  inputTokens: number;
  outputTokens: number;
  cacheReadTokens: number;
  cacheWriteTokens: number;
  custoUsd: number;
};

function ratesFor(model: string): Rates | null {
  const rates = PRICING[model];

  // Modelo fora da tabela custava 0 em silêncio. "O custo por diagnóstico é
  // medido e registrado" é item do definition of done da Fase 0 — trocar o id
  // de um modelo e não mexer aqui zerava a métrica sem avisar ninguém, e o
  // teto de custo deixava de disparar.
  if (!rates) {
    console.error(
      JSON.stringify({ evento: "pricing_desconhecido", modelo: model, custo_registrado: 0 })
    );
    return null;
  }

  return rates;
}

export function priceUsage(model: string, usage: ModelUsage): PricedUsage {
  const cacheReadTokens = usage.cache_read_input_tokens ?? 0;
  const cacheWriteTokens = usage.cache_creation_input_tokens ?? 0;
  const rates = ratesFor(model);

  const custoUsd = rates
    ? (usage.input_tokens * rates.input +
        cacheWriteTokens * rates.cacheWrite +
        cacheReadTokens * rates.cacheRead +
        usage.output_tokens * rates.output) /
      1_000_000
    : 0;

  return {
    inputTokens: usage.input_tokens + cacheReadTokens + cacheWriteTokens,
    outputTokens: usage.output_tokens,
    cacheReadTokens,
    cacheWriteTokens,
    custoUsd,
  };
}

// Para as chamadas sem cache (roteador, classificador, sinais, geradores).
export function costUsd(model: string, inputTokens: number, outputTokens: number) {
  return priceUsage(model, { input_tokens: inputTokens, output_tokens: outputTokens }).custoUsd;
}
