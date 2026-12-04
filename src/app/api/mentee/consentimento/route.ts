import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { consentPatch, hasConsent } from "@/lib/consent";

// Registra o consentimento de quem já passou pela identificação — a porta do
// copiloto. Quem está entrando agora consente em /api/mentee/perfil, junto
// com os dados; as duas rotas gravam pelo mesmo `consentPatch`.
export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return new Response("Não autorizado.", { status: 401 });
  }

  const body = await request.json().catch(() => null);
  if ((body as Record<string, unknown> | null)?.consentimento !== true) {
    return new Response("Marque a autorização para continuar.", { status: 400 });
  }

  const { data: mentee } = await supabase
    .from("mentees")
    .select("id, consentimento_em, consentimento_versao")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!mentee) {
    return new Response("Mentorado não encontrado.", { status: 404 });
  }

  // Já registrado nesta versão: vale a data da primeira vez.
  if (hasConsent(mentee)) {
    return Response.json({ ok: true });
  }

  // Não há policy de UPDATE em `mentees` (ver /api/mentee/perfil): a escrita
  // é do servidor, só nestas duas colunas.
  const admin = createAdminClient();
  const { error } = await admin.from("mentees").update(consentPatch()).eq("id", mentee.id);

  if (error) {
    console.error("Falha ao registrar consentimento:", error);
    return new Response("Falha ao registrar.", { status: 500 });
  }

  return Response.json({ ok: true });
}
