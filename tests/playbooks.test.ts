// Os playbooks e o que a tela faz com eles: o formato é lido como se espera,
// toda figura citada existe, e a numeração das seções — que as skills dos
// agentes usam como referência — não tem buraco.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  figureIds,
  isStructured,
  parsePlaybook,
  stripForCorpus,
  tableOfContents,
} from "@/lib/playbook/parse";
import { PLAYBOOK_FIGURES } from "@/lib/playbook/figures";

const DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../supabase/seed/playbooks");
const manifest = JSON.parse(readFileSync(path.join(DIR, "manifest.json"), "utf8")) as { file: string }[];
const playbooks = manifest.map((entry) => ({
  file: entry.file,
  content: readFileSync(path.join(DIR, entry.file), "utf8"),
}));

test("formato: cada tipo de bloco é reconhecido", () => {
  const blocks = parsePlaybook(
    [
      "# Título",
      "",
      ":: Pilar: X",
      ":: Confidencial",
      "",
      "## 1. Primeira seção",
      "",
      "Um parágrafo",
      "em duas linhas.",
      "",
      "> Frase de destaque.",
      "",
      "> [!PROVOCAÇÃO]",
      "> Primeiro parágrafo.",
      ">",
      "> Segundo parágrafo.",
      "",
      "### 1.1 Subseção",
      "",
      "| A | B |",
      "| --- | --- |",
      "| um | |",
      "",
      "- item",
      "- outro",
      "",
      "1. primeiro",
      "2. segundo",
      "",
      "- [ ] conferir",
      "",
      "[[figura: bluf]]",
    ].join("\n")
  );

  assert.deepEqual(
    blocks.map((b) => b.type),
    ["meta", "h2", "p", "quote", "callout", "h3", "table", "ul", "ol", "checklist", "figure"]
  );
  assert.deepEqual(blocks[0], { type: "meta", lines: ["Pilar: X", "Confidencial"] });
  assert.deepEqual(blocks[1], { type: "h2", num: "1", text: "Primeira seção", id: "1-primeira-secao" });
  assert.deepEqual(blocks[2], { type: "p", text: "Um parágrafo em duas linhas." });
  assert.deepEqual(blocks[4], {
    type: "callout",
    label: "PROVOCAÇÃO",
    paragraphs: ["Primeiro parágrafo.", "Segundo parágrafo."],
  });
  assert.deepEqual(blocks[5], { type: "h3", num: "1.1", text: "Subseção", id: "1-1-subsecao" });
  assert.deepEqual(blocks[6], { type: "table", head: ["A", "B"], rows: [["um", ""]] });
});

test("formato: texto antigo, sem marcação, é reconhecido como tal", () => {
  assert.equal(isStructured("PLAYBOOK DE CARREIRA\n1. A pergunta\nTexto corrido."), false);
  assert.equal(isStructured("## 1. A pergunta\n\nTexto."), true);
});

test("corpus: figura sai, rótulo de destaque vira texto, o resto fica", () => {
  const limpo = stripForCorpus(":: Pilar: X\n\n## 1. Seção\n\n[[figura: bluf]]\n\n> [!PROVOCAÇÃO]\n> E agora?\n\n| a | b |");
  assert.ok(!limpo.includes("[[figura"));
  assert.ok(!limpo.includes("[!"));
  assert.ok(limpo.includes("> PROVOCAÇÃO:"));
  assert.ok(limpo.includes("## 1. Seção"));
  assert.ok(limpo.includes("| a | b |"));
  assert.ok(limpo.startsWith("Pilar: X"));
});

test("playbooks: os dez estão no formato estruturado e têm conteúdo", () => {
  assert.equal(playbooks.length, 10);
  for (const { file, content } of playbooks) {
    assert.ok(file.endsWith(".md"), file);
    assert.ok(isStructured(content), `${file} não está estruturado`);
    assert.ok(content.split(/\s+/).length > 1500, `${file} está curto demais`);
  }
});

test("playbooks: as seções são numeradas em sequência, sem buraco", () => {
  for (const { file, content } of playbooks) {
    const numeros = tableOfContents(parsePlaybook(content)).map((entry) => Number(entry.num));
    assert.ok(numeros.length >= 8, `${file} tem menos de oito seções`);
    assert.deepEqual(
      numeros,
      numeros.map((_, index) => index + 1),
      `${file}: numeração ${numeros.join(",")}`
    );
  }
});

test("playbooks: toda subseção pertence à seção em que está", () => {
  for (const { file, content } of playbooks) {
    let atual = "";
    for (const block of parsePlaybook(content)) {
      if (block.type === "h2") atual = block.num ?? "";
      if (block.type === "h3" && block.num) {
        assert.equal(block.num.split(".")[0], atual, `${file}: ${block.num} fora da seção ${atual}`);
      }
    }
  }
});

test("playbooks: toda tabela tem linhas e todo destaque tem texto", () => {
  for (const { file, content } of playbooks) {
    for (const block of parsePlaybook(content)) {
      if (block.type === "table") {
        assert.ok(block.head.length >= 2 && block.rows.length >= 1, `${file}: tabela vazia`);
      }
      if (block.type === "callout") {
        assert.ok(block.paragraphs.length >= 1, `${file}: destaque "${block.label}" vazio`);
      }
    }
  }
});

test("playbooks: nenhuma marcação ficou sem ser lida", () => {
  // Sintaxe que escapa do leitor aparece na tela como texto cru.
  for (const { file, content } of playbooks) {
    for (const block of parsePlaybook(content)) {
      const textos =
        block.type === "p" || block.type === "quote"
          ? [block.text]
          : block.type === "callout"
            ? block.paragraphs
            : block.type === "ul" || block.type === "ol" || block.type === "checklist"
              ? block.items
              : [];
      for (const texto of textos) {
        assert.ok(!/\[\[figura|\[!|^\|/.test(texto), `${file}: marcação crua em "${texto.slice(0, 60)}"`);
      }
    }
  }
});

test("figuras: toda figura citada existe, e toda figura definida é usada", () => {
  const citadas = new Set(playbooks.flatMap(({ content }) => figureIds(content)));
  for (const id of citadas) {
    assert.ok(id in PLAYBOOK_FIGURES, `figura citada e não definida: ${id}`);
  }
  for (const id of Object.keys(PLAYBOOK_FIGURES)) {
    assert.ok(citadas.has(id), `figura definida e não usada: ${id}`);
  }
});

test("figuras: cada playbook tem pelo menos uma", () => {
  for (const { file, content } of playbooks) {
    assert.ok(figureIds(content).length >= 1, `${file} não tem figura`);
  }
});

test("a rota de sincronização é só do mentor e leva os arquivos no pacote", () => {
  const root = path.resolve(DIR, "../../..");
  const rota = readFileSync(path.join(root, "src/app/api/knowledge/sync-playbooks/route.ts"), "utf8");
  assert.ok(rota.includes("isMentor(user.email)"));
  assert.ok(rota.indexOf("isMentor(user.email)") < rota.indexOf("createAdminClient()"));
  assert.ok(readFileSync(path.join(root, "next.config.ts"), "utf8").includes("./supabase/seed/playbooks/*"));
});

test("a sincronização vai um playbook por vez e cada um cabe no limite por minuto", () => {
  const root = path.resolve(DIR, "../../..");
  const sync = readFileSync(path.join(root, "src/lib/knowledge/sync-playbooks.ts"), "utf8");
  // Os dez juntos passam do limite da conta gratuita da Voyage (10 mil
  // tokens por minuto) e a chamada nunca passa — foi o que aconteceu em
  // produção (ARCHITECTURE §36).
  assert.ok(sync.includes("export async function syncPlaybook("));
  assert.ok(!sync.includes("flatMap"));

  // Um playbook sozinho precisa caber: a 2 tokens por palavra, 4.500
  // palavras ficam abaixo dos 10 mil.
  for (const { file, content } of playbooks) {
    const palavras = stripForCorpus(content).split(/\s+/).filter(Boolean).length;
    assert.ok(palavras < 4500, `${file} tem ${palavras} palavras — não cabe numa chamada de embedding`);
  }
});
