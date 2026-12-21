import { createClient, getAuthUser } from "@/lib/supabase/server";
import { requireProgram } from "@/lib/mentee-access";
import { CONSENT_COLUMNS, hasConsent } from "@/lib/consent";
import { ConsentForm } from "@/components/consent-form";
import { Card, CardContent } from "@/components/ui/card";
import { conversationStarters } from "@/lib/chat-starters";
import { CopilotoChat } from "./copiloto-chat";

const HISTORY_LIMIT = 40;

export default async function CopilotoPage() {
  const supabase = await createClient();
  const user = await getAuthUser();

  const mentee = await requireProgram(supabase, user!);

  const { data: consentimento } = await supabase
    .from("mentees")
    .select(CONSENT_COLUMNS)
    .eq("id", mentee.id)
    .maybeSingle();

  // /api/chat recusa sem consentimento; a tela pede antes, em vez de deixar
  // a pessoa escrever uma mensagem que vai voltar com erro.
  if (!hasConsent(consentimento)) {
    return (
      <main className="shell-narrow px-6 py-10">
        <p className="text-xs font-bold uppercase tracking-widest text-primary">Copiloto</p>
        <h1 className="mb-8 font-serif text-3xl font-normal leading-tight text-foreground">
          Antes de continuar
        </h1>
        <Card>
          <CardContent>
            <ConsentForm idPrefix="copiloto" />
          </CardContent>
        </Card>
      </main>
    );
  }

  // Mesmo filtro do histórico em /api/chat: RLS de messages combina (OR) o
  // caminho session_id (diagnóstico) com o de conversation_id (copiloto).
  const { data: rows } = await supabase
    .from("messages")
    .select("role, content, agent_key")
    .not("conversation_id", "is", null)
    .order("created_at", { ascending: false })
    .limit(HISTORY_LIMIT);

  const initialMessages = (rows ?? [])
    .slice()
    .reverse()
    .map((m: { role: string; content: string; agent_key: string | null }) => ({
      role: m.role as "user" | "assistant",
      content: m.content,
      agentKey: m.agent_key ?? undefined,
    }));

  // Só para a conversa que ainda não começou: os gaps viram ponto de partida.
  let starters: string[] = [];
  if (initialMessages.length === 0) {
    const { data: profile } = await supabase
      .from("executive_profiles")
      .select("perfil")
      .eq("mentee_id", mentee.id)
      .eq("status", "validado")
      .order("version", { ascending: false })
      .limit(1)
      .maybeSingle();
    starters = conversationStarters(profile?.perfil);
  }

  return <CopilotoChat initialMessages={initialMessages} starters={starters} />;
}
