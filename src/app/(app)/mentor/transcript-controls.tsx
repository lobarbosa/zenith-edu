"use client";

import { Button } from "@/components/ui/button";

// Abre ou fecha todos os blocos da transcrição de uma vez. Os blocos são
// <details> nativos: aqui só se troca o atributo `open`.
export function TranscriptControls({ targetId }: { targetId: string }) {
  function alternar(abrir: boolean) {
    document.getElementById(targetId)?.querySelectorAll("details").forEach((d) => {
      d.open = abrir;
    });
  }

  return (
    <div className="flex gap-2">
      <Button type="button" size="sm" variant="outline" onClick={() => alternar(true)}>
        Abrir todos
      </Button>
      <Button type="button" size="sm" variant="outline" onClick={() => alternar(false)}>
        Fechar todos
      </Button>
    </div>
  );
}
