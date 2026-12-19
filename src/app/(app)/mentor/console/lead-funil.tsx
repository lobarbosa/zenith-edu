"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

import { FUNIL_ROTULO, FUNIL_STATUS, type FunilStatus } from "@/lib/lp-agent/funil";

type Status = FunilStatus;

const ORDEM: Status[] = [...FUNIL_STATUS];

// Acompanhamento do lead depois da triagem: em que etapa do contato ele está.
// Cada etapa é um botão; a atual fica marcada, e "Limpar" volta a não ter status.
export function LeadFunil({ leadId, status }: { leadId: string; status: Status | null }) {
  const router = useRouter();
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function marcar(nova: Status | null) {
    setEnviando(true);
    setErro(null);
    try {
      const resposta = await fetch("/api/mentor/leads/funil", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ leadId, status: nova }),
      });
      if (resposta.ok) {
        router.refresh();
        setEnviando(false);
        return;
      }
      setErro(await resposta.text());
    } catch {
      setErro("Não foi possível falar com o servidor. Tente de novo.");
    }
    setEnviando(false);
  }

  return (
    <div className="space-y-2 pt-2">
      <p className="text-xs text-muted-foreground">Funil do lead</p>
      <div className="flex flex-wrap gap-2">
        {ORDEM.map((etapa) => (
          <Button
            key={etapa}
            onClick={() => marcar(etapa)}
            disabled={enviando}
            size="sm"
            variant={status === etapa ? "default" : "outline"}
            aria-pressed={status === etapa}
          >
            {FUNIL_ROTULO[etapa]}
          </Button>
        ))}
        {status && (
          <Button onClick={() => marcar(null)} disabled={enviando} size="sm" variant="ghost">
            Limpar
          </Button>
        )}
      </div>
      {erro && <p className="text-xs text-destructive">{erro}</p>}
    </div>
  );
}
