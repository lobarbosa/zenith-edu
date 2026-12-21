import test from "node:test";
import assert from "node:assert/strict";
import { blocosDaMensagem, trechosDaLinha } from "@/lib/chat-format";

test("conversa: linha em branco separa parágrafos, quebra simples fica no mesmo", () => {
  const blocos = blocosDaMensagem("Primeiro ponto.\nSegue na linha de baixo.\n\n\nSegundo ponto.");
  assert.equal(blocos.length, 2);
  assert.deepEqual(blocos[0], {
    tipo: "paragrafo",
    trechos: [{ texto: "Primeiro ponto.\nSegue na linha de baixo.", forte: false }],
  });
});

test("conversa: só o par fechado de asteriscos vira destaque", () => {
  assert.deepEqual(trechosDaLinha("O que é **central** aqui"), [
    { texto: "O que é ", forte: false },
    { texto: "central", forte: true },
    { texto: " aqui", forte: false },
  ]);
  // Resposta ainda chegando: o par não fechou, o texto fica como veio.
  assert.deepEqual(trechosDaLinha("O que é **cent"), [{ texto: "O que é **cent", forte: false }]);
  assert.deepEqual(trechosDaLinha(""), []);
});

test("conversa: itens numerados e com hífen viram listas, sem misturar os dois tipos", () => {
  const blocos = blocosDaMensagem(
    "Três perguntas:\n1. **Escopo**: qual é?\n2) Quem decide?\n\n- um\n- dois\nFecho."
  );
  assert.deepEqual(
    blocos.map((b) => b.tipo),
    ["paragrafo", "lista", "lista", "paragrafo"]
  );
  const [, numerada, simples] = blocos;
  assert.ok(numerada.tipo === "lista" && numerada.ordenada);
  assert.deepEqual(numerada.itens.map((i) => i.marca), ["1.", "2."]);
  assert.deepEqual(numerada.itens[0].trechos[0], { texto: "Escopo", forte: true });
  assert.ok(simples.tipo === "lista" && !simples.ordenada && simples.itens.length === 2);
});

test("conversa: o texto nunca é perdido nem interpretado como HTML", () => {
  const blocos = blocosDaMensagem("<b>oi</b> 2 * 3 = 6");
  assert.deepEqual(blocos, [{ tipo: "paragrafo", trechos: [{ texto: "<b>oi</b> 2 * 3 = 6", forte: false }] }]);
});
