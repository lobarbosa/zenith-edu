import Link from "next/link";
import { IconAlert, IconCoin, IconUser, IconUsers } from "@/components/icons";
import { CUSTO_TETO_USD } from "@/lib/mentor-console";
import { custoBarra, custoResumo, custoStatus, formatUsd, type CustoTone } from "@/lib/cost-view";
import { initials } from "@/lib/pulse-status";

type Item = { menteeId: string; menteeNome: string; custoUsd: number };

const TOM_CHIP: Record<CustoTone, string> = {
  good: "bg-good-soft text-good",
  warning: "bg-warning-soft text-warning",
  bad: "bg-bad-soft text-bad",
  neutral: "bg-secondary text-muted-foreground",
};
const TOM_BARRA: Record<CustoTone, string> = {
  good: "bg-good",
  warning: "bg-warning",
  bad: "bg-bad",
  neutral: "bg-border",
};

// Quatro leituras de relance, antes da lista: quanto custou, quanto por pessoa
// que usa, quem mais gastou e quantos passaram do teto.
export function CustoResumo({ itens }: { itens: Item[] }) {
  const r = custoResumo(itens, CUSTO_TETO_USD);
  const cartoes = [
    {
      icone: <IconCoin className="size-4" />,
      rotulo: "Total da turma",
      valor: formatUsd(r.total),
      nota: `${itens.length} ${itens.length === 1 ? "pessoa" : "pessoas"} na turma`,
      tom: "text-primary",
    },
    {
      icone: <IconUsers className="size-4" />,
      rotulo: "Média por pessoa",
      valor: formatUsd(r.media),
      nota: `entre as ${r.comUso} que usaram`,
      tom: "text-foreground",
    },
    {
      icone: <IconUser className="size-4" />,
      rotulo: "Maior gasto",
      valor: r.maior ? formatUsd(r.maior.custoUsd) : "—",
      nota: r.maior ? r.maior.menteeNome : "ninguém usou ainda",
      tom: "text-foreground",
    },
    {
      icone: <IconAlert className="size-4" />,
      rotulo: "Acima do teto",
      valor: r.acimaDoTeto === 0 ? "Ninguém" : `${r.acimaDoTeto} ${r.acimaDoTeto === 1 ? "pessoa" : "pessoas"}`,
      nota: `teto de US$ ${CUSTO_TETO_USD.toFixed(2)} por pessoa`,
      tom: r.acimaDoTeto === 0 ? "text-good" : "text-bad",
    },
  ];
  return (
    <dl className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
      {cartoes.map((c) => (
        <div key={c.rotulo} className="min-w-0 rounded-lg border border-border bg-secondary/30 p-4">
          <dt className="flex items-center gap-2 text-xs text-muted-foreground">
            <span className="flex-none">{c.icone}</span>
            <span className="truncate">{c.rotulo}</span>
          </dt>
          <dd className={`mt-1.5 text-lg font-semibold tabular-nums ${c.tom}`}>{c.valor}</dd>
          <p className="mt-0.5 truncate text-xs text-muted-foreground">{c.nota}</p>
        </div>
      ))}
    </dl>
  );
}

export function CustoLista({ itens }: { itens: Item[] }) {
  return (
    <ul className="divide-y divide-border">
      {itens.map((c) => {
        const status = custoStatus(c.custoUsd, CUSTO_TETO_USD);
        const barra = custoBarra(c.custoUsd, CUSTO_TETO_USD);
        return (
          <li key={c.menteeId}>
            <Link
              href={`/mentor/${c.menteeId}`}
              className="grid gap-3 rounded-sm py-4 outline-none transition-colors hover:bg-secondary/40 focus-visible:ring-2 focus-visible:ring-ring/50 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1.6fr)_7.5rem_9rem] sm:items-center sm:gap-6 sm:px-2"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span
                  aria-hidden="true"
                  className="flex size-10 flex-none items-center justify-center rounded-full bg-secondary text-xs font-semibold tracking-wide text-foreground"
                >
                  {initials(c.menteeNome)}
                </span>
                <span className="truncate text-sm font-medium text-foreground">{c.menteeNome}</span>
              </div>

              <div>
                <div
                  className="h-1.5 overflow-hidden rounded-full bg-border"
                  role="img"
                  aria-label={`${barra}% do teto de US$ ${CUSTO_TETO_USD.toFixed(2)}`}
                >
                  <span className={`block h-full rounded-full ${TOM_BARRA[status.tone]}`} style={{ width: `${barra}%` }} />
                </div>
                <p className="mt-1.5 text-xs text-muted-foreground">{barra}% do teto</p>
              </div>

              <div className="flex items-center justify-between gap-3 sm:contents">
                <span className="text-sm font-semibold tabular-nums text-foreground sm:text-right">
                  {formatUsd(c.custoUsd)}
                </span>
                <span
                  className={`inline-flex w-fit items-center justify-center rounded-full px-3 py-1 text-xs font-medium sm:justify-self-end ${TOM_CHIP[status.tone]}`}
                >
                  {status.label}
                </span>
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
