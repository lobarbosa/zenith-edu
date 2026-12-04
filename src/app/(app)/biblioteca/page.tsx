import Link from "next/link";
import { createClient, getAuthUser } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireProgram } from "@/lib/mentee-access";
import { ensureJourneyState } from "@/lib/agents/journey";
import { Card, CardContent } from "@/components/ui/card";

const TIPO_LABEL: Record<string, string> = {
  playbook: "Playbook",
  framework: "Framework",
  transcricao: "Transcrição",
  bibliografia: "Bibliografia",
  caso: "Caso",
};

const PILAR_LABEL: Record<string, string> = {
  CAREER: "Carreira",
  BUSINESS: "Business Vision",
  VALUE: "Value Creation",
  PEOPLE: "People & Relationships",
  COMMUNICATION: "Communication & Positioning",
};

export default async function BibliotecaPage() {
  const supabase = await createClient();
  const user = await getAuthUser();

  const mentee = await requireProgram(supabase, user!);
  const admin = createAdminClient();
  const journey = await ensureJourneyState(admin, mentee.id);

  // Sem policy de RLS pra knowledge_documents de propósito (0004_fase1_schema.sql)
  // — mentorado nunca acessa a tabela direto, só via este server component
  // com service_role, filtrado por visibilidade e etapa liberada.
  const { data: documents } = await admin
    .from("knowledge_documents")
    .select("id, titulo, tipo, pilar, etapas")
    .eq("visibilidade", "turma")
    .overlaps("etapas", journey.etapas_liberadas)
    .order("criado_em", { ascending: true });

  return (
    <main className="shell px-6 py-10">
      <p className="text-xs font-bold uppercase tracking-widest text-primary">
        Biblioteca
      </p>
      <h1 className="mb-8 font-serif text-3xl font-normal leading-tight text-foreground">
        Playbooks e frameworks
      </h1>

      {!documents || documents.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Nada liberado ainda para a sua etapa atual.
        </p>
      ) : (
        <Card className="py-0">
          <CardContent className="px-0">
            <ul>
              {documents.map((doc, index) => (
                <li key={doc.id} className="border-b border-border last:border-b-0">
                  <Link
                    href={`/biblioteca/${doc.id}`}
                    className="flex items-baseline gap-4 px-6 py-5 outline-none hover:bg-secondary/50 focus-visible:ring-2 focus-visible:ring-ring/50"
                  >
                    <span className="w-6 flex-none font-sans text-sm font-bold text-primary">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <span className="min-w-0 flex-1 font-serif text-lg leading-snug text-foreground">
                      {doc.titulo.replace(/^Playbook de /, "")}
                    </span>
                    <span className="flex-none text-right font-sans text-[11px] uppercase tracking-widest text-muted-foreground">
                      {(doc.pilar && PILAR_LABEL[doc.pilar]) ?? TIPO_LABEL[doc.tipo] ?? doc.tipo}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </main>
  );
}
