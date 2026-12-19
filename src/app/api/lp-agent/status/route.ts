import { lpAgenteAtivo } from "@/lib/lp-agent/ativo";
import { LP_OPENING_MESSAGE, LP_PRIVACY_NOTICE } from "@/lib/lp-agent/prompt";
import { createAdminClient } from "@/lib/supabase/admin";
import { custoDeHoje, tetoEstourado } from "@/lib/lp-agent/uso";
import { lerConversa } from "@/lib/lp-agent/conversa";
import { contatoPublico } from "@/lib/lp-agent/contato";
import { ehSessionId } from "@/lib/lp-agent/validacao";

// Usado pela LP para decidir se mostra o agente ou o CTA anterior, e para
// carregar os textos fixos (abertura e aviso) sem duplicá-los no HTML.
//
// Com ?sessionId=<uuid>, devolve também a conversa dessa sessão, para a página
// retomá-la depois de recarregar. O UUID é aleatório e só a própria pessoa o
// tem (fica no sessionStorage dela): quem o conhece lê a conversa, ninguém mais.
//
// Desligado, não toca o banco. Ligado, o teto de gasto do dia entra aqui: passou
// do teto, responde ativo=false e a LP volta ao CTA que abre o login.
const SEM_CACHE = { "Cache-Control": "no-store" };

export async function GET(request: Request) {
  const textos = { abertura: LP_OPENING_MESSAGE, aviso: LP_PRIVACY_NOTICE };

  if (!lpAgenteAtivo()) {
    return Response.json({ ativo: false, ...textos }, { headers: SEM_CACHE });
  }

  const admin = createAdminClient();
  const gasto = await custoDeHoje(admin);
  // Sem leitura do gasto não há como saber se o teto passou: tratar como desligado.
  if (gasto === null || tetoEstourado(gasto)) {
    return Response.json({ ativo: false, ...textos }, { headers: SEM_CACHE });
  }

  const sessionId = new URL(request.url).searchParams.get("sessionId");
  if (!ehSessionId(sessionId)) {
    return Response.json({ ativo: true, ...textos }, { headers: SEM_CACHE });
  }

  const conversa = await lerConversa(admin, sessionId);
  return Response.json(
    {
      ativo: true,
      ...textos,
      conversa: conversa
        ? {
            mensagens: conversa.mensagens,
            etapa: conversa.etapa,
            encerrada: conversa.encerrada,
            desfecho: conversa.desfecho,
            contato: conversa.desfecho === "qualificado" ? contatoPublico() : null,
            temEmail: conversa.temEmail,
          }
        : null,
    },
    { headers: SEM_CACHE }
  );
}
