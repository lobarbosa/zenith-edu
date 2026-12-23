import Anthropic from "@anthropic-ai/sdk";
import { createAdminClient } from "@/lib/supabase/admin";
import { priceUsage } from "@/lib/agents/pricing";
import { logModelUsage } from "@/lib/agents/usage-log";
import { LP_FULL_SYSTEM_PROMPT, LP_CONSENT_VERSION } from "@/lib/lp-agent/prompt";
import { lerTurnoDoModelo, precisaRevisaoManual, TOTAL_ETAPAS } from "@/lib/lp-agent/qualificacao";
import { atingiuLimiteDeTurnos, validarRequisicao } from "@/lib/lp-agent/validacao";
import { dentroDoLimiteDeIp, ipDoRequest } from "@/lib/lp-agent/limites";
import { custoDeHoje, hashDoIp, registrarUsoDoIp, somarCusto, tetoEstourado } from "@/lib/lp-agent/uso";
import { gravarTurno, lerConversa, type MensagemDaConversa } from "@/lib/lp-agent/conversa";
import { avisarLeoSobreQualificado, pedeAviso } from "@/lib/lp-agent/notificacao";
import { lpAgenteAtivo } from "@/lib/lp-agent/ativo";
import { contatoPublico } from "@/lib/lp-agent/contato";

// Endpoint PÚBLICO: sem login. Não reaproveita /api/chat (que exige mentee).
// Toda proteção está aqui: kill switch, limite por IP e teto de gasto do dia
// (no banco, valem entre instâncias), aceite de privacidade em toda
// requisição, e a conversa guardada no servidor: o navegador manda só a
// mensagem nova, então não há histórico para forjar.

const anthropic = new Anthropic();
const MODELO = "claude-sonnet-5-6";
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

  const ip = ipDoRequest(request);
  // Primeira barreira, sem banco: barra rajada de um mesmo processo.
  if (!dentroDoLimiteDeIp(ip)) {
    return Response.json({ erro: "Muitas tentativas. Tente de novo mais tarde." }, { status: 429 });
  }

  const admin = createAdminClient();

  // Segunda barreira, no banco: vale entre instâncias. Se o banco falha, recusa:
  // sem contagem não há como garantir o teto.
  const ipHash = hashDoIp(ip);
  const uso = await registrarUsoDoIp(admin, ipHash);
  if (uso === "excedido") {
    return Response.json({ erro: "Muitas tentativas. Tente de novo mais tarde." }, { status: 429 });
  }
  if (uso === "erro") {
    return Response.json({ erro: FALHA_TEMPORARIA }, { status: 503 });
  }

  const corpo = await request.json().catch(() => null);
  const validacao = validarRequisicao(corpo);
  if (!validacao.ok) {
    return Response.json({ erro: validacao.erro.mensagem }, { status: validacao.erro.status });
  }
  const { sessionId, mensagem, origem } = validacao.dados;

  // Teto global de gasto do dia: passou, o agente para e a LP volta ao CTA do login.
  const gastoHoje = await custoDeHoje(admin);
  if (gastoHoje === null) {
    return Response.json({ erro: FALHA_TEMPORARIA }, { status: 503 });
  }
  if (tetoEstourado(gastoHoje)) {
    return Response.json({ erro: "Indisponível no momento." }, { status: 503 });
  }

  const conversa = await lerConversa(admin, sessionId);
  if (conversa?.encerrada) {
    return Response.json({ erro: "Esta conversa já foi encerrada.", encerrada: true }, { status: 409 });
  }
  if (atingiuLimiteDeTurnos(conversa?.turnos ?? 0)) {
    return Response.json({ erro: "Esta conversa atingiu o limite de mensagens." }, { status: 429 });
  }
  const anteriores: MensagemDaConversa[] = conversa?.mensagens ?? [];
  const recebidaEm = new Date().toISOString();
  const mensagens: MensagemDaConversa[] = [...anteriores, { role: "user", content: mensagem, em: recebidaEm }];

  let resposta;
  try {
    resposta = await anthropic.messages.create({
      model: MODELO,
      max_tokens: MAX_TOKENS_SAIDA,
      output_config: { effort: "high" },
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
              qualificacao: {
                type: "object",
                description:
                  "Só no turno de encerramento: os mesmos campos do bloco <<QUAL>>. Nos demais turnos, omita este campo.",
                properties: {
                  desfecho: { type: "string", enum: ["qualificado", "nao_momento", "fora_icp", "limitrofe"] },
                  cargo: { type: "string" },
                  anos_especialidade: { type: "string" },
                  proxima_cadeira: { type: "string" },
                  lidera_pessoas: { type: "string", enum: ["sim", "nao", "nao_informado"] },
                  numero_pessoas: { type: "string" },
                  trava: { type: "string" },
                  nome: { type: "string" },
                  email: { type: "string" },
                  motivo_resumo: { type: "string" },
                  tema_sensivel: { type: "boolean" },
                },
                required: ["desfecho"],
              },
              etapa: { type: "integer", minimum: 1, maximum: TOTAL_ETAPAS, description: "Pergunta do roteiro (1 a 6) feita ou repetida neste turno." },
            },
            required: ["texto", "etapa"],
          },
        },
      ],
      // A escolha forçada da ferramenta foi recusada pela API para este modelo
      // (400 "tool_choice ... not supported", desde 23/12/2026). Com uma única
      // ferramenta, o modelo a chama; sem a chamada, o texto solto e o bloco
      // <<QUAL>> seguem o caminho de sempre.
      tool_choice: { type: "auto" },
      messages: mensagens.map((m) => ({ role: m.role, content: m.content })),
    });
  } catch (erro) {
    console.error(JSON.stringify({ evento: "lp_agent_erro_modelo", erro: String(erro) }));
    return Response.json({ erro: FALHA_TEMPORARIA }, { status: 502 });
  }

  const priced = priceUsage(MODELO, resposta.usage);
  logModelUsage({
    rota: "lp-agent",
    agente: "qualificacao-lp",
    modelo: MODELO,
    priced,
    thinkingTokens: null,
    stopReason: resposta.stop_reason,
  });
  // O gasto entra no teto do dia mesmo que o turno depois falhe: já foi pago.
  await somarCusto(admin, priced.custoUsd, conversa === null);

  const chamada = resposta.content.find((bloco) => bloco.type === "tool_use");
  const entrada = (chamada?.type === "tool_use" ? chamada.input : null) as { texto?: unknown; etapa?: unknown; qualificacao?: unknown } | null;
  // Sem a chamada da ferramenta, cai no texto solto: a conversa segue, só sem etapa.
  const saidaBruta =
    typeof entrada?.texto === "string"
      ? entrada.texto
      : resposta.content.map((bloco) => (bloco.type === "text" ? bloco.text : "")).join("");
  const turno = lerTurnoDoModelo(saidaBruta, entrada?.qualificacao);
  const etapaDaFerramenta = Number(entrada?.etapa);
  if (Number.isInteger(etapaDaFerramenta) && etapaDaFerramenta >= 1 && etapaDaFerramenta <= TOTAL_ETAPAS) {
    turno.etapa = etapaDaFerramenta;
  }
  const paradaEsperada = resposta.stop_reason === "tool_use" || resposta.stop_reason === "end_turn";

  const descartouCampo = (turno.camposInvalidos?.length ?? 0) > 0;
  if (turno.blocoInvalido || turno.prematuro || descartouCampo || !paradaEsperada) {
    console.warn(
      JSON.stringify({
        evento: "lp_agent_turno_incompleto",
        sessionId,
        bloco_invalido: turno.blocoInvalido,
        campos_invalidos: turno.camposInvalidos ?? null,
        motivo_bloco: turno.motivoBloco ?? null,
        recuperada: turno.recuperada ?? false,
        qualificacao_na_ferramenta: entrada?.qualificacao != null,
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
  const qualificado = q?.desfecho === "qualificado";
  // Tema sensível (saúde, conflito de trabalho etc.): o que a pessoa escreveu
  // não é guardado, nem na conversa nem no lead. Fica só o desfecho.
  const sensivel = q?.tema_sensivel === true;
  const completo: MensagemDaConversa[] = [
    ...mensagens,
    { role: "assistant", content: turno.texto, em: new Date().toISOString() },
  ];

  // Com desfecho, o lead é gravado antes do turno: se a gravação do lead falha,
  // a conversa não fica marcada como encerrada sem lead, e o visitante pode reenviar.
  const agora = new Date();
  let existente: { notificado_em: string | null } | null = null;
  if (q) {
    const { data: anterior } = await admin
      .from("lp_leads")
      .select("notificado_em")
      .eq("session_id", sessionId)
      .maybeSingle();
    existente = anterior;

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
        trava: sensivel ? null : q.trava ?? null,
        motivo_resumo: sensivel ? null : q.motivo_resumo ?? null,
        // A transcrição vem do servidor, não do navegador.
        transcricao: sensivel ? [] : completo,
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

    const { error } = await admin.from("lp_leads").upsert(linha, { onConflict: "session_id" });

    if (error) {
      console.error(JSON.stringify({ evento: "lp_agent_erro_gravacao", erro: error.message }));
      return Response.json({ erro: "Não consegui registrar a conversa. Tente de novo." }, { status: 500 });
    }
  }

  const gravacao = await gravarTurno(admin, {
    sessionId,
    turnosAnteriores: conversa ? conversa.turnos : null,
    mensagens: sensivel ? [] : completo,
    etapa: q ? TOTAL_ETAPAS : turno.etapa ?? null,
    encerrada: Boolean(q),
    desfecho: q?.desfecho ?? null,
    temEmail: Boolean(q?.email),
    custoUsd: (conversa?.custoUsd ?? 0) + priced.custoUsd,
    inicio: conversa
      ? undefined
      : { ipHash, origem: origem ?? null, consentimentoVersao: LP_CONSENT_VERSION },
  });
  if (gravacao === "ocupada") {
    // Outra mensagem da mesma sessão chegou antes. Nada se perde: o visitante reenvia.
    return Response.json({ erro: "A conversa está respondendo. Aguarde um instante e tente de novo." }, { status: 409 });
  }
  if (gravacao === "erro") {
    console.error(JSON.stringify({ evento: "lp_agent_erro_gravacao_conversa", sessionId }));
    return Response.json({ erro: "Não consegui registrar a conversa. Tente de novo." }, { status: 500 });
  }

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

  // O registro em lp_leads é o aviso: o mentor vê os leads no Console
  // (/mentor/console). O e-mail é um extra opcional, só quando o provedor
  // estiver configurado; um por sessão.
  if (pedeAviso(q.desfecho) && !existente?.notificado_em) {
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
