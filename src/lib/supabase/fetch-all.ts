// A API do Supabase devolve no máximo um teto de linhas por consulta (mil,
// no padrão do projeto) e corta o resto sem avisar. Somar em memória o que
// volta de uma tabela que cresce — `agent_runs` ganha três linhas por turno
// do copiloto — passava a dar um número menor que o real, em silêncio
// (ARCHITECTURE §38.3, item 2).
//
// Lê página a página até vir uma página vazia. Avança pelo número de linhas
// recebidas, não pelo tamanho pedido: se o teto do projeto for menor que a
// página, uma página "incompleta" não é o fim. A consulta precisa de ordem
// estável (`.order("id")`), senão as páginas se sobrepõem.
const PAGE_SIZE = 1000;
const MAX_PAGES = 500;

type Page<T> = PromiseLike<{ data: T[] | null; error: unknown }>;

export async function fetchAllRows<T>(page: (from: number, to: number) => Page<T>): Promise<T[]> {
  const rows: T[] = [];

  for (let i = 0; i < MAX_PAGES; i++) {
    const { data, error } = await page(rows.length, rows.length + PAGE_SIZE - 1);
    if (error) {
      console.error("fetchAllRows: leitura interrompida", error);
      break;
    }
    if (!data || data.length === 0) break;
    rows.push(...data);
  }

  return rows;
}
