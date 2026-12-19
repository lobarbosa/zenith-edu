import Link from "next/link";
import type { TocEntry } from "@/lib/playbook/parse";

const ITEM =
  "flex gap-2.5 border-b border-border py-2.5 font-sans text-[13px] leading-snug outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-ring/50";

// Sumário do playbook: um link por seção, com a que está aberta marcada, e a
// opção de ler tudo numa página só.
export function SectionLinks({
  toc,
  atual,
  tudo,
  documentId,
}: {
  toc: TocEntry[];
  atual: number | null;
  tudo: boolean;
  documentId: string;
}) {
  return (
    <>
      {toc.map((entry, index) => {
        const ativa = atual === index + 1;
        return (
          <Link
            key={entry.id}
            href={`/biblioteca/${documentId}?secao=${index + 1}#leitura`}
            aria-current={ativa ? "page" : undefined}
            className={`${ITEM} ${ativa ? "text-foreground" : "text-muted-foreground"}`}
          >
            {entry.num && (
              <span className="flex-none font-bold text-primary">{entry.num.padStart(2, "0")}</span>
            )}
            <span>{entry.text}</span>
          </Link>
        );
      })}
      <Link
        href={tudo ? `/biblioteca/${documentId}#leitura` : `/biblioteca/${documentId}?secao=todas#leitura`}
        className={`${ITEM} border-b-0 text-muted-foreground`}
      >
        {tudo ? "Ler uma seção por vez" : "Ler tudo numa página"}
      </Link>
    </>
  );
}
