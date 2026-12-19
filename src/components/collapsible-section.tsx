// Seção que abre e fecha, com <details> nativo: funciona sem JavaScript,
// responde a teclado e leitor de tela sozinha, e o "localizar na página" do
// navegador abre a seção quando o texto procurado está dentro dela.
//
// Serve para o que o mentor consulta de vez em quando (versões anteriores,
// blocos da transcrição): o resumo diz o que há ali, e a pessoa abre o que
// precisa em vez de rolar por tudo.
export function CollapsibleSection({
  title,
  meta,
  defaultOpen = false,
  children,
}: {
  title: React.ReactNode;
  meta?: React.ReactNode;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  return (
    <details open={defaultOpen} className="border-b border-border last:border-b-0">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-sm py-3 outline-none focus-visible:ring-2 focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
        <span className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
          <span className="font-sans text-sm font-semibold text-foreground">{title}</span>
          {meta && <span className="flex flex-wrap items-center gap-2 font-sans text-xs text-muted-foreground">{meta}</span>}
        </span>
        {/* O estado vem do <details> que é pai direto do resumo. Com o
            `group-open` do Tailwind, uma seção fechada dentro de outra aberta
            herdava o "Fechar" da de fora. */}
        <span
          aria-hidden="true"
          className="flex-none font-sans text-xs text-muted-foreground [[open]>summary>&]:hidden"
        >
          Abrir
        </span>
        <span
          aria-hidden="true"
          className="hidden flex-none font-sans text-xs text-muted-foreground [[open]>summary>&]:inline"
        >
          Fechar
        </span>
      </summary>
      <div className="pb-6 pt-2">{children}</div>
    </details>
  );
}
