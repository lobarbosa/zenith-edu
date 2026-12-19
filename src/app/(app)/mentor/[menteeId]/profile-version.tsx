import { ExecutiveProfileSchema } from "@/lib/agents/executive-profile-schema";
import { ProfileDetail } from "@/components/profile-detail";
import { StatusPill } from "@/components/status-pill";
import { ReviewActions } from "../review-actions";

const STATUS_LABEL = { rascunho_agente: "Rascunho do agente", validado: "Validado", rejeitado: "Rejeitado" };
const STATUS_TONE = { rascunho_agente: "warning", validado: "good", rejeitado: "bad" } as const;

type ProfileRow = {
  id: string;
  version: number;
  status: string;
  perfil: unknown;
  motivo_rejeicao: string | null;
};

// Uma versão do Perfil Executivo na ficha do mentor: cabeçalho com o status,
// as ações de revisão quando é rascunho, e o conteúdo.
export function ProfileVersion({ item }: { item: ProfileRow }) {
  const parsed = ExecutiveProfileSchema.safeParse(item.perfil);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <p className="text-sm font-semibold text-foreground">versão {item.version}</p>
          <StatusPill tone={STATUS_TONE[item.status as keyof typeof STATUS_TONE]}>
            {STATUS_LABEL[item.status as keyof typeof STATUS_LABEL]}
          </StatusPill>
        </div>
        {item.status === "rascunho_agente" && <ReviewActions profileId={item.id} />}
      </div>
      {item.status === "rejeitado" && item.motivo_rejeicao && (
        <p className="text-sm text-bad">Motivo da rejeição: {item.motivo_rejeicao}</p>
      )}
      {parsed.success ? (
        <ProfileDetail perfil={parsed.data} audiencia="mentor" />
      ) : (
        <p className="text-sm text-destructive">
          Este registro não bate com o schema esperado — não valide sem checar manualmente.
        </p>
      )}
    </div>
  );
}
