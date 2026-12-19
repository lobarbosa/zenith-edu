import { Fragment, type ReactNode } from "react";
import { parsePlaybook, type PlaybookBlock } from "@/lib/playbook/parse";
import { PlaybookFigureBlock } from "./figure";

// O playbook na tela, no visual da marca: número de seção em lima, título em
// serifa, tabela com cabeçalho em caixa alta, destaque em painel com a barra
// lima da apresentação. Componente de servidor — não há interação.

// **negrito** e *itálico*. O texto vai para o React como string: nada aqui
// interpreta HTML.
function inline(text: string): ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g).filter(Boolean);
  return parts.map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={index} className="font-bold text-foreground">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("*") && part.endsWith("*")) {
      return <em key={index}>{part.slice(1, -1)}</em>;
    }
    return <Fragment key={index}>{part}</Fragment>;
  });
}

const PROSE = "max-w-[68ch] font-serif text-base leading-relaxed text-muted-foreground";

function Table({ block }: { block: Extract<PlaybookBlock, { type: "table" }> }) {
  // Tabela de exercício: tem célula vazia, que é espaço para a resposta.
  const worksheet = block.rows.some((row) => row.some((cell) => cell === ""));

  return (
    <div className="my-6 overflow-x-auto border-y border-border">
      <table className="w-full min-w-[32rem] border-collapse text-left">
        <thead>
          <tr>
            {block.head.map((cell, index) => (
              <th
                key={index}
                scope="col"
                className="border-b border-border py-3 pr-5 align-bottom font-sans text-[11px] font-bold uppercase tracking-wider text-primary last:pr-0"
              >
                {cell}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {block.rows.map((row, rowIndex) => (
            <tr key={rowIndex} className="border-b border-border last:border-b-0">
              {row.map((cell, cellIndex) => (
                <td
                  key={cellIndex}
                  className={`py-3 pr-5 align-top font-serif text-[15px] leading-snug last:pr-0 ${
                    cellIndex === 0 ? "text-foreground" : "text-muted-foreground"
                  } ${worksheet && cell === "" ? "h-14 min-w-[10rem]" : ""}`}
                >
                  {cell === "" && worksheet ? (
                    <span className="mt-8 block border-b border-dashed border-input" />
                  ) : (
                    inline(cell)
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Callout({ block }: { block: Extract<PlaybookBlock, { type: "callout" }> }) {
  // A provocação é a voz do programa interrompendo o leitor: leva a barra
  // lima. Caso e prática são apoio, e ficam mais quietos.
  const provocation = /^provoca/i.test(block.label);

  return (
    <aside
      className={`relative my-6 max-w-[72ch] rounded-lg border border-border bg-card py-4 pr-5 ${
        provocation ? "pl-9" : "pl-5"
      }`}
    >
      {provocation && (
        <span aria-hidden="true" className="absolute bottom-4 left-4 top-4 w-1 rounded-full bg-primary" />
      )}
      <p
        className={`font-sans text-xs font-bold uppercase tracking-widest ${
          provocation ? "text-primary" : "text-muted-foreground"
        }`}
      >
        {block.label}
      </p>
      {block.paragraphs.map((paragraph, index) => (
        <p
          key={index}
          className={`mt-2 font-serif leading-relaxed ${
            provocation ? "text-[17px] text-foreground" : "text-[15px] text-muted-foreground"
          }`}
        >
          {inline(paragraph)}
        </p>
      ))}
    </aside>
  );
}

function Block({ block }: { block: PlaybookBlock }) {
  switch (block.type) {
    case "meta":
      return (
        <div className="mb-10 space-y-1 border-b border-border pb-6">
          {block.lines.map((line) => (
            <p key={line} className="font-sans text-xs uppercase tracking-widest text-muted-foreground">
              {line}
            </p>
          ))}
        </div>
      );
    case "h2":
      return (
        <h2
          id={block.id}
          className="mt-16 scroll-mt-6 border-t border-border pt-7 font-serif text-2xl font-normal leading-tight text-foreground first:mt-0 sm:text-[28px]"
        >
          {block.num && (
            <span className="mb-3 block font-sans text-xl font-bold leading-none text-primary">
              {block.num.padStart(2, "0")}
            </span>
          )}
          {block.text}
        </h2>
      );
    case "h3":
      return (
        <h3 id={block.id} className="mt-10 scroll-mt-6 font-serif text-xl font-normal leading-snug text-foreground">
          {block.num && (
            <span className="mr-2.5 font-sans text-xs font-bold tracking-wide text-primary">{block.num}</span>
          )}
          {block.text}
        </h3>
      );
    case "p":
      return <p className={`mt-4 ${PROSE}`}>{inline(block.text)}</p>;
    case "quote":
      return (
        <p className="my-8 max-w-[30ch] font-serif text-2xl leading-snug text-primary sm:max-w-[36ch]">
          {inline(block.text)}
        </p>
      );
    case "callout":
      return <Callout block={block} />;
    case "ul":
      return (
        <ul className={`mt-4 list-disc space-y-2 pl-5 marker:text-primary ${PROSE}`}>
          {block.items.map((item, index) => (
            <li key={index}>{inline(item)}</li>
          ))}
        </ul>
      );
    case "ol":
      return (
        <ol className={`mt-4 list-decimal space-y-2 pl-5 marker:font-sans marker:text-sm marker:font-bold marker:text-primary ${PROSE}`}>
          {block.items.map((item, index) => (
            <li key={index}>{inline(item)}</li>
          ))}
        </ol>
      );
    case "checklist":
      return (
        <ul className="mt-5 max-w-[68ch] space-y-3">
          {block.items.map((item, index) => (
            <li key={index} className="flex gap-3 font-serif text-base leading-snug text-foreground">
              <span aria-hidden="true" className="mt-1 size-4 flex-none rounded-sm border border-primary" />
              <span>{inline(item)}</span>
            </li>
          ))}
        </ul>
      );
    case "table":
      return <Table block={block} />;
    case "figure":
      return <PlaybookFigureBlock id={block.id} />;
  }
}

// `blocks` deixa a página escolher o que exibir (uma seção por vez); sem ele,
// o conteúdo inteiro é lido e exibido.
export function PlaybookContent({ content, blocks: given }: { content?: string; blocks?: PlaybookBlock[] }) {
  const blocks = given ?? parsePlaybook(content ?? "");
  return (
    <article>
      {blocks.map((block, index) => (
        <Block key={index} block={block} />
      ))}
    </article>
  );
}
