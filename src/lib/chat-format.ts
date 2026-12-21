// Leitura do texto de uma resposta de agente para a tela da conversa. Os
// agentes escrevem parágrafos separados por linha em branco, listas numeradas
// ou com hífen e **destaque**; mostrado cru, tudo isso vira um bloco só, com
// asteriscos no meio. Pura e sem HTML: quem desenha é o componente.

export type Trecho = { texto: string; forte: boolean };

export type Bloco =
  | { tipo: "paragrafo"; trechos: Trecho[] }
  | { tipo: "lista"; ordenada: boolean; itens: { marca: string; trechos: Trecho[] }[] };

const ITEM = /^\s*(\d+[.)]|[-•*])\s+(.*)$/;

// Só vira destaque o par fechado. Enquanto a resposta ainda está chegando, um
// `**` sem par fica como texto, em vez de pintar o resto da mensagem.
export function trechosDaLinha(linha: string): Trecho[] {
  const trechos: Trecho[] = [];
  const par = /\*\*(.+?)\*\*/g;
  let fim = 0;
  for (const achado of linha.matchAll(par)) {
    const inicio = achado.index ?? 0;
    if (inicio > fim) trechos.push({ texto: linha.slice(fim, inicio), forte: false });
    trechos.push({ texto: achado[1], forte: true });
    fim = inicio + achado[0].length;
  }
  if (fim < linha.length) trechos.push({ texto: linha.slice(fim), forte: false });
  return trechos;
}

export function blocosDaMensagem(conteudo: string): Bloco[] {
  const blocos: Bloco[] = [];
  let paragrafo: string[] = [];

  const fecharParagrafo = () => {
    if (paragrafo.length === 0) return;
    blocos.push({ tipo: "paragrafo", trechos: trechosDaLinha(paragrafo.join("\n")) });
    paragrafo = [];
  };

  for (const linha of conteudo.replace(/\r\n/g, "\n").split("\n")) {
    if (linha.trim() === "") {
      fecharParagrafo();
      continue;
    }
    const item = linha.match(ITEM);
    if (!item) {
      paragrafo.push(linha.trim());
      continue;
    }
    fecharParagrafo();
    const ordenada = /\d/.test(item[1]);
    const anterior = blocos[blocos.length - 1];
    const entrada = { marca: ordenada ? item[1].replace(")", ".") : "–", trechos: trechosDaLinha(item[2]) };
    if (anterior?.tipo === "lista" && anterior.ordenada === ordenada) anterior.itens.push(entrada);
    else blocos.push({ tipo: "lista", ordenada, itens: [entrada] });
  }
  fecharParagrafo();
  return blocos;
}
