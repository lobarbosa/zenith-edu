import { PLAYBOOK_FIGURES, type PlaybookFigure } from "@/lib/playbook/figures";

// As figuras dos playbooks, no visual da apresentação comercial: cartão lima
// para o que é o framework, painel escuro para o que o cerca, seta lima
// entre etapas. Quase tudo é HTML e CSS — texto em HTML quebra linha e
// acompanha o tamanho da tela; em SVG, cada rótulo seria posição fixa.

const LABEL = "font-sans text-xs font-bold uppercase tracking-wide";

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

function LimeCard({ index, label, text }: { index: number; label: string; text: string }) {
  return (
    <div className="flex flex-col rounded-lg bg-primary p-4 text-primary-foreground">
      <div className="flex items-start justify-between gap-3">
        <p className={LABEL}>{label}</p>
        <span className="font-sans text-xs font-bold opacity-50">{pad(index + 1)}</span>
      </div>
      <div className="my-3 h-px bg-primary-foreground/25" />
      <p className="text-sm leading-snug">{text}</p>
    </div>
  );
}

function Arrow() {
  return (
    <span aria-hidden="true" className="flex-none self-center font-sans text-lg text-primary max-sm:rotate-90">
      →
    </span>
  );
}

function Cards({ figure }: { figure: Extract<PlaybookFigure, { kind: "cards" }> }) {
  const columns =
    figure.cards.length === 3
      ? "sm:grid-cols-3"
      : figure.cards.length === 5
        ? "sm:grid-cols-2 lg:grid-cols-5"
        : "sm:grid-cols-2 lg:grid-cols-4";
  return (
    <div className={`grid grid-cols-1 gap-3 ${columns}`}>
      {figure.cards.map((card, index) => (
        <LimeCard key={card.label} index={index} label={card.label} text={card.text} />
      ))}
    </div>
  );
}

function Steps({ figure }: { figure: Extract<PlaybookFigure, { kind: "steps" }> }) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-stretch">
      {figure.steps.map((step, index) => (
        <div key={step.label} className="flex flex-col gap-2 sm:min-w-[9rem] sm:flex-1 sm:flex-row">
          {index > 0 && <Arrow />}
          <div className="flex-1 rounded-lg border border-border bg-background p-4">
            <p className={`${LABEL} text-primary`}>{step.label}</p>
            <p className="mt-2 text-sm leading-snug text-muted-foreground">{step.text}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

// Degraus que sobem da esquerda para a direita. O último degrau é o lima: é
// para onde a escada leva.
function Ladder({ figure }: { figure: Extract<PlaybookFigure, { kind: "ladder" }> }) {
  const total = figure.levels.length;
  return (
    <div>
      <div className="grid grid-cols-1 gap-2 sm:auto-cols-fr sm:grid-flow-col sm:items-end">
        {figure.levels.map((level, index) => {
          const top = index === total - 1;
          return (
            <div
              key={level.label}
              className={`rounded-lg p-4 sm:pb-[var(--rise)] ${
                top ? "bg-primary text-primary-foreground" : "border border-border bg-background"
              }`}
              style={{ ["--rise" as string]: `${1 + index * 1.4}rem` }}
            >
              <p className={`font-sans text-xl font-bold ${top ? "" : "text-primary"}`}>{index + 1}</p>
              <p className={`${LABEL} mt-1 ${top ? "" : "text-foreground"}`}>{level.label}</p>
              <p className={`mt-2 text-sm leading-snug ${top ? "" : "text-muted-foreground"}`}>
                {level.text}
              </p>
            </div>
          );
        })}
      </div>
      <p className="mt-3 flex items-center gap-2 font-sans text-xs uppercase tracking-widest text-muted-foreground">
        <span className="h-px flex-1 bg-border" />
        {figure.axis}
        <span aria-hidden="true" className="text-primary">
          →
        </span>
      </p>
    </div>
  );
}

function Matrix({ figure }: { figure: Extract<PlaybookFigure, { kind: "matrix" }> }) {
  return (
    <div className="flex gap-3">
      <p className="flex-none rotate-180 text-center font-sans text-xs uppercase tracking-widest text-muted-foreground [writing-mode:vertical-rl]">
        <span aria-hidden="true" className="text-primary">
          →{" "}
        </span>
        {figure.yAxis}
      </p>
      <div className="min-w-0 flex-1">
        <div className="grid grid-cols-2 gap-2">
          {figure.cells.map((cell) => (
            <div
              key={cell.label}
              className={`rounded-lg p-4 ${
                cell.accent ? "bg-primary text-primary-foreground" : "border border-border bg-background"
              }`}
            >
              <p className={`${LABEL} ${cell.accent ? "" : "text-primary"}`}>{cell.label}</p>
              <p className={`mt-2 text-sm leading-snug ${cell.accent ? "" : "text-muted-foreground"}`}>
                {cell.text}
              </p>
            </div>
          ))}
        </div>
        <p className="mt-3 text-center font-sans text-xs uppercase tracking-widest text-muted-foreground">
          {figure.xAxis}{" "}
          <span aria-hidden="true" className="text-primary">
            →
          </span>
        </p>
      </div>
    </div>
  );
}

function Rings({ figure }: { figure: Extract<PlaybookFigure, { kind: "rings" }> }) {
  const radii = [34, 62, 90, 118];
  return (
    <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-center">
      <svg viewBox="0 0 250 250" className="w-56 flex-none" aria-hidden="true">
        {radii
          .slice(0, figure.rings.length)
          .reverse()
          .map((r) => (
            <circle
              key={r}
              cx="125"
              cy="125"
              r={r}
              fill={r === radii[0] ? "var(--primary)" : "none"}
              stroke={r === radii[0] ? "none" : "var(--foreground)"}
              strokeOpacity="0.28"
              strokeWidth="1.2"
            />
          ))}
        {figure.rings.map((_, index) => (
          <text
            key={index}
            x="125"
            y={index === 0 ? 130 : 125 - radii[index] + 17}
            textAnchor="middle"
            fontSize="12"
            fontWeight="700"
            fontFamily="var(--font-sans)"
            fill={index === 0 ? "var(--primary-foreground)" : "var(--primary)"}
          >
            {index + 1}
          </text>
        ))}
      </svg>
      <ol className="min-w-0 flex-1 space-y-3">
        {figure.rings.map((ring, index) => (
          <li key={ring.label} className="flex gap-3">
            <span className="flex-none font-sans text-sm font-bold text-primary">{index + 1}</span>
            <span>
              <span className={`${LABEL} block text-foreground`}>{ring.label}</span>
              <span className="mt-1 block font-serif text-sm leading-snug text-muted-foreground">
                {ring.text}
              </span>
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function Curves({ figure }: { figure: Extract<PlaybookFigure, { kind: "curves" }> }) {
  return (
    <div>
      <svg viewBox="0 0 600 240" className="w-full" aria-hidden="true">
        <line x1="20" y1="218" x2="590" y2="218" stroke="var(--foreground)" strokeOpacity="0.2" />
        <line x1="20" y1="218" x2="20" y2="14" stroke="var(--foreground)" strokeOpacity="0.2" />
        <path
          d="M20 214 C 90 120, 170 84, 290 74 S 500 66, 588 64"
          fill="none"
          stroke="var(--foreground)"
          strokeOpacity="0.5"
          strokeWidth="2"
        />
        <path
          d="M20 216 C 170 212, 260 190, 330 140 S 480 40, 588 16"
          fill="none"
          stroke="var(--primary)"
          strokeWidth="2.5"
        />
        <line x1="323" y1="146" x2="323" y2="218" stroke="var(--primary)" strokeOpacity="0.5" strokeDasharray="3 4" />
        <circle cx="323" cy="146" r="4.5" fill="var(--primary)" />
        <text x="331" y="210" fontSize="11" fontFamily="var(--font-sans)" fill="var(--muted-foreground)" letterSpacing="1.2">
          {figure.turn.toUpperCase()}
        </text>
        <text x="586" y="234" textAnchor="end" fontSize="10" fontFamily="var(--font-sans)" fill="var(--muted-foreground)" letterSpacing="1.2">
          TEMPO DE CARREIRA →
        </text>
      </svg>
      <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="flex gap-3">
          <span className="mt-2 h-0.5 w-6 flex-none bg-foreground/50" />
          <p className="font-serif text-sm leading-snug text-muted-foreground">
            <span className={`${LABEL} block text-foreground`}>{figure.flat.label}</span>
            {figure.flat.text}
          </p>
        </div>
        <div className="flex gap-3">
          <span className="mt-2 h-0.5 w-6 flex-none bg-primary" />
          <p className="font-serif text-sm leading-snug text-muted-foreground">
            <span className={`${LABEL} block text-primary`}>{figure.rising.label}</span>
            {figure.rising.text}
          </p>
        </div>
      </div>
    </div>
  );
}

function Split({ figure }: { figure: Extract<PlaybookFigure, { kind: "split" }> }) {
  return (
    <div>
      <p className={`${LABEL} text-muted-foreground`}>{figure.whole}</p>
      <div className="mt-2 flex flex-col gap-2 sm:flex-row">
        {figure.parts.map((part) => (
          <div
            key={part.label}
            className={`rounded-lg p-4 ${
              part.accent ? "bg-primary text-primary-foreground" : "border border-border bg-background"
            }`}
            style={{ flexGrow: part.share, flexBasis: 0 }}
          >
            <p className={`${LABEL} ${part.accent ? "" : "text-foreground"}`}>{part.label}</p>
            <p className={`mt-2 text-sm leading-snug ${part.accent ? "" : "text-muted-foreground"}`}>
              {part.text}
            </p>
          </div>
        ))}
      </div>
      <p className="mt-3 text-sm text-muted-foreground">{figure.note}</p>
    </div>
  );
}

function Pyramid({ figure }: { figure: Extract<PlaybookFigure, { kind: "pyramid" }> }) {
  const widths = ["sm:w-[46%]", "sm:w-[73%]", "sm:w-full"];
  return (
    <div className="flex flex-col items-center gap-2">
      {figure.levels.map((level, index) => (
        <div
          key={level.label}
          className={`w-full rounded-lg p-4 text-center ${widths[index] ?? "sm:w-full"} ${
            index === 0 ? "bg-primary text-primary-foreground" : "border border-border bg-background"
          }`}
        >
          <p className={`${LABEL} ${index === 0 ? "" : "text-primary"}`}>{level.label}</p>
          <p className={`mt-1.5 text-sm leading-snug ${index === 0 ? "" : "text-muted-foreground"}`}>
            {level.text}
          </p>
        </div>
      ))}
    </div>
  );
}

function Phases({ figure }: { figure: Extract<PlaybookFigure, { kind: "phases" }> }) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      {figure.phases.map((phase, index) => (
        <div key={phase.label} className="rounded-lg border border-border bg-background p-4">
          <p className="flex items-baseline justify-between">
            <span className={`${LABEL} text-primary`}>{phase.label}</span>
            <span className="font-sans text-xs font-bold text-muted-foreground">{pad(index + 1)}</span>
          </p>
          <ul className="mt-3 space-y-2">
            {phase.items.map((item) => (
              <li key={item} className="border-t border-border pt-2 text-sm leading-snug text-muted-foreground">
                {item}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

function body(figure: PlaybookFigure) {
  switch (figure.kind) {
    case "cards":
      return <Cards figure={figure} />;
    case "steps":
      return <Steps figure={figure} />;
    case "ladder":
      return <Ladder figure={figure} />;
    case "matrix":
      return <Matrix figure={figure} />;
    case "rings":
      return <Rings figure={figure} />;
    case "curves":
      return <Curves figure={figure} />;
    case "split":
      return <Split figure={figure} />;
    case "pyramid":
      return <Pyramid figure={figure} />;
    case "phases":
      return <Phases figure={figure} />;
  }
}

export function PlaybookFigureBlock({ id }: { id: string }) {
  const figure = PLAYBOOK_FIGURES[id];
  // Figura desconhecida some em vez de quebrar a página: o texto e a tabela
  // ao redor já dizem tudo que ela diria.
  if (!figure) return null;

  return (
    <figure className="my-8 rounded-lg border border-border bg-card p-4 sm:p-6">
      {body(figure)}
      <figcaption className="mt-5 border-t border-border pt-4 font-serif text-sm leading-relaxed text-muted-foreground">
        {figure.caption}
      </figcaption>
    </figure>
  );
}
