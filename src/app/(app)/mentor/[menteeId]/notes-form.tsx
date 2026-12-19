"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

const ETAPAS = ["FIND", "UNDERSTAND", "CREATE", "LEAD", "INFLUENCE", "MOVE"];

export type SinalParaNota = { id: string; textoInicial: string };

// Com `sinal`, a nota nasce do sinal que o mentor veio tratar: o texto já traz
// o que o agente registrou, e salvar a nota pode marcar o sinal como lido.
export function NotesForm({
  menteeId,
  etapaAtual,
  sinal = null,
}: {
  menteeId: string;
  etapaAtual: string | null;
  sinal?: SinalParaNota | null;
}) {
  const router = useRouter();
  const [conteudo, setConteudo] = useState(sinal?.textoInicial ?? "");
  const [marcarLido, setMarcarLido] = useState(true);
  const [etapa, setEtapa] = useState(etapaAtual ?? ETAPAS[0]);
  const [visivelAoMentorado, setVisivelAoMentorado] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (conteudo.trim().length === 0) {
      setError("O conteúdo é obrigatório.");
      return;
    }
    setIsSubmitting(true);
    setError(null);

    const response = await fetch("/api/mentor/notes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ menteeId, etapa, conteudo: conteudo.trim(), visivelAoMentorado }),
    });

    if (response.ok) {
      if (sinal && marcarLido) {
        await fetch("/api/mentor/flags", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ flagId: sinal.id }),
        }).catch(() => null);
      }
      setConteudo("");
      setVisivelAoMentorado(false);
      router.refresh();
      setIsSubmitting(false);
      return;
    }

    setError(await response.text());
    setIsSubmitting(false);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <textarea
        value={conteudo}
        onChange={(event) => setConteudo(event.target.value)}
        placeholder={sinal ? "O que você fez ou vai fazer sobre este sinal..." : "Nota após o encontro..."}
        rows={3}
        disabled={isSubmitting}
        className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
      />
      <div className="flex flex-wrap items-center gap-4">
        <select
          value={etapa}
          onChange={(event) => setEtapa(event.target.value)}
          disabled={isSubmitting}
          className="rounded-md border border-input bg-background px-2 py-1.5 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
        >
          {ETAPAS.map((e) => (
            <option key={e} value={e}>
              {e}
            </option>
          ))}
        </select>
        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          <input
            type="checkbox"
            checked={visivelAoMentorado}
            onChange={(event) => setVisivelAoMentorado(event.target.checked)}
            disabled={isSubmitting}
          />
          Visível ao mentorado
        </label>
        {sinal && (
          <label className="flex items-center gap-2 text-sm text-muted-foreground">
            <input
              type="checkbox"
              checked={marcarLido}
              onChange={(event) => setMarcarLido(event.target.checked)}
              disabled={isSubmitting}
            />
            Marcar o sinal como lido ao salvar
          </label>
        )}
        <Button type="submit" size="sm" disabled={isSubmitting}>
          {isSubmitting ? "Salvando..." : "Salvar nota"}
        </Button>
      </div>
      {error && <p className="text-xs text-destructive">{error}</p>}
    </form>
  );
}
