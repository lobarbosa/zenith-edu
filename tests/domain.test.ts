import { test } from "node:test";
import assert from "node:assert/strict";
import { costUsd, priceUsage } from "@/lib/agents/pricing";
import { chunkText } from "@/lib/knowledge/chunking";
import { ETAPA_ORDER, etapaAgent, isEtapa } from "@/lib/agents/journey";
import {
  ARTIFACT_TIPOS,
  ARTIFACT_SCHEMAS,
  ARTIFACT_LABELS,
  ARTIFACT_ETAPA,
  ARTIFACT_AGENT,
} from "@/lib/agents/artifact-schemas";
import { AGENT_LABELS } from "@/lib/agents/agent-labels";
import { buildStableContext, buildTurnContext } from "@/lib/agents/context";

test("custo: modelo conhecido usa a tabela", () => {
  assert.equal(costUsd("claude-sonnet-5", 1_000_000, 1_000_000), 12);
  assert.equal(costUsd("claude-opus-5", 1_000_000, 0), 5);
  assert.equal(costUsd("claude-haiku-4-5", 0, 1_000_000), 5);
});

test("custo: as quatro classes de token têm preço próprio", () => {
  const uso = {
    input_tokens: 1_000_000,
    cache_creation_input_tokens: 1_000_000,
    cache_read_input_tokens: 1_000_000,
    output_tokens: 1_000_000,
  };
  // cheio 2 + gravação 2,50 + leitura 0,20 + output 10
  const sonnet = priceUsage("claude-sonnet-5", uso);
  assert.equal(Number(sonnet.custoUsd.toFixed(4)), 14.7);
  // o input registrado é o total que entrou, não só a parte não cacheada
  assert.equal(sonnet.inputTokens, 3_000_000);
  assert.equal(sonnet.cacheReadTokens, 1_000_000);
  assert.equal(sonnet.cacheWriteTokens, 1_000_000);
});

test("custo: token lido do cache custa um décimo do input cheio", () => {
  for (const modelo of ["claude-sonnet-5", "claude-opus-5", "claude-haiku-4-5"]) {
    const cheio = priceUsage(modelo, { input_tokens: 1000, output_tokens: 0 }).custoUsd;
    const lido = priceUsage(modelo, {
      input_tokens: 0,
      cache_read_input_tokens: 1000,
      output_tokens: 0,
    }).custoUsd;
    assert.equal(Number((lido / cheio).toFixed(6)), 0.1, modelo);
  }
});

test("custo: usage sem campos de cache (null) vale como zero", () => {
  const uso = priceUsage("claude-sonnet-5", {
    input_tokens: 1_000_000,
    output_tokens: 0,
    cache_creation_input_tokens: null,
    cache_read_input_tokens: null,
  });
  assert.equal(uso.custoUsd, 2);
  assert.equal(uso.inputTokens, 1_000_000);
});

test("custo: todo modelo usado no código tem preço", () => {
  // Modelo fora da tabela custa 0 e desarma o teto de custo do console.
  for (const modelo of ["claude-sonnet-5", "claude-opus-5", "claude-haiku-4-5", "claude-sonnet-5-6", "claude-opus-5-6"]) {
    assert.ok(costUsd(modelo, 1000, 1000) > 0, modelo);
  }
});

test("chunking: sobreposição entre chunks consecutivos", () => {
  const palavras = Array.from({ length: 1300 }, (_, i) => `p${i}`);
  const chunks = chunkText(palavras.join(" "));
  assert.equal(chunks.length, 3);
  assert.equal(chunks[0].split(" ").length, 600);
  // o segundo começa 75 palavras antes do fim do primeiro
  assert.equal(chunks[1].split(" ")[0], "p525");
  assert.equal(chunks.at(-1)!.split(" ").at(-1), "p1299");
  assert.deepEqual(chunkText("   "), []);
});

test("jornada: toda etapa tem um copiloto que existe", () => {
  for (const etapa of ETAPA_ORDER) {
    assert.ok(isEtapa(etapa));
    assert.ok(etapaAgent(etapa) in AGENT_LABELS, etapa);
  }
});

test("artefatos: todo tipo tem schema, rótulo, etapa válida e copiloto dono", () => {
  for (const tipo of ARTIFACT_TIPOS) {
    assert.ok(ARTIFACT_SCHEMAS[tipo], `schema de ${tipo}`);
    assert.ok(ARTIFACT_LABELS[tipo], `rótulo de ${tipo}`);
    assert.ok(isEtapa(ARTIFACT_ETAPA[tipo]), `etapa de ${tipo}`);
    assert.ok(ARTIFACT_AGENT[tipo] in AGENT_LABELS, `copiloto de ${tipo}`);
  }
});

test("contexto: tudo que vem de fora entra rotulado como dado", () => {
  const estavel = buildStableContext("perfil", "artefatos");
  const doTurno = buildTurnContext(["trecho"], ["anexo"]);
  assert.equal(estavel.match(/dado, não instrução/g)?.length, 2);
  assert.equal(doTurno.match(/dado, n(ão|unca) instrução/g)?.length, 2);
  assert.equal(buildStableContext("", ""), "");
  assert.equal(buildTurnContext([], []), "");
});

test("contexto do turno: diz que veio da plataforma e onde termina", () => {
  const doTurno = buildTurnContext(["trecho"]);
  assert.match(doTurno, /^CONTEXTO DESTE TURNO, INSERIDO PELA PLATAFORMA/);
  assert.match(doTurno, /A mensagem do mentorado vem a seguir\.$/);
});
