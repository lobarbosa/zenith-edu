import { readFile } from "node:fs/promises";
import path from "node:path";
import type { SupabaseClient } from "@supabase/supabase-js";
import { chunkText } from "./chunking";
import { embedChunks, VoyageError } from "./embeddings";
import { stripForCorpus } from "@/lib/playbook/parse";

// Leva um playbook do repositório (supabase/seed/playbooks) para o banco:
// o texto que a Biblioteca exibe e os trechos que o copiloto recupera.
//
// Existe porque o conteúdo dos playbooks mora em dois lugares — o arquivo,
// que é versionado, e `knowledge_documents`, que é o que a plataforma lê — e
// até aqui a única ponte era um script de terminal que só sabia criar, nunca
// atualizar. Editar um playbook não chegava a ninguém.
//
// Um playbook por chamada, e não os dez de uma vez: a conta da Voyage sem
// meio de pagamento aceita 10 mil tokens por minuto, e os dez juntos passam
// de 40 mil. A primeira versão mandava tudo numa requisição e nunca passou
// (ARCHITECTURE §36). Quem percorre a lista é o botão do console.
//
// Só roda no servidor, com o client admin de quem chama: quem decide quem
// pode chamar é a rota.

const SEED_DIR = path.join(process.cwd(), "supabase", "seed", "playbooks");

// O limite da Voyage é por minuto: esperar resolve. Cinco tentativas cabem
// com folga no tempo máximo da função.
const RATE_LIMIT_WAIT_MS = 25_000;
const RATE_LIMIT_ATTEMPTS = 5;

type ManifestEntry = {
  file: string;
  titulo: string;
  tipo: string;
  pilar: string | null;
  etapas: string[];
};

export type SyncStep = {
  total: number;
  titulo: string;
  acao: "atualizado" | "criado" | "sem_mudanca";
  trechos: number;
};

export class PlaybookIndexError extends Error {}

async function embedWithinRateLimit(chunks: string[]): Promise<number[][]> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await embedChunks(chunks);
    } catch (error) {
      const limited = error instanceof VoyageError && error.status === 429;
      if (!limited || attempt === RATE_LIMIT_ATTEMPTS) throw error;
      await new Promise((resolve) => setTimeout(resolve, RATE_LIMIT_WAIT_MS));
    }
  }
}

export async function syncPlaybook(admin: SupabaseClient, indice: number): Promise<SyncStep> {
  const manifest = JSON.parse(
    await readFile(path.join(SEED_DIR, "manifest.json"), "utf8")
  ) as ManifestEntry[];

  const entry = manifest[indice];
  if (!entry) throw new PlaybookIndexError(`playbook ${indice} não existe`);

  const conteudo = await readFile(path.join(SEED_DIR, entry.file), "utf8");
  // O documento guarda o texto com a marcação, que é o que a Biblioteca
  // renderiza. Os trechos vão limpos: figura e rótulo de destaque não dizem
  // nada a um modelo.
  const chunks = chunkText(stripForCorpus(conteudo));

  const { data: existing, error: existingError } = await admin
    .from("knowledge_documents")
    .select("id, conteudo")
    .eq("titulo", entry.titulo)
    .maybeSingle();
  if (existingError) throw existingError;

  let oldChunkIds: string[] = [];
  if (existing) {
    const { data: oldChunks, error: oldError } = await admin
      .from("knowledge_chunks")
      .select("id")
      .eq("document_id", existing.id);
    if (oldError) throw oldError;
    oldChunkIds = (oldChunks ?? []).map((chunk) => chunk.id as string);

    // Já está igual ao arquivo, com os trechos no lugar: não gasta embedding.
    // É o que deixa um clique repetido retomar de onde o anterior parou.
    if (existing.conteudo === conteudo && oldChunkIds.length === chunks.length) {
      return { total: manifest.length, titulo: entry.titulo, acao: "sem_mudanca", trechos: chunks.length };
    }
  }

  // Embedding antes de tocar no banco: se a Voyage falhar, nada mudou.
  const embeddings = await embedWithinRateLimit(chunks);

  const fields = {
    titulo: entry.titulo,
    tipo: entry.tipo,
    pilar: entry.pilar,
    etapas: entry.etapas,
    visibilidade: "turma",
    conteudo,
  };

  let documentId = existing?.id as string | undefined;
  if (!documentId) {
    const { data: created, error } = await admin
      .from("knowledge_documents")
      .insert(fields)
      .select("id")
      .single();
    if (error || !created) throw error ?? new Error("documento não criado");
    documentId = created.id as string;
  }

  // Trechos novos entram antes de os antigos saírem: se a gravação falhar no
  // meio, o copiloto fica com material repetido, nunca sem material.
  const { error: insertError } = await admin.from("knowledge_chunks").insert(
    chunks.map((chunk, ordem) => ({
      document_id: documentId,
      ordem,
      conteudo: chunk,
      embedding: embeddings[ordem],
    }))
  );
  if (insertError) throw insertError;

  if (oldChunkIds.length > 0) {
    const { error: deleteError } = await admin.from("knowledge_chunks").delete().in("id", oldChunkIds);
    if (deleteError) throw deleteError;
  }

  // O texto do documento é o último a mudar, e o id é preservado (links da
  // Biblioteca continuam valendo). Enquanto ele não bate com o arquivo, o
  // próximo clique refaz este playbook inteiro.
  if (existing) {
    const { error } = await admin.from("knowledge_documents").update(fields).eq("id", documentId);
    if (error) throw error;
  }

  return {
    total: manifest.length,
    titulo: entry.titulo,
    acao: existing ? "atualizado" : "criado",
    trechos: chunks.length,
  };
}
