import { CollapsibleSection } from "@/components/collapsible-section";
import { Pagination } from "@/components/pagination";
import { paginate } from "@/lib/pagination";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getAuthUser } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isMentor } from "@/lib/mentor";
import { StatusPill } from "@/components/status-pill";
import { PulsoLista, PulsoResumo } from "@/components/pulso-lista";
import { SinalIcone, SinalSeveridadePill, SINAL_TIPO_LABEL } from "@/components/sinal-visual";
import { Button } from "@/components/ui/button";
import { IconArrowRight } from "@/components/icons";
import { SyncPlaybooksButton } from "./sync-playbooks-button";
import { StatTile } from "@/components/stat-tile";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { CustoLista, CustoResumo } from "@/components/custo-lista";
import {
  getSinaisNaoLidos,
  getPulsoDaTurma,
  getCustoPorMentee,
  getAlertas,
} from "@/lib/mentor-console";
import { SinalActions } from "../sinal-actions";
import { MENTEE_IDENTITY_COLUMNS } from "@/lib/mentees";
import { getLeadsDaLp } from "@/lib/lp-agent/leads";
import { LeadDecisao } from "./lead-decisao";
import { LeadFunil } from "./lead-funil";
import { LeadConversa } from "./lead-conversa";
import { FUNIL_ROTULO } from "@/lib/lp-agent/funil";

const PATH = "/mentor/console";

const LIDERA_ROTULO: Record<string, string> = { sim: "sim", nao: "não", nao_informado: "não informado" };

const dataHora = (iso: string) =>
  new Date(iso).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", dateStyle: "short", timeStyle: "short" });

export default async function MentorConsolePage(props: PageProps<"/mentor/console">) {
  const searchParams = await props.searchParams;
  const user = await getAuthUser();

  if (!user || !isMentor(user.email)) {
    redirect("/");
  }

  const admin = createAdminClient();

  const { data: mentees } = await admin
    .from("mentees")
    .select(MENTEE_IDENTITY_COLUMNS)
    .order("created_at", { ascending: true });
  const menteesLite = mentees ?? [];

  const [leadsDaLp, sinais, pulsoDaTurma, custoPorMentee] = await Promise.all([
    getLeadsDaLp(admin),
    getSinaisNaoLidos(admin),
    getPulsoDaTurma(admin, menteesLite),
    getCustoPorMentee(admin, menteesLite),
  ]);
  const alertas = await getAlertas(admin, custoPorMentee);
  const custoTotal = custoPorMentee.reduce((acc, c) => acc + c.custoUsd, 0);

  // Quatro listas na mesma tela, cada uma com a sua página na URL: com a
  // turma e os prospects, o Console passava de catorze telas de rolagem.
  const leadsPage = paginate(leadsDaLp, searchParams.leads);
  const sinaisPage = paginate(sinais, searchParams.sinais);
  const pulsoPage = paginate(pulsoDaTurma, searchParams.pulso);
  const custoPage = paginate(custoPorMentee, searchParams.custo);

  return (
    <main className="shell space-y-10 px-6 py-10">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-primary">Mentor</p>
        <h1 className="font-serif text-3xl font-normal leading-tight text-foreground">Console da turma</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Leitura da turma inteira. A fila de validação fica em{" "}
          <Link href="/mentor" className="font-medium text-primary hover:underline">
            Meus mentorados
          </Link>
          .
        </p>
      </div>

      {alertas.length > 0 && (
        <Card className="border-bad/30 bg-bad-soft py-4">
          <CardContent className="space-y-2">
            {alertas.map((alerta, i) => (
              <p key={i} className="text-sm text-bad">
                {alerta.descricao}
              </p>
            ))}
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile label="Pessoas" value={menteesLite.length} />
        <StatTile label="Leads da LP para contato" value={leadsDaLp.filter((l) => !l.tratadoEm).length} />
        <StatTile label="Sinais não lidos" value={sinais.length} />
        <StatTile label="Custo total" value={`US$ ${custoTotal.toFixed(2)}`} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle id="leads" className="scroll-mt-6">Leads da landing page</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="mb-4 text-sm text-muted-foreground">
            Conversas do agente de qualificação que pedem contato. Quem ainda não tem decisão vem
            primeiro, do mais antigo para o mais recente: é o mais antigo que vence o prazo. Decida
            entre convidar para o Executive Diagnostic ou não seguir. Esta lista é o registro; o
            aviso por e-mail é um extra, e cada lead mostra se ele saiu. Qualificados: retorno em
            até 24 horas úteis, combinado com o visitante. Limítrofes (Revisar): você decide se
            entra em contato.
          </p>
          {leadsDaLp.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nenhum lead para contato.</p>
          ) : (
            <div className="divide-y divide-border">
              {leadsPage.items.map((lead) => (
                <details key={lead.id}>
                  <summary className="flex min-h-11 cursor-pointer list-none flex-wrap items-center gap-2 rounded-sm py-3 outline-none focus-visible:ring-2 focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
                    <StatusPill tone={lead.desfecho === "qualificado" ? "good" : "warning"}>
                      {lead.desfecho === "qualificado" ? "Qualificado" : "Limítrofe"}
                    </StatusPill>
                    {lead.revisarManual && <StatusPill tone="warning">Revisar</StatusPill>}
                    {lead.decisao === "convidado" && <StatusPill tone="good">Convidado</StatusPill>}
                    {lead.decisao === "nao_seguir" && <StatusPill tone="neutral">Não seguir</StatusPill>}
                    {lead.tratadoEm && !lead.decisao && <StatusPill tone="neutral">Tratado</StatusPill>}
                    {lead.funilStatus && (
                      <StatusPill tone={lead.funilStatus === "fechado" ? "good" : "neutral"}>
                        {FUNIL_ROTULO[lead.funilStatus]}
                      </StatusPill>
                    )}
                    <span className="text-xs text-muted-foreground">
                      {dataHora(lead.criadoEm)}
                    </span>
                    <span className="text-sm font-medium text-foreground">
                      {lead.nome ?? "Nome não informado"}
                    </span>
                    <span aria-hidden="true" className="ml-auto text-xs text-muted-foreground [[open]>summary>&]:hidden">
                      Abrir
                    </span>
                    <span aria-hidden="true" className="ml-auto hidden text-xs text-muted-foreground [[open]>summary>&]:inline">
                      Fechar
                    </span>
                  </summary>
                  <div className="space-y-1 pb-4">
                  <p className="text-sm font-medium text-foreground">
                    {lead.nome ?? "Nome não informado"}
                    {lead.email ? (
                      <>
                        {" "}
                        <a href={`mailto:${lead.email}`} className="font-normal text-primary hover:underline">
                          {lead.email}
                        </a>
                      </>
                    ) : (
                      <span className="font-normal text-muted-foreground"> (sem e-mail: não há como retornar)</span>
                    )}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {lead.cargo ?? "Cargo não informado"}
                    {lead.anosEspecialidade ? `, ${lead.anosEspecialidade}${/anos?/i.test(lead.anosEspecialidade) ? "" : " anos"} na especialidade` : ""}
                    {lead.proximaCadeira ? `. Próxima cadeira: ${lead.proximaCadeira}` : ""}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Lidera pessoas: {LIDERA_ROTULO[lead.lideraPessoas ?? "nao_informado"] ?? "não informado"}
                    {lead.numeroPessoas ? ` (${lead.numeroPessoas})` : ""}
                  </p>
                  {lead.trava && <p className="text-sm text-muted-foreground">Trava: {lead.trava}</p>}
                  {lead.motivoResumo && <p className="text-sm text-muted-foreground">Resumo: {lead.motivoResumo}</p>}
                  <p className="text-xs text-muted-foreground">
                    {lead.notificadoEm
                      ? `Aviso por e-mail enviado em ${dataHora(lead.notificadoEm)}.`
                      : "Aviso por e-mail não enviado: este lead só aparece aqui e no Painel."}
                  </p>
                  <LeadConversa falas={lead.transcricao} />
                  <LeadDecisao leadId={lead.id} decisao={lead.decisao} motivo={lead.decisaoMotivo} />
                  <LeadFunil leadId={lead.id} status={lead.funilStatus} />
                  </div>
                </details>
              ))}
            </div>
          )}
          <Pagination page={leadsPage} pathname={PATH} searchParams={searchParams} param="leads" anchor="leads" label="leads" />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle id="sinais" className="scroll-mt-6">Sinais</CardTitle>
        </CardHeader>
        <CardContent>
          {sinais.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nenhum sinal pendente.</p>
          ) : (
            <ul className="divide-y divide-border">
              {sinaisPage.items.map((sinal) => (
                <li key={sinal.id} className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-start sm:gap-4">
                  <SinalIcone tipo={sinal.tipo} severidade={sinal.severidade} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-semibold text-foreground">{SINAL_TIPO_LABEL[sinal.tipo]}</span>
                      <SinalSeveridadePill severidade={sinal.severidade} />
                      <span className="text-xs text-muted-foreground">
                        {new Date(sinal.criadoEm).toLocaleDateString("pt-BR", {
                          timeZone: "America/Sao_Paulo",
                          day: "2-digit",
                          month: "short",
                        })}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-foreground">{sinal.menteeNome}</p>
                    <p className="mt-0.5 text-sm text-muted-foreground">{sinal.descricao}</p>
                  </div>
                  <div className="flex flex-none flex-wrap items-center gap-2">
                    <Button asChild size="sm">
                      <Link href={`/mentor/${sinal.menteeId}?tab=notas&sinal=${sinal.id}#tratar-sinal`}>
                        Tratar na ficha
                        <IconArrowRight className="size-4" />
                      </Link>
                    </Button>
                    <SinalActions flagId={sinal.id} />
                  </div>
                </li>
              ))}
            </ul>
          )}
          <Pagination page={sinaisPage} pathname={PATH} searchParams={searchParams} param="sinais" anchor="sinais" label="sinais" />
        </CardContent>
      </Card>

      <Card id="pulso" className="scroll-mt-6 py-2">
        <CardContent>
          <CollapsibleSection title="Pulso da turma" meta={`${pulsoDaTurma.length} pessoas`} defaultOpen={searchParams.pulso !== undefined}>
          <PulsoResumo itens={pulsoDaTurma} />
          <PulsoLista itens={pulsoPage.items} />
          <Pagination page={pulsoPage} pathname={PATH} searchParams={searchParams} param="pulso" anchor="pulso" label="pessoas" />
          </CollapsibleSection>
        </CardContent>
      </Card>

      <Card id="custo" className="scroll-mt-6 py-2">
        <CardContent>
          <CollapsibleSection title="Custo" meta={`US$ ${custoTotal.toFixed(2)} no total`} defaultOpen={searchParams.custo !== undefined}>
          <CustoResumo itens={custoPorMentee} />
          <CustoLista itens={custoPage.items} />
          <Pagination page={custoPage} pathname={PATH} searchParams={searchParams} param="custo" anchor="custo" label="custos" />
          </CollapsibleSection>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Biblioteca</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            Os playbooks moram no repositório e são publicados junto com a plataforma. Este
            botão leva a versão publicada para a Biblioteca dos mentorados e para o material
            que os copilotos consultam. Use depois de qualquer alteração nos playbooks.
          </p>
          <SyncPlaybooksButton />
        </CardContent>
      </Card>
    </main>
  );
}
