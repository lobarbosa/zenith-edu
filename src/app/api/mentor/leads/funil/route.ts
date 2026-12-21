import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isMentor } from "@/lib/mentor";
import { lerFunil } from "@/lib/lp-agent/funil";
import { ehSessionId } from "@/lib/lp-agent/validacao";

// Status do lead no funil (agendado, realizado, proposta, fechado). Só mentor.
export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || !isMentor(user.email)) {
    return new Response("Não autorizado.", { status: 403 });
  }

  const lido = lerFunil(await request.json().catch(() => null), ehSessionId);
  if (!lido.ok) return new Response(lido.erro, { status: 400 });

  const agora = new Date().toISOString();
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("lp_leads")
    .update({
      funil_status: lido.status,
      funil_em: lido.status ? agora : null,
    })
    .eq("id", lido.leadId)
    .select("id");

  if (error) return new Response("Falha ao salvar.", { status: 500 });
  if (!data || data.length === 0) return new Response("Lead não encontrado.", { status: 404 });

  // Marcar uma etapa do funil é ter convidado: sem a decisão, o lead ficava na
  // fila de prazo do Painel mesmo com a conversa já agendada.
  if (lido.status) {
    const { error: erroDecisao } = await admin
      .from("lp_leads")
      .update({ decisao: "convidado", decisao_em: agora, decisao_motivo: null, tratado_em: agora })
      .eq("id", lido.leadId)
      .or("decisao.is.null,decisao.neq.convidado");
    if (erroDecisao) return new Response("Etapa salva, mas a decisão não. Marque Convidar.", { status: 500 });
  }
  return Response.json({ ok: true });
}
