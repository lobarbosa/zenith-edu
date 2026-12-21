import Link from "next/link";
import { JANELA_CUSTO_DIAS, JANELA_FUNIL_DIAS, type Painel } from "@/lib/mentor-painel";
import { custoBarra, formatUsd } from "@/lib/cost-view";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { BarList } from "@/components/painel/bar-list";
import { DayBars } from "@/components/painel/day-bars";
import { PainelTile } from "@/components/painel/painel-tile";

const ADS_MANAGER = "https://adsmanager.facebook.com/adsmanager/manage/campaigns";

// formatUsd mostra quatro casas abaixo de US$ 1; no zero isso só faz ruído.
const usd = (valor: number) => (valor === 0 ? "US$ 0.00" : formatUsd(valor));

function Secao({
  id,
  titulo,
  descricao,
  children,
}: {
  id: string;
  titulo: string;
  descricao: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-6 space-y-4">
      <div>
        <h2 className="font-serif text-xl font-normal text-foreground">{titulo}</h2>
        <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{descricao}</p>
      </div>
      {children}
    </section>
  );
}

function Atalho({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="font-sans text-sm font-medium text-primary hover:underline">
      {children}
    </Link>
  );
}

export function PainelView({ painel }: { painel: Painel }) {
  const { pendencias, pessoas, custo } = painel;
  const totalPendencias = pendencias.leads + pendencias.perfis + pendencias.mapas + pendencias.sinais;
  const [conversas, leads, qualificados] = painel.funil.map((etapa) => etapa.valor);

  return (
    <main className="shell space-y-12 px-6 py-10">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-primary">Mentor</p>
        <h1 className="font-serif text-3xl font-normal leading-tight text-foreground">Painel</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
          {totalPendencias === 0
            ? "Nada espera uma ação sua agora."
            : `${totalPendencias} ${totalPendencias === 1 ? "item espera" : "itens esperam"} uma ação sua.`}{" "}
          Nos últimos {JANELA_FUNIL_DIAS} dias, {conversas.toLocaleString("pt-BR")}{" "}
          {conversas === 1 ? "conversa" : "conversas"} na landing page{" "}
          {conversas === 1 ? "virou" : "viraram"} {leads.toLocaleString("pt-BR")}{" "}
          {leads === 1 ? "lead" : "leads"}, {qualificados.toLocaleString("pt-BR")}{" "}
          {qualificados === 1 ? "qualificado" : "qualificados"}.
        </p>
      </div>

      <Secao
        id="pendencias"
        titulo="Pendências"
        descricao="O que espera uma ação sua neste momento. Cada cartão abre a tela onde a ação acontece."
      >
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <PainelTile rotulo="Leads sem decisão" valor={pendencias.leads} href="/mentor/console#leads" acao="Decidir no Console" />
          <PainelTile rotulo="Perfis em revisão" valor={pendencias.perfis} href="/mentor#validacao" acao="Revisar perfis" />
          <PainelTile rotulo="Mapas aguardando validação" valor={pendencias.mapas} href="/mentor#validacao" acao="Validar mapas" />
          <PainelTile rotulo="Sinais não lidos" valor={pendencias.sinais} href="/mentor/console#sinais" acao="Ler sinais" />
        </div>
      </Secao>

      <Secao
        id="captacao"
        titulo="Captação"
        descricao={`Da conversa com o agente da landing page até o fechamento, nos últimos ${JANELA_FUNIL_DIAS} dias. De Agendados em diante, vale o status que você marca no Console.`}
      >
        <Card>
          <CardHeader>
            <CardTitle>Funil dos últimos {JANELA_FUNIL_DIAS} dias</CardTitle>
            <CardDescription>Cada etapa conta os leads que chegaram até ela ou passaram dela.</CardDescription>
          </CardHeader>
          <CardContent>
            <BarList itens={painel.funil} />
          </CardContent>
        </Card>
        <p className="flex flex-wrap gap-x-6 gap-y-2">
          <Atalho href="/mentor/console#leads">Ver os leads no Console</Atalho>
          <a
            href={ADS_MANAGER}
            target="_blank"
            rel="noopener noreferrer"
            className="font-sans text-sm font-medium text-primary hover:underline"
          >
            Gasto e tráfego de mídia no Gerenciador de Anúncios
          </a>
        </p>
      </Secao>

      <Secao id="turma" titulo="Turma" descricao="Quem está no programa e em que ponto da jornada, agora.">
        <div className="grid grid-cols-2 gap-4">
          <PainelTile rotulo="Mentorados" valor={pessoas.mentorados} />
          <PainelTile rotulo="Prospects" valor={pessoas.prospects} />
        </div>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Etapa atual dos mentorados</CardTitle>
              <CardDescription>Quantos mentorados estão em cada etapa da jornada.</CardDescription>
            </CardHeader>
            <CardContent>
              <BarList itens={painel.etapas} />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Diagnósticos e perfis</CardTitle>
              <CardDescription>
                Diagnósticos por situação e a versão mais recente do perfil de cada pessoa.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <p className="mb-3 font-sans text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
                  Diagnósticos
                </p>
                <BarList itens={painel.diagnosticos} />
              </div>
              <div>
                <p className="mb-3 font-sans text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
                  Perfis
                </p>
                <BarList itens={painel.perfis} />
              </div>
            </CardContent>
          </Card>
        </div>
        <p className="flex flex-wrap gap-x-6 gap-y-2">
          <Atalho href="/mentor">Abrir a lista de mentorados</Atalho>
          <Atalho href="/mentor/console?pulso=1#pulso">Ver o pulso da turma</Atalho>
        </p>
      </Secao>

      <Secao
        id="custo"
        titulo="Custo de IA"
        descricao={`Gasto com modelo, em dólares, por dia de Brasília, nos últimos ${JANELA_CUSTO_DIAS} dias.`}
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <PainelTile
            rotulo="Agente da LP hoje"
            valor={usd(custo.hoje.agenteLpUsd)}
            nota={
              <>
                <span className="mb-2 block h-1.5 rounded-full bg-border" aria-hidden="true">
                  <span
                    className="block h-full rounded-full bg-primary"
                    style={{ width: `${custoBarra(custo.hoje.agenteLpUsd, custo.tetoLpUsd)}%` }}
                  />
                </span>
                Teto diário de {formatUsd(custo.tetoLpUsd)}. Ao bater o teto, o agente para até o dia seguinte.
              </>
            }
          />
          <PainelTile rotulo="Conversas na LP hoje" valor={custo.hoje.conversasLp} />
          <PainelTile
            rotulo="Plataforma hoje"
            valor={usd(custo.hoje.plataformaUsd)}
            nota="Diagnóstico, copilotos, perfis, mapas e sinais."
          />
        </div>
        <Card>
          <CardHeader>
            <CardTitle>Custo por dia</CardTitle>
            <CardDescription className="flex flex-wrap gap-x-4 gap-y-1">
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 bg-primary" aria-hidden="true" />
                Agente da LP
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 bg-foreground/30" aria-hidden="true" />
                Plataforma
              </span>
            </CardDescription>
          </CardHeader>
          <CardContent>
            <DayBars dias={custo.dias} />
          </CardContent>
        </Card>
        <p>
          <Atalho href="/mentor/console?custo=1#custo">Ver o custo por pessoa no Console</Atalho>
        </p>
      </Secao>
    </main>
  );
}
