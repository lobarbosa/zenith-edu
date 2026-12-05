import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isMentor } from "@/lib/mentor";
import { canGenerateProfile, profileGap } from "@/lib/mentee-status";
import { synthesizeExecutiveProfile } from "@/lib/agents/executive-profile";

// A síntese do perfil é uma chamada a Opus sobre a transcrição inteira.
export const maxDuration = 300;

// O mentor gera o Perfil Executivo de quem concluiu o diagnóstico e ficou
// sem perfil para revisar — a síntese automática falhou, ou o rascunho foi
// rejeitado. Antes disto o único caminho era POST /api/profile, que nenhuma
// tela chama (ARCHITECTURE §38.3, item 1).
//
// O perfil nasce como rascunho, numa versão nova: nada é sobrescrito e nada
// é exibido como validado sem a revisão do mentor.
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

  const admin = createAdminClient();

  const [{ data: session }, { data: profile }] = await Promise.all([
    admin
      .from("diagnostic_sessions")
      .select("id, status, current_block, completed_at, mentee_id")
      .eq("mentee_id", menteeId)
      .order("started_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    admin
      .from("executive_profiles")
      .select("status, version")
      .eq("mentee_id", menteeId)
      .order("version", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  if (!session) {
    return new Response("Diagnóstico não encontrado.", { status: 404 });
  }

  const now = Date.now();
  if (!canGenerateProfile(session, profile, now)) {
    if (profileGap(session, profile, now) === "gerando") {
      return new Response(
        "A síntese automática ainda pode estar em andamento. Aguarde alguns minutos e recarregue.",
        { status: 409 }
      );
    }
    if (session.status !== "concluida") {
      return new Response("O diagnóstico ainda não foi concluído.", { status: 400 });
    }
    return new Response("Já existe um perfil para revisar ou validado.", { status: 409 });
  }

  const created = await synthesizeExecutiveProfile(admin, admin, {
    id: session.id,
    mentee_id: session.mentee_id,
  });

  if (!created) {
    return new Response("A síntese falhou de novo. Tente mais uma vez em alguns minutos.", {
      status: 502,
    });
  }

  return Response.json({ ok: true, profile: created });
}
