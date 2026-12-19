"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

type Decisao = "convidado" | "nao_seguir" | null;

// Decisão do mentor sobre o lead: convidar para o Executive Diagnostic ou não
// seguir (com motivo opcional). Quem já foi decidido mostra o resultado e o
// botão de desfazer.
export function LeadDecisao({
  leadId,
  decisao,
  motivo,
}: {
  leadId: string;
  decisao: Decisao;
  motivo: string | null;
}) {
  const router = useRouter();
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [pedindoMotivo, setPedindoMotivo] = useState(false);
  const [texto, setTexto] = useState("");

  async function enviar(nova: Decisao, motivoNovo?: string) {
    setEnviando(true);
    setErro(null);
    try {
      const resposta = await fetch("/api/mentor/leads/decidir", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ leadId, decisao: nova, motivo: motivoNovo }),
      });
      if (resposta.ok) {
        setPedindoMotivo(false);
        setTexto("");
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

  if (decisao) {
    return (
      <div className="space-y-2 pt-2">
        <p className="text-sm text-foreground">
          {decisao === "convidado" ? "Convidado para o Executive Diagnostic." : "Decidido não seguir."}
          {decisao === "nao_seguir" && motivo ? <span className="text-muted-foreground"> Motivo: {motivo}</span> : null}
        </p>
        <Button onClick={() => enviar(null)} disabled={enviando} size="sm" variant="outline">
          Desfazer decisão
        </Button>
        {erro && <p className="text-xs text-destructive">{erro}</p>}
      </div>
    );
  }

  return (
    <div className="space-y-2 pt-2">
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => enviar("convidado")} disabled={enviando} size="sm">
          Convidar para o Diagnostic
        </Button>
        <Button onClick={() => setPedindoMotivo(true)} disabled={enviando || pedindoMotivo} size="sm" variant="outline">
          Não seguir
        </Button>
      </div>
      {pedindoMotivo && (
        <div className="space-y-2">
          <label className="block text-xs text-muted-foreground" htmlFor={`motivo-${leadId}`}>
            Motivo (opcional, até 300 caracteres)
          </label>
          <textarea
            id={`motivo-${leadId}`}
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            maxLength={300}
            rows={2}
            className="w-full rounded-md border border-border bg-background p-2 text-sm"
          />
          <div className="flex gap-2">
            <Button onClick={() => enviar("nao_seguir", texto)} disabled={enviando} size="sm">
              Confirmar
            </Button>
            <Button onClick={() => setPedindoMotivo(false)} disabled={enviando} size="sm" variant="outline">
              Cancelar
            </Button>
          </div>
        </div>
      )}
      <p className="text-xs text-muted-foreground">
        Convidar registra que você chamou a pessoa; o contato é seu, pelo e-mail acima. O aceite no
        programa vem depois do diagnóstico e do perfil validado.
      </p>
      {erro && <p className="text-xs text-destructive">{erro}</p>}
    </div>
  );
}
