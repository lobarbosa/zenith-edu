/* Agente de qualificação da LP (porta de entrada do Executive Diagnostic).
 *
 * Melhoria progressiva: a LP funciona inteira sem este arquivo. Só quando
 * /api/lp-agent/status responde ativo=true é que os CTAs da LP deixam de abrir
 * o login do portal e passam a levar à página /conversa, onde a conversa roda
 * (conselho de 19/12, 5 a 0: a versão embutida na LP não é a que entra no ar).
 * Com o agente desligado, ou se o status falhar, nada muda na LP. Na página
 * /conversa (html[data-tse-conversa]) o mesmo script monta a conversa, e, se o
 * agente estiver desligado ou indisponível, mostra o CTA do portal.
 *
 * Tudo que aparece na tela entra com textContent: nunca HTML vindo do servidor
 * ou do visitante.
 */
(function () {
  "use strict";

  var ENDPOINT = "/api/lp-agent";
  var STATUS = "/api/lp-agent/status";
  var PAGINA = "/conversa";
  var CHAVE_SESSAO = "tse_lp_agente_sessao";
  var PORTAL = "https://app.tshapedexecutive.com.br";
  var MAX = 1000;

  // Texto da seção quando a conversa é a porta. Aprovado em 19/12/2026.
  var COPY = {
    titulo: "Um passo só: uma conversa curta.",
    lead: "Algumas perguntas sobre a sua cadeira atual e a próxima. No fim, fica claro se o Executive Diagnostic™ faz sentido agora.",
    cta: "Começar a conversa",
    como: "Uma conversa curta, em uma página própria. Leva poucos minutos.",
    passos: ["Conversa de qualificação.", "Executive Diagnostic™ e leitura nos quatro pilares.", "Decisão sobre entrar no programa."],
  };

  var TOTAL_ETAPAS = 6;

  function sessionId() {
    var id = null;
    try { id = sessionStorage.getItem(CHAVE_SESSAO); } catch (e) { /* bloqueado */ }
    if (!id) {
      id = window.crypto && crypto.randomUUID ? crypto.randomUUID() : uuidSimples();
      try { sessionStorage.setItem(CHAVE_SESSAO, id); } catch (e) { /* segue em memória */ }
    }
    return id;
  }
  var idEmMemoria = null;
  function idDaSessao() { return idEmMemoria || (idEmMemoria = sessionId()); }

  function uuidSimples() {
    var s = "";
    for (var i = 0; i < 32; i++) s += Math.floor(Math.random() * 16).toString(16);
    return s.slice(0, 8) + "-" + s.slice(8, 12) + "-4" + s.slice(13, 16) + "-8" + s.slice(17, 20) + "-" + s.slice(20, 32);
  }

  function el(tag, classe, texto) {
    var n = document.createElement(tag);
    if (classe) n.className = classe;
    if (texto != null) n.textContent = texto;
    return n;
  }

  // Usa o tseTrack da própria LP: respeita o aceite de cookies de medição.
  function disparar(nome, params) {
    try { if (typeof window.tseTrack === "function") window.tseTrack(nome, params || {}); } catch (e) { /* medição não derruba a conversa */ }
  }

  // UTMs da visita, no formato que a LP já guarda (tse_origem).
  function origemDaVisita() {
    var guardada = null;
    try {
      var o = JSON.parse(localStorage.getItem("tse_origem") || "null");
      if (o && o.exp > Date.now()) guardada = o;
    } catch (e) { /* sem armazenamento */ }
    var q = new URLSearchParams(location.search);
    var agora = q.get("utm_source")
      ? {
          source: q.get("utm_source") || undefined,
          medium: q.get("utm_medium") || undefined,
          campaign: q.get("utm_campaign") || undefined,
          content: q.get("utm_content") || undefined,
          term: q.get("utm_term") || undefined,
        }
      : null;
    var first = (guardada && guardada.first) || agora;
    var last = agora || (guardada && guardada.last) || null;
    if (!first && !last) return null;
    return { first: first || null, last: last };
  }

  // Com destacar, o parágrafo que faz uma pergunta ganha destaque: é o que a
  // pessoa precisa responder, e não pode se perder no meio do texto.
  function paragrafos(alvo, texto, classe, destacar) {
    String(texto).split(/\n{2,}/).forEach(function (p) {
      if (!p.trim()) return;
      var pergunta = destacar && p.indexOf("?") !== -1;
      alvo.appendChild(el("p", pergunta ? (classe ? classe + " " : "") + "tse-ag-pergunta" : classe, p.trim()));
    });
  }

  function montar(status) {
    var caixa = el("div", "tse-ag");
    caixa.setAttribute("role", "region");
    caixa.setAttribute("aria-label", "Conversa de qualificação");

    var topo = el("div", "tse-ag-topo");
    topo.appendChild(el("span", "lbl", "Conversa de qualificação"));
    topo.appendChild(el("span", "tse-ag-ia", "Assistente de IA"));
    caixa.appendChild(topo);

    var prog = el("div", "tse-ag-prog");
    var progTexto = el("span", "tse-ag-prog-texto", "Início");
    var progPct = el("span", "tse-ag-prog-pct", "0%");
    var progTrilho = el("div", "tse-ag-prog-trilho");
    progTrilho.setAttribute("role", "progressbar");
    progTrilho.setAttribute("aria-label", "Progresso da conversa");
    progTrilho.setAttribute("aria-valuemin", "0");
    progTrilho.setAttribute("aria-valuemax", "100");
    progTrilho.setAttribute("aria-valuenow", "0");
    var progBarra = el("span", "tse-ag-prog-barra");
    progTrilho.appendChild(progBarra);
    prog.appendChild(progTexto);
    prog.appendChild(progPct);
    prog.appendChild(progTrilho);
    caixa.appendChild(prog);

    var log = el("div", "tse-ag-log");
    log.setAttribute("role", "log");
    log.setAttribute("aria-live", "polite");
    log.tabIndex = 0;
    caixa.appendChild(log);

    var abertura = el("div", "tse-ag-msg tse-ag-agente");
    paragrafos(abertura, status.abertura, null, true);
    log.appendChild(abertura);

    var detalhes = el("details", "tse-ag-priv");
    detalhes.appendChild(el("summary", null, "Aviso de privacidade completo"));
    paragrafos(detalhes, status.aviso);
    caixa.appendChild(detalhes);

    var aceiteRotulo = el("label", "tse-ag-aceite");
    var aceite = el("input");
    aceite.type = "checkbox";
    aceiteRotulo.appendChild(aceite);
    aceiteRotulo.appendChild(el("span", null, "Li o aviso de privacidade e concordo com o registro desta conversa."));
    caixa.appendChild(aceiteRotulo);

    var opcoes = el("div", "tse-ag-opcoes");
    opcoes.setAttribute("role", "group");
    opcoes.setAttribute("aria-label", "Respostas rápidas");
    opcoes.hidden = true;
    caixa.appendChild(opcoes);

    // Instrução visível: o campo desabilitado sozinho não explica o que falta.
    var dica = el("p", "tse-ag-dica", "Para responder, marque o aceite acima.");
    dica.id = "tse-ag-dica";
    caixa.appendChild(dica);

    var form = el("form", "tse-ag-form");
    var campo = el("textarea", "tse-ag-campo");
    campo.rows = 2;
    campo.maxLength = MAX;
    campo.placeholder = "Marque o aceite acima para responder";
    campo.setAttribute("aria-label", "Sua resposta");
    campo.setAttribute("aria-describedby", "tse-ag-dica");
    campo.disabled = true;
    var enviar = el("button", "btn btn-fill tse-ag-enviar", "Enviar");
    enviar.type = "submit";
    enviar.disabled = true;
    form.appendChild(campo);
    form.appendChild(enviar);
    caixa.appendChild(form);

    var erro = el("p", "tse-ag-erro");
    erro.setAttribute("role", "alert");
    caixa.appendChild(erro);

    var rodape = el("p", "tse-ag-rodape");
    rodape.appendChild(document.createTextNode("Já tem acesso? "));
    var entrar = el("a", null, "Entrar no portal");
    entrar.href = PORTAL + "/login";
    entrar.target = "_blank";
    entrar.rel = "noopener";
    rodape.appendChild(entrar);
    caixa.appendChild(rodape);

    var encerrado = false;
    var iniciou = false;
    var aceiteDado = false;
    var aguardando = false;
    var etapaAtual = 0;
    var pctAtual = 0;
    // Respostas rápidas: a pergunta que o agente fez por último, o último texto
    // do visitante e a pergunta a que ele já respondeu.
    var etapaPergunta = null;
    var ultimaTexto = null;
    var respondida = null;

    // O progresso nunca anda para trás: se o agente repetir uma pergunta, a
    // barra fica onde estava.
    function progresso(etapa, concluida) {
      if (typeof etapa === "number" && etapa >= 1 && etapa <= TOTAL_ETAPAS) etapaAtual = etapa;
      var pct = concluida ? 100 : etapaAtual ? Math.round(((etapaAtual - 1) / TOTAL_ETAPAS) * 100) : 0;
      if (pct > pctAtual) pctAtual = pct;
      progBarra.style.width = pctAtual + "%";
      progPct.textContent = pctAtual + "%";
      progTrilho.setAttribute("aria-valuenow", String(pctAtual));
      progTexto.textContent = concluida
        ? "Conversa concluída"
        : etapaAtual ? "Pergunta " + etapaAtual + " de " + TOTAL_ETAPAS : "Início";
    }

    function atualizar() {
      var pode = (aceite.checked || aceiteDado) && !encerrado && !aguardando;
      campo.disabled = !pode;
      enviar.disabled = !pode;
      dica.hidden = aceite.checked || aceiteDado;
      campo.placeholder = encerrado
        ? "Conversa encerrada"
        : aceite.checked || aceiteDado ? "Escreva sua resposta" : "Marque o aceite acima para responder";
      renderOpcoes();
    }

    // Botões de 1 toque, só para a pergunta atual. O campo continua livre.
    function renderOpcoes() {
      var pode = (aceite.checked || aceiteDado) && !encerrado && !aguardando;
      var lista = window.tseOpcoes
        ? window.tseOpcoes.opcoesDaVez({ iniciou: iniciou, encerrado: encerrado, pode: pode, etapa: etapaPergunta, ultima: ultimaTexto, respondida: respondida })
        : [];
      opcoes.textContent = "";
      lista.forEach(function (texto) {
        var botao = el("button", "tse-ag-chip", texto);
        botao.type = "button";
        botao.addEventListener("click", function () { enviarTexto(texto, false); });
        opcoes.appendChild(botao);
      });
      opcoes.hidden = lista.length === 0;
    }

    function adicionar(papel, texto) {
      var m = el("div", "tse-ag-msg tse-ag-" + papel);
      paragrafos(m, texto, null, papel === "agente");
      log.appendChild(m);
      log.scrollTop = log.scrollHeight;
      return m;
    }

    // Fim da conversa: o link de contato do qualificado, ou a orientação sem link.
    // Usado ao concluir e ao retomar uma conversa já encerrada.
    function finalizar(desfecho, contato, temEmail) {
      encerrado = true;
      var c = contato;
      if (c && typeof c.url === "string" && c.url.indexOf("https://") === 0) {
        var link = el("a", "btn btn-fill tse-ag-contato", "Agendar o Executive Diagnostic™");
        link.href = c.url;
        link.target = "_blank";
        link.rel = "noopener";
        link.addEventListener("click", function () {
          disparar("lp_cta_agendar_clicado", { tipo: c.tipo });
          disparar("close_convert_lead", { tipo: c.tipo });
        });
        log.appendChild(link);
      }
      // O qualificado sempre vê o prazo de resposta: decisão do Leo (18/12).
      if (desfecho === "qualificado") {
        adicionar("agente", temEmail
          ? "A mentoria responde pelo e-mail informado em até 24 horas úteis."
          : "Para a mentoria retornar, escreva para contato@tshapedexecutive.com.br. A resposta vem em até 24 horas úteis.");
      }
      // Depois do desfecho a pessoa pode conhecer o programa inteiro, que a
      // conversa não explica.
      var programa = el("a", "btn btn-line tse-ag-contato", "Conhecer o programa completo");
      programa.href = "/";
      programa.addEventListener("click", function () {
        disparar("lp_ver_programa_clicado", { origem: "conversa_encerrada" });
      });
      log.appendChild(programa);
      log.scrollTop = log.scrollHeight;
    }

    // Retomada: a conversa guardada no servidor volta à tela depois de recarregar.
    function retomar(conversa) {
      if (!conversa || !conversa.mensagens || !(conversa.mensagens.length || conversa.encerrada)) return;
      iniciou = true;
      aceiteDado = true;
      aceiteRotulo.hidden = true;
      conversa.mensagens.forEach(function (m) {
        adicionar(m.role === "user" ? "visitante" : "agente", m.content);
      });
      progresso(conversa.etapa, conversa.encerrada === true);
      var ultimaDoVisitante = null;
      conversa.mensagens.forEach(function (m) { if (m.role === "user") ultimaDoVisitante = m.content; });
      var ultimaMsg = conversa.mensagens[conversa.mensagens.length - 1];
      etapaPergunta = typeof conversa.etapa === "number" ? conversa.etapa : null;
      ultimaTexto = ultimaDoVisitante;
      // Se a última fala é do visitante, ele já respondeu à pergunta atual.
      respondida = ultimaMsg && ultimaMsg.role === "user" ? etapaPergunta : null;
      if (conversa.encerrada) finalizar(conversa.desfecho, conversa.contato, conversa.temEmail);
      atualizar();
    }

    aceite.addEventListener("change", function () {
      atualizar();
      if (aceite.checked) campo.focus();
    });

    campo.addEventListener("keydown", function (ev) {
      if (ev.key === "Enter" && !ev.shiftKey && !ev.isComposing) {
        ev.preventDefault();
        form.requestSubmit ? form.requestSubmit() : enviar.click();
      }
    });

    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      enviarTexto(campo.value.trim(), true);
    });

    // O envio do campo e o toque num botão passam por aqui: um toque avança a
    // conversa sem Enter.
    function enviarTexto(texto, daCaixa) {
      if (!texto || encerrado || aguardando) return;
      erro.textContent = "";

      if (!iniciou) {
        iniciou = true;
        aceiteDado = true;
        aceiteRotulo.hidden = true;
        disparar("lp_chat_iniciado");
      }

      var anterior = { respondida: respondida, ultima: ultimaTexto };
      respondida = etapaPergunta;
      ultimaTexto = texto;
      var balao = adicionar("visitante", texto);
      if (daCaixa) campo.value = "";
      aguardando = true;
      atualizar();
      var espera = adicionar("agente tse-ag-espera", "…");

      function falhou(msg) {
        // A mensagem volta para o campo: nada se perde.
        if (balao.parentNode) log.removeChild(balao);
        if (daCaixa) campo.value = texto;
        respondida = anterior.respondida;
        ultimaTexto = anterior.ultima;
        erro.textContent = msg;
      }

      fetch(ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: idDaSessao(),
          aceite: aceiteDado,
          mensagem: texto,
          origem: origemDaVisita(),
        }),
      })
        .then(function (r) {
          return r.json().catch(function () { return {}; }).then(function (j) { return { ok: r.ok, corpo: j }; });
        })
        .then(function (res) {
          log.removeChild(espera);
          aguardando = false;
          if (!res.ok || typeof res.corpo.texto !== "string") {
            falhou(res.corpo.erro || "Não consegui responder agora. Tente de novo.");
            atualizar();
                  campo.focus();
            return;
          }
          var resposta = res.corpo;
          adicionar("agente", resposta.texto);

          progresso(resposta.etapa, resposta.encerrado === true);
          etapaPergunta = typeof resposta.etapa === "number" ? resposta.etapa : null;

          if (resposta.encerrado) {
            // Sem o desfecho: o que a pessoa foi classificada como não vai a pixel.
            disparar("lp_qualificacao_concluida");
            // Só o qualificado vira key event: o GA4 conta conversão de quem é qualificado, não de toda conversa concluída.
            if (resposta.desfecho === "qualificado") disparar("qualify_lead");
            finalizar(resposta.desfecho, resposta.contato, resposta.temEmail);
          }
          atualizar();
              if (!encerrado) campo.focus();
        })
        .catch(function () {
          if (espera.parentNode) log.removeChild(espera);
          aguardando = false;
          falhou("Sem conexão. Tente de novo.");
          atualizar();
              campo.focus();
        });
    }

    retomar(status.conversa);

    return caixa;
  }

  // Na LP: a seção "Próximo passo" troca o texto, e todos os CTAs que abriam o
  // login do portal passam a levar à página da conversa, com as UTMs da visita.
  // A conversa em si não mora aqui.
  function acomodar() {
    var secao = document.getElementById("proximo");
    if (secao) {
      var h2 = secao.querySelector(".h2");
      var lead = secao.querySelector(".lead");
      var como = secao.querySelector(".how");
      if (h2) h2.textContent = COPY.titulo;
      if (lead) lead.textContent = COPY.lead;
      if (como) como.textContent = COPY.como;
      var itens = secao.querySelectorAll("ol li");
      COPY.passos.forEach(function (t, i) {
        if (!itens[i]) return;
        var b = itens[i].querySelector("b");
        itens[i].textContent = "";
        if (b) itens[i].appendChild(b);
        itens[i].appendChild(document.createTextNode(t));
      });
    }

    // CTAs que já apontam para a conversa (data-conversa): mantêm o próprio texto e recebem as UTMs da visita.
    [].forEach.call(document.querySelectorAll("a[data-conversa]"), function (a) {
      a.setAttribute("href", PAGINA + location.search);
      a.addEventListener("click", function () { disparar("cta_conversa"); });
    });

    [].forEach.call(document.querySelectorAll('a.btn[href^="' + PORTAL + '"], .nav a.btn[href="#proximo"]'), function (a) {
      a.setAttribute("href", PAGINA + location.search);
      // Em outra aba, como o CTA do portal: o evento de clique sai antes de a página mudar.
      a.setAttribute("target", "_blank");
      a.setAttribute("rel", "noopener");
      a.textContent = COPY.cta;
      a.addEventListener("click", function () { disparar("cta_conversa"); });
    });
  }

  // Na página /conversa: monta a conversa, ou, se o agente não estiver no ar,
  // mostra o caminho de antes (o CTA do portal).
  function paginar(status) {
    var raiz = document.getElementById("tse-agente-raiz");
    var carregando = document.getElementById("tse-carregando");
    var indisponivel = document.getElementById("tse-indisponivel");
    if (carregando) carregando.hidden = true;
    if (status && status.ativo === true && status.abertura && status.aviso && raiz) {
      raiz.appendChild(montar(status));
    } else if (indisponivel) {
      indisponivel.hidden = false;
    }
  }

  // Só lê a sessão que já existe; quem ainda não conversou não ganha uma só por abrir a página.
  function sessaoGuardada() {
    try { return sessionStorage.getItem(CHAVE_SESSAO); } catch (e) { return null; }
  }

  function iniciar() {
    var naPagina = document.documentElement.hasAttribute("data-tse-conversa");
    var id = naPagina ? sessaoGuardada() : null;
    fetch(id ? STATUS + "?sessionId=" + encodeURIComponent(id) : STATUS, { cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (status) {
        if (naPagina) paginar(status);
        else if (status && status.ativo === true) acomodar();
      })
      .catch(function () {
        // Sem status, a LP segue como está; a página da conversa mostra o CTA do portal.
        if (naPagina) paginar(null);
      });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar);
  else iniciar();
})();
