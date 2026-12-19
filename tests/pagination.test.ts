// Paginação e leitura por seção: o que decide o que aparece em cada página.
// A tela só desenha; a conta mora aqui.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PAGE_SIZE, pageHref, paginate } from "@/lib/pagination";
import { parsePlaybook, splitSections, tableOfContents } from "@/lib/playbook/parse";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const lista = (n: number) => Array.from({ length: n }, (_, i) => i + 1);

test("paginação: fatia, conta as páginas e diz o intervalo exibido", () => {
  const p = paginate(lista(43), "2");
  assert.deepEqual(p.items, lista(43).slice(10, 20));
  assert.deepEqual([p.page, p.pages, p.total, p.from, p.to], [2, 5, 43, 11, 20]);

  const ultima = paginate(lista(43), "5");
  assert.deepEqual([ultima.items.length, ultima.from, ultima.to], [3, 41, 43]);
  assert.equal(PAGE_SIZE, 10);
});

test("paginação: página ausente, inválida ou fora da faixa cai numa página que existe", () => {
  assert.equal(paginate(lista(43), undefined).page, 1);
  assert.equal(paginate(lista(43), "abc").page, 1);
  assert.equal(paginate(lista(43), "0").page, 1);
  assert.equal(paginate(lista(43), "-3").page, 1);
  assert.equal(paginate(lista(43), "2.5").page, 1);
  // Link antigo depois de a lista encolher: mostra a última, não uma lista vazia.
  assert.equal(paginate(lista(43), "99").page, 5);
  assert.equal(paginate(lista(43), ["3", "4"]).page, 3);
});

test("paginação: lista vazia e lista que cabe numa página", () => {
  const vazia = paginate([], "3");
  assert.deepEqual([vazia.page, vazia.pages, vazia.total, vazia.from, vazia.to], [1, 1, 0, 0, 0]);
  const curta = paginate(lista(10), "1");
  assert.deepEqual([curta.pages, curta.items.length], [1, 10]);
});

test("paginação: o link de uma lista preserva a página das outras", () => {
  const atual = { leads: "2", sinais: "3", tab: "notas" };
  assert.equal(pageHref("/mentor/console", atual, "sinais", 4, "sinais"), "/mentor/console?leads=2&tab=notas&sinais=4#sinais");
  // Página 1 não suja o endereço.
  assert.equal(pageHref("/mentor/console", atual, "leads", 1), "/mentor/console?sinais=3&tab=notas");
  assert.equal(pageHref("/mentor", {}, "pessoas", 1), "/mentor");
});

test("playbook: as seções somadas à introdução devolvem o documento inteiro, na ordem", () => {
  const dir = path.join(ROOT, "supabase/seed/playbooks");
  for (const file of readdirSync(dir).filter((f) => f.endsWith(".md") && f !== "README.md")) {
    const blocks = parsePlaybook(readFileSync(path.join(dir, file), "utf8"));
    const { intro, sections } = splitSections(blocks);
    assert.deepEqual([...intro, ...sections.flat()], blocks, file);
    // Uma página por seção numerada: tantas quantas o sumário lista.
    assert.equal(sections.length, tableOfContents(blocks).length, file);
    for (const section of sections) assert.equal(section[0].type, "h2", file);
    assert.ok(intro.every((b) => b.type !== "h2"), file);
  }
});

test("playbook: documento sem seção numerada fica inteiro na introdução", () => {
  const { intro, sections } = splitSections(parsePlaybook("Um parágrafo só.\n\nOutro."));
  assert.equal(sections.length, 0);
  assert.equal(intro.length, 2);
});

test("as telas longas do mentor paginam e recolhem", () => {
  const read = (f: string) => readFileSync(path.join(ROOT, f), "utf8");
  const console_ = read("src/app/(app)/mentor/console/page.tsx");
  for (const lista of ["leadsPage", "sinaisPage"]) {
    assert.ok(console_.includes(`${lista}.items.map(`), `${lista} não está paginada`);
  }
  // O pulso entrega a página ao componente que desenha a lista.
  assert.ok(console_.includes("<PulsoLista itens={pulsoPage.items}"), "pulsoPage não está paginada");
  assert.ok(console_.includes("<CustoLista itens={custoPage.items}"), "custoPage não está paginada");
  assert.ok(read("src/app/(app)/mentor/page.tsx").includes("rosterPage.items"));
  const ficha = read("src/app/(app)/mentor/[menteeId]/page.tsx");
  assert.ok(ficha.includes("notesPage.items.map("));
  assert.ok(ficha.includes("<CollapsibleSection"));
  // Seção recolhível é <details> nativo: sem JavaScript, e a busca do
  // navegador abre a seção quando o texto está dentro dela.
  const secao = read("src/components/collapsible-section.tsx");
  assert.ok(secao.includes("<details"));
  assert.equal(secao.includes('"use client"'), false);
});
