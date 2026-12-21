import { proporcao, type Barra } from "@/lib/painel-view";

// O funil em linhas: nome, número e, a partir da segunda, de quantos da etapa
// anterior ele saiu. A barra usa a escala do topo do funil, então uma barra
// curta quer dizer poucos em relação a quem entrou, e não em relação à vizinha.
export function FunnelSteps({ etapas }: { etapas: Barra[] }) {
  const topo = etapas[0]?.valor ?? 0;
  return (
    <ol className="space-y-4">
      {etapas.map((etapa, i) => (
        <li key={etapa.rotulo}>
          <div className="flex items-baseline justify-between gap-3 font-sans">
            <span className="text-sm text-foreground">{etapa.rotulo}</span>
            <span className="whitespace-nowrap text-sm tabular-nums text-foreground">
              {etapa.valor.toLocaleString("pt-BR")}
              {i > 0 && (
                <span className="text-muted-foreground"> de {etapas[i - 1].valor.toLocaleString("pt-BR")}</span>
              )}
            </span>
          </div>
          <div className="mt-1.5 h-1.5 rounded-full bg-border" aria-hidden="true">
            <div className="h-full rounded-full bg-primary" style={{ width: `${proporcao(etapa.valor, topo)}%` }} />
          </div>
        </li>
      ))}
    </ol>
  );
}
