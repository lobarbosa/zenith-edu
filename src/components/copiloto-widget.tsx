"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { IconClose, IconExpand } from "@/components/icons";
import { createClient } from "@/lib/supabase/client";
import { CopilotoChat } from "@/app/(app)/copiloto/copiloto-chat";
import { ConsentForm } from "@/components/consent-form";
import { CONSENT_COLUMNS, hasConsent } from "@/lib/consent";
import { conversationStarters } from "@/lib/chat-starters";

type Message = { role: "user" | "assistant"; content: string; agentKey?: string };

const HISTORY_LIMIT = 40;

// A tela /copiloto já é a conversa inteira, e o diagnóstico é um fluxo
// fechado de 8 blocos que não admite um segundo agente por cima.
const HIDDEN_ON = ["/copiloto", "/diagnostico"];

function ChatBubbleIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
    </svg>
  );
}

export function CopilotoWidget() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[] | null>(null);
  const [consented, setConsented] = useState<boolean | null>(null);
  const [starters, setStarters] = useState<string[]>([]);
  const panelRef = useRef<HTMLDivElement>(null);
  const fabRef = useRef<HTMLButtonElement>(null);

  // Carrega uma vez, na primeira abertura: o layout roda em toda navegação e
  // não pode pagar essa query. RLS já escopa as linhas ao próprio mentorado.
  useEffect(() => {
    if (!open || messages !== null) return;
    let cancelled = false;

    void (async () => {
      const supabase = createClient();
      // O consentimento vem na mesma ida: RLS devolve só a linha da própria
      // pessoa. /api/chat recusa sem ele — o painel pede antes.
      const [{ data }, { data: consentimento }, { data: profile }] = await Promise.all([
        supabase
          .from("messages")
          .select("role, content, agent_key")
          .not("conversation_id", "is", null)
          .order("created_at", { ascending: false })
          .limit(HISTORY_LIMIT),
        supabase.from("mentees").select(CONSENT_COLUMNS).maybeSingle(),
        // Os gaps do perfil validado viram ponto de partida da primeira conversa.
        supabase
          .from("executive_profiles")
          .select("perfil")
          .eq("status", "validado")
          .order("version", { ascending: false })
          .limit(1)
          .maybeSingle(),
      ]);

      if (cancelled) return;
      setConsented(hasConsent(consentimento));
      setStarters(conversationStarters(profile?.perfil));
      setMessages(
        (data ?? [])
          .slice()
          .reverse()
          .map((m: { role: string; content: string; agent_key: string | null }) => ({
            role: m.role as "user" | "assistant",
            content: m.content,
            agentKey: m.agent_key ?? undefined,
          }))
      );
    })();

    return () => {
      cancelled = true;
    };
  }, [open, messages]);

  // O botão some enquanto o painel está aberto (o fechar fica no cabeçalho);
  // ao fechar, o foco volta para ele depois que reaparece.
  const wasOpen = useRef(false);
  useEffect(() => {
    if (!open && wasOpen.current) fabRef.current?.focus();
    wasOpen.current = open;
  }, [open]);

  useEffect(() => {
    if (!open) return;
    panelRef.current?.focus();

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  if (HIDDEN_ON.some((path) => pathname === path || pathname.startsWith(`${path}/`))) {
    return null;
  }

  const close = () => setOpen(false);

  return (
    <>
      {/* z-40 fica abaixo do menu off-canvas (z-50): com o menu aberto, o
          widget não disputa o toque nem cobre o foco dentro do drawer. */}
      {!open && (
        <button
          ref={fabRef}
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Abrir copiloto"
          aria-expanded={false}
          className="fixed bottom-6 right-6 z-40 flex h-[52px] min-w-[52px] items-center justify-center gap-2 rounded-full bg-primary px-4 font-sans text-sm font-medium text-primary-foreground shadow-lg outline-none transition-opacity hover:opacity-95 focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          <ChatBubbleIcon />
          <span className="hidden sm:inline">Copiloto</span>
        </button>
      )}

      {open && (
        <div
          ref={panelRef}
          tabIndex={-1}
          role="dialog"
          aria-label="Conversa com o copiloto"
          // No celular o painel é a tela inteira: 380px flutuando sobre 390px
          // deixava uma moldura inútil e o campo colado no botão de fechar.
          className="fixed inset-0 z-40 flex flex-col overflow-hidden bg-card outline-none sm:inset-auto sm:bottom-6 sm:right-6 sm:h-[min(680px,calc(100dvh-3rem))] sm:w-[420px] sm:rounded-xl sm:border sm:border-border sm:shadow-xl"
        >
          <div className="flex flex-none items-center justify-between gap-2 border-b border-border py-3 pl-4 pr-2">
            <div className="min-w-0">
              <p className="font-serif text-lg font-normal leading-tight text-foreground">Copiloto</p>
              <p className="mt-0.5 font-sans text-xs text-muted-foreground">
                As etapas abrem conforme você avança com o mentor.
              </p>
            </div>
            <div className="flex flex-none items-center">
              <Link
                href="/copiloto"
                onClick={close}
                aria-label="Abrir a conversa em tela cheia"
                title="Abrir em tela cheia"
                className="hidden size-11 items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 sm:flex"
              >
                <IconExpand className="size-[18px]" />
              </Link>
              <button
                type="button"
                onClick={close}
                aria-label="Fechar copiloto"
                title="Fechar"
                className="flex size-11 items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
              >
                <IconClose className="size-[18px]" />
              </button>
            </div>
          </div>

          {messages === null ? (
            <p className="px-4 py-5 font-sans text-sm text-muted-foreground">Carregando a conversa...</p>
          ) : !consented ? (
            <div className="overflow-y-auto px-4 py-4">
              <ConsentForm idPrefix="widget" onDone={() => setConsented(true)} />
            </div>
          ) : (
            <CopilotoChat initialMessages={messages} variant="panel" starters={starters} />
          )}
        </div>
      )}
    </>
  );
}
