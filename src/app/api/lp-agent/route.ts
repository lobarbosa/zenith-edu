import Anthropic from "@anthropic-ai/sdk";
import { createAdminClient } from "@/lib/supabase/admin";
import { priceUsage } from "@/lib/agents/pricing";
import { logModelUsage } from "@/lib/agents/usage-log";
import { LP_FULL_SYSTEM_PROMPT, LP_CONSENT_VERSION } from "@/lib/lp-agent/prompt";
import { lerTurnoDoModelo, precisaRevisaoManual, TOTAL_ETAPAS } from "@/lib/lp-agent/qualificacao";
import { validarRequisicao } from "@/lib/lp-agent/validacao";
import { dentroDoLimiteDeIp, ipDoRequest } from "@/lib/lp-agent/limites";
import { avisarLeoSobreQualificado } from "@/lib/lp-agent/notificacao";
import { lpAgenteAtivo } from "@/lib/lp-agent/ativo";
import { contatoPublico } from "@/lib/lp-agent/contato";

// Endpoint PÚBLICO: sem login. Não reaproveita /api/chat (que exige mentee).
// Toda proteção está aqui: kill switch, limite por IP, limite de turnos e de
// tamanho, aceite de privacidade em toda requisição.
//
// Limite conhecido da v1: o histórico vem do navegador. Quem forjar o
// histórico consegue fabricar um desfecho "qualificado" para si mesmo. O dano
// é um lead falso e um e-mail ao Leo (um por sessão). Guardar a conversa no
// servidor fecha isso e fica para a v2.

const anthropic = new Anthropic();
const MODELO = "claude-sonnet-5";
// Teto de segurança, não alvo. O modelo raciocina antes de responder e o
// raciocínio sai do mesmo orçamento (ver /api/chat): um teto baixo corta a
// resposta no meio do bloco de desfecho.
const MAX_TOKENS_SAIDA = 4000;
const DIAS_RETENCAO_NAO_QUALIFICADO = 90;
const FALHA_TEMPORARIA = "Não consegui responder agora. Tente de novo.";

export async function POST(request: Request) {
  if (!lpAgenteAtivo()) {
    return Response.json({ erro: "Indisponível no momento." }, { status: 503 });
  }

  if (!dentroDoLimiteDeIp(ipDoRequest(request))) {
    return Response.json({ erro: "Muitas tentativas. Tente de novo mais tarde." }, { status: 429 });
  }

  const corpo = await request.json().catch(() => null);
  const validacao = validarRequisicao(corpo);
  if (!validacao.ok) {
    return Response.json({ erro: validacao.erro.mensagem }, { status: validacao.erro.status });
  }
  const { sessionId, mensagens, origem } = validacao.dados;

  let resposta;
  try {
    resposta = await anthropic.messages.create({
      model: MODELO,
      max_tokens: MAX_TOKENS_SAIDA,
      system: LP_FULL_SYSTEM_PROMPT,
      // Saída estruturada: a etapa do roteiro vem num campo próprio. Como
      // marcador solto no texto, o modelo a omitia em parte dos turnos e a
      // tela mostrava os botões da pergunta errada.
      tools: [
        {
          name: "responder",
          description: "Envia a resposta ao visitante e informa a pergunta do roteiro em curso.",
          input_schema: {
            type: "object",
            properties: {
              texto: { type: "string", description: "Mensagem ao visitante, com o bloco de desfecho ao final quando houver." },
              etapa: { type: "integer", minimum: 1, maximum: TOTAL_ETAPAS, description: "Pergunta do roteiro (1 a 8) feita ou repetida neste turno." },
            },
            required: ["texto", "etapa"],
          },
        },
      ],
      tool_choice: { type: "tool", name: "responder" },
      messages: mensagens.map((m) => ({ role: m.role, content: m.content })),
    });
  } catch (erro) {
    console.error(JSON.stringify({ evento: "lp_agent_erro_modelo", erro: String(erro) }));
    return Response.json({ erro: FALHA_TEMPORARIA }, { status: 502 });
  }

  logModelUsage({
    rota: "lp-agent",
    agente: "qualificacao-lp",
    modelo: MODELO,
    priced: priceUsage(MODELO, resposta.usage),
    thinkingTokens: null,
    stopReason: resposta.stop_reason,
  });

  const chamada = resposta.content.find((bloco) => bloco.type === "tool_use");
  const entrada = (chamada?.type === "tool_use" ? chamada.input : null) as { texto?: unknown; etapa?: unknown } | null;
  // Sem a chamada da ferramenta, cai no texto solto: a conversa segue, só sem etapa.
  const saidaBruta =
    typeof entrada?.texto === "string"
      ? entrada.texto
      : resposta.content.map((bloco) => (bloco.type === "text" ? bloco.text : "")).join("");
  const turno = lerTurnoDoModelo(saidaBruta);
  const etapaDaFerramenta = Number(entrada?.etapa);
  if (Number.isInteger(etapaDaFerramenta) && etapaDaFerramenta >= 1 && etapaDaFerramenta <= TOTAL_ETAPAS) {
    turno.etapa = etapaDaFerramenta;
  }
  const paradaEsperada = resposta.stop_reason === "tool_use" || resposta.stop_reason === "end_turn";

  if (turno.blocoInvalido || turno.prematuro || !paradaEsperada) {
    console.warn(
      JSON.stringify({
        evento: "lp_agent_turno_incompleto",
        sessionId,
        bloco_invalido: turno.blocoInvalido,
        campos_invalidos: turno.camposInvalidos ?? null,
        desfecho_prematuro: turno.prematuro ?? false,
        stop_reason: resposta.stop_reason,
      })
    );
  }

  // Resposta vazia no histórico faria a API recusar os turnos seguintes.
  if (!turno.texto) {
    return Response.json({ erro: FALHA_TEMPORARIA }, { status: 502 });
  }

  const q = turno.qualificacao;
  if (!q) {
    return Response.json({
      texto: turno.texto,
      encerrado: false,
      desfecho: null,
      contato: null,
      etapa: turno.etapa,
      totalEtapas: TOTAL_ETAPAS,
    });
  }

  const admin = createAdminClient();
  const agora = new Date();
  const qualificado = q.desfecho === "qualificado";
  const sensivel = q.tema_sensivel;

  const { data: existente } = await admin
    .from("lp_leads")
    .select("notificado_em")
    .eq("session_id", sessionId)
    .maybeSingle();

  const linha = {
      session_id: sessionId,
      atualizado_em: agora.toISOString(),
      desfecho: q.desfecho,
      revisar_manual: precisaRevisaoManual(q),
      cargo: q.cargo ?? null,
      anos_especialidade: q.anos_especialidade ?? null,
      proxima_cadeira: q.proxima_cadeira ?? null,
      lidera_pessoas: q.lidera_pessoas ?? null,
      numero_pessoas: q.numero_pessoas ?? null,
      // Tema sensível (saúde, conflito de trabalho etc.): o que a pessoa
      // escreveu não é guardado. Fica só o desfecho.
      trava: sensivel ? null : q.trava ?? null,
      motivo_resumo: sensivel ? null : q.motivo_resumo ?? null,
      transcricao: sensivel ? [] : [...mensagens, { role: "assistant", content: turno.texto }],
      faixa_remuneracao: q.faixa_remuneracao ?? null,
      faixa_alvo: q.faixa_alvo ?? null,
      nome: q.nome ?? null,
      email: q.email ?? null,
      origem: origem ?? null,
      turnos: mensagens.filter((m) => m.role === "user").length,
      // O aceite chega marcado em toda requisição da conversa; o horário
      // gravado é o do desfecho, não o do primeiro clique.
      consentimento_em: agora.toISOString(),
      consentimento_versao: LP_CONSENT_VERSION,
      expira_em: qualificado
        ? null
        : new Date(agora.getTime() + DIAS_RETENCAO_NAO_QUALIFICADO * 864e5).toISOString(),
    };

  let { error } = await admin.from("lp_leads").upsert(linha, { onConflict: "session_id" });

  // A coluna faixa_alvo chega pela migration 0012. Enquanto ela não estiver
  // aplicada, o lead é gravado sem a faixa alvo em vez de se perder.
  if (error && error.message.includes("faixa_alvo")) {
    console.warn(JSON.stringify({ evento: "lp_agent_sem_coluna_faixa_alvo", sessionId }));
    const { faixa_alvo: _semColuna, ...semFaixaAlvo } = linha;
    void _semColuna;
    ({ error } = await admin.from("lp_leads").upsert(semFaixaAlvo, { onConflict: "session_id" }));
  }

  if (error) {
    console.error(JSON.stringify({ evento: "lp_agent_erro_gravacao", erro: error.message }));
    return Response.json({ erro: "Não consegui registrar a conversa. Tente de novo." }, { status: 500 });
  }

  // O registro em lp_leads é o aviso: o mentor vê os leads no Console
  // (/mentor/console). O e-mail é um extra opcional, só quando o provedor
  // estiver configurado; um por sessão.
  if (qualificado && !existente?.notificado_em) {
    const enviado = await avisarLeoSobreQualificado({ ...q, sessionId });
    if (enviado) {
      await admin
        .from("lp_leads")
        .update({ notificado_em: new Date().toISOString() })
        .eq("session_id", sessionId);
    }
  }

  return Response.json({
    texto: turno.texto,
    encerrado: true,
    desfecho: q.desfecho,
    contato: qualificado ? contatoPublico() : null,
    // Sem e-mail não há como a mentoria retornar: a tela orienta o visitante.
    temEmail: Boolean(q.email),
    etapa: TOTAL_ETAPAS,
    totalEtapas: TOTAL_ETAPAS,
  });
}
