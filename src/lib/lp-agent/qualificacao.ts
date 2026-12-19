import { z } from "zod";

// Bloco <<QUAL>>...<</QUAL>> que o modelo devolve no fim do turno quando há
// desfecho. O servidor lê, valida e remove o bloco antes de a resposta chegar
// ao visitante.

const DESFECHOS = ["qualificado", "nao_momento", "fora_icp", "limitrofe"] as const;
const FAIXAS = [
  "ate_5_mil",
  "5_a_10_mil",
  "10_a_15_mil",
  "15_a_20_mil",
  "20_a_30_mil",
  "acima_30_mil",
  "prefere_nao_informar",
] as const;
// Faixa que a pessoa associa à próxima cadeira. É referência dela: o agente
// não comenta nem compara, e o programa não promete remuneração.
export const FAIXAS_ALVO = [
  "ate_15_mil",
  "15_a_20_mil",
  "20_a_30_mil",
  "30_a_40_mil",
  "40_a_60_mil",
  "acima_60_mil",
  "prefere_nao_informar",
] as const;
export const TOTAL_ETAPAS = 8;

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
  faixa_remuneracao: vazioComoAusente(z.enum(FAIXAS).nullable()),
  faixa_alvo: vazioComoAusente(z.enum(FAIXAS_ALVO).nullable()),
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
  // Pergunta do roteiro (1 a 8) que o agente acabou de fazer; null se o modelo
  // não informou. Só alimenta a barra de progresso e os botões de faixa.
  etapa: number | null;
  // true quando o bloco veio num turno que termina em pergunta: o agente ainda
  // está conduzindo e o desfecho é ignorado.
  prematuro?: boolean;
  // Nomes dos campos que falharam na validação (nunca os valores). Só para log.
  camposInvalidos?: string[];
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

export function lerTurnoDoModelo(saidaComEtapa: string): ResultadoTurno {
  const { resto: saidaBruta, etapa } = separarEtapa(saidaComEtapa);
  return { ...lerDesfecho(saidaBruta), etapa };
}

function lerDesfecho(saidaBruta: string): Omit<ResultadoTurno, "etapa"> {
  const match = saidaBruta.match(BLOCO);
  if (!match) {
    // Resposta cortada no meio do bloco: o resto contém campos internos e não
    // pode aparecer na tela. Corta do marcador em diante.
    const aberto = saidaBruta.indexOf("<<QUAL");
    if (aberto >= 0) {
      return { texto: saidaBruta.slice(0, aberto).trim(), qualificacao: null, blocoInvalido: true };
    }
    return { texto: saidaBruta.trim(), qualificacao: null, blocoInvalido: false };
  }

  const texto = saidaBruta.replace(BLOCO, "").trim();

  let json: unknown;
  try {
    json = JSON.parse(match[1]);
  } catch {
    return { texto, qualificacao: null, blocoInvalido: true };
  }

  const validado = qualificacaoSchema.safeParse(json);
  if (!validado.success) {
    const camposInvalidos = [...new Set(validado.error.issues.map((i) => String(i.path[0] ?? "raiz")))];
    return { texto, qualificacao: null, blocoInvalido: true, camposInvalidos };
  }
  if (validado.data.desfecho === null) {
    return { texto, qualificacao: null, blocoInvalido: true, camposInvalidos: ["desfecho"] };
  }

  // O desfecho encerra a conversa na tela. Se o turno termina em pergunta, o
  // agente ainda espera resposta: aceitar o bloco travaria o visitante no meio
  // do roteiro (visto com o modelo real numa pergunta sobre preço).
  if (/\?["”»)\]]*$/.test(texto)) {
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
