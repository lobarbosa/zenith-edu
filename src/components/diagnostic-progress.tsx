import { DIAGNOSTIC_BLOCKS } from "@/lib/diagnostic-blocks";

const TOTAL = 8;

// Os oito blocos do diagnóstico como trilho: os feitos ficam marcados, o atual
// em lima e o nome dele aparece ao lado. O mentorado vê onde está sem precisar
// perguntar.
export function DiagnosticProgress({ bloco, concluido }: { bloco: number; concluido: boolean }) {
  const atual = Math.min(Math.max(bloco, 1), TOTAL);
  const titulo = concluido ? "Diagnóstico concluído" : DIAGNOSTIC_BLOCKS[atual].titulo;

  return (
    <div className="space-y-3">
      <div className="flex items-baseline justify-between gap-4">
        <p className="font-sans text-xs font-bold uppercase tracking-widest text-muted-foreground">
          {concluido ? "Concluído" : `Bloco ${atual} de ${TOTAL}`}
        </p>
        <p className="truncate font-sans text-sm text-foreground">{titulo}</p>
      </div>
      <ol className="flex gap-1.5" aria-label="Progresso do diagnóstico">
        {Array.from({ length: TOTAL }, (_, i) => i + 1).map((n) => {
          const feito = concluido || n < atual;
          const emCurso = !concluido && n === atual;
          return (
            <li
              key={n}
              aria-current={emCurso ? "step" : undefined}
              className={`h-1.5 flex-1 rounded-full transition-colors duration-500 motion-reduce:transition-none ${
                emCurso ? "bg-primary" : feito ? "bg-good" : "bg-border"
              }`}
            />
          );
        })}
      </ol>
    </div>
  );
}
