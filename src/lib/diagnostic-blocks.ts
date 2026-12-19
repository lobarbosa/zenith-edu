// Os 8 blocos do Executive Diagnostic, com o título e o que cada um quer
// descobrir. Só rótulo, para o mentor ler a transcrição: o texto que vale é o
// do prompt do agente, e tests/mentor-views.test.ts confere que os dois
// continuam batendo. Seguro para client component (não importa o prompt).
export const DIAGNOSTIC_BLOCKS: Record<number, { titulo: string; foco: string }> = {
  1: { titulo: "Contexto e trajetória", foco: "onde chegou e como chegou" },
  2: { titulo: "Ambição", foco: "qual é a próxima cadeira que ele quer ocupar" },
  3: { titulo: "Gap", foco: "o que ele acredita que falta" },
  4: { titulo: "Evidências de preparo", foco: "o que já demonstra que ele está pronto" },
  5: { titulo: "Competências a evoluir", foco: "o que precisa desenvolver" },
  6: { titulo: "Percepção atual", foco: "como ele acredita que é visto hoje" },
  7: { titulo: "Stakeholders", foco: "quem precisa enxergá-lo diferente" },
  8: { titulo: "Custo da inércia", foco: "o que acontece se nada mudar em 12 meses" },
};

export function diagnosticBlockLabel(block: number): { titulo: string; foco: string | null } {
  return DIAGNOSTIC_BLOCKS[block] ?? { titulo: `Bloco ${block}`, foco: null };
}
