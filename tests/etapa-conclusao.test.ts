import { test } from "node:test";
import assert from "node:assert/strict";
import { etapaConcluida, proximaEtapa } from "@/lib/agents/etapa-conclusao";
import type { ArtifactTipo } from "@/lib/agents/artifact-schemas";

const FIND: ArtifactTipo[] = ["career_map", "competency_map", "next_chair_map"];

function status(entradas: [ArtifactTipo, string][]) {
  return new Map<ArtifactTipo, string>(entradas);
}

test("proximaEtapa segue a ordem da jornada e para em MOVE", () => {
  assert.equal(proximaEtapa("FIND"), "UNDERSTAND");
  assert.equal(proximaEtapa("INFLUENCE"), "MOVE");
  assert.equal(proximaEtapa("MOVE"), null);
  assert.equal(proximaEtapa("DESCONHECIDA"), null);
});

test("etapa só conclui quando todos os mapas dela estão validados", () => {
  const dois = status([
    ["career_map", "validado_mentor"],
    ["competency_map", "validado_mentor"],
    ["next_chair_map", "rascunho_agente"],
  ]);
  assert.equal(etapaConcluida("FIND", dois), false);

  const todos = status(FIND.map((tipo) => [tipo, "validado_mentor"] as [ArtifactTipo, string]));
  assert.equal(etapaConcluida("FIND", todos), true);
});

test("mapa que falta por completo impede a conclusão", () => {
  const faltando = status([
    ["career_map", "validado_mentor"],
    ["competency_map", "validado_mentor"],
  ]);
  assert.equal(etapaConcluida("FIND", faltando), false);
});

test("etapa com um mapa só conclui com esse mapa validado", () => {
  assert.equal(etapaConcluida("UNDERSTAND", status([["business_map", "validado_mentor"]])), true);
  assert.equal(etapaConcluida("UNDERSTAND", status([["business_map", "rascunho_agente"]])), false);
});

test("o status usado é o da versão mais recente, quem chama decide qual é", () => {
  // Versão 1 validada, versão 2 em revisão: a etapa não pode concluir.
  const versaoNovaEmRevisao = status([
    ["business_map", "rascunho_agente"],
  ]);
  assert.equal(etapaConcluida("UNDERSTAND", versaoNovaEmRevisao), false);
});

test("etapa sem nenhum mapa cadastrado nunca conclui", () => {
  assert.equal(etapaConcluida("NAO_EXISTE", status([])), false);
});
