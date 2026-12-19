import Link from "next/link";
import { AGENT_LABELS } from "@/lib/agents/agent-labels";
import type { UltimaConversa } from "@/lib/agents/ultima-conversa";

// Cartão da home que leva de volta à última conversa com o copiloto. Mostra o
// agente, o título (ou a etapa), a data e um trecho da última mensagem, para o
// mentorado lembrar do assunto antes de abrir.
export function ContinuarConversa({ conversa }: { conversa: UltimaConversa }) {
  const quando = new Date(conversa.ultimaAtividade).toLocaleString("pt-BR", {
    timeZone: "America/Sao_Paulo",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
  const assunto = conversa.titulo ?? (conversa.etapa ? `Etapa ${conversa.etapa}` : null);

  return (
    <div className="space-y-3 border-t border-border pt-6 text-left">
      <p className="font-sans text-xs font-bold uppercase tracking-widest text-muted-foreground">
        Continuar a conversa
      </p>
      <div className="space-y-1">
        <p className="text-sm font-medium text-foreground">
          {AGENT_LABELS[conversa.agentKey] ?? "Copiloto"}
          {assunto ? <span className="text-muted-foreground"> · {assunto}</span> : null}
        </p>
        <p className="text-xs text-muted-foreground">Última atividade em {quando}</p>
      </div>
      {conversa.trecho && (
        <p className="text-sm leading-relaxed text-muted-foreground">{conversa.trecho}</p>
      )}
      <Link
        href="/copiloto"
        className="inline-flex items-center text-sm font-medium text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring/50"
      >
        Abrir o copiloto
      </Link>
    </div>
  );
}
