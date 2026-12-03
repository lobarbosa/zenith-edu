import type { PricedUsage } from "./pricing";

// Uma linha por chamada de conversa, no log da Vercel. É a base de dados
// que faltava para decidir custo com número em vez de estimativa: quanto do
// input veio do cache, quanto foi gravado, quanto do output foi raciocínio.
//
// `cache_lido` zerado em chamadas seguidas da mesma conversa é o sinal de
// que alguma coisa passou a variar no prefixo — um timestamp, uma ordem de
// lista — e o cache deixou de casar sem erro nenhum.
export function logModelUsage(entry: {
  rota: string;
  agente: string;
  modelo: string;
  priced: PricedUsage;
  thinkingTokens: number | null;
  stopReason: string | null;
}) {
  console.log(
    JSON.stringify({
      evento: "uso_modelo",
      rota: entry.rota,
      agente: entry.agente,
      modelo: entry.modelo,
      input_total: entry.priced.inputTokens,
      cache_lido: entry.priced.cacheReadTokens,
      cache_gravado: entry.priced.cacheWriteTokens,
      output: entry.priced.outputTokens,
      thinking: entry.thinkingTokens,
      stop_reason: entry.stopReason,
      custo_usd: Number(entry.priced.custoUsd.toFixed(6)),
    })
  );
}
