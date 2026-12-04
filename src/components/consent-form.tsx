"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { ConsentCheckbox } from "@/components/consent-checkbox";

// A porta do copiloto para quem ainda não tem consentimento registrado na
// versão em vigor — quem concluiu o diagnóstico antes de o passo existir, ou
// quem consentiu com um texto anterior.
export function ConsentForm({ idPrefix, onDone }: { idPrefix: string; onDone?: () => void }) {
  const router = useRouter();
  const [consent, setConsent] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setIsSubmitting(true);
    setError(null);

    const response = await fetch("/api/mentee/consentimento", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ consentimento: consent }),
    });

    if (!response.ok) {
      setError(await response.text());
      setIsSubmitting(false);
      return;
    }

    setIsSubmitting(false);
    onDone?.();
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <p className="text-sm text-muted-foreground">
        As conversas com o copiloto tratam de assuntos sensíveis — remuneração, liderança, a
        sua relação com a empresa. Antes de continuar, autorize o tratamento desses dados.
      </p>
      <ConsentCheckbox id={`${idPrefix}-consentimento`} checked={consent} onChange={setConsent} />
      <Button type="submit" disabled={isSubmitting}>
        {isSubmitting ? "Registrando..." : "Autorizar e continuar"}
      </Button>
      {error && <p className="text-sm text-destructive">{error}</p>}
    </form>
  );
}
