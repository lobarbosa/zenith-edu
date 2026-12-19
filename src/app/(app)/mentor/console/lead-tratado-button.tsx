"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

export function LeadTratadoButton({ leadId, tratado }: { leadId: string; tratado: boolean }) {
  const router = useRouter();
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function alternar() {
    setEnviando(true);
    setErro(null);
    try {
      const resposta = await fetch("/api/mentor/leads/tratar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ leadId, tratado: !tratado }),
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
      <Button onClick={alternar} disabled={enviando} size="sm" variant={tratado ? "outline" : "default"}>
        {tratado ? "Desmarcar como tratado" : "Já tratei"}
      </Button>
      {erro && <p className="text-xs text-destructive">{erro}</p>}
    </div>
  );
}
