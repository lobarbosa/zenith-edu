import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { syncPlaybook, PlaybookIndexError } from "@/lib/knowledge/sync-playbooks";

// Banco e Voyage de mentira: o que se confere é a ordem das escritas, a
// espera no limite de taxa e a retomada — o que falhou em produção
// (ARCHITECTURE §36) e não tinha como ser pego sem chave.

type Chunk = { id: string; document_id: string };

function fakeAdmin(titulo: string) {
  const doc = { id: "doc-1", titulo, conteudo: "texto antigo" };
  const state = { chunks: [{ id: "antigo", document_id: "doc-1" }] as Chunk[], log: [] as string[] };
  let serial = 0;

  const admin = {
    from(table: string) {
      const filter: Record<string, unknown> = {};
      const query = {
        select: () => query,
        eq(column: string, value: unknown) {
          filter[column] = value;
          return query;
        },
        maybeSingle: async () => ({ data: filter.titulo === doc.titulo ? doc : null, error: null }),
        insert(rows: { document_id: string }[]) {
          state.log.push(`insert ${table}`);
          state.chunks.push(...rows.map((row) => ({ id: `novo-${serial++}`, document_id: row.document_id })));
          return Promise.resolve({ error: null });
        },
        update(fields: { conteudo: string }) {
          return {
            eq: async () => {
              state.log.push("update documento");
              doc.conteudo = fields.conteudo;
              return { error: null };
            },
          };
        },
        delete() {
          return {
            in: async (_column: string, ids: string[]) => {
              state.log.push("delete antigos");
              state.chunks = state.chunks.filter((chunk) => !ids.includes(chunk.id));
              return { error: null };
            },
          };
        },
        then(resolve: (value: { data: Chunk[]; error: null }) => void) {
          resolve({ data: state.chunks.filter((chunk) => chunk.document_id === filter.document_id), error: null });
        },
      };
      return query;
    },
  };

  return { admin: admin as never, state };
}

test("sincroniza um playbook: espera no 429, grava na ordem certa e pula no clique seguinte", async (t) => {
  const manifest = JSON.parse(readFileSync("supabase/seed/playbooks/manifest.json", "utf8")) as {
    titulo: string;
  }[];
  const { admin, state } = fakeAdmin(manifest[0].titulo);

  const realSetTimeout = globalThis.setTimeout;
  const realFetch = globalThis.fetch;
  t.after(() => {
    globalThis.setTimeout = realSetTimeout;
    globalThis.fetch = realFetch;
  });

  let esperas = 0;
  globalThis.setTimeout = ((fn: () => void) => {
    esperas++;
    return realSetTimeout(fn, 0);
  }) as never;

  let chamadas = 0;
  globalThis.fetch = (async (_url: string, init: { body: string }) => {
    chamadas++;
    if (chamadas === 1) return new Response('{"detail":"rate limit"}', { status: 429 });
    const total = (JSON.parse(init.body) as { input: string[] }).input.length;
    return Response.json({
      data: Array.from({ length: total }, (_, index) => ({ index, embedding: [index] })),
    });
  }) as never;

  const primeiro = await syncPlaybook(admin, 0);
  assert.equal(primeiro.acao, "atualizado");
  assert.equal(primeiro.total, manifest.length);
  assert.equal(chamadas, 2);
  assert.equal(esperas, 1);
  // Trechos novos antes de os antigos saírem; o texto do documento por
  // último, porque é ele que marca o playbook como concluído.
  assert.deepEqual(state.log, ["insert knowledge_chunks", "delete antigos", "update documento"]);
  assert.equal(state.chunks.length, primeiro.trechos);
  assert.ok(!state.chunks.some((chunk) => chunk.id === "antigo"));

  const segundo = await syncPlaybook(admin, 0);
  assert.equal(segundo.acao, "sem_mudanca");
  assert.equal(chamadas, 2);

  await assert.rejects(() => syncPlaybook(admin, manifest.length), PlaybookIndexError);
});

test("outra falha da Voyage não espera e não toca no banco", async (t) => {
  const manifest = JSON.parse(readFileSync("supabase/seed/playbooks/manifest.json", "utf8")) as {
    titulo: string;
  }[];
  const { admin, state } = fakeAdmin(manifest[0].titulo);

  const realFetch = globalThis.fetch;
  t.after(() => {
    globalThis.fetch = realFetch;
  });

  let chamadas = 0;
  globalThis.fetch = (async () => {
    chamadas++;
    return new Response("chave inválida", { status: 401 });
  }) as never;

  await assert.rejects(() => syncPlaybook(admin, 0), /401/);
  assert.equal(chamadas, 1);
  assert.deepEqual(state.log, []);
});
