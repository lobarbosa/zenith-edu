import Link from "next/link";
import { IconArrowRight } from "@/components/icons";

type Props = {
  rotulo: string;
  valor: React.ReactNode;
  nota?: React.ReactNode;
  href?: string;
  acao?: string;
  // Sem nada a tratar: o cartão continua no lugar, mas não chama o olho nem
  // oferece ação.
  apagado?: boolean;
};

const BASE = "flex min-w-0 flex-col gap-2 rounded-lg border border-border bg-card p-5";

// Um número com o seu rótulo. Com `href`, o cartão inteiro leva à tela onde
// aquele número é tratado.
export function PainelTile({ rotulo, valor, nota, href, acao, apagado = false }: Props) {
  const conteudo = (
    <>
      <span className="font-sans text-xs font-semibold uppercase tracking-widest text-muted-foreground">
        {rotulo}
      </span>
      <span
        className={`font-sans text-3xl font-normal tabular-nums ${
          apagado ? "text-muted-foreground/60" : "text-foreground"
        }`}
      >
        {valor}
      </span>
      {nota && <span className="font-sans text-xs text-muted-foreground">{nota}</span>}
      {href && acao && !apagado && (
        <span className="mt-auto inline-flex items-center gap-1 pt-1 font-sans text-xs font-medium text-primary">
          {acao}
          <IconArrowRight className="size-3.5" />
        </span>
      )}
    </>
  );

  if (!href || apagado) return <div className={BASE}>{conteudo}</div>;

  return (
    <Link
      href={href}
      className={`${BASE} outline-none transition-colors hover:border-primary focus-visible:ring-2 focus-visible:ring-ring/50`}
    >
      {conteudo}
    </Link>
  );
}
