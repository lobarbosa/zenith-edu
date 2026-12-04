// As skills dos agentes (SPEC-AGENTS.md §15): cada agente tem um conjunto,
// cada skill aponta para uma fonte que existe, e a camada não afrouxa nenhum
// limite. Nada aqui chama modelo.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { AGENT_SKILLS, renderSkills, type SkilledAgent } from "@/lib/agents/skills";
import { AGENT_LABELS } from "@/lib/agents/agent-labels";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PLAYBOOKS = path.join(ROOT, "supabase/seed/playbooks");
const manifest = JSON.parse(readFileSync(path.join(PLAYBOOKS, "manifest.json"), "utf8")) as {
  file: string;
}[];
const AGENTES = Object.keys(AGENT_SKILLS) as SkilledAgent[];
const COPILOTOS = AGENTES.filter((a) => a !== "diagnostic");

test("skills: os seis agentes de conversa têm um conjunto", () => {
  assert.deepEqual([...AGENTES].sort(), ["business", "career", "diagnostic", "executive", "leadership", "value"]);
  for (const copiloto of COPILOTOS) {
    assert.ok(copiloto in AGENT_LABELS, copiloto);
  }
  for (const agente of AGENTES) {
    assert.ok(AGENT_SKILLS[agente].length >= 5, `${agente} tem menos de cinco skills`);
  }
});

test("skills: toda skill está completa e tem id único no agente", () => {
  for (const agente of AGENTES) {
    const ids = AGENT_SKILLS[agente].map((s) => s.id);
    assert.equal(new Set(ids).size, ids.length, `id repetido em ${agente}`);
    for (const skill of AGENT_SKILLS[agente]) {
      for (const campo of ["id", "nome", "fonte", "quando", "devolve"] as const) {
        assert.ok(skill[campo].trim().length > 0, `${agente}/${skill.id}: ${campo} vazio`);
      }
      assert.ok(skill.metodo.length > 0, `${agente}/${skill.id}: sem método`);
    }
  }
});

test("skills: toda fonte existe — playbook do corpus, com a seção citada, ou a spec", () => {
  for (const agente of AGENTES) {
    for (const skill of AGENT_SKILLS[agente]) {
      const onde = `${agente}/${skill.id}`;
      const playbook = skill.fonte.match(/^playbooks\/([\w-]+\.md) §(\d+)/);

      if (!playbook) {
        assert.match(skill.fonte, /^SPEC-AGENTS\.md §\d+/, `${onde}: fonte desconhecida "${skill.fonte}"`);
        continue;
      }

      const [, arquivo, secao] = playbook;
      assert.ok(manifest.some((m) => m.file === arquivo), `${onde}: ${arquivo} fora do manifest`);
      assert.ok(existsSync(path.join(PLAYBOOKS, arquivo)), `${onde}: ${arquivo} não existe`);
      const texto = readFileSync(path.join(PLAYBOOKS, arquivo), "utf8");
      assert.match(texto, new RegExp(`^## ${secao}\\. `, "m"), `${onde}: ${arquivo} não tem a seção ${secao}`);
    }
  }
});

test("skills: o diagnóstico não recebe método de copiloto", () => {
  // O Diagnostic Agent não prescreve nem aconselha e não vê o corpus: as
  // técnicas dele vêm da spec, não dos playbooks.
  for (const skill of AGENT_SKILLS.diagnostic) {
    assert.match(skill.fonte, /^SPEC-AGENTS\.md/, skill.id);
  }
});

test("skills: o texto é determinístico e lista todas", () => {
  for (const agente of AGENTES) {
    const texto = renderSkills(agente);
    assert.equal(texto, renderSkills(agente));
    for (const skill of AGENT_SKILLS[agente]) {
      assert.ok(texto.includes(skill.nome), `${agente}: falta ${skill.nome}`);
    }
  }
});

test("skills: a abertura repete que nenhuma skill autoriza plano", () => {
  for (const copiloto of COPILOTOS) {
    const texto = renderSkills(copiloto);
    assert.match(texto, /nenhuma delas autoriza entregar plano,\s+cronograma ou sequência de execução/);
    assert.match(texto, /quem prescreve é o mentor/);
  }
  assert.match(renderSkills("diagnostic"), /Nenhuma\s+delas autoriza antecipar conclusão, listar gaps ou aconselhar/);
});
