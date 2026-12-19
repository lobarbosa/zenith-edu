// Leitura do custo por pessoa para o Console. Pura, sem acesso a banco: o
// teto vem de quem chama (CUSTO_TETO_USD em mentor-console.ts, o mesmo que
// dispara o alerta no topo da página).
export type CustoTone = "good" | "warning" | "bad" | "neutral";

// Sem custo é neutro; até 80% do teto, saudável; de 80% a 100%, atenção;
// acima do teto, alerta.
export function custoStatus(custoUsd: number, tetoUsd: number): { tone: CustoTone; label: string } {
  if (custoUsd <= 0) return { tone: "neutral", label: "Sem uso" };
  if (custoUsd > tetoUsd) return { tone: "bad", label: "Acima do teto" };
  if (custoUsd >= tetoUsd * 0.8) return { tone: "warning", label: "Perto do teto" };
  return { tone: "good", label: "Dentro do teto" };
}

// Largura da barra, de 0 a 100: a escala é o teto, não o maior gasto da turma,
// para uma barra cheia querer dizer "chegou no teto".
export function custoBarra(custoUsd: number, tetoUsd: number): number {
  if (custoUsd <= 0 || tetoUsd <= 0) return 0;
  return Math.min(100, Math.round((custoUsd / tetoUsd) * 100));
}

export function custoResumo(itens: { menteeNome: string; custoUsd: number }[], tetoUsd: number) {
  const total = itens.reduce((acc, c) => acc + c.custoUsd, 0);
  const comUso = itens.filter((c) => c.custoUsd > 0);
  const maior = comUso.reduce<{ menteeNome: string; custoUsd: number } | null>(
    (m, c) => (m === null || c.custoUsd > m.custoUsd ? c : m),
    null
  );
  return {
    total,
    comUso: comUso.length,
    media: comUso.length ? total / comUso.length : 0,
    maior,
    acimaDoTeto: itens.filter((c) => c.custoUsd > tetoUsd).length,
  };
}

// Abaixo de US$ 1 os centavos escondem o gasto de uma pessoa: mostra quatro casas.
export function formatUsd(valor: number): string {
  return `US$ ${valor.toFixed(valor < 1 ? 4 : 2)}`;
}
