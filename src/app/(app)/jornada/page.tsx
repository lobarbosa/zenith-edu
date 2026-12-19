import Link from "next/link";
import { createClient, getAuthUser } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireProgram } from "@/lib/mentee-access";
import { ensureJourneyState, etapaAgent } from "@/lib/agents/journey";
import { AGENT_LABELS } from "@/lib/agents/agent-labels";
import { StatTile } from "@/components/stat-tile";
import { buildEtapaAtividades } from "@/lib/agents/activities";
import { EtapaAtividadesList } from "./etapa-atividades";
import {
  ARTIFACT_TIPOS,
  ARTIFACT_LABELS,
  ARTIFACT_ETAPA,
  type ArtifactTipo,
} from "@/lib/agents/artifact-schemas";
import { StatusPill } from "@/components/status-pill";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { GenerateArtifactButton } from "./generate-artifact-button";
import { EtapaStepper } from "./etapa-stepper";

type ArtifactRow = {
  id: string;
  tipo: ArtifactTipo;
  versao: number;
  status: "rascunho_agente" | "validado_mentor" | "rejeitado";
  conteudo: unknown;
  motivo_rejeicao: string | null;
};

const STATUS_LABEL = {
  rascunho_agente: "Em revisão do mentor",
  validado_mentor: "Validado",
  rejeitado: "Rejeitado pelo mentor",
};
const STATUS_TONE = { rascunho_agente: "warning", validado_mentor: "good", rejeitado: "bad" } as const;

function formatDate(value: string) {
  return new Date(value).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" });
}

// proximo_encontro é `date` (YYYY-MM-DD, sem hora). Comparar em UTC evita o
// off-by-one que apareceria convertendo pro fuso local.
function diasAteEncontro(value: string): number {
  const alvo = Date.UTC(
    Number(value.slice(0, 4)),
    Number(value.slice(5, 7)) - 1,
    Number(value.slice(8, 10))
  );
  const hoje = new Date();
  const inicioDeHoje = Date.UTC(hoje.getUTCFullYear(), hoje.getUTCMonth(), hoje.getUTCDate());
  return Math.round((alvo - inicioDeHoje) / 86_400_000);
}

function encontroLabel(dias: number): string {
  if (dias < 0) return "Encontro passou";
  if (dias === 0) return "Hoje";
  return `${dias} ${dias === 1 ? "dia" : "dias"}`;
}

export default async function JornadaPage() {
  const supabase = await createClient();
  const user = await getAuthUser();

  const mentee = await requireProgram(supabase, user!);
  const admin = createAdminClient();
  const journey = await ensureJourneyState(admin, mentee.id);

  // As três consultas abaixo só dependem de mentee.id, e eram aguardadas em
  // série: três round-trips ao Postgres antes do primeiro byte da página.
  const [{ data: artifacts }, { data: notes }, contagens] = await Promise.all([
    supabase
      .from("artifacts")
      .select("id, tipo, versao, status, conteudo, motivo_rejeicao")
      .eq("mentee_id", mentee.id)
      .order("versao", { ascending: false }),
    // RLS (mentor_notes_select_visible, 0004_fase1_schema.sql) já filtra pra
    // visivel_ao_mentorado = true e pro próprio mentee — client comum, sem
    // precisar de admin.
    supabase
      .from("mentor_notes")
      .select("id, etapa, conteudo, criado_em")
      .eq("mentee_id", mentee.id)
      .order("criado_em", { ascending: false }),
    // Quantas trocas o mentorado teve com cada copiloto — alimenta a
    // atividade "Conversar com o X" do mapa geral. RLS já escopa.
    //
    // Isto puxava TODA linha de `messages` de conversa do mentorado, sem
    // limite, só pra contar cinco números em memória. Numa jornada de seis
    // meses são milhares de linhas transferidas em cada carregamento da
    // Jornada, pra produzir cinco inteiros. `head: true` devolve só o total
    // e nenhuma linha, e as cinco contagens vão juntas.
    Promise.all(
      Object.keys(AGENT_LABELS).map(async (agente) => {
        const { count } = await supabase
          .from("messages")
          .select("id", { count: "exact", head: true })
          .eq("agent_key", agente)
          .not("conversation_id", "is", null);
        return [agente, count ?? 0] as const;
      })
    ),
  ]);

  const mensagensPorAgente = new Map<string, number>(contagens);

  const latestByTipo = new Map<ArtifactTipo, ArtifactRow>();
  for (const item of (artifacts ?? []) as ArtifactRow[]) {
    if (!latestByTipo.has(item.tipo)) {
      latestByTipo.set(item.tipo, item);
    }
  }

  const etapasAtividades = buildEtapaAtividades({
    etapasLiberadas: journey.etapas_liberadas,
    etapaAtual: journey.etapa_atual,
    artifactByTipo: latestByTipo,
    mensagensPorAgente,
  });

  const validados = [...latestByTipo.values()].filter((a) => a.status === "validado_mentor").length;
  const daEtapa = ARTIFACT_TIPOS.filter((tipo) => ARTIFACT_ETAPA[tipo] === journey.etapa_atual);
  const daEtapaProntos = daEtapa.filter(
    (tipo) => latestByTipo.get(tipo)?.status === "validado_mentor"
  ).length;

  return (
    <main className="shell space-y-10 px-6 py-10">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-primary">Jornada</p>
        <h1 className="mb-2 font-serif text-3xl font-normal leading-tight text-foreground">
          Etapa atual: {journey.etapa_atual}
        </h1>
        <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm text-muted-foreground">
          <span>
            Mês <span className="font-medium text-foreground">{journey.mes} de 6</span>
          </span>
          <span>
            Copiloto ativo{" "}
            <span className="font-medium text-foreground">
              {AGENT_LABELS[etapaAgent(journey.etapa_atual)]}
            </span>
          </span>
          {journey.proximo_encontro && (
            <span>
              Próximo encontro{" "}
              <span className="font-medium text-foreground">
                {formatDate(journey.proximo_encontro)}
              </span>
            </span>
          )}
        </div>
        <p className="mt-3 text-sm text-muted-foreground">
          Cada etapa se conclui quando o seu mentor valida todos os mapas dela. A etapa seguinte se abre em seguida.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        <StatTile label="Artefatos validados" value={`${validados} de ${ARTIFACT_TIPOS.length}`} />
        <StatTile label="Etapas liberadas" value={`${journey.etapas_liberadas.length} de 6`} />
        {journey.proximo_encontro ? (
          <StatTile
            label="Dias até o encontro"
            value={encontroLabel(diasAteEncontro(journey.proximo_encontro))}
          />
        ) : (
          <StatTile label="Artefatos desta etapa" value={`${daEtapaProntos} de ${daEtapa.length}`} />
        )}
      </div>

      <Card>
        <CardContent className="space-y-5">
          <EtapaStepper etapaAtual={journey.etapa_atual} etapasLiberadas={journey.etapas_liberadas} />
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            <Link
              href="/copiloto"
              className="text-sm font-medium text-primary outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring/50 rounded-sm"
            >
              Conversar com o copiloto →
            </Link>
            <Link
              href="/mapas"
              className="text-sm font-medium text-primary outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring/50 rounded-sm"
            >
              Ver todos os mapas →
            </Link>
            <Link
              href="/biblioteca"
              className="text-sm font-medium text-primary outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring/50 rounded-sm"
            >
              Biblioteca →
            </Link>
          </div>
        </CardContent>
      </Card>

      {notes && notes.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Notas do mentor</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-4">
              {notes.map((note) => (
                <li key={note.id} className="border-t border-border pt-4 first:border-t-0 first:pt-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
                      {note.etapa ?? "—"}
                    </span>
                    <span className="text-xs text-muted-foreground">{formatDate(note.criado_em)}</span>
                  </div>
                  <p className="mt-1 text-sm text-foreground">{note.conteudo}</p>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Mapa geral de atividades</CardTitle>
        </CardHeader>
        <CardContent>
          <EtapaAtividadesList etapas={etapasAtividades} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Artefatos desta etapa</CardTitle>
        </CardHeader>
        <CardContent>
          {/* Resumo em duas colunas; o conteúdo inteiro de cada artefato vive
              em /mapas, que é a tela dedicada a ele. Repetir o detalhe aqui
              fazia a Jornada crescer sem fim e duplicava a leitura. */}
          <div className="grid gap-4 sm:grid-cols-2">
            {ARTIFACT_TIPOS.filter((tipo) => ARTIFACT_ETAPA[tipo] === journey.etapa_atual).map(
              (tipo) => {
                const latest = latestByTipo.get(tipo);
                const podeGerar =
                  !latest || latest.status === "validado_mentor" || latest.status === "rejeitado";

                return (
                  <div
                    key={tipo}
                    className="flex flex-col gap-3 rounded-lg border border-border p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <p className="text-sm font-semibold text-foreground">{ARTIFACT_LABELS[tipo]}</p>
                      <StatusPill tone={latest ? STATUS_TONE[latest.status] : "neutral"}>
                        {latest ? STATUS_LABEL[latest.status] : "Ainda não gerado"}
                      </StatusPill>
                    </div>

                    <p className="text-xs text-muted-foreground">
                      {latest
                        ? `${ARTIFACT_ETAPA[tipo]} · versão ${latest.versao}`
                        : "Converse com o copiloto sobre este tema e depois peça pra gerar."}
                    </p>

                    {latest?.status === "rejeitado" && latest.motivo_rejeicao && (
                      <p className="text-sm text-bad">Motivo da rejeição: {latest.motivo_rejeicao}</p>
                    )}

                    <div className="mt-auto flex flex-wrap items-center gap-4 pt-1">
                      {podeGerar && (
                        <GenerateArtifactButton
                          tipo={tipo}
                          label={latest ? "Gerar nova versão" : "Gerar"}
                        />
                      )}
                      {latest && (
                        <Link
                          href={`/mapas?tipo=${tipo}`}
                          className="rounded-sm text-sm font-medium text-primary outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring/50"
                        >
                          Abrir mapa →
                        </Link>
                      )}
                    </div>
                  </div>
                );
              }
            )}
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
