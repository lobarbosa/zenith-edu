import { lpAgenteAtivo } from "@/lib/lp-agent/ativo";
import { LP_OPENING_MESSAGE, LP_PRIVACY_NOTICE } from "@/lib/lp-agent/prompt";

// Usado pela LP para decidir se mostra o agente ou o CTA anterior, e para
// carregar os textos fixos (abertura e aviso) sem duplicá-los no HTML.
export async function GET() {
  return Response.json(
    {
      ativo: lpAgenteAtivo(),
      abertura: LP_OPENING_MESSAGE,
      aviso: LP_PRIVACY_NOTICE,
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
