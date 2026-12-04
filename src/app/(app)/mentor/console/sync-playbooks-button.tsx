"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

type Result = { titulo: string; acao: "atualizado" | "criado"; trechos: number }[];

export function SyncPlaybooksButton() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleClick() {
    setIsSubmitting(true);
    setError(null);
    setResult(null);

    try {
      const response = await fetch("/api/knowledge/sync-playbooks", { method: "POST" });
      if (!response.ok) {
        setError(await response.text());
      } else {
        setResult(((await response.json()) as { playbooks: Result }).playbooks);
      }
    } catch {
      setError("Não foi possível falar com o servidor. Tente de novo.");
    }

    setIsSubmitting(false);
  }

  return (
    <div className="space-y-3">
      <Button onClick={handleClick} disabled={isSubmitting} variant="outline">
        {isSubmitting ? "Atualizando — pode levar um minuto..." : "Atualizar playbooks"}
      </Button>
      {result && (
        <p className="text-sm text-good">
          {result.length} playbooks atualizados, {result.reduce((sum, p) => sum + p.trechos, 0)}{" "}
          trechos disponíveis para os copilotos.
        </p>
      )}
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
