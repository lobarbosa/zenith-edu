import { CollapsibleSection } from "@/components/collapsible-section";
import { IconBot, IconUser } from "@/components/icons";
import { diagnosticBlockLabel } from "@/lib/diagnostic-blocks";
import { TranscriptControls } from "./transcript-controls";

type Message = { role: "user" | "assistant"; content: string; block: number };

const ID = "transcricao";

// A transcrição de um diagnóstico completo passa de seis telas no celular.
// O mentor quase nunca a lê inteira: procura o bloco que o perfil o fez
// querer conferir. Cada bloco é uma seção, com o número, o nome e o que ele
// quer descobrir; o último fica aberto, porque é onde a conversa parou.
// Dentro do bloco a conversa lê-se como conversa: a fala do mentorado em
// destaque, a do agente mais discreta.
export function Transcript({ messages }: { messages: Message[] }) {
  if (messages.length === 0) {
    return <p className="text-sm text-muted-foreground">Nenhuma mensagem ainda.</p>;
  }

  const blocks = [...new Set(messages.map((m) => m.block))].sort((a, b) => a - b);
  const last = blocks[blocks.length - 1];

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">
          {blocks.length} {blocks.length === 1 ? "bloco" : "blocos"} · {messages.length} mensagens
        </p>
        <TranscriptControls targetId={ID} />
      </div>
      <div id={ID} className="border-t border-border">
        {blocks.map((block) => {
          const doBloco = messages.filter((m) => m.block === block);
          const rotulo = diagnosticBlockLabel(block);
          return (
            <CollapsibleSection
              key={block}
              title={
                <span className="flex items-center gap-3">
                  <span
                    aria-hidden="true"
                    className="flex size-7 flex-none items-center justify-center rounded-full bg-secondary text-xs font-semibold tabular-nums text-primary"
                  >
                    {block}
                  </span>
                  <span className="flex flex-col">
                    <span>{rotulo.titulo}</span>
                    {rotulo.foco && <span className="text-xs font-normal text-muted-foreground">{rotulo.foco}</span>}
                  </span>
                </span>
              }
              meta={`${doBloco.length} ${doBloco.length === 1 ? "mensagem" : "mensagens"}`}
              defaultOpen={block === last}
            >
              <ol className="space-y-3">
                {doBloco.map((m, i) =>
                  m.role === "user" ? (
                    <li key={i} className="border-l-2 border-primary/60 bg-secondary/40 py-3 pl-4 pr-4 sm:ml-8">
                      <p className="mb-1 flex items-center gap-1.5 text-xs font-medium text-primary">
                        <IconUser className="size-3.5" />
                        Mentorado
                      </p>
                      <p className="whitespace-pre-wrap text-[15px] leading-relaxed text-foreground">{m.content}</p>
                    </li>
                  ) : (
                    <li key={i} className="py-1 pl-1 sm:mr-8">
                      <p className="mb-1 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                        <IconBot className="size-3.5" />
                        Agente
                      </p>
                      <p className="whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">{m.content}</p>
                    </li>
                  )
                )}
              </ol>
            </CollapsibleSection>
          );
        })}
      </div>
    </div>
  );
}
