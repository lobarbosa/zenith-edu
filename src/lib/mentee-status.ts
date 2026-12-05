export type Session = {
  status: "em_andamento" | "concluida";
  current_block: number;
  completed_at?: string | null;
} | null;

export type Profile = {
  status: "rascunho_agente" | "validado" | "rejeitado";
  version: number;
} | null;

export function menteeStatus(session: Session, profile: Profile) {
  if (profile?.status === "validado") {
    return { label: "Perfil validado", tone: "good" as const };
  }
  if (profile?.status === "rejeitado") {
    return { label: "Perfil rejeitado pelo mentor", tone: "bad" as const };
  }
  if (session?.status === "concluida") {
    return { label: "Aguardando validação", tone: "warning" as const };
  }
  if (session?.status === "em_andamento") {
    return { label: `Diagnóstico em andamento — bloco ${session.current_block} de 8`, tone: "neutral" as const };
  }
  return { label: "Diagnóstico não iniciado", tone: "neutral" as const };
}

// A síntese do perfil roda dentro da requisição que fecha o bloco 8. Se as
// três tentativas falham — ou se a aba é fechada antes de ela terminar —, a
// sessão fica concluída sem perfil nenhum, e não havia tela que mostrasse
// isso nem que permitisse gerar de novo (ARCHITECTURE §38.3, item 1).
//
// Dentro desta janela a síntese automática ainda pode estar rodando: gerar
// outra em paralelo pagaria Opus duas vezes pela mesma transcrição.
export const SYNTHESIS_WINDOW_MS = 10 * 60 * 1000;

export type ProfileGap = "gerando" | "nao_gerado" | "rejeitado" | null;

// `now` tem padrão para a tela não precisar ler o relógio durante o render;
// teste e rota passam o instante explicitamente.
//
// O que falta entre um diagnóstico concluído e um perfil que o mentor possa
// revisar. `null` quando não falta nada (há rascunho ou perfil validado) ou
// quando o diagnóstico ainda não fechou.
export function profileGap(session: Session, profile: Profile, now: number = Date.now()): ProfileGap {
  if (session?.status !== "concluida") return null;
  if (profile?.status === "rejeitado") return "rejeitado";
  if (profile) return null;

  const concluidoEm = session.completed_at ? Date.parse(session.completed_at) : NaN;
  const dentroDaJanela = Number.isFinite(concluidoEm) && now - concluidoEm < SYNTHESIS_WINDOW_MS;
  return dentroDaJanela ? "gerando" : "nao_gerado";
}

// Só o mentor dispara uma nova síntese, e só quando não há rascunho na fila
// nem síntese automática possivelmente em curso.
export function canGenerateProfile(session: Session, profile: Profile, now: number = Date.now()): boolean {
  const gap = profileGap(session, profile, now);
  return gap === "nao_gerado" || gap === "rejeitado";
}

// A leitura do mentor. O prospect continua vendo "Aguardando validação":
// para ele nada muda, o mentor vai retornar.
export function mentorMenteeStatus(session: Session, profile: Profile, now: number = Date.now()) {
  const gap = profileGap(session, profile, now);
  if (gap === "nao_gerado") return { label: "Perfil não gerado", tone: "bad" as const };
  if (gap === "gerando") return { label: "Gerando o perfil", tone: "neutral" as const };
  return menteeStatus(session, profile);
}
