import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient, getAuthUser } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireProgram } from "@/lib/mentee-access";
import { ensureJourneyState } from "@/lib/agents/journey";
import { PlaybookContent } from "@/components/playbook/content";
import { CollapsibleSection } from "@/components/collapsible-section";
import { SectionLinks } from "./section-links";
import {
  isStructured,
  parsePlaybook,
  readingMinutes,
  splitSections,
  tableOfContents,
} from "@/lib/playbook/parse";

const PILAR_LABEL: Record<string, string> = {
  CAREER: "Carreira",
  BUSINESS: "Business Vision",
  VALUE: "Value Creation",
  PEOPLE: "People & Relationships",
  COMMUNICATION: "Communication & Positioning",
};

export default async function BibliotecaDocumentPage(props: PageProps<"/biblioteca/[id]">) {
  const { id } = await props.params;
  const { secao: secaoParam } = await props.searchParams;

  const supabase = await createClient();
  const user = await getAuthUser();

  const mentee = await requireProgram(supabase, user!);
  const admin = createAdminClient();
  const journey = await ensureJourneyState(admin, mentee.id);

  // Mesma trava da lista: visibilidade + etapa liberada checadas de novo
  // aqui, não só na listagem — o id na URL não é permissão.
  const { data: document } = await admin
    .from("knowledge_documents")
    .select("id, titulo, conteudo, pilar")
    .eq("id", id)
    .eq("visibilidade", "turma")
    .overlaps("etapas", journey.etapas_liberadas)
    .maybeSingle();

  if (!document) {
    notFound();
  }

  const back = (
    <Link
      href="/biblioteca"
      className="rounded-sm font-sans text-xs text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50"
    >
      ← Biblioteca
    </Link>
  );

  // Documento ingerido antes do formato estruturado existir: texto corrido,
  // exibido como sempre foi.
  if (!isStructured(document.conteudo)) {
    return (
      <main className="shell-narrow px-6 py-10">
        {back}
        <h1 className="mb-8 mt-4 font-serif text-3xl font-normal leading-tight text-foreground">
          {document.titulo}
        </h1>
        <div className="whitespace-pre-wrap font-serif text-sm leading-relaxed text-foreground">
          {document.conteudo}
        </div>
      </main>
    );
  }

  const blocks = parsePlaybook(document.conteudo);
  const toc = tableOfContents(blocks);
  const pilar = document.pilar ? PILAR_LABEL[document.pilar] : null;

  // Um playbook tem de 12 a 21 telas de rolagem, e no celular não havia
  // sumário. A leitura passa a ser uma seção por vez, com o endereço dizendo
  // em qual a pessoa está. `?secao=todas` mantém a leitura corrida para quem
  // prefere — e para imprimir ou procurar no documento inteiro.
  const { intro, sections } = splitSections(blocks);
  const tudo = secaoParam === "todas" || sections.length === 0;
  const pedido = Number(typeof secaoParam === "string" ? secaoParam : "1");
  const atual = Number.isInteger(pedido) ? Math.min(Math.max(pedido, 1), Math.max(sections.length, 1)) : 1;
  const visiveis = tudo ? blocks : [...(atual === 1 ? intro : []), ...sections[atual - 1]];
  const href = (n: number) => `/biblioteca/${document.id}?secao=${n}#leitura`;
  const anterior = !tudo && atual > 1 ? toc[atual - 2] : null;
  const proxima = !tudo && atual < sections.length ? toc[atual] : null;

  return (
    <main className="shell px-6 py-10">
      {back}
      <header className="mt-6 border-b border-border pb-10">
        <p className="text-xs font-bold uppercase tracking-widest text-primary">
          {pilar ? `Playbook · ${pilar}` : "Playbook"}
        </p>
        <h1 className="mt-3 max-w-[20ch] font-serif text-4xl font-normal leading-[1.1] text-foreground sm:text-5xl">
          {document.titulo.replace(/^Playbook de /, "")}
        </h1>
        <p className="mt-5 font-sans text-xs uppercase tracking-widest text-muted-foreground">
          {toc.length} seções · leitura de {readingMinutes(document.conteudo)} min
        </p>
      </header>

      <div className="mt-10 grid gap-12 lg:grid-cols-[13rem_minmax(0,1fr)]">
        <nav aria-label="Seções" className="hidden lg:block">
          <div className="sticky top-6 max-h-[calc(100vh-3rem)] overflow-y-auto">
            <p className="border-b border-border pb-3 font-sans text-[11px] font-bold uppercase tracking-widest text-muted-foreground">
              Neste playbook
            </p>
            <SectionLinks toc={toc} atual={tudo ? null : atual} tudo={tudo} documentId={document.id} />
          </div>
        </nav>

        <div id="leitura" className="min-w-0 scroll-mt-6">
          {/* No celular o sumário lateral não cabe: vira uma seção recolhida. */}
          <div className="mb-8 border-y border-border lg:hidden">
            <CollapsibleSection
              title="Seções"
              meta={tudo ? `${toc.length} seções` : `${atual} de ${toc.length}`}
            >
              <SectionLinks toc={toc} atual={tudo ? null : atual} tudo={tudo} documentId={document.id} />
            </CollapsibleSection>
          </div>

          <PlaybookContent blocks={visiveis} />

          {!tudo && (
            <nav
              aria-label="Seção anterior e próxima"
              className="mt-12 flex flex-wrap items-start justify-between gap-4 border-t border-border pt-6"
            >
              {anterior ? (
                <Link
                  href={href(atual - 1)}
                  className="max-w-[45%] rounded-sm font-sans text-sm text-muted-foreground outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-ring/50"
                >
                  <span className="block text-xs uppercase tracking-widest">Anterior</span>
                  <span className="mt-1 block text-foreground">{anterior.text}</span>
                </Link>
              ) : (
                <span />
              )}
              {proxima && (
                <Link
                  href={href(atual + 1)}
                  className="max-w-[45%] rounded-sm text-right font-sans text-sm text-muted-foreground outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-ring/50"
                >
                  <span className="block text-xs uppercase tracking-widest text-primary">Próxima</span>
                  <span className="mt-1 block text-foreground">{proxima.text}</span>
                </Link>
              )}
            </nav>
          )}
        </div>
      </div>
    </main>
  );
}
