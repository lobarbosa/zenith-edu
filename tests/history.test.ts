import { test } from "node:test";
import assert from "node:assert/strict";
import {
  normalizeHistory,
  capTranscript,
  stableWindowSize,
  HISTORY_BASE,
  HISTORY_STEP,
  HISTORY_FETCH_LIMIT,
} from "@/lib/agents/history";
import { ownsStoragePath } from "@/lib/attachments/ownership";

const u = (content: string) => ({ role: "user" as const, content });
const a = (content: string) => ({ role: "assistant" as const, content });

test("histórico saudável passa intacto", () => {
  const rows = [u("oi"), a("olá"), u("e agora?"), a("vamos")];
  assert.deepEqual(normalizeHistory(rows), rows);
});

test("janela que começa por assistant é aparada até o primeiro user", () => {
  // É o que sobra quando um turno órfão vira a paridade da janela de 40.
  assert.deepEqual(normalizeHistory([a("resto"), u("pergunta"), a("resposta")]), [
    u("pergunta"),
    a("resposta"),
  ]);
});

test("mensagem vazia sai do histórico", () => {
  assert.deepEqual(normalizeHistory([u("oi"), a(""), a("  \n"), u("de novo")]), [
    u("oi"),
    u("de novo"),
  ]);
});

test("sem nenhuma mensagem de user não sobra nada", () => {
  assert.deepEqual(normalizeHistory([a("só agente")]), []);
});

test("transcrição dentro do teto não é tocada", () => {
  assert.deepEqual(capTranscript("abc", 10), { transcript: "abc", truncado: false });
});

test("transcrição acima do teto preserva o trecho mais recente", () => {
  assert.deepEqual(capTranscript("0123456789", 4), { transcript: "6789", truncado: true });
});

test("caminho de anexo só vale sob o prefixo do próprio mentorado", () => {
  assert.equal(ownsStoragePath("abc", "abc/conv/arquivo.pdf"), true);
  assert.equal(ownsStoragePath("abc", "outro/conv/arquivo.pdf"), false);
  assert.equal(ownsStoragePath("abc", "abcd/conv/arquivo.pdf"), false);
  assert.equal(ownsStoragePath("abc", "abc/../outro/arquivo.pdf"), false);
  assert.equal(ownsStoragePath("", "/conv/arquivo.pdf"), false);
});

test("janela estável: conversa curta entra inteira", () => {
  assert.equal(stableWindowSize(0), 0);
  assert.equal(stableWindowSize(7), 7);
  assert.equal(stableWindowSize(HISTORY_BASE), HISTORY_BASE);
});

test("janela estável: o começo só anda de passo em passo", () => {
  // O cache de prompt casa por prefixo: entre dois saltos, a primeira
  // mensagem da janela tem que ser a mesma.
  const inicios = new Set<number>();
  for (let total = HISTORY_BASE; total < HISTORY_BASE + 5 * HISTORY_STEP; total++) {
    const tamanho = stableWindowSize(total);
    assert.ok(tamanho >= HISTORY_BASE && tamanho <= HISTORY_FETCH_LIMIT, `total ${total}`);
    const inicio = total - tamanho;
    assert.equal(inicio % HISTORY_STEP, 0, `total ${total}`);
    inicios.add(inicio);
  }
  assert.equal(inicios.size, 5);
});

test("janela estável: um turno a mais mantém o começo, até o salto", () => {
  const inicio = (total: number) => total - stableWindowSize(total);
  assert.equal(inicio(44), inicio(46));
  assert.equal(inicio(58), 0);
  assert.equal(inicio(60), HISTORY_STEP);
});
