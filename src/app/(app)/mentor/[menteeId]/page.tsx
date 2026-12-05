import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getAuthUser } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isMentor } from "@/lib/mentor";
import { ExecutiveProfileSchema } from "@/lib/agents/executive-profile-schema";
import { ARTIFACT_TIPOS, ARTIFACT_LABELS, type ArtifactTipo } from "@/lib/agents/artifact-schemas";
import { StatusPill } from "@/components/status-pill";
import { ArtifactDetail } from "@/components/artifact-detail";
import { mentorMenteeStatus, profileGap } from "@/lib/mentee-status";
import { ensureJourneyState, ETAPA_ORDER } from "@/lib/agents/journey";
import { ATTACHMENTS_BUCKET } from "@/lib/attachments/limits";
import { getPreparacaoEncontro } from "@/lib/mentor-console";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { StatTile } from "@/components/stat-tile";
import { EtapaStepper } from "../../jornada/etapa-stepper";
import { ProfileDetail } from "@/components/profile-detail";
import { ReviewActions } from "../review-actions";
import { Transcript } from "../transcript";
import { AdvanceButton } from "./advance-button";
import { EncontroForm } from "./encontro-form";
import { MenteeTabs, isMenteeTab, type MenteeTab } from "./mentee-tabs";
import { AcceptButton } from "./accept-button";
import { GenerateProfileButton } from "./generate-profile-button";
import { menteeDisplayName, menteeSubtitle } from "@/lib/mentees";
import { NotesForm } from "./notes-form";

function formatBytes(value: number) {
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(0)} KB`;
  return `${(value / (1024 * 1024)).toFixed(1)} MB`;
}

type ArtifactRow = {
  id: string;
  tipo: ArtifactTipo;
  versao: number;
  status: "rascunho_agente" | "validado_mentor" | "rejeitado";
  conteudo: unknown;
  criado_em: string;
  validado_em: string | null;
  motivo_rejeicao: string | null;
};

const ARTIFACT_STATUS_LABEL = {
  rascunho_agente: "Rascunho do agente",
  validado_mentor: "Validado",
  rejeitado: "Rejeitado",
};
const ARTIFACT_STATUS_TONE = {
  rascunho_agente: "warning",
  validado_mentor: "good",
  rejeitado: "bad",
} as const;

const STATUS_LABEL = { rascunho_agente: "Rascunho do agente", validado: "Validado", rejeitado: "Rejeitado" };
const STATUS_TONE = { rascunho_agente: "warning", validado: "good", rejeitado: "bad" } as const;

function anosDesde(ano: number | null) {
  if (!ano) return null;
  const anos = new Date().getFullYear() - ano;
  return `${ano} · ${anos} ${anos === 1 ? "ano" : "anos"}`;
}

function formatNascimento(value: string | null) {
  if (!value) return null;
  const nascimento = new Date(`${value}T00:00:00Z`);
  const hoje = new Date();
  let idade = hoje.getUTCFullYear() - nascimento.getUTCFullYear();
  const mesDia = hoje.getUTCMonth() * 100 + hoje.getUTCDate();
  const mesDiaNascimento = nascimento.getUTCMonth() * 100 + nascimento.getUTCDate();
  if (mesDia < mesDiaNascimento) idade -= 1;
  return `${nascimento.toLocaleDateString("pt-BR", { timeZone: "UTC" })} · ${idade} anos`;
}

function formatDate(value: string | null) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default async function MenteeDetailPage(props: PageProps<"/mentor/[menteeId]">) {
  const { menteeId } = await props.params;
  const { tab: tabParam } = await props.searchParams;
  const tab: MenteeTab = isMenteeTab(typeof tabParam === "string" ? tabParam : undefined)
    ? (tabParam as MenteeTab)
    : "perfil";

  const user = await getAuthUser();

  // O proxy.ts já faz essa checagem antes de chegar aqui — é só uma
  // camada de UX. Esta é a checagem que decide se o client admin é usado.
  if (!user || !isMentor(user.email)) {
    redirect("/");
  }

  const admin = createAdminClient();

  const { data: mentee } = await admin
    .from("mentees")
    .select(
      "id, email, created_at, papel, aceito_em, nome, sobrenome, data_nascimento, cargo, empresa, linkedin, telefone, carreira_inicio_ano, consentimento_em, consentimento_versao, cohorts(nome)"
    )
    .eq("id", menteeId)
    .maybeSingle();

  if (!mentee) {
    notFound();
  }

  const aceito = mentee.papel !== "prospect";
  const turma = (Array.isArray(mentee.cohorts) ? mentee.cohorts[0] : mentee.cohorts)?.nome ?? null;

  // Fica no painel lateral, não em mais uma seção empilhada: é consulta de
  // um segundo antes do encontro, não conteúdo pra ler.
  const identificacao: { label: string; value: string | null }[] = [
    { label: "E-mail", value: mentee.email },
    { label: "Nascimento", value: formatNascimento(mentee.data_nascimento) },
    { label: "Carreira desde", value: anosDesde(mentee.carreira_inicio_ano) },
    { label: "LinkedIn", value: mentee.linkedin },
    { label: "Telefone", value: mentee.telefone },
    {
      label: "Consentimento",
      value: mentee.consentimento_em
        ? `${formatDate(mentee.consentimento_em)} · versão ${mentee.consentimento_versao ?? "—"}`
        : "não registrado",
    },
  ];

  // Esta é a tela mais pesada do produto — a que o mentor abre antes de cada
  // encontro — e as sete consultas abaixo eram aguardadas uma a uma, embora
  // todas dependam só de menteeId (e de `aceito`, que já saiu da linha de
  // mentees). Sete round-trips enfileirados viraram um.
  const [
    { data: session },
    journey,
    preparacao,
    { data: notes },
    { data: profiles },
    { data: artifactRows },
    { data: attachmentRows },
  ] = await Promise.all([
    admin
      .from("diagnostic_sessions")
      .select(
        "id, status, current_block, started_at, completed_at, input_tokens, output_tokens, custo_usd"
      )
      .eq("mentee_id", menteeId)
      .order("started_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    // Só cria o estado da jornada de quem já foi aceito: abrir a tela de um
    // prospect não pode ser o que coloca ele em FIND.
    aceito ? ensureJourneyState(admin, menteeId) : Promise.resolve(null),
    getPreparacaoEncontro(admin, menteeId),
    admin
      .from("mentor_notes")
      .select("id, etapa, conteudo, visivel_ao_mentorado, criado_em")
      .eq("mentee_id", menteeId)
      .order("criado_em", { ascending: false }),
    admin
      .from("executive_profiles")
      .select("id, version, status, perfil, created_at, validated_at, motivo_rejeicao")
      .eq("mentee_id", menteeId)
      .order("version", { ascending: false }),
    admin
      .from("artifacts")
      .select("id, tipo, versao, status, conteudo, criado_em, validado_em, motivo_rejeicao")
      .eq("mentee_id", menteeId)
      .order("versao", { ascending: false }),
    // Anexos: privados ao mentorado, o mentor enxerga ao revisar aqui
    // (SPEC-AGENTS.md §12, "Visibilidade").
    admin
      .from("attachments")
      .select("id, nome_arquivo, tipo_mime, tamanho_bytes, storage_path, criado_em")
      .eq("mentee_id", menteeId)
      .order("criado_em", { ascending: false }),
  ]);

  const journeyIndex = journey
    ? ETAPA_ORDER.indexOf(journey.etapa_atual as (typeof ETAPA_ORDER)[number])
    : -1;
  const nextEtapa =
    journey && journeyIndex < ETAPA_ORDER.length - 1 ? ETAPA_ORDER[journeyIndex + 1] : null;

  // Segunda onda, a que de fato depende da primeira: a transcrição precisa do
  // id da sessão, e a URL assinada precisa da linha do anexo. A URL é gerada
  // agora — o bucket é privado, nunca URL pública.
  const [{ data: messages }, attachments] = await Promise.all([
    session
      ? admin
          .from("messages")
          .select("role, content, block")
          .eq("session_id", session.id)
          .order("created_at", { ascending: true })
      : Promise.resolve({ data: [] }),
    Promise.all(
      (attachmentRows ?? []).map(async (row) => {
        const { data: signed } = await admin.storage
          .from(ATTACHMENTS_BUCKET)
          .createSignedUrl(row.storage_path, 3600);
        return { ...row, signedUrl: signed?.signedUrl ?? null };
      })
    ),
  ]);

  const artifactsByTipo = new Map<ArtifactTipo, ArtifactRow[]>();
  for (const item of (artifactRows ?? []) as ArtifactRow[]) {
    const list = artifactsByTipo.get(item.tipo) ?? [];
    list.push(item);
    artifactsByTipo.set(item.tipo, list);
  }

  const latestProfile = profiles?.[0]
    ? { status: profiles[0].status, version: profiles[0].version }
    : null;
  const sessionState = session
    ? { status: session.status, current_block: session.current_block, completed_at: session.completed_at }
    : null;
  const status = mentorMenteeStatus(sessionState, latestProfile);
  // O que falta para haver um perfil a revisar — decide o aviso e o botão
  // de gerar na aba do perfil.
  const gap = profileGap(sessionState, latestProfile);

  return (
    <main className="shell space-y-8 px-6 py-10">
      <div>
        <Link href="/mentor" className="text-xs text-muted-foreground hover:text-foreground">
          ← Meus mentorados
        </Link>

        <div className="mt-4 flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-widest text-primary">
              {aceito ? (turma ?? "Sem turma") : "Prospect"}
            </p>
            <h1 className="font-serif text-3xl font-normal leading-tight text-foreground">
              {menteeDisplayName(mentee)}
            </h1>
            {menteeSubtitle(mentee) && (
              <p className="mt-1 text-sm text-foreground">{menteeSubtitle(mentee)}</p>
            )}
            <p className="mt-1 text-xs text-muted-foreground">
              {aceito
                ? `no programa desde ${formatDate(mentee.aceito_em ?? mentee.created_at)} · ${journey!.etapa_atual}, mês ${journey!.mes} de 6`
                : `cadastro em ${formatDate(mentee.created_at)} · ainda não aceito no programa`}
            </p>
          </div>
          <StatusPill tone={status.tone}>{status.label}</StatusPill>
        </div>
      </div>

      {aceito && journey && (
        <Card>
          <CardContent>
            <EtapaStepper
              etapaAtual={journey.etapa_atual}
              etapasLiberadas={journey.etapas_liberadas}
            />
          </CardContent>
        </Card>
      )}

      {/* Duas colunas: o que o mentor consulta (abas) à esquerda, o que ele
          opera (avançar etapa, marcar encontro, preparar) sempre à vista na
          direita. Antes eram sete seções empilhadas, quatro telas de rolagem. */}
      <div className="grid gap-6 lg:grid-cols-[1fr_300px] lg:items-start">
        <div className="min-w-0 space-y-6">
          <MenteeTabs
            menteeId={menteeId}
            active={tab}
            counts={{
              perfil: profiles?.length ?? 0,
              artefatos: (artifactRows ?? []).length,
              notas: (notes?.length ?? 0) + attachments.length,
            }}
          />

          {tab === "perfil" && gap && (
            <Card>
              <CardContent className="space-y-3">
                {gap === "gerando" ? (
                  <p className="text-sm text-muted-foreground">
                    O diagnóstico acabou de ser concluído e o perfil está sendo gerado. Recarregue
                    em alguns minutos.
                  </p>
                ) : (
                  <>
                    <p className="text-sm text-foreground">
                      {gap === "rejeitado"
                        ? "O último rascunho foi rejeitado e não há outro para revisar."
                        : "O diagnóstico foi concluído, mas o perfil não foi gerado."}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      A geração relê a transcrição do diagnóstico e cria uma versão nova, em
                      rascunho, para a sua revisão. Nada é exibido à pessoa antes de você validar.
                    </p>
                    <GenerateProfileButton
                      menteeId={menteeId}
                      label={gap === "rejeitado" ? "Gerar nova versão" : "Gerar perfil"}
                    />
                  </>
                )}
              </CardContent>
            </Card>
          )}

          {/* Sem nenhuma versão e com o aviso acima, "ainda não foi sintetizado"
              só repetiria o que o aviso já diz. */}
          {tab === "perfil" && !(gap && (!profiles || profiles.length === 0)) && (
            <Card>
              <CardContent>
                {!profiles || profiles.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Ainda não foi sintetizado.</p>
                ) : (
                  <div className="space-y-10">
                    {profiles.map((item) => {
                      const parsed = ExecutiveProfileSchema.safeParse(item.perfil);
                      return (
                        <div
                          key={item.id}
                          className="space-y-4 border-t border-border pt-8 first:border-t-0 first:pt-0"
                        >
                          <div className="flex items-center justify-between gap-3">
                            <div className="flex items-center gap-2">
                              <p className="text-sm font-semibold text-foreground">
                                versão {item.version}
                              </p>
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
                              Este registro não bate com o schema esperado — não valide sem checar
                              manualmente.
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {tab === "diagnostico" && (
            <Card>
              <CardContent>
                {!session ? (
                  <p className="text-sm text-muted-foreground">Ainda não iniciou o diagnóstico.</p>
                ) : (
                  <>
                    <div className="mb-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
                      <StatTile label="Iniciado em" value={formatDate(session.started_at)} />
                      <StatTile label="Concluído em" value={formatDate(session.completed_at)} />
                      <StatTile
                        label="Tokens"
                        value={(session.input_tokens + session.output_tokens).toLocaleString("pt-BR")}
                      />
                      <StatTile label="Custo" value={`US$ ${Number(session.custo_usd).toFixed(4)}`} />
                    </div>
                    <Transcript messages={messages ?? []} />
                  </>
                )}
              </CardContent>
            </Card>
          )}

          {tab === "artefatos" && (
            <Card>
              <CardContent>
                <div className="space-y-10">
                  {ARTIFACT_TIPOS.map((tipo) => {
                    const versions = artifactsByTipo.get(tipo) ?? [];
                    if (versions.length === 0) return null;
                    return (
                      <div key={tipo}>
                        <p className="mb-4 text-sm font-semibold text-foreground">
                          {ARTIFACT_LABELS[tipo]}
                        </p>
                        <div className="space-y-8">
                          {versions.map((item) => (
                            <div
                              key={item.id}
                              className="space-y-4 border-t border-border pt-6 first:border-t-0 first:pt-0"
                            >
                              <div className="flex items-center justify-between gap-3">
                                <div className="flex items-center gap-2">
                                  <p className="text-sm text-foreground">versão {item.versao}</p>
                                  <StatusPill tone={ARTIFACT_STATUS_TONE[item.status]}>
                                    {ARTIFACT_STATUS_LABEL[item.status]}
                                  </StatusPill>
                                </div>
                                {item.status === "rascunho_agente" && (
                                  <ReviewActions artifactId={item.id} />
                                )}
                              </div>
                              {item.status === "rejeitado" && item.motivo_rejeicao && (
                                <p className="text-sm text-bad">
                                  Motivo da rejeição: {item.motivo_rejeicao}
                                </p>
                              )}
                              <ArtifactDetail tipo={tipo} conteudo={item.conteudo} />
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                  {(artifactRows ?? []).length === 0 && (
                    <p className="text-sm text-muted-foreground">
                      Nenhum artefato gerado ainda. Eles nascem das conversas do mentorado com o
                      copiloto.
                    </p>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {tab === "notas" && (
            <>
              <Card>
                <CardHeader>
                  <CardTitle>Notas</CardTitle>
                </CardHeader>
                <CardContent>
                  {!notes || notes.length === 0 ? (
                    <p className="mb-6 text-sm text-muted-foreground">Nenhuma nota ainda.</p>
                  ) : (
                    <ul className="mb-6 space-y-4">
                      {notes.map((note) => (
                        <li
                          key={note.id}
                          className="border-t border-border pt-4 first:border-t-0 first:pt-0"
                        >
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
                              {note.etapa ?? "—"}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              {formatDate(note.criado_em)}
                            </span>
                            {note.visivel_ao_mentorado && (
                              <StatusPill tone="good">Visível ao mentorado</StatusPill>
                            )}
                          </div>
                          <p className="mt-1 text-sm text-foreground">{note.conteudo}</p>
                        </li>
                      ))}
                    </ul>
                  )}
                  <NotesForm menteeId={menteeId} etapaAtual={journey?.etapa_atual ?? null} />
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Anexos</CardTitle>
                </CardHeader>
                <CardContent>
                  {attachments.length === 0 ? (
                    <p className="text-sm text-muted-foreground">Nenhum arquivo enviado ainda.</p>
                  ) : (
                    <ul className="divide-y divide-border">
                      {attachments.map((attachment) => (
                        <li key={attachment.id} className="flex items-center justify-between gap-4 py-3">
                          <div className="min-w-0">
                            <p className="truncate text-sm text-foreground">
                              {attachment.nome_arquivo}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {formatBytes(attachment.tamanho_bytes)} ·{" "}
                              {formatDate(attachment.criado_em)}
                            </p>
                          </div>
                          {attachment.signedUrl && (
                            <a
                              href={attachment.signedUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="flex-none rounded-sm text-sm font-medium text-primary outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring/50"
                            >
                              Abrir
                            </a>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </CardContent>
              </Card>
            </>
          )}
        </div>

        <aside className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Conduzir</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {!aceito || !journey ? (
                <AcceptButton menteeId={menteeId} />
              ) : (
                <>
                  <div>
                    {nextEtapa ? (
                      <AdvanceButton menteeId={menteeId} label={`Avançar para ${nextEtapa}`} />
                    ) : (
                      <p className="text-xs text-muted-foreground">
                        Já está na última etapa (MOVE).
                      </p>
                    )}
                  </div>
                  <div className="border-t border-border pt-6">
                    <EncontroForm menteeId={menteeId} proximoEncontro={journey.proximo_encontro} />
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Quem é</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="space-y-3 text-sm">
                {identificacao.map(({ label, value }) => (
                  <div key={label}>
                    <dt className="text-xs uppercase tracking-widest text-muted-foreground">
                      {label}
                    </dt>
                    <dd className="truncate text-foreground">{value ?? "—"}</dd>
                  </div>
                ))}
              </dl>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Preparação de encontro</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                {preparacao.ultimaNotaEm
                  ? `Desde a última nota (${formatDate(preparacao.ultimaNotaEm)}): ${preparacao.novosArtefatos} artefato(s) novo(s), etapa atual ${preparacao.etapaAtual ?? "—"}.`
                  : `Nenhuma nota registrada ainda: ${preparacao.novosArtefatos} artefato(s) desde o início, etapa atual ${preparacao.etapaAtual ?? "—"}.`}
              </p>
            </CardContent>
          </Card>
        </aside>
      </div>
    </main>
  );
}
