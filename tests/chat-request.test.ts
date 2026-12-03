// A montagem da chamada de conversa. O que se verifica aqui é a forma — o
// que fica no prefixo cacheável, o que fica fora, e que o texto travado dos
// prompts chega intacto. Se o cache de fato casa em produção é o evento
// `uso_modelo` que mostra.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  buildCopilotRequest,
  buildDiagnosticRequest,
  copilotSystemText,
  diagnosticSystemText,
  type CopilotRequestInput,
} from "@/lib/agents/chat-request";
import * as copilots from "@/lib/agents/copilot-prompt";
import { DIAGNOSTIC_SYSTEM_PROMPT } from "@/lib/agents/diagnostic-prompt";

const u = (content: string) => ({ role: "user" as const, content });
const a = (content: string) => ({ role: "assistant" as const, content });

const base: CopilotRequestInput = {
  agent: "career",
  bridge: null,
  perfilResumo: "Trajetória: engenheira de dados",
  artefatosResumo: "",
  ragTrechos: ["trecho recuperado"],
  anexosTexto: [],
  history: [u("primeira"), a("resposta")],
  userText: "e agora?",
  nativeBlocks: [],
};

const TRAVADOS = {
  career: copilots.CAREER_SYSTEM_PROMPT,
  business: copilots.BUSINESS_SYSTEM_PROMPT,
  value: copilots.VALUE_SYSTEM_PROMPT,
  leadership: copilots.LEADERSHIP_SYSTEM_PROMPT,
  executive: copilots.EXECUTIVE_SYSTEM_PROMPT,
} as const;

function marcadores(req: { system: unknown[]; messages: unknown[] }): number {
  return JSON.stringify(req).match(/"cache_control"/g)?.length ?? 0;
}

function semMarcador(value: unknown): unknown {
  return JSON.parse(JSON.stringify(value, (key, v) => (key === "cache_control" ? undefined : v)));
}

// Texto corrido de uma mensagem, independente de vir como string ou blocos.
function textoDe(message: { content: unknown }): string {
  return typeof message.content === "string"
    ? message.content
    : (message.content as { type: string; text?: string }[]).map((b) => b.text ?? "").join("\n");
}

test("o texto travado de cada prompt abre o system, intacto, com as skills depois", () => {
  for (const [agente, travado] of Object.entries(TRAVADOS)) {
    const texto = copilotSystemText(agente as keyof typeof TRAVADOS);
    assert.ok(texto.startsWith(`${travado}\n\nSKILLS DESTE COPILOTO`), agente);
  }
  assert.ok(diagnosticSystemText().startsWith(`${DIAGNOSTIC_SYSTEM_PROMPT}\n\nSKILLS DE INVESTIGAÇÃO`));
});

test("o primeiro bloco do system é idêntico para qualquer mentorado e qualquer mensagem", () => {
  const um = buildCopilotRequest(base);
  const outro = buildCopilotRequest({
    ...base,
    perfilResumo: "Trajetória: outra pessoa",
    ragTrechos: ["outro trecho"],
    history: [],
    userText: "outra pergunta",
  });
  assert.deepEqual(um.system[0], outro.system[0]);
  assert.deepEqual(um.system[0].cache_control, { type: "ephemeral" });
});

test("o que muda a cada mensagem nunca entra no system", () => {
  const req = buildCopilotRequest({ ...base, anexosTexto: ['Arquivo "x.txt":\nconteúdo do arquivo'] });
  const system = JSON.stringify(req.system);
  assert.ok(!system.includes("trecho recuperado"));
  assert.ok(!system.includes("conteúdo do arquivo"));

  const ultima = textoDe(req.messages.at(-1)!);
  assert.ok(ultima.includes("trecho recuperado"));
  assert.ok(ultima.includes("conteúdo do arquivo"));
  // o texto do mentorado vem depois do contexto, num bloco só dele
  const blocos = req.messages.at(-1)!.content as { text: string }[];
  assert.equal(blocos.at(-1)!.text, "e agora?");
});

test("perfil e artefatos ficam no system, num bloco cacheado próprio", () => {
  const req = buildCopilotRequest(base);
  assert.equal(req.system.length, 2);
  assert.ok(req.system[1].text.includes("engenheira de dados"));
  assert.deepEqual(req.system[1].cache_control, { type: "ephemeral" });

  const semPerfil = buildCopilotRequest({ ...base, perfilResumo: "" });
  assert.equal(semPerfil.system.length, 1);
});

test("mensagem sem contexto nem anexo segue como texto simples", () => {
  const req = buildCopilotRequest({ ...base, ragTrechos: [] });
  assert.equal(req.messages.at(-1)!.content, "e agora?");
});

test("anexo nativo vai depois do texto do mentorado", () => {
  const pdf = {
    type: "document" as const,
    source: { type: "base64" as const, media_type: "application/pdf" as const, data: "AAAA" },
  };
  const req = buildCopilotRequest({ ...base, ragTrechos: [], nativeBlocks: [pdf] });
  const blocos = req.messages.at(-1)!.content as { type: string }[];
  assert.deepEqual(blocos.map((b) => b.type), ["text", "document"]);
});

test("o histórico de um turno é prefixo do histórico do turno seguinte", () => {
  const turno1 = buildCopilotRequest(base);
  const turno2 = buildCopilotRequest({
    ...base,
    ragTrechos: ["trecho diferente"],
    history: [...base.history, u("e agora?"), a("segunda resposta")],
    userText: "terceira pergunta",
  });

  const historico1 = turno1.messages.slice(0, -1).map(textoDe);
  const historico2 = turno2.messages.slice(0, -1).map(textoDe);
  assert.deepEqual(historico2.slice(0, historico1.length), historico1);
  // a mensagem que foi enviada com contexto volta ao histórico só com o texto
  assert.equal(historico2[historico1.length], "e agora?");
  assert.deepEqual(semMarcador(turno1.system), semMarcador(turno2.system));
});

test("o marcador do histórico fica na última mensagem já respondida", () => {
  const req = buildCopilotRequest(base);
  assert.equal(marcadores(req), 3);
  const ultimaDoHistorico = req.messages.at(-2)!.content as { cache_control?: unknown }[];
  assert.deepEqual(ultimaDoHistorico[0].cache_control, { type: "ephemeral" });
  assert.equal(typeof req.messages[0].content, "string");
});

test("primeira mensagem da conversa: só o system é cacheado", () => {
  const req = buildCopilotRequest({ ...base, history: [] });
  assert.equal(req.messages.length, 1);
  assert.equal(marcadores(req), 2);
});

test("turno com ponte: a nota fica no system, sem marcador, e o histórico não é gravado", () => {
  const nota = copilots.territoryBridgeInstruction("LEAD", 4);
  const req = buildCopilotRequest({ ...base, bridge: nota });
  assert.equal(req.system.at(-1)!.text, nota);
  assert.equal(req.system.at(-1)!.cache_control, undefined);
  assert.equal(marcadores(req), 2);
  assert.ok(!JSON.stringify(req.messages).includes("NOTA INTERNA"));
});

test("nunca mais de quatro marcadores de cache, que é o limite da API", () => {
  const cheio = buildCopilotRequest({
    ...base,
    artefatosResumo: "career_map v1: {}",
    anexosTexto: ["anexo"],
    history: Array.from({ length: 59 }, (_, i) => (i % 2 === 0 ? u(`p${i}`) : a(`r${i}`))),
  });
  assert.ok(marcadores(cheio) <= 4);
});

test("diagnóstico: system cacheado e marcador na última mensagem", () => {
  const req = buildDiagnosticRequest([u("início"), a("pergunta 1"), u("resposta 1")]);
  assert.equal(req.system.length, 1);
  assert.deepEqual(req.system[0].cache_control, { type: "ephemeral" });
  assert.equal(marcadores(req), 2);
  assert.equal(typeof req.messages[0].content, "string");
  assert.equal(textoDe(req.messages.at(-1)!), "resposta 1");
});
