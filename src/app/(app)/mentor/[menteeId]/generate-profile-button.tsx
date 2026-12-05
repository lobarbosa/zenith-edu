"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

export function GenerateProfileButton({ menteeId, label }: { menteeId: string; label: string }) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleClick() {
    setIsSubmitting(true);
    setError(null);

    try {
      const response = await fetch("/api/mentor/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ menteeId }),
      });

      if (response.ok) {
        router.refresh();
        return;
      }
      setError(await response.text());
    } catch {
      setError("Não foi possível falar com o servidor. Tente de novo.");
    }

    setIsSubmitting(false);
  }

  return (
    <div className="space-y-2">
      <Button onClick={handleClick} disabled={isSubmitting} size="sm">
        {isSubmitting ? "Gerando — pode levar alguns minutos..." : label}
      </Button>
      {error && <p className="text-xs text-destructive">{error}</p>}
    </div>
  );
}
