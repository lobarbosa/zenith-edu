// Fatia uma lista já carregada em páginas. As listas do mentor são curtas o
// bastante para vir inteiras do banco; o que pesava era a tela — o Console
// chegava a catorze telas de rolagem com uma turma e seus prospects.
//
// A página vem da URL (`?leads=2`), então o endereço guarda onde a pessoa
// está e o componente segue de servidor, sem estado no navegador.

export const PAGE_SIZE = 10;

export type Page<T> = {
  items: T[];
  page: number;
  pages: number;
  total: number;
  // Posição do primeiro e do último item exibidos, a partir de 1.
  from: number;
  to: number;
};

export function paginate<T>(
  all: T[],
  pageParam: string | string[] | undefined,
  size: number = PAGE_SIZE
): Page<T> {
  const total = all.length;
  const pages = Math.max(1, Math.ceil(total / size));
  const asked = Number(Array.isArray(pageParam) ? pageParam[0] : pageParam);
  // Página fora da faixa (link antigo, lista que encolheu) cai na mais
  // próxima válida em vez de mostrar uma lista vazia.
  const page = Number.isInteger(asked) ? Math.min(Math.max(asked, 1), pages) : 1;
  const start = (page - 1) * size;
  const items = all.slice(start, start + size);

  return {
    items,
    page,
    pages,
    total,
    from: total === 0 ? 0 : start + 1,
    to: start + items.length,
  };
}

type Params = Record<string, string | string[] | undefined>;

// Monta o endereço de outra página preservando os demais parâmetros: o
// Console tem quatro listas paginadas na mesma tela, e avançar uma não pode
// devolver as outras ao começo.
export function pageHref(
  pathname: string,
  current: Params,
  param: string,
  page: number,
  anchor?: string
): string {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(current)) {
    if (key === param || value === undefined) continue;
    query.set(key, Array.isArray(value) ? value[0] : value);
  }
  if (page > 1) query.set(param, String(page));
  const search = query.toString();
  return `${pathname}${search ? `?${search}` : ""}${anchor ? `#${anchor}` : ""}`;
}
