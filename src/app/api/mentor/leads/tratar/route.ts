import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isMentor } from "@/lib/mentor";
import { ehSessionId } from "@/lib/lp-agent/validacao";

// "Já tratei" no cartão de leads do Console: o mentor marca o lead que já
// respondeu, e ele sai do topo da lista. Só mentor.
export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || !isMentor(user.email)) {
    return new Response("Não autorizado.", { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const leadId = typeof body?.leadId === "string" ? body.leadId : "";
  if (!ehSessionId(leadId)) {
    return new Response("leadId inválido.", { status: 400 });
  }
  const tratado = body?.tratado !== false;

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("lp_leads")
    .update({ tratado_em: tratado ? new Date().toISOString() : null })
    .eq("id", leadId)
    .select("id");

  if (error) return new Response("Falha ao salvar.", { status: 500 });
  if (!data || data.length === 0) return new Response("Lead não encontrado.", { status: 404 });
  return Response.json({ ok: true });
}
