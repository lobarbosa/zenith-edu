import { z } from "zod";

// Bloco <<QUAL>>...<</QUAL>> que o modelo devolve no fim do turno quando há
// desfecho. O servidor lê, valida e remove o bloco antes de a resposta chegar
// ao visitante.

const DESFECHOS = ["qualificado", "nao_momento", "fora_icp", "limitrofe"] as const;
export const TOTAL_ETAPAS = 6;

// Campo vazio vira undefined. Os enums são nullable porque a saída do modelo
// pode trazer null; o desfecho é obrigatório e é conferido logo abaixo.
const vazioComoAusente = (schema: z.ZodType) =>
  z.preprocess((v) => (v === "" || v === null ? undefined : v), schema.optional());

const texto = (max: number) => vazioComoAusente(z.string().trim().max(max));

export const qualificacaoSchema = z.object({
  // "" e null viram ausentes também nos enums: o modelo devolve o campo vazio
  // quando a pergunta não chegou a ser feita (encerramento no primeiro turno).
  desfecho: z.preprocess((v) => (v === "" || v === undefined ? null : v), z.enum(DESFECHOS).nullable()),
  cargo: texto(200),
  anos_especialidade: texto(20),
  proxima_cadeira: texto(300),
  lidera_pessoas: vazioComoAusente(z.enum(["sim", "nao", "nao_informado"]).nullable()),
  numero_pessoas: texto(40),
  trava: texto(500),
  nome: texto(120),
  email: vazioComoAusente(z.string().trim().max(254).email()),
  motivo_resumo: texto(500),
  // true quando a conversa encerrou por tema fora do escopo (saúde, sofrimento
  // psíquico, assédio, conflito de trabalho, questão jurídica). O servidor
  // não guarda a transcrição nesses casos.
  tema_sensivel: z.preprocess((v) => v === true || v === "true", z.boolean()),
});

type QualificacaoSaida = z.infer<typeof qualificacaoSchema>;
export type Qualificacao = Omit<QualificacaoSaida, "desfecho"> & {
  desfecho: (typeof DESFECHOS)[number];
};

const BLOCO = /<<QUAL>>([\s\S]*?)<<\/QUAL>>/;

export type ResultadoTurno = {
  // Pergunta do roteiro (1 a 6) que o agente acabou de fazer; null se o modelo
  // não informou. Só alimenta a barra de progresso.
  etapa: number | null;
  // true quando o bloco veio num turno que termina em pergunta: o agente ainda
  // está conduzindo e o desfecho é ignorado.
  prematuro?: boolean;
  // Nomes dos campos que falharam na validação (nunca os valores). Só para log.
  camposInvalidos?: string[];
  // Por que o bloco não foi lido como veio (nunca o conteúdo). Só para log.
  motivoBloco?: "sem_fechamento" | "json_invalido" | "campos_invalidos";
  // true quando o desfecho foi montado a partir de um bloco ilegível, para a
  // conversa não ficar presa depois de a mensagem de encerramento já ter saído.
  recuperada?: boolean;
  // Texto que vai ao visitante, sem o bloco.
  texto: string;
  // Presente só quando o bloco existe e passa na validação.
  qualificacao: Qualificacao | null;
  // true quando o bloco existia mas não passou na validação.
  blocoInvalido: boolean;
};

const ETAPA = /<<ETAPA>>\s*(\d)\s*<<\/ETAPA>>/g;

// Tira o marcador de etapa (inteiro ou cortado) antes de qualquer outra
// leitura: ele nunca pode aparecer na tela nem atrapalhar o bloco de desfecho.
function separarEtapa(saida: string): { resto: string; etapa: number | null } {
  let etapa: number | null = null;
  for (const m of saida.matchAll(ETAPA)) {
    const n = Number(m[1]);
    if (n >= 1 && n <= TOTAL_ETAPAS) etapa = n;
  }
  let resto = saida.replace(ETAPA, "");
  const cortado = resto.indexOf("<<ETAPA");
  if (cortado >= 0) resto = resto.slice(0, cortado);
  return { resto: resto.trim(), etapa };
}

// `estruturada` é o campo "qualificacao" da ferramenta: o mesmo conteúdo do
// bloco, mas validado pela API antes de chegar aqui. Quando existe e é válido,
// vale mais que o bloco do texto, que continua sendo removido da tela.
export function lerTurnoDoModelo(saidaComEtapa: string, estruturada?: unknown): ResultadoTurno {
  const { resto: saidaBruta, etapa } = separarEtapa(saidaComEtapa);
  const turno = lerDesfecho(saidaBruta);
  const daFerramenta = lerEstruturada(estruturada);
  if (!daFerramenta) return { ...turno, etapa };
  if (terminaEmPergunta(turno.texto)) {
    return { texto: turno.texto, qualificacao: null, blocoInvalido: false, prematuro: true, etapa };
  }
  return { texto: turno.texto, qualificacao: daFerramenta, blocoInvalido: false, etapa };
}

function lerEstruturada(valor: unknown): Qualificacao | null {
  if (valor === null || typeof valor !== "object") return null;
  const validado = qualificacaoSchema.safeParse(valor);
  if (!validado.success || validado.data.desfecho === null) return null;
  return { ...validado.data, desfecho: validado.data.desfecho };
}

const terminaEmPergunta = (texto: string) => /\?["”»)\]]*$/.test(texto);

const CAMPOS_TEXTO = [
  "cargo",
  "anos_especialidade",
  "proxima_cadeira",
  "numero_pessoas",
  "trava",
  "nome",
  "email",
  "motivo_resumo",
] as const;

function campoDoBruto(bruto: string, nome: string): string | undefined {
  const m = bruto.match(new RegExp(`"${nome}"\\s*:\\s*"((?:[^"\\\\]|\\\\.)*)"`));
  if (!m) return undefined;
  try {
    return JSON.parse(`"${m[1]}"`) as string;
  } catch {
    return m[1];
  }
}

// Bloco ilegível (JSON quebrado, fechamento ausente, campo inválido): em vez de
// prender o visitante num fim de conversa que não fecha, junta o que der para
// ler. Sem desfecho legível, o padrão é o do prompt para a dúvida: limítrofe,
// que vai para revisão do mentor. Tema sensível é detectado também aqui, para
// a transcrição continuar sem ser guardada.
function recuperarDoBruto(bruto: string): Qualificacao | null {
  const desfechoBruto = campoDoBruto(bruto, "desfecho");
  // Desfecho explicitamente vazio quer dizer "ainda não": não encerra.
  if (desfechoBruto === "") return null;
  const temaSensivel = /"tema_sensivel"\s*:\s*true/.test(bruto);
  const candidato: Record<string, unknown> = { desfecho: desfechoBruto, tema_sensivel: temaSensivel };
  for (const nome of CAMPOS_TEXTO) candidato[nome] = campoDoBruto(bruto, nome);
  const lidera = campoDoBruto(bruto, "lidera_pessoas");
  if (lidera) candidato.lidera_pessoas = lidera;

  const completo = qualificacaoSchema.safeParse(candidato);
  if (completo.success && completo.data.desfecho) {
    return { ...completo.data, desfecho: completo.data.desfecho };
  }
  const minimo = qualificacaoSchema.safeParse({
    desfecho: DESFECHOS.includes(desfechoBruto as (typeof DESFECHOS)[number]) ? desfechoBruto : "limitrofe",
    tema_sensivel: temaSensivel,
  });
  if (!minimo.success || !minimo.data.desfecho) return null;
  return { ...minimo.data, desfecho: minimo.data.desfecho };
}

function encerrarComBlocoIlegivel(
  texto: string,
  bruto: string,
  motivoBloco: NonNullable<ResultadoTurno["motivoBloco"]>,
  camposInvalidos?: string[]
): Omit<ResultadoTurno, "etapa"> {
  if (terminaEmPergunta(texto)) {
    return { texto, qualificacao: null, blocoInvalido: true, motivoBloco, camposInvalidos };
  }
  const qualificacao = recuperarDoBruto(bruto);
  return { texto, qualificacao, blocoInvalido: true, motivoBloco, camposInvalidos, recuperada: qualificacao !== null };
}

function lerDesfecho(saidaBruta: string): Omit<ResultadoTurno, "etapa"> {
  const match = saidaBruta.match(BLOCO);
  if (!match) {
    // Resposta cortada no meio do bloco: o resto contém campos internos e não
    // pode aparecer na tela. Corta do marcador em diante.
    const aberto = saidaBruta.indexOf("<<QUAL");
    if (aberto >= 0) {
      return encerrarComBlocoIlegivel(
        saidaBruta.slice(0, aberto).trim(),
        saidaBruta.slice(aberto),
        "sem_fechamento"
      );
    }
    return { texto: saidaBruta.trim(), qualificacao: null, blocoInvalido: false };
  }

  const texto = saidaBruta.replace(BLOCO, "").trim();

  let json: unknown;
  try {
    json = JSON.parse(match[1]);
  } catch {
    return encerrarComBlocoIlegivel(texto, match[1], "json_invalido");
  }

  const validado = qualificacaoSchema.safeParse(json);
  if (!validado.success) {
    const camposInvalidos = [...new Set(validado.error.issues.map((i) => String(i.path[0] ?? "raiz")))];
    return encerrarComBlocoIlegivel(texto, match[1], "campos_invalidos", camposInvalidos);
  }
  if (validado.data.desfecho === null) {
    return { texto, qualificacao: null, blocoInvalido: true, camposInvalidos: ["desfecho"] };
  }

  // O desfecho encerra a conversa na tela. Se o turno termina em pergunta, o
  // agente ainda espera resposta: aceitar o bloco travaria o visitante no meio
  // do roteiro (visto com o modelo real numa pergunta sobre preço).
  if (terminaEmPergunta(texto)) {
    return { texto, qualificacao: null, blocoInvalido: false, prematuro: true };
  }

  return {
    texto,
    qualificacao: { ...validado.data, desfecho: validado.data.desfecho },
    blocoInvalido: false,
  };
}

// Critério da seção C da spec, aplicado como segunda checagem no servidor.
// Não substitui o julgamento do modelo: serve para marcar revisão manual
// quando o desfecho "qualificado" não tem os campos mínimos.
export function precisaRevisaoManual(q: Qualificacao): boolean {
  if (q.desfecho !== "qualificado") return q.desfecho === "limitrofe";
  return !(
    q.cargo &&
    q.anos_especialidade &&
    q.proxima_cadeira &&
    q.lidera_pessoas &&
    q.trava
  );
}
