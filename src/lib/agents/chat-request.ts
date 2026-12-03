import type Anthropic from "@anthropic-ai/sdk";
import type { NativeBlock } from "@/lib/attachments/extract";
import type { AgentKey } from "./router-prompt";
import type { ChatTurn } from "./history";
import {
  CAREER_SYSTEM_PROMPT,
  BUSINESS_SYSTEM_PROMPT,
  VALUE_SYSTEM_PROMPT,
  LEADERSHIP_SYSTEM_PROMPT,
  EXECUTIVE_SYSTEM_PROMPT,
} from "./copilot-prompt";
import { DIAGNOSTIC_SYSTEM_PROMPT } from "./diagnostic-prompt";
import { renderSkills } from "./skills";
import { buildStableContext, buildTurnContext } from "./context";

// Monta o que vai para a Messages API numa conversa — system e messages —
// na ordem que o cache de prompt consegue reaproveitar.
//
// O cache casa por PREFIXO: tudo que vem antes de um marcador precisa ser
// byte a byte igual ao da chamada anterior. A API renderiza system antes de
// messages, então a regra de montagem é uma só: o que muda menos vem
// primeiro, o que muda a cada mensagem vem por último.
//
//   system  1. prompt do agente + skills      nunca muda; igual para todos
//                                             os mentorados do mesmo copiloto
//           2. perfil + artefatos validados   muda quando o mentor valida algo
//           3. nota de ponte (se houver)      muda por mensagem — sem marcador
//   messages   histórico                      só cresce no fim
//              mensagem atual                 trechos recuperados, anexos e o
//                                             texto do mentorado
//
// Antes disto o system era uma string única com os trechos do RAG no meio:
// o prefixo mudava a cada mensagem e nada era reaproveitado.
//
// Nunca importe este módulo de um client component: ele carrega os prompts.

type SystemBlock = Anthropic.Messages.TextBlockParam;
type Message = Anthropic.Messages.MessageParam;

// TTL de 5 minutos (o padrão). Gravar no cache custa 25% a mais que o input
// cheio e ler custa 10%: compensa quando mais de ~22% das chamadas encontram
// o cache quente. O TTL de 1 hora dobra o custo de gravação — só vale com
// dado de intervalo entre mensagens em mãos, que o evento `uso_modelo` passa
// a registrar. Trocar é mudar esta constante.
export const CACHE_BREAKPOINT = { type: "ephemeral" } as const;

const COPILOT_PROMPTS: Record<AgentKey, string> = {
  career: CAREER_SYSTEM_PROMPT,
  business: BUSINESS_SYSTEM_PROMPT,
  value: VALUE_SYSTEM_PROMPT,
  leadership: LEADERSHIP_SYSTEM_PROMPT,
  executive: EXECUTIVE_SYSTEM_PROMPT,
};

// O texto travado do prompt entra inteiro e intacto; as skills vêm depois
// dele. Montado uma vez, na carga do módulo: o primeiro bloco do system
// precisa ser idêntico em toda chamada.
const COPILOT_SYSTEM: Record<AgentKey, string> = {
  career: withSkills("career"),
  business: withSkills("business"),
  value: withSkills("value"),
  leadership: withSkills("leadership"),
  executive: withSkills("executive"),
};

const DIAGNOSTIC_SYSTEM = `${DIAGNOSTIC_SYSTEM_PROMPT}\n\n${renderSkills("diagnostic")}`;

function withSkills(agent: AgentKey): string {
  return `${COPILOT_PROMPTS[agent]}\n\n${renderSkills(agent)}`;
}

export function copilotSystemText(agent: AgentKey): string {
  return COPILOT_SYSTEM[agent];
}

export function diagnosticSystemText(): string {
  return DIAGNOSTIC_SYSTEM;
}

function cachedBlock(text: string): SystemBlock {
  return { type: "text", text, cache_control: CACHE_BREAKPOINT };
}

function withBreakpoint(turn: ChatTurn): Message {
  return {
    role: turn.role,
    content: [{ type: "text", text: turn.content, cache_control: CACHE_BREAKPOINT }],
  };
}

function plain(turn: ChatTurn): Message {
  return { role: turn.role, content: turn.content };
}

export type CopilotRequestInput = {
  agent: AgentKey;
  // Instrução de ponte para etapa ainda não liberada, ou null.
  bridge: string | null;
  perfilResumo: string;
  artefatosResumo: string;
  ragTrechos: string[];
  anexosTexto: string[];
  history: ChatTurn[];
  userText: string;
  nativeBlocks: NativeBlock[];
};

export function buildCopilotRequest(input: CopilotRequestInput): {
  system: SystemBlock[];
  messages: Message[];
} {
  const system: SystemBlock[] = [cachedBlock(COPILOT_SYSTEM[input.agent])];

  const stableContext = buildStableContext(input.perfilResumo, input.artefatosResumo);
  if (stableContext) system.push(cachedBlock(stableContext));

  // A ponte é instrução da plataforma, então fica no system — instrução no
  // turno do usuário ensinaria o modelo a obedecer "nota interna" que o
  // próprio mentorado pode digitar. O preço é que ela muda o prefixo: num
  // turno com ponte o histórico não casa com o cache, e por isso também não
  // é gravado nele (pagaria os 25% de gravação por um prefixo que o turno
  // seguinte, sem ponte, não vai usar).
  if (input.bridge) system.push({ type: "text", text: input.bridge });

  const lastIndex = input.history.length - 1;
  const messages: Message[] = input.history.map((turn, index) =>
    index === lastIndex && !input.bridge ? withBreakpoint(turn) : plain(turn)
  );

  const turnContext = buildTurnContext(input.ragTrechos, input.anexosTexto);

  messages.push({
    role: "user",
    content:
      turnContext || input.nativeBlocks.length > 0
        ? [
            ...(turnContext ? [{ type: "text" as const, text: turnContext }] : []),
            { type: "text" as const, text: input.userText },
            ...input.nativeBlocks,
          ]
        : input.userText,
  });

  return { system, messages };
}

// O diagnóstico manda a conversa inteira a cada turno — sem cache, o custo de
// input cresce com o quadrado do número de turnos. Com o marcador na última
// mensagem, cada turno lê do cache tudo que o anterior já enviou e só paga
// cheio pelo que é novo.
export function buildDiagnosticRequest(turns: ChatTurn[]): {
  system: SystemBlock[];
  messages: Message[];
} {
  const lastIndex = turns.length - 1;

  return {
    system: [cachedBlock(DIAGNOSTIC_SYSTEM)],
    messages: turns.map((turn, index) => (index === lastIndex ? withBreakpoint(turn) : plain(turn))),
  };
}
