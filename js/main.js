/* Leila Alcântara Fotografia — interações do site */
(function () {
  "use strict";
  document.documentElement.classList.add("js");
  var C = window.SITE_CONFIG || {};
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  var DIAS = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
  var pad = function (n) { return String(n).padStart(2, "0"); };
  var DIAS_LONGOS = ["domingo", "segunda-feira", "terça-feira", "quarta-feira", "quinta-feira", "sexta-feira", "sábado"];
  var MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
  var reduzMov = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  var suave = reduzMov ? "auto" : "smooth";
  // Emoji decorativo: o leitor de tela não lê
  function emo(e) { return '<span aria-hidden="true">' + e + "</span>"; }
  // Aviso para leitor de tela em links que abrem nova aba
  var NOVA_ABA = " (abre em nova aba)";
  function avisoNovaAba(a) {
    var lbl = a.getAttribute("aria-label");
    if (lbl) { if (lbl.indexOf(NOVA_ABA) < 0) a.setAttribute("aria-label", lbl + NOVA_ABA); return; }
    if (!a.querySelector(".sr-only")) a.insertAdjacentHTML("beforeend", '<span class="sr-only">' + NOVA_ABA + "</span>");
  }

  function store(key, val) {
    try {
      if (val === undefined) return sessionStorage.getItem(key);
      sessionStorage.setItem(key, val);
    } catch (e) { return null; }
  }

  // ---------- Origem do visitante (anúncio x site) ----------
  var origem = (function () {
    var p = new URLSearchParams(location.search);
    if (p.get("fbclid") || p.get("gclid") || p.get("utm_source") || p.get("utm_medium") === "paid") {
      store("la_origem", "anuncio");
    }
    return store("la_origem") || "site";
  })();
  var baseMsg = (C.mensagens && C.mensagens[origem]) || "Oi Leila! Quero saber os horários do Ensaio de Natal";

  // ---------- Meta Pixel (só carrega se houver ID) ----------
  if (C.metaPixelId) {
    !function (f, b, e, v, n, t, s) {
      if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
      if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = "2.0"; n.queue = []; t = b.createElement(e); t.async = !0;
      t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
    }(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");
    window.fbq("init", C.metaPixelId);
    window.fbq("track", "PageView");
  }
  function track(evt, data) {
    if (window.fbq) window.fbq("track", evt, data || {});
    if (window.gtag) window.gtag("event", evt, data || {});
  }

  // ---------- Links de WhatsApp / Instagram ----------
  function waUrl(msg) { return "https://wa.me/" + C.whatsapp + "?text=" + encodeURIComponent(msg); }
  // Navegador interno do Instagram/Facebook bloqueia nova aba/popup: lá o WhatsApp abre na mesma aba
  var inApp = /FBAN|FBAV|FB_IAB|Instagram|Messenger/i.test(navigator.userAgent || "");
  function openWa(url) {
    if (inApp) { location.href = url; return; }
    var w = window.open(url, "_blank", "noopener");
    if (!w) location.href = url;
  }
  var igUrl = "https://www.instagram.com/" + C.instagram + "/";

  $$(".js-ig").forEach(function (a) { a.href = igUrl; a.target = "_blank"; a.rel = "noopener"; avisoNovaAba(a); });
  $$(".js-wa").forEach(function (a) {
    var msg = a.getAttribute("data-msg") || baseMsg;
    if (a.hasAttribute("data-msg") && origem === "anuncio") msg += " (vi o anúncio)";
    a.href = waUrl(msg);
    if (!inApp) { a.target = "_blank"; a.rel = "noopener"; avisoNovaAba(a); }
    a.addEventListener("click", function () {
      track("Contact", { content_name: a.getAttribute("data-origem") || "whatsapp" });
    });
  });

  // ---------- Lotes / urgência ----------
  function parseDay(s, endOfDay) {
    var p = s.split("-").map(Number);
    return endOfDay ? new Date(p[0], p[1] - 1, p[2], 23, 59, 59) : new Date(p[0], p[1] - 1, p[2], 0, 0, 0);
  }
  function fmtDM(s) { var p = s.split("-"); return p[2] + "/" + p[1]; }
  function money(v) { return "R$ " + Number(v).toLocaleString("pt-BR", { minimumFractionDigits: 0 }); }

  var lotes = (C.lotes || []).map(function (l) {
    return Object.assign({}, l, { ini: l.de ? parseDay(l.de) : null, fim: parseDay(l.ate, true) });
  });
  function loteAtual(now) {
    for (var i = 0; i < lotes.length; i++) {
      if (now <= lotes[i].fim && (!lotes[i].ini || now >= lotes[i].ini)) return lotes[i];
    }
    return null;
  }
  function loteDoDia(d) {
    for (var i = 0; i < lotes.length; i++) {
      if (d <= lotes[i].fim && (!lotes[i].ini || d >= lotes[i].ini)) return lotes[i];
    }
    return null;
  }

  var now = new Date();
  var atual = loteAtual(now);
  var E = C.ensaio || {};

  // Cards dos lotes
  var lotesEl = $("#lotes");
  if (lotesEl) {
    lotesEl.innerHTML = lotes.map(function (l) {
      var estado = l === atual ? "is-current" : (now > l.fim ? "is-past" : "");
      var tag = l === atual ? "Aberto agora" : (now > l.fim ? "Encerrado" : "Em breve");
      var data = l.de ? fmtDM(l.de) + " a " + fmtDM(l.ate) : "até " + fmtDM(l.ate);
      var preco = l.preco
        ? '<p class="lote__price"><small>a partir de</small>' + money(l.preco) + "</p>" +
          (E.parcelas ? '<p class="lote__date">ou em até ' + E.parcelas + "x</p>" : "")
        : "";
      return '<article class="lote ' + estado + ' reveal"><span class="lote__tag">' + tag + "</span>" +
        "<h4>" + l.nome + '</h4><p class="lote__date">' + data + "</p>" + preco +
        '<p class="lote__pitch">' + (l.resumo || l.chamada) + "</p></article>";
    }).join("");
  }

  // Pacotes
  var pacotes = (C.pacotes || []).filter(function (p) { return p.preco && p.fotos; });
  // Preço que vale hoje: o da promoção, se houver
  function precoAtual(p) { return p.promo && p.promo.preco ? p.promo.preco : p.preco; }
  function temPromo(p) { return !!(p.promo && p.promo.preco && p.promo.preco < p.preco); }
  var menorPreco = pacotes.length ? Math.min.apply(null, pacotes.map(precoAtual)) : null;
  function nomePacote(p) { return p.fotos + " fotos editadas"; }
  function precoTexto(p) { return temPromo(p) ? money(precoAtual(p)) + " na condição exclusiva" : money(p.preco); }
  var pacEl = $("#pacotes");
  if (pacEl) {
    pacEl.innerHTML = pacotes.length ? pacotes.map(function (p) {
      var promo = temPromo(p);
      return '<article class="pacote' + (p.destaque ? " is-featured" : "") + (promo ? " is-promo" : "") + '">' +
        (p.destaque ? '<span class="pacote__tag">' + p.destaque + "</span>" : "") +
        (promo ? '<span class="pacote__selo" aria-hidden="true"><small>Fim da<br>temporada</small><b>' + (p.promo.selo || "Condição exclusiva") + "</b></span>" : "") +
        '<h3 class="pacote__fotos"><b>' + p.fotos + "</b> fotos editadas</h3>" +
        (promo
          ? '<p class="pacote__de">de <s>' + money(p.preco) + '</s></p><p class="pacote__price pacote__price--promo"><span class="pacote__por">por</span> ' + money(precoAtual(p)) + "</p>" +
            (p.promo.texto ? '<p class="pacote__promo">' + p.promo.texto + "</p>" : "")
          : '<p class="pacote__price">' + money(p.preco) + "</p>") +
        (E.parcelas ? '<p class="pacote__note">ou em até ' + E.parcelas + "x</p>" : "") +
        '<p class="pacote__note">' + (E.duracao ? E.duracao + " de ensaio (tempo médio)" : "Ensaio guiado") + "</p>" +
        '<a href="' + waUrl(promo
          ? baseMsg + "\n\n🎁 Quero a condição exclusiva de encerramento da temporada: " + p.fotos + " fotos editadas por " + money(precoAtual(p)) + ". Pode me explicar os detalhes?"
          : baseMsg + "\n\n📸 Pacote: " + p.fotos + " fotos editadas (" + money(p.preco) + ")") + '"' + (inApp ? "" : ' target="_blank" rel="noopener"') + ' class="btn btn--red btn--block js-pacote" data-fotos="' + p.fotos + '">' + (promo ? "Quero essa condição" : "Reservar este pacote") + (inApp ? "" : '<span class="sr-only">' + NOVA_ABA + "</span>") + "</a>" +
        "</article>";
    }).join("") : '<p class="center"><a href="' + waUrl(baseMsg) + '" target="_blank" rel="noopener" class="btn btn--red">Consultar valores no WhatsApp<span class="sr-only">' + NOVA_ABA + "</span></a></p>";
  }
  $$(".js-pacote").forEach(function (a) {
    a.addEventListener("click", function () { track("Contact", { content_name: "pacote-" + a.getAttribute("data-fotos") }); });
  });
  var vl = $("#valores-lead");
  if (vl && E.duracao) vl.textContent = "Em média " + E.duracao.replace("min", "minutos") + " de ensaio guiado no cenário de Natal, com as fotos editadas entregues antes da ceia.";
  // Topo: com promoção ativa, o preço vai junto do sinal (e o selo "A partir de" sai para não repetir)
  var pPromo = pacotes.filter(temPromo)[0];
  var heroSinal = $(".hero__sinal");
  if (pPromo && heroSinal) {
    heroSinal.innerHTML = emo("🎁") + ' <span class="hero__de">' + money(pPromo.preco) + "</span> <strong>" + pPromo.fotos + " fotos por " + money(precoAtual(pPromo)) + "</strong> em condição de fim de temporada." +
      (E.sinal ? "<br>Reserve sua data com só <strong>" + money(E.sinal) + " de sinal</strong>." : "");
  } else if (menorPreco) {
    var chips = $(".hero__chips");
    var c = document.createElement("span");
    c.className = "chip chip--glass";
    c.innerHTML = emo("💛") + " A partir de " + money(menorPreco);
    chips.insertBefore(c, chips.children[1]);
  }

  // O que inclui
  var inclui = $("#inclui");
  if (inclui) {
    var itens = [
      E.duracao ? E.duracao + " de ensaio guiado" : "Ensaio guiado do início ao fim",
      pacotes.length ? pacotes.map(function (p) { return p.fotos; }).join(" ou ") + " fotos editadas" : "Fotos editadas em alta resolução",
      "Cenário de Natal exclusivo",
      "Consultoria de look",
      "Entrega antes do Natal"
    ];
    if (E.sinal) itens.push("Reserva com sinal de " + money(E.sinal));
    if (E.parcelas) itens.push("Parcelamento em até " + E.parcelas + "x");
    inclui.innerHTML = itens.map(function (t) { return "<li>" + t + "</li>"; }).join("");
  }

  // Chips e textos de urgência
  var chipLote = $("#chip-lote"), chipVagas = $("#chip-vagas"), topText = $("#topbar-text");
  if (E.vagasRestantes) {
    chipVagas.hidden = false;
    chipVagas.classList.add("chip--hot");
    chipVagas.innerHTML = emo("🔥") + " Restam " + E.vagasRestantes + " horários";
  }
  var fp = $("#faq-preco");
  if (fp && pacotes.length) {
    fp.textContent = "É a foto que você vai olhar por 20 anos, em todos os Natais. São " + pacotes.length + " opções: " +
      pacotes.map(function (p) { return p.fotos + " fotos " + (temPromo(p) ? "de " + money(p.preco) + " por " + money(precoAtual(p)) + " (condição exclusiva de encerramento da temporada)" : "por " + money(p.preco)); }).join(" ou ") +
      (E.parcelas ? ", com parcelamento em até " + E.parcelas + "x" : "") + "." +
      (E.sinal ? " Para reservar a data é só um sinal de " + money(E.sinal) + ", e o restante fica para o dia do ensaio." : "");
  }

  var cdLabel = $("#countdown-label");
  if (atual) {
    chipLote.innerHTML = emo("🎄") + " " + (atual.id === "expresso" ? "Encaixe expresso até " : "Entrega antes do Natal: agende até ") + fmtDM(atual.ate);
    cdLabel.textContent = atual.contagem || "Termina em";
    var alertEl = $("#booking-alert span:not([aria-hidden])");
    if (alertEl) alertEl.textContent = atual.chamada + (E.vagasRestantes ? " Restam " + E.vagasRestantes + " horários." : "");
  } else {
    chipLote.innerHTML = emo("🎄") + " Agenda de Natal 2026 encerrada";
    $("#countdown").hidden = true;
    topText.textContent = "Agenda de Natal encerrada · entre na lista de espera para o ensaio de família em janeiro";
    var fs = $("#final-sub");
    if (fs) fs.textContent = "Perdeu o Natal? Me chama para entrar na lista do ensaio de família de janeiro.";
  }

  // Contagem regressiva
  function tick() {
    if (!atual) return;
    var diff = Math.max(0, atual.fim - new Date());
    var d = Math.floor(diff / 864e5), h = Math.floor(diff / 36e5) % 24, m = Math.floor(diff / 6e4) % 60, s = Math.floor(diff / 1e3) % 60;
    $("#cd-d").textContent = pad(d); $("#cd-h").textContent = pad(h);
    $("#cd-m").textContent = pad(m); $("#cd-s").textContent = pad(s);
    var resto = d > 0 ? d + "d " + pad(h) + "h " + pad(m) + "min" : pad(h) + "h " + pad(m) + "min " + pad(s) + "s";
    topText.textContent = (atual.topo || "Agenda de Natal: faltam") + " " + resto + (E.vagasRestantes ? " · restam " + E.vagasRestantes + " horários" : "");
    if (diff === 0) location.reload();
  }
  tick();
  setInterval(tick, 1000);

  // ---------- Agendamento ----------
  var form = $("#booking-form");
  if (form) {
    var datesEl = $("#dates"), perEl = $("#periodos"), flex = $("#flex-date");
    var state = { data: null, periodo: null, quem: [] };
    var hoje = new Date(); hoje.setHours(0, 0, 0, 0);
    var ultimo = parseDay(C.ultimoDiaAgenda || "2026-12-22");
    var html = "";
    for (var d = new Date(hoje); d <= ultimo; d.setDate(d.getDate() + 1)) {
      var l = loteDoDia(new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12));
      var mark = d.getTime() === hoje.getTime() ? "hoje" : (l && l.id === "expresso" ? "expresso" : "");
      var label = DIAS[d.getDay()] + ", " + pad(d.getDate()) + "/" + pad(d.getMonth() + 1);
      var nomeData = DIAS_LONGOS[d.getDay()] + ", " + d.getDate() + " de " + MESES[d.getMonth()] + (mark === "hoje" ? ", hoje" : (mark === "expresso" ? ", encaixe expresso" : ""));
      html += '<button type="button" class="date" role="radio" aria-checked="false" aria-label="' + nomeData + '" data-v="' + label + '">' +
        "<small>" + DIAS[d.getDay()] + "</small><b>" + pad(d.getDate()) + "</b><i>" + (mark || "&nbsp;") + "</i></button>";
    }
    datesEl.innerHTML = html || '<p class="form__note">Agenda de Natal encerrada. Me chame para a lista de janeiro.</p>';

    perEl.innerHTML = (C.periodos || []).map(function (p) {
      return '<button type="button" class="pill" role="radio" aria-checked="false" data-v="' + p + '">' + p + "</button>";
    }).join("");

    // Grupo de rádio acessível: só a opção marcada (ou a primeira) entra no Tab; setas trocam a escolha
    var erro = $("#erro-data"), erroTxt = erro ? erro.textContent : "";
    function esconderErro() { if (erro) erro.hidden = true; }
    function roving(container) {
      var itens = $$("[data-v]", container);
      if (container.getAttribute("aria-disabled") === "true") { itens.forEach(function (x) { x.tabIndex = -1; }); return; }
      var marcado = itens.filter(function (x) { return x.getAttribute("aria-checked") === "true"; })[0] || itens[0];
      itens.forEach(function (x) { x.tabIndex = x === marcado ? 0 : -1; });
    }
    function radio(container, key) {
      function marcar(b, foco) {
        $$("[data-v]", container).forEach(function (x) { x.setAttribute("aria-checked", "false"); x.tabIndex = -1; });
        b.setAttribute("aria-checked", "true");
        b.tabIndex = 0;
        if (foco) b.focus();
        state[key] = b.getAttribute("data-v");
        if (key === "data") esconderErro();
        render();
      }
      container.addEventListener("click", function (e) {
        var b = e.target.closest("[data-v]"); if (!b) return;
        marcar(b, false);
      });
      container.addEventListener("keydown", function (e) {
        var itens = $$("[data-v]", container), i = itens.indexOf(document.activeElement);
        if (i < 0) return;
        var passo = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
        var alvo = null;
        if (passo) alvo = itens[(i + passo + itens.length) % itens.length];
        else if (e.key === "Home") alvo = itens[0];
        else if (e.key === "End") alvo = itens[itens.length - 1];
        if (!alvo) return;
        e.preventDefault();
        marcar(alvo, true);
      });
      roving(container);
    }
    var pkgEl = $("#pacote-escolha");
    pkgEl.innerHTML = pacotes.map(function (p) {
      return '<button type="button" class="pill" role="radio" aria-checked="false" data-v="' + nomePacote(p) + " (" + precoTexto(p) + ')" data-fotos="' + p.fotos + '">' +
        "<b>" + p.fotos + " fotos</b> · " + (temPromo(p) ? "<s>" + money(p.preco) + "</s> " : "") + money(precoAtual(p)) + "</button>";
    }).join("") + '<button type="button" class="pill" role="radio" aria-checked="false" data-v="ainda estou em dúvida">Ainda estou em dúvida</button>';

    radio(datesEl, "data");
    radio(perEl, "periodo");
    radio(pkgEl, "pacote");

    // "Quero esse" nos cards de pacote já marca a opção no agendamento
    $$(".js-pick").forEach(function (a) {
      a.addEventListener("click", function () {
        var b = $('[data-fotos="' + a.getAttribute("data-fotos") + '"]', pkgEl);
        if (b) b.click();
      });
    });

    flex.addEventListener("change", function () {
      datesEl.classList.toggle("is-disabled", flex.checked);
      datesEl.setAttribute("aria-disabled", String(flex.checked));
      roving(datesEl);
      if (flex.checked) esconderErro();
      render();
    });

    $("#quem").addEventListener("click", function (e) {
      var b = e.target.closest(".pill"); if (!b) return;
      var on = b.getAttribute("aria-pressed") !== "true";
      b.setAttribute("aria-pressed", String(on));
      var v = b.getAttribute("data-v");
      state.quem = on ? state.quem.concat(v) : state.quem.filter(function (x) { return x !== v; });
      render();
    });

    var pessoas = $("#pessoas");
    $$(".stepper button").forEach(function (b) {
      b.addEventListener("click", function () {
        var n = Math.min(20, Math.max(1, (parseInt(pessoas.value, 10) || 1) + Number(b.getAttribute("data-step"))));
        pessoas.value = n; render();
      });
    });
    ["#pessoas", "#idades", "#nome"].forEach(function (s) { $(s).addEventListener("input", render); });

    function msg() {
      var nome = $("#nome").value.trim();
      var lines = [];
      lines.push(baseMsg + (nome ? " Meu nome é " + nome + "." : ""));
      lines.push("");
      lines.push("📅 Data: " + (flex.checked ? "tenho flexibilidade" : (state.data || "a combinar")));
      lines.push("🕐 Período: " + (state.periodo || "a combinar"));
      if (state.quem.length) lines.push("👨‍👩‍👧 Quem vai: " + state.quem.join(", "));
      lines.push("👥 Pessoas: " + (pessoas.value || "?"));
      var idades = $("#idades").value.trim();
      if (idades) lines.push("🧒 Idade das crianças: " + idades);
      if (state.pacote) lines.push("📸 Pacote: " + state.pacote);
      return lines.join("\n");
    }
    function render() { $("#preview-msg").textContent = msg(); }
    render();

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!state.data && !flex.checked) {
        // Erro em texto (anunciado pelo leitor de tela) e foco no grupo de datas
        if (erro) {
          erro.textContent = "";
          erro.hidden = false;
          setTimeout(function () { erro.textContent = erroTxt; }, 60);
        }
        datesEl.classList.remove("shake"); void datesEl.offsetWidth; datesEl.classList.add("shake");
        var alvo = $('[data-v][tabindex="0"]', datesEl) || $("[data-v]", datesEl);
        if (alvo) alvo.focus({ preventScroll: true });
        datesEl.scrollIntoView({ behavior: suave, block: "center" });
        return;
      }
      track("Lead", { content_name: "agendamento-site" });
      openWa(waUrl(msg()));
    });
  }

  // ---------- Header, menu, barra mobile ----------
  var header = $("#header"), burger = $("#burger"), nav = $("#nav"), mbar = $("#mbar"), hero = $(".hero");
  // A barra do celular some enquanto o formulário está na tela (não duplica o botão de envio)
  function formNaTela() {
    if (!form) return false;
    var r = form.getBoundingClientRect();
    return r.top < window.innerHeight && r.bottom > 0;
  }
  function onScroll() {
    var y = window.scrollY;
    header.classList.toggle("is-solid", y > 40);
    if (mbar) {
      var on = y > (hero ? hero.offsetHeight * 0.6 : 400) && !formNaTela() && !nav.classList.contains("is-open");
      mbar.classList.toggle("is-on", on);
      mbar.inert = !on;
    }
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  window.addEventListener("load", onScroll);
  onScroll();

  // Menu do celular: foco vai para dentro, o resto da página fica inerte e tocar fora fecha
  var veu = document.createElement("div");
  veu.className = "nav-veu"; veu.hidden = true;
  document.body.appendChild(veu);
  var foraDoMenu = [$("main"), $(".footer"), $("#topbar"), $(".fab")];
  function setMenu(open) {
    nav.classList.toggle("is-open", open); burger.classList.toggle("is-open", open);
    burger.setAttribute("aria-expanded", String(open));
    burger.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
    veu.hidden = !open;
    foraDoMenu.forEach(function (el) { if (el) el.inert = open; });
    onScroll();
    if (open) { var primeiro = $("a", nav); if (primeiro) primeiro.focus(); }
  }
  function closeMenu() { if (nav.classList.contains("is-open")) setMenu(false); }
  burger.addEventListener("click", function () { setMenu(!nav.classList.contains("is-open")); });
  veu.addEventListener("click", function () { closeMenu(); burger.focus(); });
  $$("a", nav).forEach(function (a) { a.addEventListener("click", closeMenu); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && nav.classList.contains("is-open")) { closeMenu(); burger.focus(); }
  });
  // Se a tela passar para o layout de desktop com o menu aberto, fecha (e devolve a página)
  var desktop = window.matchMedia("(min-width:901px)");
  function aoMudarLayout(e) { if (e.matches) closeMenu(); }
  if (desktop.addEventListener) desktop.addEventListener("change", aoMudarLayout); else if (desktop.addListener) desktop.addListener(aoMudarLayout);

  // ---------- Depoimentos ----------
  var reviews = $("#reviews");
  $$(".reviews__nav .round").forEach(function (b) {
    b.addEventListener("click", function () {
      var card = $(".review", reviews);
      var gap = parseFloat(getComputedStyle(reviews).columnGap) || 0;
      reviews.scrollBy({ left: Number(b.getAttribute("data-dir")) * (card.offsetWidth + gap), behavior: suave });
    });
  });

  // ---------- Lightbox ----------
  var figs = $$("#gallery .g"), lb = $("#lightbox"), lbImg = $("img", lb), idx = 0;
  function show(i) { idx = (i + figs.length) % figs.length; lbImg.src = figs[idx].getAttribute("data-full"); lbImg.alt = $("img", figs[idx]).alt; }
  var lbVolta = null;
  function openLb(i) { lbVolta = document.activeElement; show(i); lb.hidden = false; document.body.style.overflow = "hidden"; $(".lightbox__close", lb).focus(); }
  function closeLb() { lb.hidden = true; document.body.style.overflow = ""; if (lbVolta && lbVolta.focus) lbVolta.focus(); }
  // Fotos da galeria funcionam como botões (clique, Enter ou espaço)
  figs.forEach(function (f, i) {
    f.setAttribute("tabindex", "0");
    f.setAttribute("role", "button");
    f.setAttribute("aria-label", "Ampliar foto: " + $("img", f).alt);
    f.addEventListener("click", function () { openLb(i); });
    f.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openLb(i); }
    });
  });
  // Mantém o foco dentro da foto ampliada enquanto ela está aberta
  lb.addEventListener("keydown", function (e) {
    if (e.key !== "Tab") return;
    var foc = $$("button, a", lb), first = foc[0], last = foc[foc.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });
  $(".lightbox__close", lb).addEventListener("click", closeLb);
  $(".lightbox__prev", lb).addEventListener("click", function () { show(idx - 1); });
  $(".lightbox__next", lb).addEventListener("click", function () { show(idx + 1); });
  $(".lightbox__cta a", lb).addEventListener("click", closeLb);
  lb.addEventListener("click", function (e) { if (e.target === lb) closeLb(); });
  document.addEventListener("keydown", function (e) {
    if (lb.hidden) return;
    if (e.key === "Escape") closeLb();
    if (e.key === "ArrowLeft") show(idx - 1);
    if (e.key === "ArrowRight") show(idx + 1);
  });
  var tx = null;
  lb.addEventListener("touchstart", function (e) { tx = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener("touchend", function (e) {
    if (tx === null) return;
    var dx = e.changedTouches[0].clientX - tx;
    if (Math.abs(dx) > 50) show(idx + (dx < 0 ? 1 : -1));
    tx = null;
  });

  // ---------- Balão do WhatsApp ----------
  // Para não cobrir conteúdo: só aparece em tela larga, enquanto a pessoa ainda está no topo (sobre a foto),
  // fecha sozinho depois de 8 s ou ao rolar a página e não volta na mesma visita.
  var bubble = $("#fab-bubble");
  function fecharBalao() { bubble.hidden = true; store("la_bubble", "1"); }
  function noTopo() { return window.scrollY < (hero ? hero.offsetHeight * 0.4 : 300); }
  if (!store("la_bubble")) {
    setTimeout(function () {
      if (!desktop.matches || !noTopo() || !lb.hidden || nav.classList.contains("is-open")) return;
      if (atual && atual.id === "expresso") $("#fab-text").innerHTML = "Oi! Ainda tenho encaixe expresso antes da ceia " + emo("🎄") + " Quer ver?";
      bubble.hidden = false;
      store("la_bubble", "1");
      setTimeout(fecharBalao, 8000);
      window.addEventListener("scroll", function aoRolar() {
        if (noTopo()) return;
        fecharBalao();
        window.removeEventListener("scroll", aoRolar);
      }, { passive: true });
    }, 7000);
  }
  $("#fab-close").addEventListener("click", fecharBalao);

  // ---------- Animações de entrada e contadores ----------
  var revealSel = ".section__head, .perk, .g, .step, .review, .booking__intro, .card, .about__media, .about__text, .service, .faq details, .countdown, .final__inner";
  $$(revealSel).forEach(function (el) { el.classList.add("reveal"); });
  function countUp(el) {
    var end = Number(el.getAttribute("data-count")), t0 = null;
    function step(t) {
      if (!t0) t0 = t;
      var p = Math.min(1, (t - t0) / 1400);
      el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3))).toLocaleString("pt-BR");
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.classList.add("is-in");
        if (en.target.hasAttribute("data-count")) countUp(en.target);
        io.unobserve(en.target);
      });
    }, { threshold: 0, rootMargin: "0px 0px -6% 0px" });
    $$(".reveal, [data-count]").forEach(function (el) { io.observe(el); });
  } else {
    $$(".reveal").forEach(function (el) { el.classList.add("is-in"); });
    $$("[data-count]").forEach(function (el) { el.textContent = Number(el.getAttribute("data-count")).toLocaleString("pt-BR"); });
  }

  // ---------- Neve no topo ----------
  var cv = $("#snow");
  if (cv && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    var ctx = cv.getContext("2d"), flakes = [], W, H, visible = true, dpr = Math.min(2, window.devicePixelRatio || 1);
    function size() {
      W = cv.offsetWidth; H = cv.offsetHeight;
      cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var n = Math.round(Math.min(140, W / 9));
      flakes = [];
      for (var i = 0; i < n; i++) flakes.push({ x: Math.random() * W, y: Math.random() * H, r: Math.random() * 2.6 + .6, s: Math.random() * .6 + .25, w: Math.random() * 2 * Math.PI, o: Math.random() * .5 + .35 });
    }
    function draw() {
      if (visible) {
        ctx.clearRect(0, 0, W, H);
        for (var i = 0; i < flakes.length; i++) {
          var f = flakes[i];
          f.y += f.s; f.w += .01; f.x += Math.sin(f.w) * .35;
          if (f.y > H + 5) { f.y = -5; f.x = Math.random() * W; }
          ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.283);
          ctx.fillStyle = "rgba(255,255,255," + f.o + ")"; ctx.fill();
        }
      }
      requestAnimationFrame(draw);
    }
    size(); draw();
    window.addEventListener("resize", size);
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (en) { visible = en[0].isIntersecting; }).observe(cv);
    }
  }

  var y = $("#year"); if (y) y.textContent = new Date().getFullYear();
})();
