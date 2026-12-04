import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isMentor } from "@/lib/mentor";
import { VoyageError } from "@/lib/knowledge/embeddings";
import { PlaybookIndexError, syncPlaybook } from "@/lib/knowledge/sync-playbooks";

// Um playbook por chamada. O tempo vai quase todo em esperar o limite por
// minuto da Voyage quando a conta está no plano gratuito.
export const maxDuration = 300;

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Corpus é IP do produto — mesma allowlist de /api/knowledge/ingest.
  if (!user || !isMentor(user.email)) {
    return new Response("Não autorizado.", { status: 403 });
  }

  const body = (await request.json().catch(() => null)) as { indice?: unknown } | null;
  const indice = body?.indice;
  if (typeof indice !== "number" || !Number.isInteger(indice) || indice < 0) {
    return new Response("Informe qual playbook atualizar.", { status: 400 });
  }

  try {
    return Response.json(await syncPlaybook(createAdminClient(), indice));
  } catch (error) {
    if (error instanceof PlaybookIndexError) {
      return new Response("Playbook não encontrado.", { status: 400 });
    }
    console.error("sync-playbooks falhou", error);
    if (error instanceof VoyageError && error.status === 429) {
      return new Response(
        "O serviço de embeddings está limitando as chamadas. Nada foi apagado; clique de novo em alguns minutos para continuar de onde parou.",
        { status: 502 }
      );
    }
    return new Response(
      "Não foi possível atualizar este playbook. Nada foi apagado; clique de novo para continuar de onde parou.",
      { status: 502 }
    );
  }
}
