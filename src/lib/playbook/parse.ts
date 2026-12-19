// Leitor do formato dos playbooks (supabase/seed/playbooks/*.md).
//
// É um subconjunto pequeno de Markdown, escolhido para o que os playbooks
// de fato usam — seção numerada, tabela, lista, checklist, destaque e
// figura — e não um Markdown completo. Sem biblioteca: o conteúdo é nosso,
// o formato é fechado, e o que vai para a tela passa pelo React, que escapa
// todo texto.
//
// Módulo puro, sem dependência de tela: a Biblioteca o usa para renderizar e
// a sincronização do corpus o usa para limpar o texto antes do embedding.

export type PlaybookBlock =
  | { type: "meta"; lines: string[] }
  | { type: "h2"; num: string | null; text: string; id: string }
  | { type: "h3"; num: string | null; text: string; id: string }
  | { type: "p"; text: string }
  | { type: "quote"; text: string }
  | { type: "callout"; label: string; paragraphs: string[] }
  | { type: "ul"; items: string[] }
  | { type: "ol"; items: string[] }
  | { type: "checklist"; items: string[] }
  | { type: "table"; head: string[]; rows: string[][] }
  | { type: "figure"; id: string };

const FIGURE = /^\[\[figura:\s*([\w-]+)\]\]$/;
const CALLOUT_LABEL = /^\[!([^\]]+)\]$/;

// Conteúdo ingerido antes deste formato existir é texto corrido, sem
// marcação nenhuma. A tela usa isto para cair na exibição antiga em vez de
// tentar ler estrutura onde não há.
export function isStructured(content: string): boolean {
  return /^## /m.test(content);
}

export function slugify(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function splitRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((cell) => cell.trim());
}

function heading(type: "h2" | "h3", raw: string): PlaybookBlock {
  const numbered = raw.match(type === "h2" ? /^(\d+)\.\s+(.*)$/ : /^(\d+\.\d+)\s+(.*)$/);
  const text = numbered ? numbered[2] : raw;
  return { type, num: numbered ? numbered[1] : null, text, id: slugify(raw) };
}

export function parsePlaybook(content: string): PlaybookBlock[] {
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  const blocks: PlaybookBlock[] = [];
  let paragraph: string[] = [];

  const flush = () => {
    if (paragraph.length > 0) {
      blocks.push({ type: "p", text: paragraph.join(" ") });
      paragraph = [];
    }
  };

  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (trimmed === "") {
      flush();
      i += 1;
      continue;
    }

    // O título do documento vem do banco; a linha "# ..." do arquivo é só
    // para quem lê o arquivo.
    if (/^# /.test(line)) {
      flush();
      i += 1;
      continue;
    }

    if (line.startsWith(":: ")) {
      flush();
      const meta: string[] = [];
      while (i < lines.length && lines[i].startsWith(":: ")) {
        meta.push(lines[i].slice(3).trim());
        i += 1;
      }
      blocks.push({ type: "meta", lines: meta });
      continue;
    }

    if (line.startsWith("## ")) {
      flush();
      blocks.push(heading("h2", line.slice(3).trim()));
      i += 1;
      continue;
    }

    if (line.startsWith("### ")) {
      flush();
      blocks.push(heading("h3", line.slice(4).trim()));
      i += 1;
      continue;
    }

    const figure = trimmed.match(FIGURE);
    if (figure) {
      flush();
      blocks.push({ type: "figure", id: figure[1] });
      i += 1;
      continue;
    }

    if (line.startsWith(">")) {
      flush();
      const quoted: string[] = [];
      while (i < lines.length && lines[i].startsWith(">")) {
        quoted.push(lines[i].replace(/^>\s?/, ""));
        i += 1;
      }
      const label = quoted[0]?.trim().match(CALLOUT_LABEL);
      const body = (label ? quoted.slice(1) : quoted)
        .join("\n")
        .split(/\n\s*\n/)
        .map((p) => p.replace(/\n/g, " ").trim())
        .filter(Boolean);
      if (label) {
        blocks.push({ type: "callout", label: label[1].trim(), paragraphs: body });
      } else {
        blocks.push({ type: "quote", text: body.join(" ") });
      }
      continue;
    }

    if (trimmed.startsWith("|") && /^\|[\s:|-]+\|$/.test((lines[i + 1] ?? "").trim())) {
      flush();
      const head = splitRow(line);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith("|")) {
        const row = splitRow(lines[i]);
        while (row.length < head.length) row.push("");
        rows.push(row.slice(0, head.length));
        i += 1;
      }
      blocks.push({ type: "table", head, rows });
      continue;
    }

    if (/^- \[ \] /.test(line)) {
      flush();
      const items: string[] = [];
      while (i < lines.length && /^- \[ \] /.test(lines[i])) {
        items.push(lines[i].slice(6).trim());
        i += 1;
      }
      blocks.push({ type: "checklist", items });
      continue;
    }

    if (/^- /.test(line)) {
      flush();
      const items: string[] = [];
      while (i < lines.length && /^- /.test(lines[i]) && !/^- \[ \] /.test(lines[i])) {
        items.push(lines[i].slice(2).trim());
        i += 1;
      }
      blocks.push({ type: "ul", items });
      continue;
    }

    if (/^\d+\. /.test(line)) {
      flush();
      const items: string[] = [];
      while (i < lines.length && /^\d+\. /.test(lines[i])) {
        items.push(lines[i].replace(/^\d+\.\s+/, "").trim());
        i += 1;
      }
      blocks.push({ type: "ol", items });
      continue;
    }

    paragraph.push(trimmed);
    i += 1;
  }

  flush();
  return blocks;
}

export type TocEntry = { id: string; num: string | null; text: string };

export function tableOfContents(blocks: PlaybookBlock[]): TocEntry[] {
  return blocks.flatMap((block) =>
    block.type === "h2" ? [{ id: block.id, num: block.num, text: block.text }] : []
  );
}

// Divide o playbook nas suas seções numeradas, para a leitura uma seção por
// vez. `intro` é o que vem antes da primeira seção (identificação e o resumo
// de uma página) e acompanha a primeira.
export function splitSections(blocks: PlaybookBlock[]): {
  intro: PlaybookBlock[];
  sections: PlaybookBlock[][];
} {
  const intro: PlaybookBlock[] = [];
  const sections: PlaybookBlock[][] = [];
  for (const block of blocks) {
    if (block.type === "h2") sections.push([block]);
    else if (sections.length === 0) intro.push(block);
    else sections[sections.length - 1].push(block);
  }
  return { intro, sections };
}

export function figureIds(content: string): string[] {
  return parsePlaybook(content).flatMap((block) => (block.type === "figure" ? [block.id] : []));
}

export function readingMinutes(content: string): number {
  const words = content.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

// O texto que vira embedding e chega ao copiloto como material de apoio. A
// marcação de figura não diz nada a um modelo e o rótulo de destaque fica
// mais legível como texto simples; tabela, lista e título ficam como estão —
// modelo lê Markdown sem dificuldade.
export function stripForCorpus(content: string): string {
  return content
    .replace(/\r\n/g, "\n")
    .split("\n")
    .filter((line) => !FIGURE.test(line.trim()))
    .map((line) => line.replace(/^>\s*\[!([^\]]+)\]\s*$/, "> $1:").replace(/^:: /, ""))
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
