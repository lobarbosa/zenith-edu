import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getAuthUser } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isMentor } from "@/lib/mentor";
import { ARTIFACT_TIPOS, ARTIFACT_LABELS, type ArtifactTipo } from "@/lib/agents/artifact-schemas";
import { StatusPill } from "@/components/status-pill";
import { CollapsibleSection } from "@/components/collapsible-section";
import { ProfileVersion } from "./profile-version";
import {
  ARTIFACT_STATUS_LABEL,
  ARTIFACT_STATUS_TONE,
  ArtifactVersion,
  type ArtifactRow,
} from "./artifact-version";
import { Pagination } from "@/components/pagination";
import { paginate } from "@/lib/pagination";
import { mentorMenteeStatus, profileGap } from "@/lib/mentee-status";
import { ensureJourneyState, ETAPA_ORDER } from "@/lib/agents/journey";
import { ATTACHMENTS_BUCKET } from "@/lib/attachments/limits";
import { getPreparacaoEncontro } from "@/lib/mentor-console";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { StatTile } from "@/components/stat-tile";
import { EtapaStepper } from "../../jornada/etapa-stepper";
import { Transcript } from "../transcript";
import { AdvanceButton } from "./advance-button";
import { EncontroForm } from "./encontro-form";
import { MenteeTabs, isMenteeTab, type MenteeTab } from "./mentee-tabs";
import { AcceptButton } from "./accept-button";
import { GenerateProfileButton } from "./generate-profile-button";
import { menteeDisplayName, menteeSubtitle } from "@/lib/mentees";
import { NotesForm } from "./notes-form";
import { SinalActions } from "../sinal-actions";
import {
  SinalIcone,
  SinalSeveridadePill,
  SINAL_TIPO_LABEL,
  SEVERIDADE_LABEL,
  type SinalSeveridade,
  type SinalTipo,
} from "@/components/sinal-visual";

function formatBytes(value: number) {
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(0)} KB`;
  return `${(value / (1024 * 1024)).toFixed(1)} MB`;
}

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
  const searchParams = await props.searchParams;
  const { tab: tabParam } = searchParams;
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

  // Vem do botão «Tratar na ficha» dos Sinais do Console. Só vale para um
  // sinal desta pessoa; qualquer outro id é ignorado.
  const sinalParam = typeof searchParams.sinal === "string" ? searchParams.sinal : null;
  const { data: sinalRow } = sinalParam
    ? await admin
        .from("mentor_flags")
        .select("id, tipo, severidade, descricao, criado_em, lido")
        .eq("id", sinalParam)
        .eq("mentee_id", menteeId)
        .maybeSingle()
    : { data: null };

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

  const notesPage = paginate(notes ?? [], searchParams.notas);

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
                  <>
                    {profiles.slice(0, 1).map((item) => (
                      <ProfileVersion key={item.id} item={item} />
                    ))}
                    {profiles.length > 1 && (
                      <div className="mt-8 border-t border-border">
                        <CollapsibleSection
                          title="Versões anteriores"
                          meta={`${profiles.length - 1} ${profiles.length === 2 ? "versão" : "versões"}`}
                        >
                          <div className="space-y-10">
                            {profiles.slice(1).map((item) => (
                              <div
                                key={item.id}
                                className="border-t border-border pt-8 first:border-t-0 first:pt-0"
                              >
                                <ProfileVersion item={item} />
                              </div>
                            ))}
                          </div>
                        </CollapsibleSection>
                      </div>
                    )}
                  </>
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
                <div className="border-t border-border first:border-t-0">
                  {ARTIFACT_TIPOS.map((tipo) => {
                    const versions = artifactsByTipo.get(tipo) ?? [];
                    if (versions.length === 0) return null;
                    const [latest, ...older] = versions;
                    return (
                      <CollapsibleSection
                        key={tipo}
                        title={ARTIFACT_LABELS[tipo]}
                        meta={
                          <>
                            <span>versão {latest.versao}</span>
                            <StatusPill tone={ARTIFACT_STATUS_TONE[latest.status]}>
                              {ARTIFACT_STATUS_LABEL[latest.status]}
                            </StatusPill>
                          </>
                        }
                        // Aberto só o que pede ação: rascunho esperando revisão.
                        defaultOpen={latest.status === "rascunho_agente"}
                      >
                        <ArtifactVersion tipo={tipo} item={latest} />
                        {older.length > 0 && (
                          <div className="mt-6 border-t border-border">
                            <CollapsibleSection
                              title="Versões anteriores"
                              meta={`${older.length} ${older.length === 1 ? "versão" : "versões"}`}
                            >
                              <div className="space-y-8">
                                {older.map((item) => (
                                  <div
                                    key={item.id}
                                    className="border-t border-border pt-6 first:border-t-0 first:pt-0"
                                  >
                                    <ArtifactVersion tipo={tipo} item={item} />
                                  </div>
                                ))}
                              </div>
                            </CollapsibleSection>
                          </div>
                        )}
                      </CollapsibleSection>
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
              {sinalRow && (
                <Card id="tratar-sinal" className="scroll-mt-6 border-primary/40">
                  <CardHeader>
                    <CardTitle>Sinal para tratar</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:gap-4">
                      <SinalIcone tipo={sinalRow.tipo as SinalTipo} severidade={sinalRow.severidade as SinalSeveridade} />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold text-foreground">
                            {SINAL_TIPO_LABEL[sinalRow.tipo as SinalTipo]}
                          </span>
                          <SinalSeveridadePill severidade={sinalRow.severidade as SinalSeveridade} />
                          {sinalRow.lido && <StatusPill tone="neutral">Já lido</StatusPill>}
                        </div>
                        <p className="mt-1 text-sm text-foreground">{sinalRow.descricao as string}</p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          Registrado em {formatDate(sinalRow.criado_em as string)}. Escreva abaixo o que você vai fazer
                          com isso; a nota fica no registro desta pessoa.
                        </p>
                      </div>
                      {!sinalRow.lido && <SinalActions flagId={sinalRow.id as string} />}
                    </div>
                  </CardContent>
                </Card>
              )}
              <Card>
                <CardHeader>
                  <CardTitle>Notas</CardTitle>
                </CardHeader>
                <CardContent>
                  {!notes || notes.length === 0 ? (
                    <p className="mb-6 text-sm text-muted-foreground">Nenhuma nota ainda.</p>
                  ) : (
                    <ul id="notas" className="scroll-mt-6 space-y-4">
                      {notesPage.items.map((note) => (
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
                  <Pagination
                    page={notesPage}
                    pathname={`/mentor/${menteeId}`}
                    searchParams={searchParams}
                    param="notas"
                    anchor="notas"
                    label="notas"
                  />
                  <div className="mt-6">
                    <NotesForm
                      menteeId={menteeId}
                      etapaAtual={journey?.etapa_atual ?? null}
                      sinal={
                        sinalRow && !sinalRow.lido
                          ? {
                              id: sinalRow.id as string,
                              textoInicial: `Sinal (${SINAL_TIPO_LABEL[sinalRow.tipo as SinalTipo]}, severidade ${SEVERIDADE_LABEL[sinalRow.severidade as SinalSeveridade].toLowerCase()}): ${sinalRow.descricao}\n\nTratamento: `,
                            }
                          : null
                      }
                    />
                  </div>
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
                      <div className="space-y-2">
                        <AdvanceButton menteeId={menteeId} label={`Avançar para ${nextEtapa}`} />
                        <p className="text-xs text-muted-foreground">
                          A etapa abre sozinha quando todos os mapas de {journey!.etapa_atual} estiverem validados. Use este botão só para corrigir uma etapa já validada.
                        </p>
                      </div>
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
