import { readFile } from "node:fs/promises";
import path from "node:path";
import type { SupabaseClient } from "@supabase/supabase-js";
import { chunkText } from "./chunking";
import { embedChunks } from "./embeddings";
import { stripForCorpus } from "@/lib/playbook/parse";

// Leva os playbooks do repositório (supabase/seed/playbooks) para o banco:
// o texto que a Biblioteca exibe e os trechos que o copiloto recupera.
//
// Existe porque o conteúdo dos playbooks mora em dois lugares — o arquivo,
// que é versionado, e `knowledge_documents`, que é o que a plataforma lê — e
// até aqui a única ponte era um script de terminal que só sabia criar, nunca
// atualizar. Editar um playbook não chegava a ninguém.
//
// Só roda no servidor, com o client admin de quem chama: quem decide quem
// pode chamar é a rota.

const SEED_DIR = path.join(process.cwd(), "supabase", "seed", "playbooks");

type ManifestEntry = {
  file: string;
  titulo: string;
  tipo: string;
  pilar: string | null;
  etapas: string[];
};

export type SyncResult = { titulo: string; acao: "atualizado" | "criado"; trechos: number }[];

export async function syncPlaybooks(admin: SupabaseClient): Promise<SyncResult> {
  const manifest = JSON.parse(
    await readFile(path.join(SEED_DIR, "manifest.json"), "utf8")
  ) as ManifestEntry[];

  const playbooks = await Promise.all(
    manifest.map(async (entry) => {
      const conteudo = await readFile(path.join(SEED_DIR, entry.file), "utf8");
      // O documento guarda o texto com a marcação, que é o que a Biblioteca
      // renderiza. Os trechos vão limpos: figura e rótulo de destaque não
      // dizem nada a um modelo.
      return { ...entry, conteudo, chunks: chunkText(stripForCorpus(conteudo)) };
    })
  );

  // Uma chamada só para todos os trechos, antes de tocar no banco: a conta
  // gratuita da Voyage limita requisições por minuto, e se o embedding
  // falhar nada foi alterado.
  const embeddings = await embedChunks(playbooks.flatMap((p) => p.chunks));

  const { data: existing, error: existingError } = await admin
    .from("knowledge_documents")
    .select("id, titulo")
    .in(
      "titulo",
      playbooks.map((p) => p.titulo)
    );
  if (existingError) throw existingError;

  const idByTitle = new Map((existing ?? []).map((doc) => [doc.titulo as string, doc.id as string]));

  const result: SyncResult = [];
  let offset = 0;

  for (const playbook of playbooks) {
    const vectors = embeddings.slice(offset, offset + playbook.chunks.length);
    offset += playbook.chunks.length;

    const fields = {
      titulo: playbook.titulo,
      tipo: playbook.tipo,
      pilar: playbook.pilar,
      etapas: playbook.etapas,
      visibilidade: "turma",
      conteudo: playbook.conteudo,
    };

    let documentId = idByTitle.get(playbook.titulo);
    let oldChunkIds: string[] = [];

    if (documentId) {
      // O id do documento é preservado: links da Biblioteca continuam
      // valendo.
      const { data: oldChunks, error: oldError } = await admin
        .from("knowledge_chunks")
        .select("id")
        .eq("document_id", documentId);
      if (oldError) throw oldError;
      oldChunkIds = (oldChunks ?? []).map((chunk) => chunk.id as string);

      const { error } = await admin.from("knowledge_documents").update(fields).eq("id", documentId);
      if (error) throw error;
    } else {
      const { data: created, error } = await admin
        .from("knowledge_documents")
        .insert(fields)
        .select("id")
        .single();
      if (error || !created) throw error ?? new Error("documento não criado");
      documentId = created.id as string;
    }

    // Trechos novos entram antes de os antigos saírem: se a gravação falhar
    // no meio, o copiloto fica com material repetido, nunca sem material.
    const { error: insertError } = await admin.from("knowledge_chunks").insert(
      playbook.chunks.map((conteudo, ordem) => ({
        document_id: documentId,
        ordem,
        conteudo,
        embedding: vectors[ordem],
      }))
    );
    if (insertError) throw insertError;

    if (oldChunkIds.length > 0) {
      const { error: deleteError } = await admin.from("knowledge_chunks").delete().in("id", oldChunkIds);
      if (deleteError) throw deleteError;
    }

    result.push({
      titulo: playbook.titulo,
      acao: idByTitle.has(playbook.titulo) ? "atualizado" : "criado",
      trechos: playbook.chunks.length,
    });
  }

  return result;
}
