/* Agente de qualificação da LP (porta de entrada do Executive Diagnostic).
 *
 * Melhoria progressiva: a LP funciona inteira sem este arquivo. Só quando
 * /api/lp-agent/status responde ativo=true é que (1) a conversa é montada na
 * seção "Próximo passo" e (2) os CTAs deixam de abrir o login do portal e
 * passam a levar à conversa. Com o agente desligado, ou se o status falhar,
 * nada muda na página.
 *
 * Tudo que aparece na tela entra com textContent: nunca HTML vindo do servidor
 * ou do visitante.
 */
(function () {
  "use strict";

  var ENDPOINT = "/api/lp-agent";
  var STATUS = "/api/lp-agent/status";
  var CHAVE_SESSAO = "tse_lp_agente_sessao";
  var PORTAL = "https://app.tshapedexecutive.com.br";
  var MAX = 1000;

  // Texto da seção quando a conversa é a porta. Aprovado em 19/12/2026.
  var COPY = {
    titulo: "Um passo só: uma conversa curta.",
    lead: "Algumas perguntas sobre a sua cadeira atual e a próxima. No fim, fica claro se o Executive Diagnostic™ faz sentido agora.",
    cta: "Começar a conversa",
    passos: ["Conversa de qualificação.", "Executive Diagnostic™ e leitura nos quatro pilares.", "Decisão sobre entrar no programa."],
  };

  // Faixas mostradas como botões na pergunta 6 (remuneração de hoje).
  // O texto do botão vai como resposta do visitante; o agente enquadra.
  var TOTAL_ETAPAS = 7;
  var FAIXAS = {
    6: ["Até R$ 5 mil", "R$ 5 a 10 mil", "R$ 10 a 15 mil", "R$ 15 a 20 mil", "R$ 20 a 30 mil", "Acima de R$ 30 mil", "Prefiro não informar"],
  };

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

  function paragrafos(alvo, texto, classe) {
    String(texto).split(/\n{2,}/).forEach(function (p) {
      if (p.trim()) alvo.appendChild(el("p", classe, p.trim()));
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
    paragrafos(abertura, status.abertura);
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

    // Instrução visível: o campo desabilitado sozinho não explica o que falta.
    var dica = el("p", "tse-ag-dica", "Para responder, marque o aceite acima.");
    dica.id = "tse-ag-dica";
    caixa.appendChild(dica);

    var opcoes = el("div", "tse-ag-opcoes");
    opcoes.setAttribute("role", "group");
    opcoes.setAttribute("aria-label", "Opções de faixa");
    opcoes.hidden = true;
    caixa.appendChild(opcoes);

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
    var etapaInformada = false;
    var pctAtual = 0;

    // O progresso nunca anda para trás: se o agente repetir uma pergunta, a
    // barra fica onde estava.
    function progresso(etapa, concluida) {
      etapaInformada = typeof etapa === "number" && etapa >= 1 && etapa <= TOTAL_ETAPAS;
      if (etapaInformada) etapaAtual = etapa;
      var pct = concluida ? 100 : etapaAtual ? Math.round(((etapaAtual - 1) / TOTAL_ETAPAS) * 100) : 0;
      if (pct > pctAtual) pctAtual = pct;
      progBarra.style.width = pctAtual + "%";
      progPct.textContent = pctAtual + "%";
      progTrilho.setAttribute("aria-valuenow", String(pctAtual));
      progTexto.textContent = concluida
        ? "Conversa concluída"
        : etapaAtual ? "Pergunta " + etapaAtual + " de " + TOTAL_ETAPAS : "Início";
    }

    function mostrarOpcoes() {
      // Só com a etapa confirmada neste turno: botão de pergunta antiga confunde.
      var lista = !encerrado && !aguardando && etapaInformada ? FAIXAS[etapaAtual] : null;
      opcoes.textContent = "";
      opcoes.hidden = !lista;
      if (!lista) return;
      lista.forEach(function (rotulo) {
        var b = el("button", "tse-ag-opcao", rotulo);
        b.type = "button";
        b.addEventListener("click", function () {
          campo.value = rotulo;
          form.requestSubmit ? form.requestSubmit() : enviar.click();
        });
        opcoes.appendChild(b);
      });
    }

    function atualizar() {
      var pode = (aceite.checked || aceiteDado) && !encerrado && !aguardando;
      campo.disabled = !pode;
      enviar.disabled = !pode;
      dica.hidden = aceite.checked || aceiteDado;
      campo.placeholder = encerrado
        ? "Conversa encerrada"
        : aceite.checked || aceiteDado ? "Escreva sua resposta" : "Marque o aceite acima para responder";
    }

    function adicionar(papel, texto) {
      var m = el("div", "tse-ag-msg tse-ag-" + papel);
      paragrafos(m, texto);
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
        var link = el("a", "btn btn-fill tse-ag-contato",
          c.tipo === "agendamento" ? "Agendar o Executive Diagnostic™" : "Falar com a mentoria no WhatsApp");
        link.href = c.url;
        link.target = "_blank";
        link.rel = "noopener";
        link.addEventListener("click", function () {
          disparar("lp_cta_agendar_clicado", { tipo: c.tipo });
        });
        log.appendChild(link);
      } else if (desfecho === "qualificado") {
        adicionar("agente", temEmail
          ? "A mentoria entra em contato pelo e-mail informado, em até 24 horas úteis."
          : "Para a mentoria retornar, escreva para contato@tshapedexecutive.com.br.");
      }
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
      if (conversa.encerrada) finalizar(conversa.desfecho, conversa.contato, conversa.temEmail);
      atualizar();
      mostrarOpcoes();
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
      var texto = campo.value.trim();
      if (!texto || encerrado || aguardando) return;
      erro.textContent = "";

      if (!iniciou) {
        iniciou = true;
        aceiteDado = true;
        aceiteRotulo.hidden = true;
        disparar("lp_chat_iniciado");
      }

      var balao = adicionar("visitante", texto);
      campo.value = "";
      aguardando = true;
      atualizar();
      mostrarOpcoes();
      var espera = adicionar("agente tse-ag-espera", "…");

      function falhou(msg) {
        // A mensagem volta para o campo: nada se perde.
        if (balao.parentNode) log.removeChild(balao);
        campo.value = texto;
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
            mostrarOpcoes();
            campo.focus();
            return;
          }
          var resposta = res.corpo;
          adicionar("agente", resposta.texto);

          progresso(resposta.etapa, resposta.encerrado === true);

          if (resposta.encerrado) {
            // Sem o desfecho: o que a pessoa foi classificada como não vai a pixel.
            disparar("lp_qualificacao_concluida");
            finalizar(resposta.desfecho, resposta.contato, resposta.temEmail);
          }
          atualizar();
          mostrarOpcoes();
          if (!encerrado && !FAIXAS[etapaAtual]) campo.focus();
        })
        .catch(function () {
          if (espera.parentNode) log.removeChild(espera);
          aguardando = false;
          falhou("Sem conexão. Tente de novo.");
          atualizar();
          mostrarOpcoes();
          campo.focus();
        });
    });

    retomar(status.conversa);

    return caixa;
  }

  // A seção "Próximo passo" passa a ter a conversa como passo único, e todos os
  // CTAs que abriam o login do portal passam a levar até ela.
  function acomodar(status) {
    var secao = document.getElementById("proximo");
    var raiz = document.getElementById("tse-agente-raiz");
    if (!secao || !raiz) return;

    raiz.appendChild(montar(status));
    secao.classList.add("tse-on");

    var h2 = secao.querySelector(".h2");
    var lead = secao.querySelector(".lead");
    if (h2) h2.textContent = COPY.titulo;
    if (lead) lead.textContent = COPY.lead;
    var itens = secao.querySelectorAll("ol li");
    COPY.passos.forEach(function (t, i) {
      if (!itens[i]) return;
      var b = itens[i].querySelector("b");
      itens[i].textContent = "";
      if (b) itens[i].appendChild(b);
      itens[i].appendChild(document.createTextNode(t));
    });

    // Os três passos sobem para a coluna do texto: a conversa fica sozinha na
    // outra coluna e, no celular, vem logo depois da explicação.
    var lista = secao.querySelector("ol");
    var colunaTexto = secao.querySelector(".nx > div");
    if (lista && colunaTexto && !colunaTexto.contains(lista)) colunaTexto.appendChild(lista);

    [].forEach.call(document.querySelectorAll('a.btn[href^="' + PORTAL + '"], .nav a.btn[href="#proximo"]'), function (a) {
      if (raiz.contains(a)) return;
      a.setAttribute("href", "#conversa");
      a.removeAttribute("target");
      a.removeAttribute("rel");
      a.textContent = COPY.cta;
      a.addEventListener("click", function () { disparar("cta_conversa"); });
    });

    // No celular, a barra fixa de CTA cobriria o campo de resposta.
    var barra = document.getElementById("mcta");
    if (barra && "IntersectionObserver" in window) {
      new IntersectionObserver(function (es) {
        barra.classList.toggle("tse-oculta", es[0].isIntersecting);
      }, { threshold: 0.15 }).observe(raiz);
    }
  }

  // Só lê a sessão que já existe; quem ainda não conversou não ganha uma só por abrir a página.
  function sessaoGuardada() {
    try { return sessionStorage.getItem(CHAVE_SESSAO); } catch (e) { return null; }
  }

  function iniciar() {
    var id = sessaoGuardada();
    fetch(id ? STATUS + "?sessionId=" + encodeURIComponent(id) : STATUS, { cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (status) {
        if (status && status.ativo === true && status.abertura && status.aviso) acomodar(status);
      })
      .catch(function () { /* sem status, a LP segue como está */ });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar);
  else iniciar();
})();
