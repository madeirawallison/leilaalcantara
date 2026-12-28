/* Leila Alcântara Fotografia — interações do site */
(function () {
  "use strict";
  document.documentElement.classList.add("js");
  var C = window.SITE_CONFIG || {};
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  var reduzMov = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  var suave = reduzMov ? "auto" : "smooth";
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
  var baseMsg = (C.mensagens && C.mensagens[origem]) || "Oi Leila! Quero saber sobre as suas fotos.";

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

  // ---------- Pedido de orçamento ----------
  var form = $("#booking-form");
  if (form) {
    var tiposEl = $("#tipos"), erro = $("#erro-tipo"), tipo = null;
    var opcoes = $$("[data-v]", tiposEl);
    // Grupo de rádio acessível: só a opção marcada (ou a primeira) entra no Tab; setas trocam a escolha
    var marcar = function (b, foco) {
      opcoes.forEach(function (x) { x.setAttribute("aria-checked", String(x === b)); x.tabIndex = x === b ? 0 : -1; });
      tipo = b.getAttribute("data-v");
      erro.hidden = true;
      if (foco) b.focus();
      render();
    };
    opcoes.forEach(function (x, i) { x.tabIndex = i ? -1 : 0; });
    tiposEl.addEventListener("click", function (e) {
      var b = e.target.closest("[data-v]"); if (b) marcar(b, false);
    });
    tiposEl.addEventListener("keydown", function (e) {
      var i = opcoes.indexOf(document.activeElement);
      var passo = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (i < 0 || !passo) return;
      e.preventDefault();
      marcar(opcoes[(i + passo + opcoes.length) % opcoes.length], true);
    });
    var valor = function (s) { return $(s).value.trim(); };
    var msg = function () {
      var lines = [baseMsg + (valor("#nome") ? " Meu nome é " + valor("#nome") + "." : ""), ""];
      lines.push("📸 Quero fotografar: " + (tipo || "a combinar"));
      if (valor("#quando")) lines.push("📅 Data: " + valor("#quando"));
      if (valor("#detalhes")) lines.push("📝 Detalhes: " + valor("#detalhes"));
      return lines.join("\n");
    };
    var render = function () { $("#preview-msg").textContent = msg(); };
    ["#quando", "#detalhes", "#nome"].forEach(function (s) { $(s).addEventListener("input", render); });
    render();

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!tipo) {
        erro.hidden = false;
        opcoes[0].focus({ preventScroll: true });
        tiposEl.scrollIntoView({ behavior: suave, block: "center" });
        return;
      }
      track("Lead", { content_name: "orcamento-site" });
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
  var foraDoMenu = [$("main"), $(".footer"), $(".fab")];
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

  // ---------- Animações de entrada ----------
  $$(".section__head, .g, .step, .review, .booking__intro, .card, .about__media, .about__text, .servico, .faq details, .final__inner").forEach(function (el) { el.classList.add("reveal"); });
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        en.target.classList.add("is-in");
        io.unobserve(en.target);
      });
    }, { threshold: 0, rootMargin: "0px 0px -6% 0px" });
    $$(".reveal").forEach(function (el) { io.observe(el); });
  } else {
    $$(".reveal").forEach(function (el) { el.classList.add("is-in"); });
  }

  var y = $("#year"); if (y) y.textContent = new Date().getFullYear();
})();
