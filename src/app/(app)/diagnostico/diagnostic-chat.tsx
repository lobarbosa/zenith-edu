"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { DiagnosticProgress } from "@/components/diagnostic-progress";
import {
  DIAGNOSTIC_KICKOFF_MESSAGE,
  DIAGNOSTIC_META_MARKER,
} from "@/lib/agents/diagnostic-kickoff";

type Message = { role: "user" | "assistant"; content: string };
type DiagnosticMeta = { bloco: number; concluido: boolean };

async function streamReply(
  sessionId: string,
  message: string | null,
  onDelta: (chunk: string) => void
) {
  const response = await fetch("/api/diagnostic", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ sessionId, message }),
  });

  if (!response.ok || !response.body) {
    throw new Error("Falha ao conversar com o agente.");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let full = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    full += decoder.decode(value, { stream: true });
    const markerIndex = full.indexOf(DIAGNOSTIC_META_MARKER);
    onDelta(markerIndex === -1 ? full : full.slice(0, markerIndex));
  }

  const markerIndex = full.indexOf(DIAGNOSTIC_META_MARKER);
  if (markerIndex === -1) return null;

  try {
    return JSON.parse(full.slice(markerIndex + DIAGNOSTIC_META_MARKER.length)) as DiagnosticMeta;
  } catch {
    return null;
  }
}

export function DiagnosticChat({
  sessionId,
  initialMessages,
  blocoInicial,
}: {
  sessionId: string;
  initialMessages: Message[];
  blocoInicial: number;
}) {
  const router = useRouter();
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [bloco, setBloco] = useState(blocoInicial);
  const [concluido, setConcluido] = useState(false);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const started = useRef(false);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" });
  }, [messages]);

  useEffect(() => {
    // Abre a conversa enquanto o agente ainda não tiver respondido nada —
    // não só quando o histórico está vazio. Uma abertura que falhou deixa a
    // mensagem sintética de início gravada; olhar só pro tamanho fazia a tela
    // voltar em branco, sem a primeira pergunta, e sem caminho pra refazer.
    if (started.current || initialMessages.some((m) => m.role === "assistant")) return;
    started.current = true;
    void runTurn(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function runTurn(userText: string | null) {
    setIsStreaming(true);
    setError(false);

    setMessages((current) => [
      ...current,
      ...(userText ? [{ role: "user" as const, content: userText }] : []),
      { role: "assistant" as const, content: "" },
    ]);

    try {
      const meta = await streamReply(sessionId, userText, (text) => {
        setMessages((current) => {
          const next = [...current];
          next[next.length - 1] = { role: "assistant", content: text };
          return next;
        });
      });

      if (meta) {
        setBloco(meta.bloco);
        setConcluido(meta.concluido);
      }
      if (meta?.concluido) {
        router.refresh();
      }
    } catch {
      setError(true);
    } finally {
      setIsStreaming(false);
    }
  }

  function submitMessage() {
    const trimmed = input.trim();
    if (!trimmed || isStreaming) return;
    setInput("");
    void runTurn(trimmed);
  }

  const visibleMessages = messages.filter(
    (message) => message.content !== DIAGNOSTIC_KICKOFF_MESSAGE
  );

  return (
    <div className="shell-narrow flex flex-1 flex-col px-6">
      <header className="space-y-6 py-10">
        <p className="text-xs font-bold uppercase tracking-widest text-primary">
          Executive Diagnostic
        </p>
        <DiagnosticProgress bloco={bloco} concluido={concluido} />
      </header>

      <div className="flex-1 space-y-6 pb-8" role="log" aria-live="polite">
        {visibleMessages.map((message, index) => {
          const digitando = isStreaming && index === visibleMessages.length - 1 && !message.content;
          if (message.role === "user") {
            return (
              <div key={index} className="flex justify-end">
                <p className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-sm border border-primary/60 px-4 py-3 text-base leading-relaxed text-foreground">
                  {message.content}
                </p>
              </div>
            );
          }
          return (
            <div key={index} className="flex justify-start gap-3">
              <span
                aria-hidden="true"
                className="mt-2 size-2 flex-none rounded-full bg-primary"
              />
              <div className="max-w-[88%] space-y-2">
                <p className="font-sans text-xs font-bold uppercase tracking-wide text-muted-foreground">
                  Agente
                </p>
                <div className="rounded-2xl rounded-tl-sm bg-card px-4 py-3">
                  {digitando ? (
                    <span className="flex items-center gap-1 py-1" aria-label="O agente está respondendo">
                      {[0, 1, 2].map((i) => (
                        <span
                          key={i}
                          className="size-1.5 animate-pulse rounded-full bg-muted-foreground motion-reduce:animate-none"
                          style={{ animationDelay: `${i * 150}ms` }}
                        />
                      ))}
                    </span>
                  ) : (
                    <p className="whitespace-pre-wrap text-base leading-relaxed text-foreground">
                      {message.content}
                    </p>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {error && (
          <p className="text-sm text-destructive">
            Não foi possível obter resposta. Tente enviar novamente.
          </p>
        )}

        <div ref={bottomRef} />
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          submitMessage();
        }}
        className="sticky bottom-0 flex items-end gap-3 border-t border-border bg-background py-6"
      >
        <textarea
          value={input}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              submitMessage();
            }
          }}
          disabled={isStreaming}
          rows={2}
          placeholder={concluido ? "Diagnóstico concluído" : "Responda aqui..."}
          aria-label="Sua resposta ao Executive Diagnostic"
          className="flex-1 resize-none rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring/50 disabled:opacity-50"
        />
        <Button type="submit" disabled={isStreaming || !input.trim()}>
          Enviar
        </Button>
      </form>
    </div>
  );
}
