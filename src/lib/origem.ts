// Origem de aquisição do cadastro: first-touch (imutável) e last-touch.
// Lógica pura, sem I/O — a gravação mora em mentee-origem.ts.
//
// O vocabulário é o do padrão de UTMs do programa (documento
// `claude/padrao-utms.md` do projeto). Valor fora da lista não é
// descartado: entra como recebido e a linha fica sinalizada para revisão.

export const ORIGEM_SOURCES = [
  "meta",
  "linkedin",
  "instagram",
  "whatsapp",
  "email",
  "google",
] as const;

export const ORIGEM_MEDIUMS = [
  "paid_social",
  "organic_social",
  "bio",
  "mensagem",
  "email",
  "cpc",
  "referral",
  "qr",
] as const;

export const ORIGEM_COOKIE = "tse_origem";
export const ORIGEM_COOKIE_MAX_AGE = 60 * 60 * 24 * 7;

const MAX_LEN = 100;
const UTM_KEYS = ["source", "medium", "campaign", "content", "term"] as const;
type UtmKey = (typeof UTM_KEYS)[number];

export type Touch = {
  source: string | null;
  medium: string | null;
  campaign: string | null;
  content: string | null;
  term: string | null;
  referrer?: string | null;
  landing?: string | null;
  at: string | null;
};

export type Origem = { first: Touch | null; last: Touch | null };

// Um e-mail num parâmetro de campanha é dado pessoal que não deveria
// estar ali. O valor é trocado por um marcador — e a troca sinaliza a
// linha, pra alguém corrigir o link que o gerou.
const PARECE_EMAIL = /[^\s@]+@[^\s@]+\.[^\s@]+/;
export const VALOR_REMOVIDO = "[removido]";

function limpa(value: string | null | undefined): string | null {
  if (typeof value !== "string") return null;
  const v = value.trim().toLowerCase().slice(0, MAX_LEN);
  if (v.length === 0) return null;
  return PARECE_EMAIL.test(v) ? VALOR_REMOVIDO : v;
}

// Referrer e página de entrada guardam só origem e caminho: a query
// string pode carregar identificador de clique ou dado de terceiros.
function limpaUrl(value: string | null | undefined): string | null {
  if (typeof value !== "string" || value.trim().length === 0) return null;
  try {
    const url = new URL(value.trim());
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    return (url.origin + url.pathname).slice(0, 200);
  } catch {
    return null;
  }
}

function limpaData(value: string | null | undefined, now: Date): string | null {
  if (typeof value !== "string") return null;
  const t = Date.parse(value);
  if (Number.isNaN(t)) return null;
  // Relógio do visitante adiantado não pode gravar um toque no futuro.
  if (t > now.getTime() + 24 * 60 * 60 * 1000) return null;
  return new Date(t).toISOString();
}

function leToque(
  get: (key: string) => string | null | undefined,
  prefix: string,
  now: Date
): Touch | null {
  const source = limpa(get(`${prefix}source`));
  if (!source) return null;
  const touch: Touch = {
    source,
    medium: limpa(get(`${prefix}medium`)),
    campaign: limpa(get(`${prefix}campaign`)),
    content: limpa(get(`${prefix}content`)),
    term: limpa(get(`${prefix}term`)),
    at: limpaData(get(`${prefix}at`), now),
  };
  return touch;
}

// Lê os parâmetros que a landing page anexa ao link do Diagnostic
// (ft_* = primeira origem, lt_* = última) e, na falta deles, as UTMs
// cruas — caso de link que aponta direto para o portal.
export function origemFromParams(params: URLSearchParams, now = new Date()): Origem {
  const get = (key: string) => params.get(key);
  let first = leToque(get, "ft_", now);
  let last = leToque(get, "lt_", now);

  if (first) {
    first.referrer = limpaUrl(get("ft_ref"));
    first.landing = limpaUrl(get("ft_lp"));
  }

  if (!first && !last) {
    const cru = leToque(get, "utm_", now);
    if (cru) {
      first = { ...cru };
      last = { ...cru };
    }
  }

  return { first, last };
}

export function temOrigem(origem: Origem | null | undefined): origem is Origem {
  return Boolean(origem && (origem.first || origem.last));
}

export function encodeOrigem(origem: Origem): string {
  return encodeURIComponent(JSON.stringify(origem));
}

// Cookie e metadado de usuário chegam de fora: tudo é relido pelos
// mesmos filtros antes de virar coluna.
export function decodeOrigem(raw: unknown, now = new Date()): Origem | null {
  let data: unknown = raw;
  if (typeof raw === "string") {
    try {
      data = JSON.parse(decodeURIComponent(raw));
    } catch {
      return null;
    }
  }
  if (!data || typeof data !== "object") return null;
  const obj = data as Record<string, unknown>;

  const toque = (value: unknown, comEntrada: boolean): Touch | null => {
    if (!value || typeof value !== "object") return null;
    const v = value as Record<string, unknown>;
    const str = (k: string) => (typeof v[k] === "string" ? (v[k] as string) : null);
    const touch = leToque((key) => str(key), "", now);
    if (!touch) return null;
    if (comEntrada) {
      touch.referrer = limpaUrl(str("referrer"));
      touch.landing = limpaUrl(str("landing"));
    }
    return touch;
  };

  const origem: Origem = { first: toque(obj.first, true), last: toque(obj.last, false) };
  return temOrigem(origem) ? origem : null;
}

function foraDoVocabulario(touch: Touch | null): boolean {
  if (!touch) return false;
  if (UTM_KEYS.some((k: UtmKey) => touch[k] === VALOR_REMOVIDO)) return true;
  if (touch.source === "direct" && touch.medium === "none") return false;
  const sourceOk = (ORIGEM_SOURCES as readonly string[]).includes(touch.source ?? "");
  const mediumOk = (ORIGEM_MEDIUMS as readonly string[]).includes(touch.medium ?? "");
  return !sourceOk || !mediumOk;
}

export type OrigemInsert = {
  first_utm_source: string;
  first_utm_medium: string;
  first_utm_campaign: string | null;
  first_utm_content: string | null;
  first_utm_term: string | null;
  first_referrer: string | null;
  first_landing_page: string | null;
  first_seen_at: string;
  last_utm_source: string | null;
  last_utm_medium: string | null;
  last_utm_campaign: string | null;
  last_utm_content: string | null;
  last_utm_term: string | null;
  last_seen_at: string | null;
  origem_revisar: boolean;
};

// Colunas de origem para a criação do cadastro. Sem origem conhecida, a
// primeira origem é direct/none — nunca uma origem presumida.
export function origemInsert(origem: Origem | null, now = new Date()): OrigemInsert {
  const agora = now.toISOString();
  const first: Touch =
    origem?.first ??
    origem?.last ?? { source: "direct", medium: "none", campaign: null, content: null, term: null, at: agora };
  const last = origem?.last ?? null;

  return {
    first_utm_source: first.source ?? "direct",
    first_utm_medium: first.medium ?? "none",
    first_utm_campaign: first.campaign,
    first_utm_content: first.content,
    first_utm_term: first.term,
    first_referrer: first.referrer ?? null,
    first_landing_page: first.landing ?? null,
    first_seen_at: first.at ?? agora,
    last_utm_source: last?.source ?? null,
    last_utm_medium: last?.medium ?? null,
    last_utm_campaign: last?.campaign ?? null,
    last_utm_content: last?.content ?? null,
    last_utm_term: last?.term ?? null,
    last_seen_at: last ? (last.at ?? agora) : null,
    origem_revisar: foraDoVocabulario(first) || foraDoVocabulario(last),
  };
}

export type LastTouchPatch = Pick<
  OrigemInsert,
  | "last_utm_source"
  | "last_utm_medium"
  | "last_utm_campaign"
  | "last_utm_content"
  | "last_utm_term"
  | "last_seen_at"
> & { origem_revisar?: true };

// Atualização do last-touch de um cadastro que já existe. Devolve null
// quando não há toque novo — o mesmo cookie relido não regrava a linha.
// Nunca inclui coluna first_*.
export function lastTouchPatch(
  origem: Origem | null,
  atual: { last_seen_at: string | null },
  now = new Date()
): LastTouchPatch | null {
  const last = origem?.last;
  if (!last) return null;
  const visto = last.at ?? now.toISOString();
  if (atual.last_seen_at && Date.parse(visto) <= Date.parse(atual.last_seen_at)) return null;

  const patch: LastTouchPatch = {
    last_utm_source: last.source,
    last_utm_medium: last.medium,
    last_utm_campaign: last.campaign,
    last_utm_content: last.content,
    last_utm_term: last.term,
    last_seen_at: visto,
  };
  // Só liga a sinalização; quem desliga é quem revisou.
  if (foraDoVocabulario(last)) patch.origem_revisar = true;
  return patch;
}
