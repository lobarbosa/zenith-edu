import { proporcao } from "@/lib/painel-view";

export type Coluna = {
  dia: string;
  rotulo: string;
  // A parte cheia fica embaixo. A parte em contorno, quando existe, vai em
  // cima: as duas séries se distinguem pela forma, não só pela cor.
  cheio: number;
  contorno?: number;
};

// A coluna mais alta ocupa 80% da altura: sobra espaço para o valor em cima.
const ALTURA_UTIL = 0.8;

// Uma coluna por dia, com o valor escrito em cima de quem tem valor. O leitor
// de tela recebe a mesma série em texto, pelo `descricao`.
export function DayColumns({
  colunas,
  formato,
  descricao,
  vazio,
  valorNoCelular = true,
}: {
  colunas: Coluna[];
  formato: (valor: number) => string;
  descricao: string;
  vazio: string;
  valorNoCelular?: boolean;
}) {
  const total = (c: Coluna) => c.cheio + (c.contorno ?? 0);
  const maximo = Math.max(0, ...colunas.map(total));

  if (maximo <= 0) {
    return <p className="font-sans text-sm text-muted-foreground">{vazio}</p>;
  }

  const altura = (valor: number) => `${proporcao(valor, maximo, 0) * ALTURA_UTIL}%`;
  const resumo = colunas
    .filter((c) => total(c) > 0)
    .map((c) => `${c.rotulo}: ${formato(total(c))}`)
    .join("; ");

  return (
    <div role="img" aria-label={`${descricao} ${resumo}`}>
      <div className="flex h-36 items-end gap-1 border-b border-border sm:gap-2">
        {colunas.map((c) => (
          <div key={c.dia} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end">
            {total(c) > 0 && (
              <span
                className={`mb-1 whitespace-nowrap font-sans text-xs tabular-nums text-foreground ${
                  valorNoCelular ? "" : "hidden sm:inline"
                }`}
              >
                {formato(total(c))}
              </span>
            )}
            {(c.contorno ?? 0) > 0 && (
              <div
                className="w-full flex-none border border-b-0 border-foreground/60"
                style={{ height: altura(c.contorno ?? 0) }}
              />
            )}
            <div className="w-full flex-none bg-primary" style={{ height: altura(c.cheio) }} />
          </div>
        ))}
      </div>
      <div className="mt-1.5 flex gap-1 sm:gap-2" aria-hidden="true">
        {colunas.map((c, i) => {
          // A data não cabe embaixo de toda coluna: uma a cada três no
          // celular, uma a cada duas a partir daí, sempre contando de hoje.
          const deHoje = colunas.length - 1 - i;
          const visivel = `${deHoje % 3 === 0 ? "visible" : "invisible"} ${deHoje % 2 === 0 ? "sm:visible" : "sm:invisible"}`;
          return (
            <span
              key={c.dia}
              className={`flex min-w-0 flex-1 justify-center whitespace-nowrap font-sans text-xs text-muted-foreground ${visivel}`}
            >
              {c.rotulo}
            </span>
          );
        })}
      </div>
    </div>
  );
}
