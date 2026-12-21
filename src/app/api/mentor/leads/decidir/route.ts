import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isMentor } from "@/lib/mentor";
import { lerDecisao } from "@/lib/lp-agent/decisao";

// Decisão do mentor no cartão de leads do Console: convidar para o Executive
// Diagnostic, não seguir, ou desfazer. A decisão tira o lead do topo da fila
// (tratado_em); desfazer o devolve. Só mentor.
export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || !isMentor(user.email)) {
    return new Response("Não autorizado.", { status: 403 });
  }

  const lida = lerDecisao(await request.json().catch(() => null));
  if (!lida.ok) return new Response(lida.erro, { status: 400 });

  const agora = new Date().toISOString();
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("lp_leads")
    .update({
      decisao: lida.decisao,
      decisao_em: lida.decisao ? agora : null,
      decisao_motivo: lida.motivo,
      tratado_em: lida.decisao ? agora : null,
      // Só o convidado tem etapa de funil: desfazer ou não seguir limpa a etapa.
      ...(lida.decisao === "convidado" ? {} : { funil_status: null, funil_em: null }),
    })
    .eq("id", lida.leadId)
    .select("id");

  if (error) return new Response("Falha ao salvar.", { status: 500 });
  if (!data || data.length === 0) return new Response("Lead não encontrado.", { status: 404 });
  return Response.json({ ok: true });
}
