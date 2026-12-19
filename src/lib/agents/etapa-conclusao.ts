import { ARTIFACT_ETAPA, ARTIFACT_TIPOS, type ArtifactTipo } from "./artifact-schemas";
import { ETAPA_ORDER } from "./journey";

export function proximaEtapa(etapa: string): string | null {
  const indice = ETAPA_ORDER.indexOf(etapa as (typeof ETAPA_ORDER)[number]);
  if (indice === -1 || indice === ETAPA_ORDER.length - 1) return null;
  return ETAPA_ORDER[indice + 1];
}

// Etapa concluída = todo mapa dela tem a versão mais recente validada pelo
// mentor. Uma versão antiga validada não conta se a nova ainda está em revisão.
export function etapaConcluida(
  etapa: string,
  statusMaisRecentePorTipo: ReadonlyMap<ArtifactTipo, string>
): boolean {
  const tipos = ARTIFACT_TIPOS.filter((tipo) => ARTIFACT_ETAPA[tipo] === etapa);
  return (
    tipos.length > 0 &&
    tipos.every((tipo) => statusMaisRecentePorTipo.get(tipo) === "validado_mentor")
  );
}
