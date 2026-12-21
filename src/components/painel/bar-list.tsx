import { proporcao, type Barra } from "@/lib/painel-view";

// Barras horizontais com o nome e o valor acima de cada uma: cabem em
// qualquer largura e o número fica escrito, sem depender de apontar.
export function BarList({ itens }: { itens: Barra[] }) {
  const maximo = Math.max(0, ...itens.map((item) => item.valor));
  return (
    <ul className="space-y-3">
      {itens.map((item) => (
        <li key={item.rotulo}>
          <div className="flex items-baseline justify-between gap-3 font-sans text-xs">
            <span className="text-muted-foreground">{item.rotulo}</span>
            <span className="tabular-nums text-foreground">{item.valor.toLocaleString("pt-BR")}</span>
          </div>
          <div className="mt-1.5 h-2 rounded-full bg-border" aria-hidden="true">
            <div
              className="h-full rounded-full bg-primary"
              style={{ width: `${proporcao(item.valor, maximo)}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
