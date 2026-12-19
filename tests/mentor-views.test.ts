import test from "node:test";
import assert from "node:assert/strict";
import { DIAGNOSTIC_SYSTEM_PROMPT } from "@/lib/agents/diagnostic-prompt";
import { DIAGNOSTIC_BLOCKS, diagnosticBlockLabel } from "@/lib/diagnostic-blocks";
import { initials, pulseStatus } from "@/lib/pulse-status";
import { custoBarra, custoResumo, custoStatus, formatUsd } from "@/lib/cost-view";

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

test("custo: situação em relação ao teto", () => {
  assert.equal(custoStatus(0, 5).tone, "neutral");
  assert.equal(custoStatus(1, 5).tone, "good");
  assert.equal(custoStatus(3.99, 5).tone, "good");
  assert.equal(custoStatus(4, 5).tone, "warning");
  assert.equal(custoStatus(5, 5).tone, "warning");
  assert.equal(custoStatus(5.01, 5).tone, "bad");
  assert.equal(custoStatus(5.01, 5).label, "Acima do teto");
});

test("custo: a barra usa o teto como escala e nunca passa de 100", () => {
  assert.equal(custoBarra(0, 5), 0);
  assert.equal(custoBarra(2.5, 5), 50);
  assert.equal(custoBarra(20.4, 5), 100);
  assert.equal(custoBarra(1, 0), 0);
});

test("custo: resumo da turma ignora quem não usou na média", () => {
  const r = custoResumo(
    [
      { menteeNome: "A", custoUsd: 6 },
      { menteeNome: "B", custoUsd: 2 },
      { menteeNome: "C", custoUsd: 0 },
    ],
    5
  );
  assert.equal(r.total, 8);
  assert.equal(r.comUso, 2);
  assert.equal(r.media, 4);
  assert.equal(r.maior?.menteeNome, "A");
  assert.equal(r.acimaDoTeto, 1);
  assert.equal(custoResumo([], 5).maior, null);
  assert.equal(custoResumo([], 5).media, 0);
});

test("custo: abaixo de um dólar mostra quatro casas", () => {
  assert.equal(formatUsd(0.0063), "US$ 0.0063");
  assert.equal(formatUsd(20.4), "US$ 20.40");
});
