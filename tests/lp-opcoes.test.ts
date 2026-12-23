import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ler = (arquivo: string) => readFileSync(path.join(ROOT, arquivo), "utf8");

// O arquivo do cliente é um script de navegador sem módulo. Executa-se aqui com
// um "window" de mentira, o que basta para a lógica das respostas rápidas.
function carregarOpcoes() {
  const janela: Record<string, unknown> = {};
  new Function("window", ler("public/lp/agente-opcoes.js"))(janela);
  return janela.tseOpcoes as {
    opcoesDaVez: (e: Estado) => string[];
    ABERTURA: string[];
    CARGO: string[];
    ANOS: string[];
    CADEIRA: string[];
    LIDERA: string[];
    CONTAGEM: string[];
    TRAVA: string[];
    CONTATO: string[];
  };
}

type Estado = {
  iniciou: boolean;
  encerrado: boolean;
  pode: boolean;
  etapa: number | null;
  ultima: string | null;
  respondida: number | null;
};

const O = carregarOpcoes();
const inicial = (): Estado => ({ iniciou: false, encerrado: false, pode: true, etapa: null, ultima: null, respondida: null });

test("respostas rápidas: os botões de cada pergunta são os pedidos", () => {
  assert.deepEqual(O.ABERTURA, [
    "Minha carreira técnica travou",
    "Quero uma cadeira de liderança",
    "Fui preterido numa movimentação",
    "Quero mapear minha próxima cadeira",
  ]);
  assert.deepEqual(O.CARGO, ["Engenheiro/Especialista sênior", "Tech Lead", "Staff/Principal", "Arquiteto", "Engineering Manager", "Outro"]);
  assert.deepEqual(O.ANOS, ["Menos de 5 anos", "5 a 8 anos", "8 a 12 anos", "Mais de 12 anos"]);
  assert.deepEqual(O.CADEIRA, ["Tech Lead", "Staff/Principal", "Arquiteto", "Engineering Manager", "Head/Diretoria", "Ainda não sei"]);
  assert.deepEqual(O.LIDERA, ["Sim", "Não"]);
  assert.deepEqual(O.CONTAGEM, ["1 a 5 pessoas", "6 a 15 pessoas", "Mais de 15 pessoas"]);
  assert.deepEqual(O.TRAVA, ["Visibilidade", "Posicionamento", "Leitura de negócio", "Política interna"]);
  assert.deepEqual(O.CONTATO, ["Prefiro não informar"]);
});

test("respostas rápidas: sem consentimento, conversa encerrada ou sem pergunta, nenhum botão", () => {
  assert.deepEqual(O.opcoesDaVez({ ...inicial(), pode: false }), []);
  assert.deepEqual(O.opcoesDaVez({ ...inicial(), encerrado: true, iniciou: true, etapa: 1 }), []);
  assert.deepEqual(O.opcoesDaVez({ ...inicial(), iniciou: true, etapa: null }), []);
});

test("respostas rápidas: antes da primeira fala, os botões de abertura", () => {
  assert.deepEqual(O.opcoesDaVez(inicial()), O.ABERTURA);
});

test("fluxo completo só com toques: cada pergunta tem o botão certo e a conversa chega ao fim", () => {
  // Roteiro de um perfil que se qualifica. Em cada passo o visitante toca um
  // botão, e o servidor responde com a etapa da próxima pergunta. "etapa" é o
  // que o servidor devolve; "tocar" é o texto do botão.
  const roteiro: Array<{ tocar: string; proximaEtapa: number | null; encerra?: boolean }> = [
    { tocar: "Quero mapear minha próxima cadeira", proximaEtapa: 1 },
    { tocar: "Tech Lead", proximaEtapa: 2 },
    { tocar: "8 a 12 anos", proximaEtapa: 3 },
    { tocar: "Staff/Principal", proximaEtapa: 4 },
    { tocar: "Sim", proximaEtapa: 4 },
    { tocar: "6 a 15 pessoas", proximaEtapa: 5 },
    { tocar: "Leitura de negócio", proximaEtapa: 6 },
    { tocar: "Prefiro não informar", proximaEtapa: 6, encerra: true },
  ];
  let estado = inicial();
  for (const passo of roteiro) {
    const botoes = O.opcoesDaVez(estado);
    assert.ok(botoes.includes(passo.tocar), `esperava o botão "${passo.tocar}" com etapa ${estado.etapa}, achei ${JSON.stringify(botoes)}`);
    // Envio: o visitante tocou, o texto do botão vira a última fala.
    estado = { ...estado, iniciou: true, respondida: estado.etapa, ultima: passo.tocar };
    if (passo.encerra) {
      estado = { ...estado, encerrado: true };
      break;
    }
    // Resposta do servidor: nova etapa.
    estado = { ...estado, etapa: passo.proximaEtapa };
  }
  assert.equal(estado.encerrado, true, "a conversa termina");
  assert.deepEqual(O.opcoesDaVez(estado), [], "depois do fim não há mais botões");
});

test("fluxo só com toques: quem diz 'Não' sobre liderança passa para texto livre", () => {
  const estado: Estado = { iniciou: true, encerrado: false, pode: true, etapa: 4, ultima: "Não", respondida: 4 };
  assert.deepEqual(O.opcoesDaVez(estado), [], "a pergunta seguinte é sobre decisão, em texto livre");
});

test("texto livre preservado: 'Outro' e 'Ainda não sei' pedem texto, sem repetir a lista", () => {
  const outro: Estado = { iniciou: true, encerrado: false, pode: true, etapa: 1, ultima: "Outro", respondida: 1 };
  const naoSei: Estado = { iniciou: true, encerrado: false, pode: true, etapa: 3, ultima: "Ainda não sei", respondida: 3 };
  assert.deepEqual(O.opcoesDaVez(outro), []);
  assert.deepEqual(O.opcoesDaVez(naoSei), []);
});

test("texto livre preservado: se o agente pedir de novo porque a resposta veio vaga, sai a lista", () => {
  const repetida: Estado = { iniciou: true, encerrado: false, pode: true, etapa: 5, ultima: "Visibilidade", respondida: 5 };
  assert.deepEqual(O.opcoesDaVez(repetida), [], "a trava pede exemplo em texto");
});

test("a pergunta de liderança mostra Sim/Não; depois de Sim, a contagem", () => {
  const pergunta: Estado = { iniciou: true, encerrado: false, pode: true, etapa: 4, ultima: "Tech Lead", respondida: 3 };
  assert.deepEqual(O.opcoesDaVez(pergunta), ["Sim", "Não"]);
  const contagem: Estado = { ...pergunta, ultima: "Sim", respondida: 4 };
  assert.deepEqual(O.opcoesDaVez(contagem), O.CONTAGEM);
});

test("o campo de texto continua livre: os botões só acrescentam, nunca substituem", () => {
  const cliente = ler("public/lp/agente.js");
  assert.match(cliente, /var campo = el\("textarea", "tse-ag-campo"\)/, "o campo continua existindo");
  assert.match(cliente, /function enviarTexto\(texto, daCaixa\)/, "botão e campo compartilham um só envio");
  assert.match(cliente, /enviarTexto\(campo\.value\.trim\(\), true\)/, "o envio do campo passa pelo caminho comum");
  assert.match(cliente, /botao\.addEventListener\("click", function \(\) \{ enviarTexto\(texto, false\); \}\)/, "um toque envia direto, sem Enter");
});

test("o cliente só mostra botões quando o visitante já pode responder", () => {
  const cliente = ler("public/lp/agente.js");
  assert.match(cliente, /var pode = \(aceite\.checked \|\| aceiteDado\) && !encerrado && !aguardando;/);
  assert.match(cliente, /etapa: etapaPergunta, ultima: ultimaTexto, respondida: respondida/);
});

test("a página /conversa carrega a lógica dos botões antes do agente", () => {
  const html = ler("public/lp/conversa.html");
  const opcoes = html.indexOf("/lp/agente-opcoes.js");
  const agente = html.indexOf("/lp/agente.js");
  assert.ok(opcoes > 0, "carrega agente-opcoes.js");
  assert.ok(opcoes < agente, "agente-opcoes.js vem antes de agente.js");
});

test("a LP da landing não ganhou os botões: a conversa só é montada em /conversa", () => {
  const index = ler("public/lp/index.html");
  assert.equal(index.includes("agente-opcoes.js"), false);
});
