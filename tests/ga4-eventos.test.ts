import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ler = (arquivo: string) => readFileSync(path.join(ROOT, arquivo), "utf8");

test("qualify_lead dispara só na conclusão de um qualificado, sem desfecho como parâmetro", () => {
  const js = ler("public/lp/agente.js");
  assert.match(js, /if \(resposta\.desfecho === "qualificado"\) disparar\("qualify_lead"\);/);
  assert.equal(/disparar\("qualify_lead",\s*\{/.test(js), false, "qualify_lead não leva parâmetros");
});

test("close_convert_lead dispara junto do clique em Agendar, depois de lp_cta_agendar_clicado", () => {
  const js = ler("public/lp/agente.js");
  const clique = js.indexOf('disparar("lp_cta_agendar_clicado"');
  const conversao = js.indexOf('disparar("close_convert_lead"');
  assert.ok(clique > 0, "o clique em Agendar precisa continuar emitindo lp_cta_agendar_clicado");
  assert.ok(conversao > clique, "close_convert_lead tem de vir no mesmo handler do clique");
});

test("os eventos de desfecho não vão ao pixel do Meta", () => {
  const medicao = ler("public/lp/medicao.js");
  assert.match(medicao, /var soGA=n==='qualify_lead'\|\|n==='close_convert_lead';/);
  assert.match(medicao, /if\(window\.fbq&&!soGA\)\{/);
});

test("eventos existentes não foram renomeados nem removidos", () => {
  const js = ler("public/lp/agente.js");
  for (const nome of ["lp_chat_iniciado", "lp_qualificacao_concluida", "lp_cta_agendar_clicado", "lp_ver_programa_clicado"]) {
    assert.ok(js.includes(`"${nome}"`), `${nome} sumiu`);
  }
});
