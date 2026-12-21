// O selo da marca: o mesmo desenho do favicon (src/app/icon.svg), com as cores
// vindas dos tokens. Ao lado do nome ele é decorativo; sozinho, precisa de
// `title` para quem usa leitor de tela.
export function BrandSeal({ className = "size-7", title }: { className?: string; title?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      className={`flex-none ${className}`}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <circle cx="32" cy="32" r="32" className="fill-background" />
      <circle cx="32" cy="32" r="28.5" fill="none" strokeWidth="2.5" className="stroke-primary" />
      <path
        className="fill-foreground"
        d="M17 18h30v7h-2.2l-1.3-3.6H34.6v21.2l3.4 1v2.4H26v-2.4l3.4-1V21.4h-8.9L19.2 25H17z"
      />
    </svg>
  );
}

// Selo + nome, na mesma linha. `tone` troca só a cor do nome: a barra lateral
// tem o seu próprio token de destaque.
export function Brand({
  sealClassName,
  tone = "primary",
}: {
  sealClassName?: string;
  tone?: "primary" | "sidebar";
}) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <BrandSeal className={sealClassName} />
      <span
        className={`text-xs font-bold uppercase tracking-widest ${
          tone === "sidebar" ? "text-sidebar-primary" : "text-primary"
        }`}
      >
        T-Shaped Executive
      </span>
    </span>
  );
}
