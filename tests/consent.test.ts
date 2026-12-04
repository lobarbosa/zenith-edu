// O consentimento para dados sensíveis: quem o tem, e as três coisas que o
// código precisa garantir para o registro valer — a conversa não roda sem
// ele, a data e a versão vêm do servidor, e a tabela não aceita um
// consentimento gravado direto pela REST API.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { CONSENT_VERSION, consentPatch, hasConsent } from "@/lib/consent";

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
  const patch = consentPatch();
  assert.equal(patch.consentimento_versao, CONSENT_VERSION);
  assert.ok(Math.abs(Date.parse(patch.consentimento_em) - Date.now()) < 5_000);

  // As duas rotas que gravam consentimento usam o mesmo patch e não leem
  // data nem versão do corpo.
  for (const arquivo of [
    "src/app/api/mentee/perfil/route.ts",
    "src/app/api/mentee/consentimento/route.ts",
  ]) {
    const rota = read(arquivo);
    assert.ok(rota.includes("consentPatch()"), `${arquivo} não usa consentPatch`);
    assert.equal(/body[^\n]*consentimento_(em|versao)/.test(rota), false, arquivo);
    assert.ok(rota.includes("consentimento === true") || rota.includes("consentimento !== true"), arquivo);
  }
});

test("consentimento: quem já consentiu não tem a data regravada", () => {
  for (const arquivo of [
    "src/app/api/mentee/perfil/route.ts",
    "src/app/api/mentee/consentimento/route.ts",
  ]) {
    const rota = read(arquivo);
    assert.ok(rota.indexOf("hasConsent(mentee)") > 0, arquivo);
    assert.ok(rota.indexOf("hasConsent(mentee)") < rota.indexOf("consentPatch()"), arquivo);
  }
});

test("consentimento: o copiloto recusa antes de rotear, gravar ou chamar o modelo", () => {
  const rota = read("src/app/api/chat/route.ts");
  const trava = rota.indexOf("if (!hasConsent(");
  assert.ok(trava > 0, "a rota do copiloto não confere o consentimento");
  assert.ok(trava < rota.indexOf("routeMessage("), "roteia antes de conferir");
  assert.ok(trava < rota.indexOf('.from("messages")\n    .insert('), "grava mensagem antes de conferir");
  assert.ok(trava < rota.indexOf("anthropic.messages.stream("), "chama o modelo antes de conferir");
});

test("consentimento: o anexo é recusado antes de ir para o Storage", () => {
  const rota = read("src/app/api/attachments/route.ts");
  const trava = rota.indexOf("if (!hasConsent(");
  assert.ok(trava > 0, "a rota de anexo não confere o consentimento");
  assert.ok(trava < rota.indexOf(".upload("), "sobe o arquivo antes de conferir");
});

test("consentimento: a tela e o painel do copiloto pedem antes de abrir a conversa", () => {
  const pagina = read("src/app/(app)/copiloto/page.tsx");
  assert.ok(pagina.indexOf("!hasConsent(") > 0);
  assert.ok(pagina.indexOf("!hasConsent(") < pagina.indexOf("<CopilotoChat"));

  const painel = read("src/components/copiloto-widget.tsx");
  assert.ok(painel.indexOf("<ConsentForm") > 0);
  assert.ok(painel.indexOf("<ConsentForm") < painel.indexOf("<CopilotoChat"));
});

test("consentimento: o texto mora num arquivo só, com a marcação obrigatória e o link da política", () => {
  // A versão identifica o texto: duas cópias dele divergem em silêncio.
  const frase = "autorizo o tratamento dos dados";
  const donos = [
    "src/components/consent-checkbox.tsx",
    "src/components/consent-form.tsx",
    "src/components/mentee-identity-form.tsx",
    "src/app/(app)/diagnostico/onboarding.tsx",
    "src/app/(app)/copiloto/page.tsx",
  ].filter((arquivo) => read(arquivo).includes(frase));
  assert.deepEqual(donos, ["src/components/consent-checkbox.tsx"]);

  const caixa = read("src/components/consent-checkbox.tsx");
  assert.ok(caixa.includes('type="checkbox"') && caixa.includes("required"));
  assert.ok(caixa.includes('href="/privacidade"'));
  assert.ok(read("src/components/mentee-identity-form.tsx").includes("<ConsentCheckbox"));
  assert.ok(read("src/components/consent-form.tsx").includes("<ConsentCheckbox"));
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
