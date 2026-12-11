import type { SupabaseClient, User } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { createAdminClient } from "@/lib/supabase/admin";
import { ensureMentee } from "@/lib/mentees";
import {
  ORIGEM_COOKIE,
  decodeOrigem,
  lastTouchPatch,
  origemInsert,
  type Origem,
} from "@/lib/origem";

// O cookie é gravado pelo proxy quando a pessoa chega ao portal com os
// parâmetros de origem. O metadado cobre o link mágico aberto em outro
// navegador ou aparelho, onde o cookie não existe.
async function origemDoPedido(user: User): Promise<Origem | null> {
  const store = await cookies();
  return (
    decodeOrigem(store.get(ORIGEM_COOKIE)?.value) ??
    decodeOrigem(user.user_metadata?.origem)
  );
}

// Cria o cadastro já com a primeira origem, ou atualiza o last-touch de
// quem já existe. Medição nunca pode barrar a entrada de um prospect: se
// gravar a origem falhar, o cadastro é criado sem ela e o erro vai pro log.
export async function ensureMenteeComOrigem(supabase: SupabaseClient, user: User) {
  const { data: existing } = await supabase
    .from("mentees")
    .select("id, papel, nome")
    .eq("user_id", user.id)
    .maybeSingle();

  let origem: Origem | null = null;
  try {
    origem = await origemDoPedido(user);
  } catch (error) {
    console.error("origem: leitura falhou", error);
  }

  if (!existing) {
    const { data: created, error } = await supabase
      .from("mentees")
      .insert({ user_id: user.id, email: user.email, ...origemInsert(origem) })
      .select("id, papel, nome")
      .single();

    if (!error) return created;
    console.error("origem: cadastro criado sem origem", error);
    return ensureMentee(supabase, user);
  }

  if (origem?.last) {
    try {
      await atualizaUltimoToque(supabase, existing.id, origem);
    } catch (error) {
      console.error("origem: last-touch não atualizado", error);
    }
  }
  return existing;
}

// A linha não tem policy de update para o próprio dono, então a escrita
// usa o client admin — depois de reconfirmar a sessão e só na linha que o
// client da própria pessoa enxerga. O patch nunca carrega coluna first_*,
// e a trigger da 0010 recusaria se carregasse.
async function atualizaUltimoToque(supabase: SupabaseClient, menteeId: string, origem: Origem) {
  const { data: atual } = await supabase
    .from("mentees")
    .select("id, last_seen_at")
    .eq("id", menteeId)
    .maybeSingle();
  if (!atual) return;

  const patch = lastTouchPatch(origem, atual);
  if (!patch) return;

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  const admin = createAdminClient();
  const { error } = await admin
    .from("mentees")
    .update(patch)
    .eq("id", atual.id)
    .eq("user_id", user.id);
  if (error) throw error;
}
