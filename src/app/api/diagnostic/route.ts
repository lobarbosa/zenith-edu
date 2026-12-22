import Anthropic from "@anthropic-ai/sdk";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { buildDiagnosticRequest } from "@/lib/agents/chat-request";
import { DIAGNOSTIC_KICKOFF_MESSAGE, DIAGNOSTIC_META_MARKER } from "@/lib/agents/diagnostic-kickoff";
import { classifyDiagnosticProgress } from "@/lib/agents/diagnostic-block-classifier";
import { synthesizeExecutiveProfile } from "@/lib/agents/executive-profile";
import { priceUsage } from "@/lib/agents/pricing";
import { logModelUsage } from "@/lib/agents/usage-log";
import { normalizeHistory } from "@/lib/agents/history";
import { CONSENT_COLUMNS, CONSENT_REQUIRED_MESSAGE, hasConsent } from "@/lib/consent";
import { MAX_MESSAGE_LENGTH } from "@/lib/chat-limits";
import { atingiuLimiteDeTurnos, LIMITE_DE_TURNOS_MENSAGEM } from "@/lib/diagnostic-limits";

const anthropic = new Anthropic();
const CONVERSATION_MODEL = "claude-sonnet-5-6";
// Teto de segurança, não alvo — ver o mesmo comentário em /api/chat. O
// diagnóstico faz uma pergunta por vez; o teto existe para o raciocínio do
// modelo não cortar a pergunta no meio.
const MAX_OUTPUT_TOKENS = 4096;

export async function POST(request: Request) {
  const requestStartedAt = Date.now();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return new Response("Não autenticado.", { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const sessionId = body?.sessionId;

  if (typeof sessionId !== "string" || sessionId.length === 0) {
    return new Response("sessionId é obrigatório.", { status: 400 });
  }

  // RLS garante que só retorna a sessão se pertencer ao usuário autenticado.
  const { data: session } = await supabase
    .from("diagnostic_sessions")
    .select("id, status, current_block, mentee_id")
    .eq("id", sessionId)
    .single();

  if (!session) {
    return new Response("Sessão não encontrada.", { status: 404 });
  }

  if (session.status === "concluida") {
    return new Response("Este diagnóstico já foi concluído.", { status: 400 });
  }

  const currentBlock = session.current_block;
  const menteeId = session.mentee_id;

  const rawMessage = typeof body.message === "string" ? body.message.trim() : "";
  const hasMessage = rawMessage.length > 0 && rawMessage.length <= MAX_MESSAGE_LENGTH;

  const [{ data: existingMessages, error: historyError }, { data: consentimento }] =
    await Promise.all([
      supabase
        .from("messages")
        .select("role, content")
        .eq("session_id", sessionId)
        .order("created_at", { ascending: true }),
      supabase
        .from("mentees")
        .select(CONSENT_COLUMNS)
        .eq("id", menteeId)
        .maybeSingle(),
    ]);

  // A tela já não abre a conversa sem consentimento; esta é a trava que vale,
  // porque a rota pode ser chamada sem passar pela tela. Sem registro na
  // versão em vigor, nenhuma mensagem é gravada nem enviada ao modelo.
  if (!hasConsent(consentimento)) {
    return new Response(CONSENT_REQUIRED_MESSAGE, { status: 403 });
  }

  if (historyError) {
    return new Response("Falha ao carregar o histórico.", { status: 500 });
  }

  const history = normalizeHistory(
    (existingMessages ?? []) as { role: "user" | "assistant"; content: string }[]
  );
  const agenteJaRespondeu = history.some((m) => m.role === "assistant");

  if (!hasMessage && agenteJaRespondeu) {
    return new Response("Mensagem inválida.", { status: 400 });
  }

  if (hasMessage && atingiuLimiteDeTurnos(history)) {
    console.warn(JSON.stringify({ evento: "diagnostico_limite_de_turnos", sessionId }));
    return new Response(LIMITE_DE_TURNOS_MENSAGEM, { status: 429 });
  }

  // Abertura que não fechou: a mensagem sintética de início foi gravada mas
  // a primeira resposta nunca chegou (falha da API, aba fechada). Antes isso
  // deixava o prospect numa conversa em branco pra sempre — a tela não
  // reabria sozinha porque "já havia mensagem", e a rota recusava reabrir
  // pelo mesmo motivo. Agora a abertura é refeita sobre a mensagem que já
  // existe, sem gravar uma segunda.
  const reabrindo = !hasMessage && history.length > 0;
  const userText = hasMessage ? rawMessage : DIAGNOSTIC_KICKOFF_MESSAGE;

  if (!reabrindo) {
    const { error: insertUserError } = await supabase.from("messages").insert({
      session_id: sessionId,
      role: "user",
      content: userText,
      block: currentBlock,
    });

    if (insertUserError) {
      return new Response("Falha ao salvar a mensagem.", { status: 500 });
    }
  }

  const { system, messages } = buildDiagnosticRequest(
    reabrindo ? history : [...history, { role: "user" as const, content: userText }]
  );

  const stream = anthropic.messages.stream({
    model: CONVERSATION_MODEL,
    max_tokens: MAX_OUTPUT_TOKENS,
    output_config: { effort: "high" },
    system,
    messages,
  });

  const encoder = new TextEncoder();
  let fullText = "";
  let firstTokenAt: number | null = null;

  async function finalizeTurn(controller: ReadableStreamDefaultController<Uint8Array>) {
    try {
      const finalMessage = await stream.finalMessage();
      // Tempo até o primeiro token, contado da chegada da requisição — a
      // "latência de primeira resposta" de SPEC-SOFTWARE.md §13. Ver o mesmo
      // trecho em /api/chat.
      const latenciaMs = (firstTokenAt ?? Date.now()) - requestStartedAt;
      const priced = priceUsage(CONVERSATION_MODEL, finalMessage.usage);
      const conversationCost = priced.custoUsd;

      logModelUsage({
        rota: "diagnostic",
        agente: "diagnostic",
        modelo: CONVERSATION_MODEL,
        priced,
        thinkingTokens: finalMessage.usage.output_tokens_details?.thinking_tokens ?? null,
        stopReason: finalMessage.stop_reason,
      });

      if (finalMessage.stop_reason !== "end_turn") {
        console.warn(
          JSON.stringify({
            evento: "turno_incompleto",
            rota: "diagnostic",
            bloco: currentBlock,
            stop_reason: finalMessage.stop_reason,
            output_tokens: finalMessage.usage.output_tokens,
          })
        );
      }

      // Sem texto não há o que gravar nem o que classificar: uma mensagem
      // vazia no histórico faria a API recusar todos os turnos seguintes, e
      // aqui o histórico vai inteiro — o diagnóstico travaria de vez. O
      // custo do turno é contabilizado do mesmo jeito: ele foi cobrado.
      const temTexto = fullText.trim().length > 0;

      if (temTexto) {
        await supabase.from("messages").insert({
          session_id: sessionId,
          role: "assistant",
          content: fullText,
          block: currentBlock,
        });
      }

      const classification = temTexto
        ? await classifyDiagnosticProgress(anthropic, currentBlock, fullText)
        : { bloco: currentBlock, concluido: false, inputTokens: 0, outputTokens: 0, custoUsd: 0 };

      // A sessão só é gravada pelo servidor (migration 0019 tirou a policy de
      // update do dono): status, bloco e custo não podem vir de uma chamada
      // direta à API do banco. A posse já foi conferida na leitura do início,
      // que passou pelo RLS.
      const admin = createAdminClient();
      const { data: current } = await admin
        .from("diagnostic_sessions")
        .select("input_tokens, output_tokens, custo_usd")
        .eq("id", sessionId)
        .single();

      await admin
        .from("diagnostic_sessions")
        .update({
          current_block: classification.bloco,
          status: classification.concluido ? "concluida" : "em_andamento",
          completed_at: classification.concluido ? new Date().toISOString() : null,
          input_tokens: (current?.input_tokens ?? 0) + priced.inputTokens + classification.inputTokens,
          output_tokens: (current?.output_tokens ?? 0) + priced.outputTokens + classification.outputTokens,
          custo_usd: Number(current?.custo_usd ?? 0) + conversationCost + classification.custoUsd,
        })
        .eq("id", sessionId);

      // agent_runs: mesma observabilidade de custo/latência que copiloto e
      // artefato já têm (SPEC-SOFTWARE.md §7 regra 10) — o diagnóstico só
      // acumulava custo em diagnostic_sessions até aqui, sem entrar no
      // Mentor Console (Fase 4, §13: alerta de latência de primeira
      // resposta usa esta tabela).
      await admin.from("agent_runs").insert({
        mentee_id: menteeId,
        agent_key: "diagnostic",
        modelo: CONVERSATION_MODEL,
        input_tokens: priced.inputTokens,
        output_tokens: priced.outputTokens,
        custo_usd: conversationCost,
        latencia_ms: latenciaMs,
      });

      if (classification.concluido) {
        await synthesizeExecutiveProfile(supabase, admin, { id: sessionId, mentee_id: menteeId });
      }

      const meta = JSON.stringify({ bloco: classification.bloco, concluido: classification.concluido });
      controller.enqueue(encoder.encode(`${DIAGNOSTIC_META_MARKER}${meta}`));
    } catch (error) {
      console.error("diagnostic finalizeTurn falhou", error);
    } finally {
      // Mesmo caso de /api/chat: se a chamada à Anthropic falha, o listener
      // "error" já fechou o controller, e fechar de novo lança "Controller
      // is already closed" como rejeição não tratada.
      try {
        controller.close();
      } catch {
        // já fechado por controller.error()
      }
    }
  }

  const readable = new ReadableStream({
    start(controller) {
      stream.on("text", (text) => {
        firstTokenAt ??= Date.now();
        fullText += text;
        controller.enqueue(encoder.encode(text));
      });

      stream.on("end", () => {
        void finalizeTurn(controller);
      });

      stream.on("error", (error) => controller.error(error));
    },
    cancel() {
      stream.abort();
    },
  });

  return new Response(readable, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
