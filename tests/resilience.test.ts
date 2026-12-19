// As três correções que saíram do stress test (ARCHITECTURE §41 e §42):
// perfil que não foi gerado tem caminho de volta, a soma de custo não para
// no teto de linhas da API, e o primeiro acesso em paralelo não vira 500.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  SYNTHESIS_WINDOW_MS,
  canGenerateProfile,
  menteeStatus,
  mentorMenteeStatus,
  profileGap,
} from "@/lib/mentee-status";
import { fetchAllRows } from "@/lib/supabase/fetch-all";
import { ensureMentee, isUniqueViolation } from "@/lib/mentees";
import { ensureJourneyState } from "@/lib/agents/journey";
import { getOrCreateDiagnosticSession } from "@/lib/diagnostic-sessions";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (file: string) => readFileSync(path.join(ROOT, file), "utf8");

const AGORA = Date.parse("2026-12-05T12:00:00Z");
const concluida = (minutosAtras: number | null) => ({
  status: "concluida" as const,
  current_block: 8,
  completed_at: minutosAtras === null ? null : new Date(AGORA - minutosAtras * 60_000).toISOString(),
});

test("perfil: diagnóstico concluído sem perfil é visível para o mentor, e só depois da janela", () => {
  const dentro = SYNTHESIS_WINDOW_MS / 60_000 - 1;
  const fora = SYNTHESIS_WINDOW_MS / 60_000 + 1;

  assert.equal(profileGap(concluida(dentro), null, AGORA), "gerando");
  assert.equal(profileGap(concluida(fora), null, AGORA), "nao_gerado");
  // Sem data de conclusão não há como saber: trata como fora da janela.
  assert.equal(profileGap(concluida(null), null, AGORA), "nao_gerado");

  assert.equal(mentorMenteeStatus(concluida(fora), null, AGORA).label, "Perfil não gerado");
  assert.equal(mentorMenteeStatus(concluida(dentro), null, AGORA).label, "Gerando o perfil");
  // O prospect não vê falha nenhuma: para ele, o mentor vai retornar.
  assert.equal(menteeStatus(concluida(fora), null).label, "Aguardando validação");
});

test("perfil: gerar de novo só quando não há rascunho na fila nem síntese em curso", () => {
  const fora = concluida(60);
  assert.equal(canGenerateProfile(fora, null, AGORA), true);
  assert.equal(canGenerateProfile(fora, { status: "rejeitado", version: 1 }, AGORA), true);
  assert.equal(canGenerateProfile(fora, { status: "rascunho_agente", version: 1 }, AGORA), false);
  assert.equal(canGenerateProfile(fora, { status: "validado", version: 1 }, AGORA), false);
  assert.equal(canGenerateProfile(concluida(1), null, AGORA), false);
  assert.equal(canGenerateProfile({ status: "em_andamento", current_block: 5 }, null, AGORA), false);
  assert.equal(canGenerateProfile(null, null, AGORA), false);
});

test("perfil: a rota de gerar é só do mentor e não escolhe o status do que grava", () => {
  const rota = read("src/app/api/mentor/profile/route.ts");
  assert.ok(rota.indexOf("isMentor(user.email)") < rota.indexOf("createAdminClient()"));
  assert.ok(rota.includes("canGenerateProfile("));
  // Todo perfil nasce rascunho_agente, pelo default da tabela: a rota não
  // pode gravar status nem marcar nada como validado.
  assert.ok(!/status:\s*"validado"/.test(rota));
  assert.ok(!rota.includes(".update("));
});

test("custo: a leitura continua além do teto de linhas da API", async () => {
  const tabela = Array.from({ length: 2350 }, (_, i) => ({ custo: 1, i }));

  // Teto igual à página pedida (o padrão do Supabase).
  const mil = await fetchAllRows((from, to) =>
    Promise.resolve({ data: tabela.slice(from, Math.min(to + 1, from + 1000)), error: null })
  );
  assert.equal(mil.length, 2350);

  // Teto menor que a página: uma página "incompleta" não é o fim.
  const quatrocentos = await fetchAllRows((from) =>
    Promise.resolve({ data: tabela.slice(from, from + 400), error: null })
  );
  assert.equal(quatrocentos.length, 2350);
  assert.deepEqual(
    quatrocentos.map((r) => r.i),
    tabela.map((r) => r.i)
  );

  const vazia = await fetchAllRows(() => Promise.resolve({ data: [], error: null }));
  assert.equal(vazia.length, 0);
});

test("custo: o Console soma agent_runs com leitura paginada e ordem estável", () => {
  const console_ = read("src/lib/mentor-console.ts");
  const trecho = console_.slice(console_.indexOf("export async function getCustoPorMentee"));
  assert.ok(trecho.includes("fetchAllRows"));
  assert.match(trecho, /\.from\("agent_runs"\)[\s\S]{0,200}\.order\("id"[\s\S]{0,80}\.range\(from, to\)/);
});

// Um cliente de mentira onde o insert perde a corrida: a leitura inicial não
// acha nada, o insert bate na unicidade, e a releitura acha a linha que o
// outro pedido criou.
function clienteQuePerdeACorrida(linha: Record<string, unknown>) {
  let leituras = 0;
  const chamadas: string[] = [];
  const query = {
    select: () => query,
    eq: () => query,
    order: () => query,
    limit: () => {
      chamadas.push("limit");
      return query;
    },
    insert: () => {
      chamadas.push("insert");
      return {
        select: () => ({
          single: async () => ({ data: null, error: { code: "23505", message: "duplicate key" } }),
        }),
      };
    },
    maybeSingle: async () => {
      chamadas.push("select");
      leituras++;
      return { data: leituras === 1 ? null : linha, error: null };
    },
  };
  return { client: { from: () => query } as never, chamadas };
}

test("primeiro acesso: perder a corrida de criação devolve a linha, não um erro", async () => {
  const mentee = { id: "m1", papel: "prospect", nome: null };
  const a = clienteQuePerdeACorrida(mentee);
  assert.deepEqual(await ensureMentee(a.client, { id: "u1", email: "a@exemplo.com" } as never), mentee);
  // A releitura leva `.limit(1)`: precisa ser uma requisição diferente da
  // primeira, ou o render de servidor devolve a resposta que já tinha.
  assert.deepEqual(a.chamadas, ["select", "insert", "limit", "select"]);

  const jornada = { id: "j1", etapa_atual: "FIND", mes: 1, etapas_liberadas: ["FIND"], proximo_encontro: null };
  const b = clienteQuePerdeACorrida(jornada);
  assert.deepEqual(await ensureJourneyState(b.client, "m1"), jornada);

  // Sessão do diagnóstico: o índice único de 0013 faz a segunda abertura
  // simultânea perder, e quem perde relê a sessão da outra.
  const sessao = { id: "s1", status: "em_andamento" as const, current_block: 1 };
  const c = clienteQuePerdeACorrida(sessao);
  assert.deepEqual(await getOrCreateDiagnosticSession(c.client, "m1"), sessao);
});

test("diagnóstico: a migration 0013 cria o índice único e não apaga conversa", () => {
  const sql = read("supabase/migrations/0013_sessao_diagnostico_unica.sql");
  assert.match(sql, /create unique index[\s\S]*on diagnostic_sessions \(mentee_id\)/);
  assert.doesNotMatch(sql.replace(/--.*$/gm, ""), /\bdelete\b|\btruncate\b/i);
});

test("primeiro acesso: outro erro de banco continua sendo erro", async () => {
  assert.equal(isUniqueViolation({ code: "23505" }), true);
  assert.equal(isUniqueViolation({ code: "42501" }), false);
  assert.equal(isUniqueViolation(null), false);

  const query = {
    select: () => query,
    eq: () => query,
    insert: () => ({ select: () => ({ single: async () => ({ data: null, error: { code: "42501", message: "rls" } }) }) }),
    maybeSingle: async () => ({ data: null, error: null }),
  };
  await assert.rejects(() => ensureMentee({ from: () => query } as never, { id: "u", email: "e" } as never));
});
