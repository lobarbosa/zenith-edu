import type { SupabaseClient } from "@supabase/supabase-js";
import type { User } from "@supabase/supabase-js";

// Colunas de identificação, sempre lidas juntas: qualquer tela do mentor
// que mostre uma pessoa precisa do nome e do fallback de e-mail no mesmo
// select. Ver 0007_perfil_mentee_e_aceite.sql.
export const MENTEE_IDENTITY_COLUMNS =
  "id, email, nome, sobrenome, cargo, empresa, papel";

export type MenteeIdentity = {
  email: string;
  nome: string | null;
  sobrenome: string | null;
  cargo?: string | null;
  empresa?: string | null;
};

// Fallback de e-mail em vez de "—": quem entrou antes do formulário de
// identificação existir não pode virar uma linha sem identidade nenhuma.
export function menteeDisplayName(mentee: MenteeIdentity): string {
  const nome = [mentee.nome, mentee.sobrenome].filter(Boolean).join(" ").trim();
  return nome.length > 0 ? nome : mentee.email;
}

export function menteeSubtitle(mentee: MenteeIdentity): string | null {
  const cargo = [mentee.cargo, mentee.empresa].filter(Boolean).join(" · ").trim();
  return cargo.length > 0 ? cargo : null;
}

// Código do Postgres para violação de unicidade, como o PostgREST devolve.
export function isUniqueViolation(error: unknown): boolean {
  return typeof error === "object" && error !== null && (error as { code?: string }).code === "23505";
}

export async function ensureMentee(supabase: SupabaseClient, user: User) {
  const { data: existing } = await supabase
    .from("mentees")
    .select("id, papel, nome")
    .eq("user_id", user.id)
    .maybeSingle();

  if (existing) return existing;

  const { data: created, error } = await supabase
    .from("mentees")
    .insert({ user_id: user.id, email: user.email })
    .select("id, papel, nome")
    .single();

  // Dois pedidos do mesmo usuário chegando juntos no primeiro acesso: os
  // dois não acham a linha, os dois inserem, e o segundo bate na unicidade
  // de user_id. Isso virava 500 numa tela de quem acabou de entrar
  // (ARCHITECTURE §38.3, item 4). A linha existe — é só reler.
  //
  // O `.limit(1)` não é enfeite: dentro de um render de servidor o Next
  // devolve, para uma leitura idêntica à anterior, a resposta que já tinha
  // — o "não existe" da primeira consulta. A releitura precisa ser uma
  // requisição diferente para chegar ao banco.
  if (error && isUniqueViolation(error)) {
    const { data: winner } = await supabase
      .from("mentees")
      .select("id, papel, nome")
      .eq("user_id", user.id)
      .limit(1)
      .maybeSingle();
    if (winner) return winner;
  }

  if (error) throw error;
  return created;
}
