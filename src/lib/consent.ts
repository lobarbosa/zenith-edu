// Consentimento para tratar dados sensíveis, pedido antes do Executive
// Diagnostic (política de privacidade, "Base legal").
//
// A versão identifica o TEXTO com que a pessoa concordou — o parágrafo de
// consentimento do formulário e a política em vigor. Mude-a só quando esse
// texto mudar de sentido: a partir daí, quem consentiu com a versão anterior
// volta a ser perguntado antes de continuar. Corrigir uma vírgula não é
// motivo.
//
// Módulo neutro, sem "use client": é lido por página de servidor, por rota e
// pelo formulário.
export const CONSENT_VERSION = "2026-12-04";

export type ConsentRecord = {
  consentimento_em?: string | null;
  consentimento_versao?: string | null;
};

export function hasConsent(row: ConsentRecord | null | undefined): boolean {
  return Boolean(row?.consentimento_em) && row?.consentimento_versao === CONSENT_VERSION;
}

// O que se grava ao consentir. A data e a versão nascem aqui, no servidor —
// o corpo da requisição só diz se a pessoa marcou. Vindos do cliente, não
// provariam nada.
export function consentPatch(): { consentimento_em: string; consentimento_versao: string } {
  return { consentimento_em: new Date().toISOString(), consentimento_versao: CONSENT_VERSION };
}

// Consulta pronta para as rotas que travam por consentimento.
export const CONSENT_COLUMNS = "consentimento_em, consentimento_versao";

export const CONSENT_REQUIRED_MESSAGE = "Autorize o tratamento dos dados para continuar.";
