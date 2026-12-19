import Link from "next/link";
import { pageHref, type Page } from "@/lib/pagination";

type Params = Record<string, string | string[] | undefined>;

const LINK =
  "inline-flex min-h-11 items-center rounded-sm px-3 font-sans text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring/50";

// Navegação entre páginas de uma lista. Não aparece quando tudo cabe numa
// página só. `anchor` é o id da seção: ao trocar de página a tela volta para
// o começo daquela lista, não para o topo.
export function Pagination({
  page,
  pathname,
  searchParams,
  param,
  anchor,
  label,
}: {
  page: Page<unknown>;
  pathname: string;
  searchParams: Params;
  param: string;
  anchor?: string;
  label: string;
}) {
  if (page.pages <= 1) return null;

  const previous = page.page > 1 ? pageHref(pathname, searchParams, param, page.page - 1, anchor) : null;
  const next = page.page < page.pages ? pageHref(pathname, searchParams, param, page.page + 1, anchor) : null;

  return (
    <nav
      aria-label={`Páginas de ${label}`}
      className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3"
    >
      <p className="font-sans text-xs text-muted-foreground">
        {page.from}–{page.to} de {page.total}
      </p>
      <div className="flex items-center gap-1">
        {previous ? (
          <Link href={previous} className={`${LINK} text-primary hover:underline`}>
            Anterior
          </Link>
        ) : (
          <span aria-disabled="true" className={`${LINK} text-muted-foreground/60`}>
            Anterior
          </span>
        )}
        <span className="font-sans text-xs text-muted-foreground" aria-current="page">
          {page.page} de {page.pages}
        </span>
        {next ? (
          <Link href={next} className={`${LINK} text-primary hover:underline`}>
            Próxima
          </Link>
        ) : (
          <span aria-disabled="true" className={`${LINK} text-muted-foreground/60`}>
            Próxima
          </span>
        )}
      </div>
    </nav>
  );
}
