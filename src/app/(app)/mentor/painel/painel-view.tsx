import Link from "next/link";
import { JANELA_CANAL_DIAS, JANELA_CUSTO_DIAS, JANELA_FUNIL_DIAS, type Painel } from "@/lib/mentor-painel";
import { custoBarra } from "@/lib/cost-view";
import { funilVisivel, horaEmSaoPaulo, rotuloDoDia, rotuloDoPrazo } from "@/lib/painel-view";
import { CollapsibleSection } from "@/components/collapsible-section";
import { IconArrowRight } from "@/components/icons";
import { DayColumns } from "@/components/painel/day-columns";
import { FunnelSteps } from "@/components/painel/funnel-steps";
import { PainelTile } from "@/components/painel/painel-tile";
import { StageStrip } from "@/components/painel/stage-strip";

const ADS_MANAGER = "https://adsmanager.facebook.com/adsmanager/manage/campaigns";
const CAMPAIGN_MANAGER = "https://www.linkedin.com/campaignmanager/accounts";
const ATALHO = "inline-flex min-h-11 items-center font-sans text-sm font-medium text-primary hover:underline";
// A partir daqui o gasto do agente da LP vira pendência: no teto ele para de
// atender, e o anúncio continua rodando.
const ALERTA_DO_TETO = 0.8;

const usd = (valor: number) => `US$ ${valor.toFixed(2)}`;
const plural = (n: number, um: string, varios: string) => `${n.toLocaleString("pt-BR")} ${n === 1 ? um : varios}`;

function Secao({ id, titulo, children }: { id: string; titulo: string; children: React.ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-titulo`} className="scroll-mt-6 space-y-4">
      <h2 id={`${id}-titulo`} className="font-serif text-xl font-normal text-foreground">
        {titulo}
      </h2>
      {children}
    </section>
  );
}

function Quadro({
  titulo,
  descricao,
  children,
}: {
  titulo: string;
  descricao?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-lg border border-border bg-card p-5 sm:p-6">
      <h3 className="font-sans text-sm font-semibold text-foreground">{titulo}</h3>
      {descricao && <p className="mt-1 font-sans text-xs leading-relaxed text-muted-foreground">{descricao}</p>}
      <div className="mt-5">{children}</div>
    </div>
  );
}

function LeadsCard({ leads, geradoEm }: Pick<Painel, "leads" | "geradoEm">) {
  const semDecisao = leads.qualificados + leads.limitrofes;
  const prazo = leads.prazoMaisAntigo ? rotuloDoPrazo(leads.prazoMaisAntigo, geradoEm) : null;

  if (semDecisao === 0 && leads.convidadosSemAgenda === 0) {
    return (
      <p className="rounded-lg border border-border bg-card p-5 font-sans text-sm text-muted-foreground">
        Nenhum lead espera a sua decisão.
      </p>
    );
  }

  return (
    <Link
      href="/mentor/console#leads"
      className={`flex flex-col gap-3 rounded-lg border bg-card p-5 outline-none transition-colors hover:border-primary focus-visible:ring-2 focus-visible:ring-ring/50 sm:p-6 ${
        leads.qualificados > 0 ? "border-primary" : "border-border"
      }`}
    >
      <span className="font-sans text-xs font-semibold uppercase tracking-widest text-muted-foreground">
        Leads sem decisão
      </span>
      <span
        className={`font-sans text-5xl font-normal leading-none tabular-nums ${
          semDecisao > 0 ? "text-foreground" : "text-muted-foreground/60"
        }`}
      >
        {semDecisao}
      </span>
      <span className="space-y-1 text-base leading-relaxed text-foreground">
        {leads.qualificados > 0 && prazo && (
          <span className="block">
            {plural(leads.qualificados, "qualificado", "qualificados")}. O prazo de 24 horas úteis
            {leads.qualificados > 1 ? " do mais antigo" : ""}{" "}
            <span className={prazo.vencido ? "text-bad" : "text-primary"}>{prazo.texto}</span>.
          </span>
        )}
        {leads.limitrofes > 0 && (
          <span className="block">
            {plural(leads.limitrofes, "limítrofe", "limítrofes")} para revisar, sem prazo prometido.
          </span>
        )}
        {leads.convidadosSemAgenda > 0 && (
          <span className="block">
            {plural(leads.convidadosSemAgenda, "convidado", "convidados")} ainda sem conversa agendada.
          </span>
        )}
      </span>
      <span className="inline-flex items-center gap-1 pt-1 font-sans text-sm font-medium text-primary">
        {semDecisao > 0 ? "Decidir no Console" : "Abrir os leads no Console"}
        <IconArrowRight className="size-4" />
      </span>
    </Link>
  );
}

export function PainelView({ painel }: { painel: Painel }) {
  const { leads, pendencias, pessoas, conversas, custo } = painel;
  const validacao = pendencias.perfis + pendencias.mapas;
  const usoDoTeto = custo.tetoLpUsd > 0 ? custo.hoje.agenteLpUsd / custo.tetoLpUsd : 0;
  const tetoPerto = usoDoTeto >= ALERTA_DO_TETO;
  const nadaPendente =
    leads.qualificados + leads.limitrofes + leads.convidadosSemAgenda + validacao + pendencias.sinais === 0 &&
    !tetoPerto &&
    painel.falhas.length === 0;

  const funil = funilVisivel(painel.funil);
  const filaDeLeads = leads.qualificados + leads.limitrofes;
  const dependeDoMentor =
    filaDeLeads > 0 && (funil.parouEm === "Leads registrados" || funil.parouEm === "Qualificados");
  const semConversaRecente = conversas.hoje === 0 && conversas.ontem === 0;

  const emEtapas = painel.etapas.filter((etapa) => etapa.valor > 0);
  const custoDoPeriodo = custo.dias.reduce((soma, d) => soma + d.agenteLpUsd + d.plataformaUsd, 0);

  return (
    <main className="shell space-y-12 px-6 py-10">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-primary">Mentor</p>
        <h1 className="font-serif text-3xl font-normal leading-tight text-foreground">Painel</h1>
        <p className="mt-2 font-sans text-xs text-muted-foreground">
          Leitura das {horaEmSaoPaulo(painel.geradoEm)}, horário de Brasília. Recarregue a página para atualizar.
        </p>
      </div>

      {painel.falhas.length > 0 && (
        <p role="alert" className="rounded-lg border border-bad/30 bg-bad-soft p-4 font-sans text-sm text-bad">
          Não consegui ler {painel.falhas.join(", ")}. Os números desses blocos podem estar zerados ou
          incompletos: recarregue a página antes de confiar neles.
        </p>
      )}

      <Secao id="pendencias" titulo="O que espera você">
        {nadaPendente ? (
          <p className="text-base text-muted-foreground">Nada espera uma ação sua agora.</p>
        ) : (
          <>
            <LeadsCard leads={leads} geradoEm={painel.geradoEm} />
            {tetoPerto && (
              <p className="rounded-lg border border-warning/40 bg-warning-soft p-4 font-sans text-sm text-warning">
                O agente da landing page já usou {Math.round(usoDoTeto * 100)}% do teto de hoje (
                {usd(custo.hoje.agenteLpUsd)} de {usd(custo.tetoLpUsd)}). No teto ele para de atender até
                amanhã, e o anúncio continua no ar.
              </p>
            )}
            <div className="grid grid-cols-2 gap-4">
              <PainelTile
                rotulo="Fila de validação"
                valor={validacao}
                nota={
                  validacao > 0
                    ? `${plural(pendencias.perfis, "perfil", "perfis")} e ${plural(pendencias.mapas, "mapa", "mapas")}.`
                    : "Nenhum perfil ou mapa em revisão."
                }
                href="/mentor#validacao"
                acao="Validar"
                apagado={validacao === 0}
              />
              <PainelTile
                rotulo="Sinais não lidos"
                valor={pendencias.sinais}
                nota={pendencias.sinais > 0 ? undefined : "Nenhum sinal novo."}
                href="/mentor/console#sinais"
                acao="Ler sinais"
                apagado={pendencias.sinais === 0}
              />
            </div>
          </>
        )}
      </Secao>

      <Secao id="captacao" titulo="Captação">
        <div className="space-y-1">
          <p className="text-base text-foreground">
            Conversas na landing page: {conversas.hoje.toLocaleString("pt-BR")} hoje,{" "}
            {conversas.ontem.toLocaleString("pt-BR")} ontem, {conversas.seteDias.toLocaleString("pt-BR")} em 7
            dias.
          </p>
          {semConversaRecente && (
            <p className="text-sm text-muted-foreground">
              {conversas.ultimoDia
                ? `Nenhuma conversa desde ${rotuloDoDia(conversas.ultimoDia)}.`
                : `Nenhuma conversa nos últimos ${JANELA_FUNIL_DIAS} dias.`}{" "}
              Se há campanha no ar, confira o anúncio e a landing page.
            </p>
          )}
        </div>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Quadro
            titulo="Conversas por dia"
            descricao={`Conversas iniciadas com o agente da landing page nos últimos ${JANELA_CUSTO_DIAS} dias, por dia de Brasília.`}
          >
            <DayColumns
              colunas={custo.dias.map((d) => ({ dia: d.dia, rotulo: d.rotulo, cheio: d.conversasLp }))}
              formato={(valor) => valor.toLocaleString("pt-BR")}
              descricao="Conversas na landing page por dia."
              vazio={`Sem conversas nos últimos ${JANELA_CUSTO_DIAS} dias.`}
            />
          </Quadro>
          <Quadro
            titulo={
              painel.funilDesde
                ? `Funil desde ${rotuloDoDia(painel.funilDesde)}`
                : `Funil dos últimos ${JANELA_FUNIL_DIAS} dias`
            }
            descricao="Cada etapa conta quem chegou até ela ou passou dela. De Agendados em diante, vale o status que você marca no Console."
          >
            {funil.etapas.length === 0 ? (
              <p className="font-sans text-sm text-muted-foreground">Sem conversas no período.</p>
            ) : (
              <>
                <FunnelSteps etapas={funil.etapas} />
                {funil.parouEm && (
                  <p className="mt-5 font-sans text-sm text-muted-foreground">
                    Ninguém passou de {funil.parouEm} ainda.
                    {dependeDoMentor && " O próximo passo é a sua decisão no Console."}
                  </p>
                )}
              </>
            )}
          </Quadro>
        </div>
        <Quadro
          titulo="Por canal"
          descricao={`De onde veio a visita, pelo utm_source do primeiro toque. Conversas dos últimos ${JANELA_CANAL_DIAS} dias (a origem da conversa fica guardada por esse prazo) e leads dos últimos ${JANELA_FUNIL_DIAS}. Sem UTM, conta como acesso direto.`}
        >
          <table className="w-full font-sans text-sm">
            <thead>
              <tr className="border-b border-border text-left text-xs text-muted-foreground">
                <th scope="col" className="py-2 pr-3 font-medium">
                  Canal
                </th>
                <th scope="col" className="px-2 py-2 text-right font-medium">
                  Conversas
                </th>
                <th scope="col" className="px-2 py-2 text-right font-medium">
                  Leads
                </th>
                <th scope="col" className="py-2 pl-2 text-right font-medium">
                  Qualificados
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {painel.canais.map((canal) => {
                const parado = canal.conversas + canal.leads === 0;
                const numero = `px-2 py-3 text-right tabular-nums ${parado ? "text-muted-foreground/60" : "text-foreground"}`;
                return (
                  <tr key={canal.canal}>
                    <th
                      scope="row"
                      className={`py-3 pr-3 text-left font-normal ${parado ? "text-muted-foreground" : "text-foreground"}`}
                    >
                      {canal.rotulo}
                    </th>
                    <td className={numero}>{canal.conversas.toLocaleString("pt-BR")}</td>
                    <td className={numero}>{canal.leads.toLocaleString("pt-BR")}</td>
                    <td className={`${numero} pr-0`}>{canal.qualificados.toLocaleString("pt-BR")}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Quadro>
        <p className="flex flex-wrap gap-x-6">
          <Link href="/mentor/console#leads" className={ATALHO}>
            Ver os leads no Console
          </Link>
          <a href={ADS_MANAGER} target="_blank" rel="noopener noreferrer" className={ATALHO}>
            Mídia no Gerenciador de Anúncios do Meta
          </a>
          <a href={CAMPAIGN_MANAGER} target="_blank" rel="noopener noreferrer" className={ATALHO}>
            Mídia no Campaign Manager do LinkedIn
          </a>
        </p>
      </Secao>

      <Secao id="turma" titulo="Turma">
        <p className="text-base text-foreground">
          {plural(pessoas.mentorados, "mentorado", "mentorados")} e{" "}
          {plural(pessoas.prospects, "prospect", "prospects")}.
          {emEtapas.length > 0 && ` ${emEtapas.map((etapa) => `${etapa.valor} em ${etapa.rotulo}`).join(", ")}.`}
        </p>
        <StageStrip etapas={painel.etapas} />
        <p className="flex flex-wrap gap-x-6">
          <Link href="/mentor" className={ATALHO}>
            Abrir a lista de mentorados
          </Link>
          <Link href="/mentor/console?pulso=1#pulso" className={ATALHO}>
            Ver o pulso da turma
          </Link>
        </p>
      </Secao>

      <Secao id="custo" titulo="Custo de IA">
        <div className="rounded-lg border border-border bg-card p-5 sm:p-6">
          <p className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 font-sans text-sm text-foreground">
            <span>Agente da landing page hoje</span>
            <span className="tabular-nums">
              {usd(custo.hoje.agenteLpUsd)} <span className="text-muted-foreground">de {usd(custo.tetoLpUsd)}</span>
            </span>
          </p>
          <div className="mt-2 h-1.5 rounded-full bg-border" aria-hidden="true">
            <div
              className="h-full rounded-full bg-primary"
              style={{ width: `${custoBarra(custo.hoje.agenteLpUsd, custo.tetoLpUsd)}%` }}
            />
          </div>
          <p className="mt-2 font-sans text-xs text-muted-foreground">
            No teto diário, o agente para de atender até o dia seguinte.
          </p>
          <p className="mt-5 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-t border-border pt-4 font-sans text-sm text-foreground">
            <span>Plataforma hoje</span>
            <span className="tabular-nums">{usd(custo.hoje.plataformaUsd)}</span>
          </p>
          <p className="mt-1 font-sans text-xs text-muted-foreground">
            Diagnóstico, copilotos, perfis, mapas e sinais.
          </p>
          <div className="mt-4 border-t border-border">
            <CollapsibleSection
              title="Custo por dia"
              meta={`${usd(custoDoPeriodo)} em ${JANELA_CUSTO_DIAS} dias`}
            >
              <p className="mb-5 flex flex-wrap gap-x-4 gap-y-1 font-sans text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2.5 bg-primary" aria-hidden="true" />
                  Agente da landing page (cheio)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="size-2.5 border border-foreground/60" aria-hidden="true" />
                  Plataforma (contorno)
                </span>
              </p>
              <DayColumns
                colunas={custo.dias.map((d) => ({
                  dia: d.dia,
                  rotulo: d.rotulo,
                  cheio: d.agenteLpUsd,
                  contorno: d.plataformaUsd,
                }))}
                formato={(valor) => valor.toFixed(2)}
                descricao="Custo de IA por dia, em dólares."
                vazio="Sem gasto de IA no período."
                valorNoCelular={false}
              />
            </CollapsibleSection>
          </div>
        </div>
        <p>
          <Link href="/mentor/console?custo=1#custo" className={ATALHO}>
            Ver o custo por pessoa no Console
          </Link>
        </p>
      </Secao>
    </main>
  );
}
