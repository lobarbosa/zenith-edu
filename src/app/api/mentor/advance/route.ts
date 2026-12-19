import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isMentor } from "@/lib/mentor";
import { ensureMentee } from "@/lib/mentees";
import { avancarEtapa } from "@/lib/agents/avanco-etapa";

// Avanço manual: o mesmo critério do automático (todos os mapas da etapa
// validados). Serve para corrigir etapa já validada antes do avanço automático.
export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || !isMentor(user.email)) {
    return new Response("Não autorizado.", { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const menteeId = body?.menteeId;

  if (typeof menteeId !== "string" || menteeId.length === 0) {
    return new Response("menteeId é obrigatório.", { status: 400 });
  }

  // atualizado_por referencia mentees(id), mesmo caso de artifacts.validado_por.
  const mentorMentee = await ensureMentee(supabase, user);
  const resultado = await avancarEtapa(createAdminClient(), menteeId, mentorMentee.id);

  if (!resultado.ok) {
    return new Response(resultado.mensagem, { status: resultado.status });
  }

  return Response.json({ ok: true, journey: resultado.journey });
}
