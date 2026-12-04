"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

type Step = {
  total: number;
  titulo: string;
  acao: "atualizado" | "criado" | "sem_mudanca";
  trechos: number;
};

export function SyncPlaybooksButton() {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [steps, setSteps] = useState<Step[]>([]);
  const [isDone, setIsDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // O servidor atualiza um playbook por chamada (o limite do serviço de
  // embeddings é por minuto); quem percorre a lista é este botão.
  async function handleClick() {
    setIsSubmitting(true);
    setError(null);
    setIsDone(false);
    setSteps([]);

    const done: Step[] = [];
    let total = 1;

    try {
      for (let indice = 0; indice < total; indice++) {
        const response = await fetch("/api/knowledge/sync-playbooks", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ indice }),
        });
        if (!response.ok) {
          setError(await response.text());
          break;
        }
        const step = (await response.json()) as Step;
        total = step.total;
        done.push(step);
        setSteps([...done]);
      }
      if (done.length === total) setIsDone(true);
    } catch {
      setError("Não foi possível falar com o servidor. Clique de novo para continuar de onde parou.");
    }

    setIsSubmitting(false);
  }

  const total = steps[0]?.total;
  const alterados = steps.filter((step) => step.acao !== "sem_mudanca").length;
  const trechos = steps.reduce((sum, step) => sum + step.trechos, 0);

  return (
    <div className="space-y-3">
      <Button onClick={handleClick} disabled={isSubmitting} variant="outline">
        {isSubmitting
          ? total
            ? `Atualizando ${Math.min(steps.length + 1, total)} de ${total}...`
            : "Atualizando..."
          : "Atualizar playbooks"}
      </Button>
      {isSubmitting && (
        <p className="text-sm text-muted-foreground">
          Pode levar alguns minutos. Mantenha esta página aberta.
        </p>
      )}
      {isDone && (
        <p className="text-sm text-good">
          {steps.length} playbooks conferidos, {alterados} atualizados. {trechos} trechos
          disponíveis para os copilotos.
        </p>
      )}
      {error && (
        <p className="text-sm text-destructive">
          {steps.length > 0 && total ? `${steps.length} de ${total} concluídos. ` : ""}
          {error}
        </p>
      )}
    </div>
  );
}
