import { test } from "node:test";
import assert from "node:assert/strict";
import { conversationStarters, starterMessage } from "@/lib/chat-starters";

test("copiloto: os três gaps do perfil viram pontos de partida", () => {
  const perfil = {
    gaps: [
      { titulo: "Narrativa de impacto no negócio", evidencia: "x" },
      { titulo: "  Exposição ao conselho  " },
      { titulo: "Sucessão do time" },
    ],
  };
  assert.deepEqual(conversationStarters(perfil), [
    "Narrativa de impacto no negócio",
    "Exposição ao conselho",
    "Sucessão do time",
  ]);
});

test("copiloto: perfil sem gaps legíveis não gera ponto de partida", () => {
  assert.deepEqual(conversationStarters(null), []);
  assert.deepEqual(conversationStarters({ gaps: "três" }), []);
  assert.deepEqual(conversationStarters({ gaps: [{ titulo: "" }, { titulo: 7 }, null, { titulo: "x".repeat(121) }] }), []);
});

test("copiloto: o ponto de partida só preenche o campo, na voz da pessoa", () => {
  assert.equal(
    starterMessage("Sucessão do time"),
    "Quero trabalhar este ponto do meu Perfil Executivo: Sucessão do time. "
  );
});
