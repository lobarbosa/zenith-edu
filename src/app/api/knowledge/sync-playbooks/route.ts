import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isMentor } from "@/lib/mentor";
import { syncPlaybooks } from "@/lib/knowledge/sync-playbooks";

// O embedding de todos os trechos é uma chamada externa que pode levar
// dezenas de segundos.
export const maxDuration = 300;

export async function POST() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Corpus é IP do produto — mesma allowlist de /api/knowledge/ingest.
  if (!user || !isMentor(user.email)) {
    return new Response("Não autorizado.", { status: 403 });
  }

  try {
    const playbooks = await syncPlaybooks(createAdminClient());
    return Response.json({ ok: true, playbooks });
  } catch (error) {
    console.error("sync-playbooks falhou", error);
    return new Response(
      "Não foi possível atualizar a biblioteca. Nada foi apagado; tente de novo em um minuto.",
      { status: 502 }
    );
  }
}
