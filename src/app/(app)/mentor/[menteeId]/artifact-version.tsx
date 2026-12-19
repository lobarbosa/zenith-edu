import type { ArtifactTipo } from "@/lib/agents/artifact-schemas";
import { ArtifactDetail } from "@/components/artifact-detail";
import { StatusPill } from "@/components/status-pill";
import { ReviewActions } from "../review-actions";

export const ARTIFACT_STATUS_LABEL = {
  rascunho_agente: "Rascunho do agente",
  validado_mentor: "Validado",
  rejeitado: "Rejeitado",
};
export const ARTIFACT_STATUS_TONE = {
  rascunho_agente: "warning",
  validado_mentor: "good",
  rejeitado: "bad",
} as const;

export type ArtifactRow = {
  id: string;
  tipo: ArtifactTipo;
  versao: number;
  status: "rascunho_agente" | "validado_mentor" | "rejeitado";
  conteudo: unknown;
  criado_em: string;
  validado_em: string | null;
  motivo_rejeicao: string | null;
};

// Uma versão de um artefato na ficha do mentor.
export function ArtifactVersion({ tipo, item }: { tipo: ArtifactTipo; item: ArtifactRow }) {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <p className="text-sm text-foreground">versão {item.versao}</p>
          <StatusPill tone={ARTIFACT_STATUS_TONE[item.status]}>
            {ARTIFACT_STATUS_LABEL[item.status]}
          </StatusPill>
        </div>
        {item.status === "rascunho_agente" && <ReviewActions artifactId={item.id} />}
      </div>
      {item.status === "rejeitado" && item.motivo_rejeicao && (
        <p className="text-sm text-bad">Motivo da rejeição: {item.motivo_rejeicao}</p>
      )}
      <ArtifactDetail tipo={tipo} conteudo={item.conteudo} />
    </div>
  );
}
