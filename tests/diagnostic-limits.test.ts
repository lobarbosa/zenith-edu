import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { atingiuLimiteDeTurnos, MAX_USER_TURNS } from "@/lib/diagnostic-limits";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ler = (arquivo: string) => readFileSync(path.join(ROOT, arquivo), "utf8");

test("diagnóstico: o teto conta só as mensagens da pessoa", () => {
  const conversa = (n: number) =>
    Array.from({ length: n }, () => [{ role: "user" }, { role: "assistant" }]).flat();
  assert.equal(atingiuLimiteDeTurnos(conversa(MAX_USER_TURNS - 1)), false);
  assert.equal(atingiuLimiteDeTurnos(conversa(MAX_USER_TURNS)), true);
  assert.equal(atingiuLimiteDeTurnos(Array.from({ length: 300 }, () => ({ role: "assistant" }))), false);
});

test("diagnóstico: o teto é folgado para a maior conversa real (33 mensagens)", () => {
  assert.ok(MAX_USER_TURNS >= 33 * 2);
});

// Depois da 0019 o dono não tem mais policy de update: gravar a sessão com o
// client da pessoa falharia em silêncio (zero linhas, sem erro).
test("diagnóstico: status, bloco e custo da sessão só são gravados com o client admin", () => {
  for (const arquivo of ["src/app/api/diagnostic/route.ts", "src/lib/agents/executive-profile.ts"]) {
    const codigo = ler(arquivo);
    assert.equal(
      /supabase\s*\.from\("diagnostic_sessions"\)\s*\.update/.test(codigo),
      false,
      `${arquivo} grava diagnostic_sessions com o client da pessoa`
    );
  }
});

test("diagnóstico: a migration 0019 tira o update do dono e prende o insert ao estado inicial", () => {
  const sql = ler("supabase/migrations/0019_sessao_diagnostico_so_servidor.sql");
  assert.match(sql, /drop policy diagnostic_sessions_update_own on diagnostic_sessions;/);
  assert.match(sql, /status = 'em_andamento'/);
  assert.match(sql, /custo_usd = 0/);
  assert.doesNotMatch(sql, /for update/);
});
