// O consentimento para dados sensíveis: quem o tem, e as três coisas que o
// código precisa garantir para o registro valer — a conversa não roda sem
// ele, a data e a versão vêm do servidor, e a tabela não aceita um
// consentimento gravado direto pela REST API.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { CONSENT_VERSION, hasConsent } from "@/lib/consent";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (file: string) => readFileSync(path.join(ROOT, file), "utf8");

test("consentimento: só vale com data e na versão em vigor", () => {
  const agora = new Date().toISOString();
  assert.equal(hasConsent({ consentimento_em: agora, consentimento_versao: CONSENT_VERSION }), true);
  assert.equal(hasConsent({ consentimento_em: agora, consentimento_versao: "2020-01-01" }), false);
  assert.equal(hasConsent({ consentimento_em: null, consentimento_versao: CONSENT_VERSION }), false);
  assert.equal(hasConsent({}), false);
  assert.equal(hasConsent(null), false);
  assert.equal(hasConsent(undefined), false);
});

test("consentimento: a versão é uma data, a mesma que a política exibe", () => {
  assert.match(CONSENT_VERSION, /^\d{4}-\d{2}-\d{2}$/);
  assert.ok(read("src/app/privacidade/page.tsx").includes("CONSENT_VERSION"));
});

test("consentimento: a rota do diagnóstico recusa antes de gravar ou chamar o modelo", () => {
  const rota = read("src/app/api/diagnostic/route.ts");
  const trava = rota.indexOf("if (!hasConsent(");
  assert.ok(trava > 0, "a rota não confere o consentimento");
  assert.ok(trava < rota.indexOf('.from("messages").insert('), "grava mensagem antes de conferir");
  assert.ok(trava < rota.indexOf("anthropic.messages.stream("), "chama o modelo antes de conferir");
});

test("consentimento: a tela do diagnóstico não abre a conversa sem ele", () => {
  const pagina = read("src/app/(app)/diagnostico/page.tsx");
  assert.ok(pagina.indexOf("!hasConsent(identidade)") > 0);
  assert.ok(pagina.indexOf("!hasConsent(identidade)") < pagina.indexOf("<DiagnosticChat"));
});

test("consentimento: data e versão são do servidor, nunca do corpo da requisição", () => {
  const rota = read("src/app/api/mentee/perfil/route.ts");
  assert.ok(rota.includes("patch.consentimento_em = new Date().toISOString()"));
  assert.ok(rota.includes("patch.consentimento_versao = CONSENT_VERSION"));
  assert.equal(/body[^\n]*consentimento_(em|versao)/.test(rota), false);
});

test("consentimento: o formulário exige a marcação e aponta para a política", () => {
  const form = read("src/components/mentee-identity-form.tsx");
  const bloco = form.slice(form.indexOf("{requireConsent && ("), form.indexOf('<div className="flex items-center gap-3">'));
  assert.ok(bloco.includes('type="checkbox"') && bloco.includes("required"));
  assert.ok(bloco.includes('href="/privacidade"'));
});

test("consentimento: a tabela não aceita registro inserido direto pela REST API", () => {
  const migration = read("supabase/migrations/0009_consentimento.sql");
  const policy = migration.slice(migration.indexOf('create policy "mentees_insert_own"'));
  for (const condicao of [
    "papel = 'prospect'",
    "aceito_em is null",
    "consentimento_em is null",
    "consentimento_versao is null",
  ]) {
    assert.ok(policy.includes(condicao), `falta na policy: ${condicao}`);
  }
});
