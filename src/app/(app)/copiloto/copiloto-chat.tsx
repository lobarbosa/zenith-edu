"use client";

import { CollapsibleSection } from "@/components/collapsible-section";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { IconArrowUp, IconPaperclip } from "@/components/icons";
import { blocosDaMensagem, type Trecho } from "@/lib/chat-format";
import { CHAT_META_MARKER } from "@/lib/agents/chat-meta";
import { AGENT_LABELS } from "@/lib/agents/agent-labels";
import { ALLOWED_MIME_TYPES, ALLOWED_MIME_LABEL, MAX_FILES_PER_MESSAGE } from "@/lib/attachments/limits";
import { MAX_MESSAGE_LENGTH } from "@/lib/chat-limits";
import { starterMessage } from "@/lib/chat-starters";

type Message = { role: "user" | "assistant"; content: string; agentKey?: string };
type ChatMeta = { agentKey: string };
type PendingAttachment = { id: string; nomeArquivo: string };

async function streamReply(
  message: string,
  attachmentIds: string[],
  onDelta: (chunk: string) => void
) {
  const response = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message, attachmentIds }),
  });

  if (!response.ok || !response.body) {
    // Recusa antes de qualquer resposta: nada foi gravado. O motivo que o
    // servidor dá em 4xx é escrito para a pessoa ler; o de 5xx, não.
    const motivo = response.status >= 400 && response.status < 500 ? (await response.text()).trim() : "";
    throw new RecusaDoServidor(motivo || FALHA_GENERICA);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let full = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    full += decoder.decode(value, { stream: true });
    const markerIndex = full.indexOf(CHAT_META_MARKER);
    onDelta(markerIndex === -1 ? full : full.slice(0, markerIndex));
  }

  const markerIndex = full.indexOf(CHAT_META_MARKER);
  if (markerIndex === -1) return null;

  try {
    return JSON.parse(full.slice(markerIndex + CHAT_META_MARKER.length)) as ChatMeta;
  } catch {
    return null;
  }
}

const FALHA_GENERICA = "Não foi possível obter resposta. Tente enviar novamente.";

class RecusaDoServidor extends Error {}

function Trechos({ trechos }: { trechos: Trecho[] }) {
  return trechos.map((trecho, i) =>
    trecho.forte ? (
      <strong key={i} className="font-semibold text-foreground">
        {trecho.texto}
      </strong>
    ) : (
      trecho.texto
    )
  );
}

// A resposta em parágrafos e listas, como o agente a escreveu, em vez de um
// bloco único com a marcação à mostra.
function AgentText({ content, compact }: { content: string; compact: boolean }) {
  return (
    <div className={`space-y-3 text-foreground ${compact ? "text-[15px] leading-7" : "text-base leading-7"}`}>
      {blocosDaMensagem(content).map((bloco, i) =>
        bloco.tipo === "paragrafo" ? (
          <p key={i} className="whitespace-pre-wrap">
            <Trechos trechos={bloco.trechos} />
          </p>
        ) : (
          <ul key={i} className="space-y-2">
            {bloco.itens.map((item, j) => (
              <li key={j} className="flex gap-2.5">
                <span className="flex-none font-sans text-sm leading-7 tabular-nums text-primary">{item.marca}</span>
                <span className="min-w-0">
                  <Trechos trechos={item.trechos} />
                </span>
              </li>
            ))}
          </ul>
        )
      )}
    </div>
  );
}

function Typing() {
  return (
    <p role="status" className="flex items-center gap-2 font-sans text-sm text-muted-foreground">
      <span className="flex gap-1" aria-hidden="true">
        <span className="size-1.5 rounded-full bg-primary motion-safe:animate-pulse" />
        <span className="size-1.5 rounded-full bg-primary motion-safe:animate-pulse [animation-delay:200ms]" />
        <span className="size-1.5 rounded-full bg-primary motion-safe:animate-pulse [animation-delay:400ms]" />
      </span>
      Escrevendo
    </p>
  );
}

// Altura máxima do campo antes de ele passar a rolar por dentro.
const INPUT_MAX_HEIGHT = 160;

// "page" é a tela /copiloto; "panel" é o mesmo chat dentro do widget
// flutuante (SPEC visual: o copiloto acompanha o mentorado em qualquer
// tela). Só o enquadramento muda — streaming, anexos e erro são um código
// só, pra não existirem duas conversas que divergem.
// Quantas mensagens do histórico ficam à vista ao abrir a conversa.
const RECENT_VISIBLE = 6;

export function CopilotoChat({
  initialMessages,
  variant = "page",
  starters = [],
}: {
  initialMessages: Message[];
  variant?: "page" | "panel";
  // Títulos dos gaps do perfil validado, para a conversa que ainda não começou.
  starters?: string[];
}) {
  const isPanel = variant === "panel";
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pendingAttachments, setPendingAttachments] = useState<PendingAttachment[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [attachError, setAttachError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" });
  }, [messages]);

  // O campo cresce com o texto, até um limite: uma linha só escondia o que a
  // pessoa estava escrevendo.
  useEffect(() => {
    const campo = inputRef.current;
    if (!campo) return;
    campo.style.height = "auto";
    campo.style.height = `${Math.min(campo.scrollHeight, INPUT_MAX_HEIGHT)}px`;
  }, [input]);

  // Fixado no carregamento: o que entra na conversa depois nunca é recolhido.
  const olderCount = Math.max(0, initialMessages.length - RECENT_VISIBLE);

  function renderMessage(message: Message, index: number) {
    if (message.role === "user") {
      return (
        <div key={index} className="flex flex-col items-end gap-1.5">
          <p className="font-sans text-xs font-semibold uppercase tracking-widest text-muted-foreground">Você</p>
          <p
            className={`max-w-[88%] whitespace-pre-wrap rounded-lg bg-secondary px-4 py-2.5 font-sans leading-relaxed text-secondary-foreground ${
              isPanel ? "text-sm" : "text-base"
            }`}
          >
            {message.content}
          </p>
        </div>
      );
    }

    const waiting = !message.content && isStreaming && index === messages.length - 1;
    return (
      <div key={index} className="space-y-2">
        <p className="flex items-center gap-2 font-sans text-xs font-semibold uppercase tracking-widest text-primary">
          <span className="size-1.5 rounded-full bg-primary" aria-hidden="true" />
          {(message.agentKey && AGENT_LABELS[message.agentKey]) || "Copiloto"}
        </p>
        {waiting ? <Typing /> : <AgentText content={message.content} compact={isPanel} />}
      </div>
    );
  }

  async function runTurn(userText: string, attachments: PendingAttachment[]) {
    const attachmentIds = attachments.map((a) => a.id);
    setIsStreaming(true);
    setError(null);

    setMessages((current) => [
      ...current,
      { role: "user", content: userText },
      { role: "assistant", content: "" },
    ]);

    try {
      const meta = await streamReply(userText, attachmentIds, (text) => {
        setMessages((current) => {
          const next = [...current];
          next[next.length - 1] = { role: "assistant", content: text };
          return next;
        });
      });

      if (meta?.agentKey) {
        setMessages((current) => {
          const next = [...current];
          next[next.length - 1] = { ...next[next.length - 1], agentKey: meta.agentKey };
          return next;
        });
      }
    } catch (falha) {
      const recusada = falha instanceof RecusaDoServidor;
      setError(recusada ? falha.message : FALHA_GENERICA);
      setMessages((current) => {
        const ultima = current[current.length - 1];
        // A resposta que não chegou não deixa um "Copiloto" vazio na tela.
        const semVazia = ultima?.role === "assistant" && !ultima.content ? current.slice(0, -1) : current;
        // Recusada, a mensagem não foi gravada: sai da conversa e volta ao campo.
        return recusada ? semVazia.slice(0, -1) : semVazia;
      });
      if (recusada) {
        setInput((atual) => atual || userText);
        setPendingAttachments((atuais) => (atuais.length > 0 ? atuais : attachments));
      }
    } finally {
      setIsStreaming(false);
    }
  }

  function submitMessage() {
    const trimmed = input.trim();
    if (!trimmed || isStreaming) return;
    setInput("");
    const attachments = pendingAttachments;
    setPendingAttachments([]);
    void runTurn(trimmed, attachments);
  }

  async function handleFilesSelected(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    setAttachError(null);

    const files = Array.from(fileList).slice(
      0,
      Math.max(0, MAX_FILES_PER_MESSAGE - pendingAttachments.length)
    );
    if (files.length < fileList.length) {
      setAttachError(`No máximo ${MAX_FILES_PER_MESSAGE} anexos por mensagem.`);
    }

    setIsUploading(true);
    for (const file of files) {
      if (!(file.type in ALLOWED_MIME_TYPES)) {
        setAttachError(`Formato não aceito. Envie um destes: ${ALLOWED_MIME_LABEL}.`);
        continue;
      }

      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch("/api/attachments", { method: "POST", body: formData });
      if (!response.ok) {
        setAttachError(await response.text());
        continue;
      }

      const { attachment } = await response.json();
      setPendingAttachments((current) => [
        ...current,
        { id: attachment.id, nomeArquivo: attachment.nome_arquivo },
      ]);
    }
    setIsUploading(false);
  }

  function removeAttachment(id: string) {
    setPendingAttachments((current) => current.filter((a) => a.id !== id));
  }

  return (
    <div
      className={
        isPanel
          ? "flex min-h-0 w-full flex-1 flex-col px-4"
          : "shell-narrow flex flex-1 flex-col px-6"
      }
    >
      {!isPanel && (
        <header className="py-10">
          <p className="text-xs font-bold uppercase tracking-widest text-primary">
            Copiloto
          </p>
        </header>
      )}

      <div
        role="log"
        aria-label="Conversa com o copiloto"
        aria-busy={isStreaming}
        className={
          isPanel ? "min-h-0 flex-1 space-y-7 overflow-y-auto overscroll-contain py-5" : "flex-1 space-y-10 pb-8"
        }
      >
        {messages.length === 0 && (
          <p className={`leading-relaxed text-muted-foreground ${isPanel ? "text-[15px]" : "text-base"}`}>
            Traga uma situação concreta — a próxima cadeira que você mira, uma competência que
            precisa demonstrar, um trade-off que está avaliando. O copiloto parte do seu Perfil
            Executivo.
          </p>
        )}

        {messages.length === 0 && starters.length > 0 && (
          <div className="space-y-2">
            <p className="font-sans text-xs font-semibold uppercase tracking-widest text-muted-foreground">
              Ou comece por um ponto do seu perfil
            </p>
            <ul className="space-y-2">
              {starters.map((titulo) => (
                <li key={titulo}>
                  <button
                    type="button"
                    onClick={() => {
                      setInput(starterMessage(titulo));
                      inputRef.current?.focus();
                    }}
                    className="min-h-11 w-full rounded-lg border border-border px-4 py-2.5 text-left font-sans text-sm leading-relaxed text-foreground outline-none transition-colors hover:border-ring focus-visible:ring-2 focus-visible:ring-ring/50"
                  >
                    {titulo}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* O histórico carregado chegava a onze telas no celular. As trocas
            anteriores ficam recolhidas; as últimas, e tudo o que for escrito
            agora, ficam à vista. */}
        {olderCount > 0 && (
          <div className="border-y border-border">
            <CollapsibleSection title="Conversa anterior" meta={`${olderCount} mensagens`}>
              <div className={isPanel ? "space-y-7" : "space-y-10"}>
                {messages.slice(0, olderCount).map((message, index) => renderMessage(message, index))}
              </div>
            </CollapsibleSection>
          </div>
        )}

        {messages.slice(olderCount).map((message, index) => renderMessage(message, olderCount + index))}

        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}

        <div ref={bottomRef} />
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          submitMessage();
        }}
        className={
          isPanel
            ? "flex-none space-y-2 border-t border-border bg-card pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
            : "sticky bottom-0 space-y-3 border-t border-border bg-background py-6"
        }
      >
        {pendingAttachments.length > 0 && (
          <ul className="flex flex-wrap gap-2">
            {pendingAttachments.map((attachment) => (
              <li
                key={attachment.id}
                className="flex items-center gap-2 rounded-full border border-border px-3 py-1 font-sans text-xs text-foreground"
              >
                {attachment.nomeArquivo}
                <button
                  type="button"
                  onClick={() => removeAttachment(attachment.id)}
                  aria-label={`Remover ${attachment.nomeArquivo}`}
                  className="text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 rounded-sm"
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        )}

        {attachError && <p className="text-xs text-destructive">{attachError}</p>}

        <div className="rounded-lg border border-input bg-background transition-colors focus-within:border-ring focus-within:ring-2 focus-within:ring-ring/30">
          <textarea
            ref={inputRef}
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                event.preventDefault();
                submitMessage();
              }
            }}
            rows={isPanel ? 2 : 3}
            maxLength={MAX_MESSAGE_LENGTH}
            placeholder="Escreva a sua mensagem"
            aria-label="Sua mensagem para o copiloto"
            className="block w-full resize-none bg-transparent px-3.5 pt-3 pb-1 font-sans text-base leading-relaxed text-foreground outline-none placeholder:text-muted-foreground sm:text-sm"
          />
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept={Object.keys(ALLOWED_MIME_TYPES).join(",")}
            onChange={(event) => {
              void handleFilesSelected(event.target.files);
              event.target.value = "";
            }}
            className="hidden"
          />
          <div className="flex items-center justify-between gap-2 px-2 pb-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-muted-foreground"
              disabled={isStreaming || isUploading || pendingAttachments.length >= MAX_FILES_PER_MESSAGE}
              onClick={() => fileInputRef.current?.click()}
            >
              <IconPaperclip className="size-4" />
              {isUploading ? "Enviando..." : "Anexar"}
            </Button>
            <Button type="submit" size="sm" disabled={isStreaming || !input.trim()}>
              {isStreaming ? "Aguarde" : "Enviar"}
              <IconArrowUp className="size-4" />
            </Button>
          </div>
        </div>
        {input.length >= MAX_MESSAGE_LENGTH && (
          <p className="font-sans text-xs text-warning">
            Limite de {MAX_MESSAGE_LENGTH.toLocaleString("pt-BR")} caracteres por mensagem. Envie esta e continue na
            próxima.
          </p>
        )}
        <p className="hidden font-sans text-xs text-muted-foreground sm:block">
          Enter envia. Shift + Enter quebra a linha.
        </p>
      </form>
    </div>
  );
}
