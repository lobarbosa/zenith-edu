import Anthropic from "@anthropic-ai/sdk";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { ensureMentee } from "@/lib/mentees";
import { isInProgram } from "@/lib/mentee-access";
import { routeMessage } from "@/lib/agents/router";
import { AGENT_PILAR, type AgentKey } from "@/lib/agents/router-prompt";
import {
  ensureJourneyState,
  etapaAgent,
  isEtapa,
  ETAPA_MES,
  type Etapa,
} from "@/lib/agents/journey";
import { territoryBridgeInstruction } from "@/lib/agents/copilot-prompt";
import { summarizePerfil, summarizeArtifacts } from "@/lib/agents/context";
import { buildCopilotRequest } from "@/lib/agents/chat-request";
import { searchKnowledge } from "@/lib/knowledge/retrieval";
import { detectSignals } from "@/lib/agents/signals";
import { priceUsage } from "@/lib/agents/pricing";
import { logModelUsage } from "@/lib/agents/usage-log";
import { CONSENT_COLUMNS, CONSENT_REQUIRED_MESSAGE, hasConsent } from "@/lib/consent";
import { CHAT_META_MARKER } from "@/lib/agents/chat-meta";
import { extractAttachment, type NativeBlock } from "@/lib/attachments/extract";
import { ATTACHMENTS_BUCKET, MAX_FILES_PER_MESSAGE } from "@/lib/attachments/limits";
import { MAX_MESSAGE_LENGTH } from "@/lib/chat-limits";
import { ownsStoragePath } from "@/lib/attachments/ownership";
import { normalizeHistory, stableWindowSize, HISTORY_BASE, HISTORY_FETCH_LIMIT } from "@/lib/agents/history";

const anthropic = new Anthropic();
const CONVERSATION_MODEL = "claude-sonnet-5-6";
const ROUTER_MODEL = "claude-haiku-4-5";
const SIGNALS_MODEL = "claude-haiku-4-5";
const ROUTER_HISTORY_LIMIT = 6;
// Teto de segurança, não alvo: o modelo não escreve mais porque o teto é
// maior. Sonnet 5 raciocina antes de responder e o raciocínio sai do mesmo
// orçamento — com 2048 uma resposta podia ser cortada no meio, paga e
// inútil. O valor mantém a resposta dentro do limite de 32.000 caracteres
// de `messages.content` (migration 0008).
const MAX_OUTPUT_TOKENS = 6000;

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
  const rawMessage = typeof body?.message === "string" ? body.message.trim() : "";
  const attachmentIds = Array.isArray(body?.attachmentIds)
    ? body.attachmentIds.filter((id: unknown): id is string => typeof id === "string")
    : [];

  if (!rawMessage) {
    return new Response("Escreva uma mensagem antes de enviar.", { status: 400 });
  }
  if (rawMessage.length > MAX_MESSAGE_LENGTH) {
    return new Response(
      `A mensagem passou de ${MAX_MESSAGE_LENGTH.toLocaleString("pt-BR")} caracteres. Divida em duas.`,
      { status: 400 }
    );
  }
  if (attachmentIds.length > MAX_FILES_PER_MESSAGE) {
    return new Response(`No máximo ${MAX_FILES_PER_MESSAGE} anexos por mensagem.`, { status: 400 });
  }

  const mentee = await ensureMentee(supabase, user);

  // O copiloto é do programa, não do diagnóstico: prospect não fala com ele
  // nem antes nem depois do perfil ficar pronto, só depois do aceite.
  if (!isInProgram(mentee)) {
    return new Response("Disponível depois do aceite no programa.", { status: 403 });
  }

  const admin = createAdminClient();

  // RLS de messages combina (OR) a policy do caminho session_id (diagnóstico)
  // com a do caminho conversation_id (copiloto) — filtra aqui pra não
  // misturar transcrição do Executive Diagnostic no histórico do copiloto.
  //
  // A jornada vem antes do roteador: sem a etapa atual ele não tem destino
  // seguro pra onde cair quando a classificação falha. As duas leituras não
  // dependem uma da outra, então vão juntas.
  const [{ data: recentRows, count: totalMessages }, journey, { data: consentimento }] =
    await Promise.all([
      supabase
        .from("messages")
        .select("role, content", { count: "exact" })
        .not("conversation_id", "is", null)
        .order("created_at", { ascending: false })
        .limit(HISTORY_FETCH_LIMIT),
      ensureJourneyState(admin, mentee.id),
      supabase.from("mentees").select(CONSENT_COLUMNS).eq("id", mentee.id).maybeSingle(),
    ]);

  // Mesma trava do diagnóstico: sem consentimento registrado na versão em
  // vigor, nada é roteado, gravado nem enviado ao modelo. Quem concluiu o
  // diagnóstico antes de o passo existir consente na porta do copiloto.
  if (!hasConsent(consentimento)) {
    return new Response(CONSENT_REQUIRED_MESSAGE, { status: 403 });
  }

  // O começo da janela só anda de 20 em 20 mensagens, para o prefixo do
  // histórico se repetir entre turnos (ver stableWindowSize). Sem a
  // contagem, cai na janela fixa de antes.
  const windowSize =
    typeof totalMessages === "number" ? stableWindowSize(totalMessages) : HISTORY_BASE;

  const history = normalizeHistory(
    (recentRows ?? []).slice(0, windowSize).reverse() as {
      role: "user" | "assistant";
      content: string;
    }[]
  );

  const routerHistoryText = history
    .slice(-ROUTER_HISTORY_LIMIT)
    .map((m) => `${m.role === "user" ? "Mentorado" : "Copiloto"}: ${m.content}`)
    .join("\n");

  const etapaAtual: Etapa = isEtapa(journey.etapa_atual) ? journey.etapa_atual : "FIND";
  const route = await routeMessage(anthropic, routerHistoryText, rawMessage, etapaAtual);

  // Sem leitura clara do tema — saudação, dúvida sobre o programa — fica na
  // etapa atual em vez de chutar um destino.
  const etapaPedida = route.intencaoClara && route.confianca !== "baixa" ? route.etapa : etapaAtual;

  // Etapa pedida ainda não liberada: quem responde é o copiloto da etapa
  // atual, fazendo a ponte em vez de recusar seco (SPEC-AGENTS.md §4).
  const liberada = journey.etapas_liberadas.includes(etapaPedida);
  const etapaEfetiva = liberada ? etapaPedida : etapaAtual;
  const effectiveAgent: AgentKey = etapaAgent(etapaEfetiva);

  const [profileResult, artifactsResult, ragTrechos] = await Promise.all([
    supabase
      .from("executive_profiles")
      .select("perfil")
      .eq("mentee_id", mentee.id)
      .eq("status", "validado")
      .order("version", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("artifacts")
      .select("tipo, versao, conteudo")
      .eq("mentee_id", mentee.id)
      .eq("status", "validado_mentor"),
    searchKnowledge(admin, rawMessage, AGENT_PILAR[effectiveAgent], journey.etapas_liberadas),
  ]);

  // Anexos: linhas restritas ao próprio mentorado via RLS (client anon), os
  // bytes vêm do bucket privado via admin (sem policy de Storage pro
  // mentorado). Formato/tamanho já foram validados no upload
  // (POST /api/attachments) — aqui só extrai.
  const attachmentRows =
    attachmentIds.length > 0
      ? (
          await supabase
            .from("attachments")
            .select("id, tipo_mime, storage_path, nome_arquivo")
            .in("id", attachmentIds)
            .eq("mentee_id", mentee.id)
        ).data ?? []
      : [];

  if (attachmentIds.length > 0 && attachmentRows.length !== attachmentIds.length) {
    return new Response("Um ou mais anexos não foram encontrados.", { status: 400 });
  }

  // O download abaixo roda como admin, sobre um caminho que a própria pessoa
  // consegue gravar na linha — ver ownsStoragePath.
  if (attachmentRows.some((row) => !ownsStoragePath(mentee.id, row.storage_path))) {
    console.error("chat: anexo com storage_path fora do prefixo do mentorado", mentee.id);
    return new Response("Um ou mais anexos não foram encontrados.", { status: 400 });
  }

  // Os arquivos descem em paralelo — em série, cada anexo somava o tempo de
  // um download à espera pelo primeiro token. Promise.all preserva a ordem
  // em que o mentorado anexou.
  const extraidos = await Promise.all(
    attachmentRows.map(async (row) => {
      const { data: fileData, error: downloadError } = await admin.storage
        .from(ATTACHMENTS_BUCKET)
        .download(row.storage_path);

      if (downloadError || !fileData) {
        console.error("chat: falha ao baixar anexo", row.id, downloadError);
        return null;
      }

      const bytes = Buffer.from(await fileData.arrayBuffer());
      return { nome: row.nome_arquivo, extracted: await extractAttachment(row.tipo_mime, bytes) };
    })
  );

  const nativeBlocks: NativeBlock[] = [];
  const anexosTexto: string[] = [];

  for (const item of extraidos) {
    if (!item) continue;
    if (item.extracted.kind === "native") {
      nativeBlocks.push(item.extracted.block);
    } else {
      anexosTexto.push(`Arquivo "${item.nome}":\n${item.extracted.text}`);
    }
  }

  const perfilResumo = summarizePerfil(profileResult.data?.perfil ?? null);

  // Conversa contínua por território: reaproveita a mais recente do mesmo
  // agent_key (SPEC-AGENTS.md §4, "continuidade vale"), ou abre uma nova.
  const { data: existingConversation } = await supabase
    .from("conversations")
    .select("id")
    .eq("mentee_id", mentee.id)
    .eq("agent_key", effectiveAgent)
    .order("ultima_atividade", { ascending: false })
    .limit(1)
    .maybeSingle();

  let conversationId = existingConversation?.id as string | undefined;

  if (!conversationId) {
    const { data: created, error: createError } = await supabase
      .from("conversations")
      .insert({ mentee_id: mentee.id, agent_key: effectiveAgent, etapa: etapaEfetiva })
      .select("id")
      .single();

    if (createError || !created) {
      return new Response("Falha ao abrir conversa.", { status: 500 });
    }
    conversationId = created.id;
  }

  const { data: insertedUserMessage, error: insertUserError } = await supabase
    .from("messages")
    .insert({
      conversation_id: conversationId,
      role: "user",
      content: rawMessage,
      agent_key: effectiveAgent,
    })
    .select("id")
    .single();

  if (insertUserError || !insertedUserMessage) {
    return new Response("Falha ao salvar a mensagem.", { status: 500 });
  }

  if (attachmentRows.length > 0) {
    // O anexo pode ter sido enviado antes de o roteador decidir o
    // território desta mensagem (POST /api/attachments não sabe rotear —
    // ver comentário lá). Corrige conversation_id pro valor real aqui, ao
    // mesmo tempo que vincula message_id. Roda como admin: não há policy
    // de update pro mentorado em attachments (só select/insert).
    await admin
      .from("attachments")
      .update({ conversation_id: conversationId, message_id: insertedUserMessage.id })
      .in(
        "id",
        attachmentRows.map((row) => row.id)
      );
  }

  const { system, messages } = buildCopilotRequest({
    agent: effectiveAgent,
    bridge: liberada ? null : territoryBridgeInstruction(etapaPedida, ETAPA_MES[etapaPedida]),
    perfilResumo,
    artefatosResumo: summarizeArtifacts(artifactsResult.data ?? []),
    ragTrechos,
    anexosTexto,
    history,
    userText: rawMessage,
    nativeBlocks,
  });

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
      // SPEC-SOFTWARE.md §13 alerta sobre "latência de primeira resposta":
      // o tempo até o primeiro token, contado da chegada da requisição — é o
      // que a pessoa espera olhando pra tela. Isto gravava a duração do turno
      // inteiro, que passa de 3s em praticamente toda resposta: o alerta de
      // latência do console estaria sempre aceso.
      const latenciaMs = (firstTokenAt ?? Date.now()) - requestStartedAt;
      const priced = priceUsage(CONVERSATION_MODEL, finalMessage.usage);

      logModelUsage({
        rota: "chat",
        agente: effectiveAgent,
        modelo: CONVERSATION_MODEL,
        priced,
        thinkingTokens: finalMessage.usage.output_tokens_details?.thinking_tokens ?? null,
        stopReason: finalMessage.stop_reason,
      });

      if (finalMessage.stop_reason !== "end_turn") {
        // Resposta cortada (max_tokens) ou recusada chega ao mentorado como
        // se estivesse completa. Sem este registro não há como saber se
        // acontece nem com que frequência.
        console.warn(
          JSON.stringify({
            evento: "turno_incompleto",
            rota: "chat",
            agente: effectiveAgent,
            stop_reason: finalMessage.stop_reason,
            output_tokens: finalMessage.usage.output_tokens,
          })
        );
      }

      // Mensagem vazia nunca vai pro banco: ela voltaria no histórico do
      // próximo turno, e a API recusa bloco de texto vazio — a conversa
      // travaria ali pra sempre.
      if (fullText.trim().length > 0) {
        await supabase.from("messages").insert({
          conversation_id: conversationId,
          role: "assistant",
          content: fullText,
          agent_key: effectiveAgent,
        });
      }

      await supabase
        .from("conversations")
        .update({ ultima_atividade: new Date().toISOString() })
        .eq("id", conversationId);

      const signals = await detectSignals(
        admin,
        mentee.id,
        effectiveAgent,
        perfilResumo,
        rawMessage,
        fullText
      );

      await admin.from("agent_runs").insert([
        {
          mentee_id: mentee.id,
          agent_key: "router",
          modelo: ROUTER_MODEL,
          input_tokens: route.inputTokens,
          output_tokens: route.outputTokens,
          custo_usd: route.custoUsd,
        },
        {
          mentee_id: mentee.id,
          agent_key: effectiveAgent,
          modelo: CONVERSATION_MODEL,
          input_tokens: priced.inputTokens,
          output_tokens: priced.outputTokens,
          custo_usd: priced.custoUsd,
          latencia_ms: latenciaMs,
        },
        {
          mentee_id: mentee.id,
          agent_key: "signals",
          modelo: SIGNALS_MODEL,
          input_tokens: signals.inputTokens,
          output_tokens: signals.outputTokens,
          custo_usd: signals.custoUsd,
        },
      ]);

      const meta = JSON.stringify({ agentKey: effectiveAgent });
      controller.enqueue(encoder.encode(`${CHAT_META_MARKER}${meta}`));
    } catch (error) {
      console.error("chat finalizeTurn falhou", error);
    } finally {
      // Se a chamada à Anthropic falhar (ex.: créditos esgotados, rate
      // limit), o listener "error" do stream já chama controller.error(),
      // que fecha o controller — fechar de novo aqui lança "Controller is
      // already closed" como unhandled rejection. Fechar é inofensivo
      // quando já fechado; só a exceção precisa ser engolida.
      try {
        controller.close();
      } catch {
        // já fechado por controller.error() no listener "error" do stream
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
