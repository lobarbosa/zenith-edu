import { CollapsibleSection } from "@/components/collapsible-section";

type Message = { role: "user" | "assistant"; content: string; block: number };

// A transcrição de um diagnóstico completo passa de seis telas no celular.
// O mentor quase nunca a lê inteira: procura o bloco que o perfil o fez
// querer conferir. Cada bloco é uma seção; o último fica aberto, porque é
// onde a conversa parou.
export function Transcript({ messages }: { messages: Message[] }) {
  if (messages.length === 0) {
    return <p className="text-sm text-muted-foreground">Nenhuma mensagem ainda.</p>;
  }

  const blocks = [...new Set(messages.map((m) => m.block))].sort((a, b) => a - b);
  const last = blocks[blocks.length - 1];

  return (
    <div className="border-t border-border">
      {blocks.map((block) => {
        const doBloco = messages.filter((m) => m.block === block);
        return (
          <CollapsibleSection
            key={block}
            title={`Bloco ${block}`}
            meta={`${doBloco.length} ${doBloco.length === 1 ? "mensagem" : "mensagens"}`}
            defaultOpen={block === last}
          >
            <div className="space-y-6">
              {doBloco.map((m, i) => (
                <div key={i}>
                  <p className="text-xs font-medium text-muted-foreground">
                    {m.role === "user" ? "Mentorado" : "Agente"}
                  </p>
                  <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-foreground">
                    {m.content}
                  </p>
                </div>
              ))}
            </div>
          </CollapsibleSection>
        );
      })}
    </div>
  );
}
