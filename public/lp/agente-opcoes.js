/* Respostas rápidas da conversa de qualificação. Só decide quais botões mostrar
 * para a pergunta atual; não envia nada e não conhece o servidor. Um toque
 * manda o texto do botão como se a pessoa tivesse digitado, então critérios,
 * desfechos e prompt continuam sendo os do servidor.
 *
 * Carregado antes de agente.js em /conversa. Os testes o executam sem DOM. */
(function (w) {
  "use strict";

  var ABERTURA = [
    "Minha carreira técnica travou",
    "Quero uma cadeira de liderança",
    "Fui preterido numa movimentação",
    "Quero mapear minha próxima cadeira",
  ];
  var CARGO = ["Engenheiro/Especialista sênior", "Tech Lead", "Staff/Principal", "Arquiteto", "Engineering Manager", "Outro"];
  var ANOS = ["Menos de 5 anos", "5 a 8 anos", "8 a 12 anos", "Mais de 12 anos"];
  var CADEIRA = ["Tech Lead", "Staff/Principal", "Arquiteto", "Engineering Manager", "Head/Diretoria", "Ainda não sei"];
  var LIDERA = ["Sim", "Não"];
  var CONTAGEM = ["1 a 5 pessoas", "6 a 15 pessoas", "Mais de 15 pessoas"];
  var TRAVA = ["Visibilidade", "Posicionamento", "Leitura de negócio", "Política interna"];
  var CONTATO = ["Prefiro não informar"];

  var POR_ETAPA = { 1: CARGO, 2: ANOS, 3: CADEIRA, 5: TRAVA, 6: CONTATO };

  // Quando o visitante responde uma destas, a próxima pergunta pede texto livre:
  // os botões saem para não repetir a lista.
  var TEXTO_LIVRE_APOS = ["Outro", "Ainda não sei", "Não"];

  // estado: { iniciou, encerrado, pode, etapa, ultima, respondida }
  //   etapa: pergunta do roteiro que o agente acabou de fazer (1 a 6), ou null
  //   ultima: último texto enviado pelo visitante
  //   respondida: etapa a que o visitante já respondeu (evita repetir os botões
  //     quando o agente pede de novo porque a resposta veio vaga)
  function opcoesDaVez(estado) {
    if (!estado.pode || estado.encerrado) return [];
    if (!estado.iniciou) return ABERTURA.slice();
    var e = estado.etapa;
    if (typeof e !== "number") return [];

    if (e === 4) {
      if (estado.ultima === "Sim") return CONTAGEM.slice();
      if (estado.ultima === "Não" || estado.respondida === 4) return [];
      return LIDERA.slice();
    }
    if (TEXTO_LIVRE_APOS.indexOf(estado.ultima) !== -1) return [];
    if (estado.respondida === e) return [];
    return POR_ETAPA[e] ? POR_ETAPA[e].slice() : [];
  }

  w.tseOpcoes = {
    opcoesDaVez: opcoesDaVez,
    ABERTURA: ABERTURA,
    CARGO: CARGO,
    ANOS: ANOS,
    CADEIRA: CADEIRA,
    LIDERA: LIDERA,
    CONTAGEM: CONTAGEM,
    TRAVA: TRAVA,
    CONTATO: CONTATO,
  };
})(typeof window !== "undefined" ? window : globalThis);
