import test from "node:test";
import assert from "node:assert/strict";
import { DIAGNOSTIC_SYSTEM_PROMPT } from "@/lib/agents/diagnostic-prompt";
import { DIAGNOSTIC_BLOCKS, diagnosticBlockLabel } from "@/lib/diagnostic-blocks";
import { initials, pulseStatus } from "@/lib/pulse-status";

test("blocos do diagnóstico: título e foco batem com o prompt do agente", () => {
  assert.equal(Object.keys(DIAGNOSTIC_BLOCKS).length, 8);
  for (const [n, b] of Object.entries(DIAGNOSTIC_BLOCKS)) {
    assert.ok(
      DIAGNOSTIC_SYSTEM_PROMPT.includes(`${n}. ${b.titulo} — ${b.foco}`),
      `bloco ${n} divergiu do prompt`
    );
  }
});

test("blocos do diagnóstico: bloco desconhecido cai num rótulo simples", () => {
  assert.deepEqual(diagnosticBlockLabel(9), { titulo: "Bloco 9", foco: null });
  assert.equal(diagnosticBlockLabel(3).titulo, "Gap");
});

test("pulso: limites de atividade", () => {
  assert.equal(pulseStatus(null).tone, "neutral");
  assert.equal(pulseStatus(0).tone, "good");
  assert.equal(pulseStatus(0).detail, "ativo hoje");
  assert.equal(pulseStatus(7).tone, "good");
  assert.equal(pulseStatus(8).tone, "warning");
  assert.equal(pulseStatus(30).tone, "warning");
  assert.equal(pulseStatus(31).tone, "bad");
  assert.equal(pulseStatus(103).label, "Parado");
});

test("pulso: iniciais de nome, de nome único e de e-mail", () => {
  assert.equal(initials("Ana Ribeiro"), "AR");
  assert.equal(initials("Rafael Souza Tavares"), "RT");
  assert.equal(initials("Madonna"), "MA");
  assert.equal(initials("lo.debarbosa+mentor@gmail.com"), "LO");
  assert.equal(initials("123@x.com"), "?");
  assert.equal(initials(""), "?");
});
