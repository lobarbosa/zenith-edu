import type { FalaDaConversa } from "@/lib/lp-agent/leads";

// A conversa que gerou o lead, como foi gravada pelo servidor. Fechada por
// padrão: o resumo do agente basta na maioria das vezes, e a conversa inteira
// é para quando ele não basta.
export function LeadConversa({ falas }: { falas: FalaDaConversa[] }) {
  if (falas.length === 0) {
    return <p className="text-xs text-muted-foreground">A conversa deste lead não foi guardada.</p>;
  }

  return (
    <details className="pt-1">
      <summary className="flex min-h-11 cursor-pointer list-none items-center rounded-sm text-sm text-primary outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
        Ler a conversa ({falas.length} mensagens)
      </summary>
      <ol className="space-y-3 border-l border-border pl-4">
        {falas.map((fala, i) => (
          <li key={i}>
            <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
              {fala.role === "user" ? "Visitante" : "Agente"}
            </p>
            <p className="whitespace-pre-wrap text-sm text-foreground">{fala.content}</p>
          </li>
        ))}
      </ol>
    </details>
  );
}
