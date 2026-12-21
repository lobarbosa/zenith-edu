import type { Barra } from "@/lib/painel-view";

// As seis etapas da jornada lado a lado, cada uma com o número de mentorados
// que está nela. Etapa vazia fica apagada, mas continua no lugar: a ordem do
// programa é a informação.
export function StageStrip({ etapas }: { etapas: Barra[] }) {
  return (
    <ol className="grid grid-cols-3 gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-6">
      {etapas.map((etapa) => (
        <li key={etapa.rotulo} className="flex flex-col gap-1 bg-card px-3 py-4">
          <span
            className={`font-sans text-2xl font-normal tabular-nums ${
              etapa.valor > 0 ? "text-foreground" : "text-muted-foreground/60"
            }`}
          >
            {etapa.valor}
          </span>
          <span
            className={`font-sans text-xs font-semibold uppercase tracking-wider ${
              etapa.valor > 0 ? "text-primary" : "text-muted-foreground"
            }`}
          >
            {etapa.rotulo}
          </span>
        </li>
      ))}
    </ol>
  );
}
