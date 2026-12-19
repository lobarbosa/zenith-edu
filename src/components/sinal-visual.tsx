import { StatusPill } from "@/components/status-pill";
import { IconAlert, IconShield, IconShuffle, IconSlash, IconTrendUp } from "@/components/icons";

// Como um sinal (mentor_flags) aparece para o mentor: ícone, rótulo e tom.
// Usado no Console e na ficha, para o mesmo sinal ter a mesma cara nos dois.
export type SinalTipo = "contradicao" | "resistencia" | "risco" | "avanco" | "fora_de_escopo";
export type SinalSeveridade = "baixa" | "media" | "alta";

export const SINAL_TIPO_LABEL: Record<SinalTipo, string> = {
  contradicao: "Contradição",
  resistencia: "Resistência",
  risco: "Risco",
  avanco: "Avanço",
  fora_de_escopo: "Fora de escopo",
};

export const SEVERIDADE_LABEL: Record<SinalSeveridade, string> = {
  alta: "Alta",
  media: "Média",
  baixa: "Baixa",
};

const SEVERIDADE_TONE = { alta: "bad", media: "warning", baixa: "neutral" } as const;

const ICONE_CLASSE = {
  alta: "bg-bad-soft text-bad",
  media: "bg-warning-soft text-warning",
  baixa: "bg-secondary text-muted-foreground",
} as const;

const ICONES: Record<SinalTipo, (p: { className?: string }) => React.ReactNode> = {
  contradicao: IconShuffle,
  resistencia: IconShield,
  risco: IconAlert,
  avanco: IconTrendUp,
  fora_de_escopo: IconSlash,
};

export function SinalIcone({ tipo, severidade }: { tipo: SinalTipo; severidade: SinalSeveridade }) {
  const Icone = ICONES[tipo];
  return (
    <span
      className={`flex size-10 flex-none items-center justify-center rounded-full ${ICONE_CLASSE[severidade]}`}
    >
      <Icone className="size-5" />
    </span>
  );
}

export function SinalSeveridadePill({ severidade }: { severidade: SinalSeveridade }) {
  return <StatusPill tone={SEVERIDADE_TONE[severidade]}>{SEVERIDADE_LABEL[severidade]}</StatusPill>;
}
