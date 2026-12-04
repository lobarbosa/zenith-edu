import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient, getAuthUser } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireProgram } from "@/lib/mentee-access";
import { ensureJourneyState } from "@/lib/agents/journey";
import { PlaybookContent } from "@/components/playbook/content";
import { isStructured, parsePlaybook, readingMinutes, tableOfContents } from "@/lib/playbook/parse";

const PILAR_LABEL: Record<string, string> = {
  CAREER: "Carreira",
  BUSINESS: "Business Vision",
  VALUE: "Value Creation",
  PEOPLE: "People & Relationships",
  COMMUNICATION: "Communication & Positioning",
};

export default async function BibliotecaDocumentPage(props: PageProps<"/biblioteca/[id]">) {
  const { id } = await props.params;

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

  const toc = tableOfContents(parsePlaybook(document.conteudo));
  const pilar = document.pilar ? PILAR_LABEL[document.pilar] : null;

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
            {toc.map((entry) => (
              <a
                key={entry.id}
                href={`#${entry.id}`}
                className="flex gap-2.5 border-b border-border py-2.5 font-sans text-[13px] leading-snug text-muted-foreground outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-ring/50"
              >
                {entry.num && (
                  <span className="flex-none font-bold text-primary">{entry.num.padStart(2, "0")}</span>
                )}
                <span>{entry.text}</span>
              </a>
            ))}
          </div>
        </nav>

        <div className="min-w-0">
          <PlaybookContent content={document.conteudo} />
        </div>
      </div>
    </main>
  );
}
