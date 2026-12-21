import { formatUsd } from "@/lib/cost-view";
import { proporcao, type CustoDia } from "@/lib/painel-view";

// A coluna mais alta ocupa 85% da altura: sobra espaço para o valor em cima.
const ALTURA_UTIL = 0.85;

export function DayBars({ dias }: { dias: CustoDia[] }) {
  const total = (d: CustoDia) => d.agenteLpUsd + d.plataformaUsd;
  const maximo = Math.max(0, ...dias.map(total));

  if (maximo <= 0) {
    return <p className="text-sm text-muted-foreground">Sem gasto de IA no período.</p>;
  }

  const altura = (valor: number) => `${proporcao(valor, maximo, 0) * ALTURA_UTIL}%`;
  const resumo = dias
    .filter((d) => total(d) > 0)
    .map((d) => `${d.rotulo}: ${formatUsd(total(d))}`)
    .join("; ");

  return (
    <div role="img" aria-label={`Custo de IA por dia, em dólares. ${resumo}`}>
      <div className="flex h-44 items-end gap-1 border-b border-border sm:gap-2">
        {dias.map((d) => (
          <div
            key={d.dia}
            className="flex h-full min-w-0 flex-1 flex-col items-center justify-end"
            title={`${d.rotulo}: agente da LP ${formatUsd(d.agenteLpUsd)}, plataforma ${formatUsd(d.plataformaUsd)}`}
          >
            {total(d) > 0 && (
              <span className="mb-1 whitespace-nowrap font-sans text-[10px] tabular-nums text-foreground">
                {total(d).toFixed(2)}
              </span>
            )}
            <div className="w-full flex-none bg-foreground/30" style={{ height: altura(d.plataformaUsd) }} />
            <div className="w-full flex-none bg-primary" style={{ height: altura(d.agenteLpUsd) }} />
          </div>
        ))}
      </div>
      <div className="mt-1.5 flex gap-1 sm:gap-2" aria-hidden="true">
        {dias.map((d, i) => (
          <span
            key={d.dia}
            className={`flex min-w-0 flex-1 justify-center whitespace-nowrap font-sans text-[10px] text-muted-foreground ${
              (dias.length - 1 - i) % 2 === 0 ? "" : "invisible sm:visible"
            }`}
          >
            {d.rotulo}
          </span>
        ))}
      </div>
    </div>
  );
}
