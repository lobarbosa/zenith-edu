import Link from "next/link";
import { ETAPA_ORDER, ETAPA_MES } from "@/lib/agents/journey";
import { initials, pulseStatus, type PulseTone } from "@/lib/pulse-status";
import { IconLayers, IconPulse } from "@/components/icons";
import type { PulsoMentee } from "@/lib/mentor-console";

const TOM_ATIVIDADE: Record<PulseTone, string> = {
  good: "bg-good-soft text-good",
  warning: "bg-warning-soft text-warning",
  bad: "bg-bad-soft text-bad",
  neutral: "bg-secondary text-muted-foreground",
};

// Seis segmentos, um por etapa: o que ficou para trás em verde, a atual em
// lima, o que falta apagado. Lê-se de relance, sem decorar o nome da etapa.
function EtapaTrilho({ etapa }: { etapa: string | null }) {
  const atual = etapa ? ETAPA_ORDER.findIndex((e) => e === etapa) : -1;
  return (
    <div>
      <div className="flex gap-1" aria-hidden="true">
        {ETAPA_ORDER.map((e, i) => (
          <span
            key={e}
            className={`h-1.5 flex-1 rounded-full ${
              i === atual ? "bg-primary" : atual >= 0 && i < atual ? "bg-good" : "bg-border"
            }`}
          />
        ))}
      </div>
      <p className="mt-1.5 text-xs text-muted-foreground">
        {atual >= 0 ? (
          <>
            <span className="font-medium text-foreground">{etapa}</span> · mês {ETAPA_MES[etapa as string]}
          </>
        ) : (
          "sem jornada"
        )}
      </p>
    </div>
  );
}

export function PulsoResumo({ itens }: { itens: PulsoMentee[] }) {
  const contagem = { good: 0, warning: 0, bad: 0, neutral: 0 };
  for (const p of itens) contagem[pulseStatus(p.diasSemAtividade).tone]++;
  const grupos: { tone: PulseTone; rotulo: string; dica: string }[] = [
    { tone: "good", rotulo: "em ritmo", dica: "ativos nos últimos 7 dias" },
    { tone: "warning", rotulo: "esfriando", dica: "de 8 a 30 dias sem atividade" },
    { tone: "bad", rotulo: "parados", dica: "mais de 30 dias sem atividade" },
    { tone: "neutral", rotulo: "sem atividade", dica: "ainda não usaram a plataforma" },
  ];
  return (
    <ul className="mb-4 flex flex-wrap gap-2">
      {grupos
        .filter((g) => contagem[g.tone] > 0)
        .map((g) => (
          <li
            key={g.tone}
            title={g.dica}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${TOM_ATIVIDADE[g.tone]}`}
          >
            <span className="tabular-nums">{contagem[g.tone]}</span> {g.rotulo}
          </li>
        ))}
    </ul>
  );
}

export function PulsoLista({ itens }: { itens: PulsoMentee[] }) {
  return (
    <ul className="divide-y divide-border">
      {itens.map((p) => {
        const atividade = pulseStatus(p.diasSemAtividade);
        return (
          <li key={p.menteeId}>
            <Link
              href={`/mentor/${p.menteeId}`}
              className="grid gap-3 rounded-sm py-4 outline-none transition-colors hover:bg-secondary/40 focus-visible:ring-2 focus-visible:ring-ring/50 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1.2fr)_11.5rem_3rem] sm:items-center sm:gap-6 sm:px-2"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span
                  aria-hidden="true"
                  className="flex size-10 flex-none items-center justify-center rounded-full bg-secondary text-xs font-semibold tracking-wide text-foreground"
                >
                  {initials(p.menteeNome)}
                </span>
                <span className="truncate text-sm font-medium text-foreground">{p.menteeNome}</span>
              </div>

              <EtapaTrilho etapa={p.etapaAtual} />

              <span
                className={`inline-flex w-fit items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${TOM_ATIVIDADE[atividade.tone]}`}
              >
                <IconPulse className="size-3.5" />
                <span>
                  {atividade.label}
                  {atividade.detail && <span className="font-normal opacity-80"> · {atividade.detail}</span>}
                </span>
              </span>

              <span
                className="inline-flex items-center gap-1.5 text-xs text-muted-foreground sm:justify-end"
                title="Artefatos concluídos"
              >
                <IconLayers className="size-4" />
                <span className="tabular-nums text-sm text-foreground">{p.artefatosConcluidos}</span>
                <span className="sm:sr-only">artefatos</span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
