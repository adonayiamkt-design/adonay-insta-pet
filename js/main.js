/* ============================================================
   AMORECA PET SPA — comportamento do site
   Navegação, menu mobile, WhatsApp, galeria, animações.
   ============================================================ */
(function () {
  "use strict";

  var cfg = window.SITE_CONFIG || {};

  /* ---------- utilitários de mensuração (seção 9 do PRD) ---- */
  function track(event, params) {
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push(Object.assign({ event: event }, params || {}));
    if (window.gtag) window.gtag("event", event, params || {});
  }

  /* ---------- F02 — links do WhatsApp ----------------------- */
  function waUrl(contexto) {
    var msg = cfg.whatsappMensagem || "";
    if (contexto) {
      msg += "\n\nTenho interesse no serviço: " + contexto + ".";
    }
    return "https://wa.me/" + (cfg.whatsapp || "") + "?text=" + encodeURIComponent(msg);
  }

  function montarWhatsapp() {
    document.querySelectorAll("[data-wa]").forEach(function (el) {
      var contexto = el.getAttribute("data-wa") || "";
      el.setAttribute("href", waUrl(contexto));
      el.setAttribute("target", "_blank");
      el.setAttribute("rel", "noopener noreferrer");
      el.addEventListener("click", function () {
        track("whatsapp_click", {
          origem: el.getAttribute("data-track") || "desconhecido",
          servico: contexto || "geral"
        });
      });
    });
  }

  /* ---------- Dados comerciais no rodapé -------------------- */
  function montarDadosComerciais() {
    function set(campo, valor) {
      document.querySelectorAll('[data-field="' + campo + '"]').forEach(function (el) {
        el.textContent = valor;
      });
    }

    set("endereco", cfg.endereco || "");
    set("cidade", cfg.cidade || "");
    set("whatsapp-exibicao", cfg.whatsappExibicao || "");
    set("instagram-exibicao", cfg.instagramExibicao || "");

    /* horários (lista) */
    var ulHorarios = document.querySelector('[data-field="horarios"]');
    if (ulHorarios && cfg.horarios && cfg.horarios.length) {
      ulHorarios.innerHTML = "";
      cfg.horarios.forEach(function (linha) {
        var li = document.createElement("li");
        li.textContent = linha;
        ulHorarios.appendChild(li);
      });
    }

    /* links diretos (tel: e instagram) */
    document.querySelectorAll('[data-field-link="whatsapp"]').forEach(function (el) {
      el.setAttribute("href", waUrl(""));
      el.setAttribute("target", "_blank");
      el.setAttribute("rel", "noopener noreferrer");
      el.addEventListener("click", function () {
        track("whatsapp_click", { origem: "footer", servico: "geral" });
      });
    });
    document.querySelectorAll('[data-field-link="instagram"]').forEach(function (el) {
      el.setAttribute("href", cfg.instagram || "#");
      el.addEventListener("click", function () {
        track("instagram_click", {});
      });
    });

    /* ano do copyright */
    var ano = document.getElementById("ano");
    if (ano) ano.textContent = new Date().getFullYear();
  }

  /* ---------- Header fixo + transição suave ----------------- */
  function headerScroll() {
    var header = document.querySelector(".header");
    if (!header) return;
    var atualizar = function () {
      header.classList.toggle("is-scrolled", window.scrollY > 8);
    };
    atualizar();
    window.addEventListener("scroll", atualizar, { passive: true });
  }

  /* ---------- Menu mobile elegante -------------------------- */
  function menuMobile() {
    var toggle = document.querySelector(".nav__toggle");
    var nav = document.getElementById("nav");
    var overlay = document.querySelector(".nav__overlay");
    if (!toggle || !nav || !overlay) return;

    function abrir() {
      nav.classList.add("is-open");
      overlay.hidden = false;
      requestAnimationFrame(function () { overlay.classList.add("is-visible"); });
      toggle.setAttribute("aria-expanded", "true");
      toggle.setAttribute("aria-label", "Fechar menu");
      document.body.classList.add("nav-open");
    }

    function fechar() {
      nav.classList.remove("is-open");
      overlay.classList.remove("is-visible");
      toggle.setAttribute("aria-expanded", "false");
      toggle.setAttribute("aria-label", "Abrir menu");
      document.body.classList.remove("nav-open");
      setTimeout(function () { overlay.hidden = true; }, 400);
    }

    toggle.addEventListener("click", function () {
      nav.classList.contains("is-open") ? fechar() : abrir();
    });
    overlay.addEventListener("click", fechar);

    nav.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        if (nav.classList.contains("is-open")) fechar();
      });
    });

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("is-open")) fechar();
    });
  }

  /* ---------- Rolagem suave com offset do header ------------ */
  function scrollSuave() {
    document.querySelectorAll('a[href^="#"]').forEach(function (link) {
      link.addEventListener("click", function (e) {
        var id = link.getAttribute("href");
        if (!id || id === "#") return;
        var alvo = document.querySelector(id);
        if (!alvo) return;
        e.preventDefault();
        var header = document.querySelector(".header");
        var offset = header ? header.offsetHeight + 8 : 0;
        var topo = alvo.getBoundingClientRect().top + window.scrollY - offset;
        window.scrollTo({ top: topo, behavior: "smooth" });
        if (history.pushState) history.pushState(null, "", id);
      });
    });
  }

  /* ---------- Entrada suave de elementos na rolagem --------- */
  function animacoesScroll() {
    var itens = document.querySelectorAll(".reveal");
    if (!("IntersectionObserver" in window)) {
      itens.forEach(function (el) { el.classList.add("is-visible"); });
      return;
    }
    var io = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (entrada) {
        if (entrada.isIntersecting) {
          entrada.target.classList.add("is-visible");
          io.unobserve(entrada.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    itens.forEach(function (el) { io.observe(el); });
  }

  /* ---------- F03 — Lightbox da galeria --------------------- */
  function galeria() {
    var lightbox = document.getElementById("lightbox");
    if (!lightbox) return;

    var figuras = Array.prototype.slice.call(document.querySelectorAll(".galeria__grid .gal"));
    var imgLb = lightbox.querySelector(".lightbox__img");
    var capLb = lightbox.querySelector(".lightbox__caption");
    var countLb = lightbox.querySelector(".lightbox__count");
    var indice = 0;
    var ultimoFoco = null;

    function mostrar(i) {
      var fig = figuras[i];
      var img = fig.querySelector("img");
      if (!img || img.classList.contains("is-missing")) return;
      indice = i;
      imgLb.src = img.getAttribute("src");
      imgLb.alt = img.getAttribute("alt") || "";
      capLb.textContent = fig.getAttribute("data-caption") || "";
      countLb.textContent = (i + 1) + " / " + figuras.length;
      track("galeria_foto_visualizada", { foto: img.getAttribute("src") });
    }

    function abrir(i) {
      ultimoFoco = document.activeElement;
      lightbox.hidden = false;
      requestAnimationFrame(function () { lightbox.classList.add("is-open"); });
      document.body.classList.add("lightbox-open");
      mostrar(i);
      lightbox.querySelector(".lightbox__close").focus();
    }

    function fechar() {
      lightbox.classList.remove("is-open");
      document.body.classList.remove("lightbox-open");
      setTimeout(function () {
        lightbox.hidden = true;
        imgLb.src = "";
      }, 300);
      if (ultimoFoco) ultimoFoco.focus();
    }

    function navegar(passo) {
      var proximo = indice;
      do {
        proximo = (proximo + passo + figuras.length) % figuras.length;
      } while (proximo !== indice && figuras[proximo].querySelector("img.is-missing"));
      mostrar(proximo);
    }

    figuras.forEach(function (fig, i) {
      fig.classList.add("gal--clicavel");
      fig.setAttribute("tabindex", "0");
      fig.setAttribute("role", "button");
      fig.setAttribute("aria-label", "Ampliar imagem " + (i + 1) + " de " + figuras.length);
      fig.addEventListener("click", function () { abrir(i); });
      fig.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); abrir(i); }
      });
    });

    lightbox.querySelector(".lightbox__close").addEventListener("click", fechar);
    lightbox.querySelector(".lightbox__prev").addEventListener("click", function () { navegar(-1); });
    lightbox.querySelector(".lightbox__next").addEventListener("click", function () { navegar(1); });
    lightbox.addEventListener("click", function (e) {
      if (e.target === lightbox) fechar();
    });

    document.addEventListener("keydown", function (e) {
      if (lightbox.hidden) return;
      if (e.key === "Escape") fechar();
      if (e.key === "ArrowLeft") navegar(-1);
      if (e.key === "ArrowRight") navegar(1);
    });

    /* swipe em telas sensíveis ao toque */
    var x0 = null;
    lightbox.addEventListener("touchstart", function (e) {
      x0 = e.changedTouches[0].screenX;
    }, { passive: true });
    lightbox.addEventListener("touchend", function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].screenX - x0;
      if (Math.abs(dx) > 50) navegar(dx < 0 ? 1 : -1);
      x0 = null;
    }, { passive: true });
  }

  /* ---------- Clique em "Ver galeria" ----------------------- */
  function ctasGaleria() {
    document.querySelectorAll('[data-track="ver_galeria"]').forEach(function (el) {
      el.addEventListener("click", function () { track("ver_galeria", {}); });
    });
  }

  /* ---------- Fotos sempre inteiras (sem corte) --------------
     A moldura passa a usar a proporção real da imagem carregada,
     então nenhuma foto é cortada — nem em PC, tablet ou celular. */
  function fotosInteiras() {
    document.querySelectorAll(".photo img").forEach(function (img) {
      function aplicar() {
        if (!img.naturalWidth || img.classList.contains("is-missing")) return;
        var figura = img.closest(".photo");
        if (figura) figura.style.aspectRatio = img.naturalWidth + " / " + img.naturalHeight;
      }
      if (img.complete) aplicar();
      else {
        img.addEventListener("load", aplicar);
        img.addEventListener("error", aplicar);
      }
    });
  }

  /* ---------- F13 — Agendamento: formulário -> WhatsApp ----- */
  var CHAVE_RASCUNHO = "amoreca_rascunho_agendamento";
  var CHAVE_DISPENSADO = "amoreca_rascunho_dispensado";

  var formAgenda = document.getElementById("form-agendamento");

  function mostrarErro(el, msg) {
    var span = document.querySelector('[data-erro-for="' + el.id + '"]');
    if (span) span.textContent = msg || "";
    var bloco = el.closest(".campo");
    if (bloco) bloco.classList.toggle("campo--invalido", !!msg);
  }

  function valorPeriodo() {
    var r = formAgenda.querySelector('input[name="periodo"]:checked');
    return r ? r.value : "";
  }

  function dadosFormulario() {
    return {
      nome: formAgenda.querySelector("#ag-nome").value.trim(),
      pet: formAgenda.querySelector("#ag-pet").value.trim(),
      telefone: formAgenda.querySelector("#ag-tel").value.trim(),
      servico: formAgenda.querySelector("#ag-servico").value,
      data: formAgenda.querySelector("#ag-data").value,
      periodo: valorPeriodo(),
      obs: formAgenda.querySelector("#ag-obs").value.trim()
    };
  }

  function telefoneValido(tel) {
    var digitos = tel.replace(/\D/g, "");
    return digitos.length >= 10 && digitos.length <= 13;
  }

  function dataValida(iso) {
    if (!iso) return false;
    var p = iso.split("-");
    var d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
    if (isNaN(d.getTime())) return false;
    var hoje = new Date();
    hoje.setHours(0, 0, 0, 0);
    return d >= hoje; /* não deixa escolher dia já passado */
  }

  function dataHumana(iso) {
    if (!iso) return "";
    var p = iso.split("-");
    var d = new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
    try {
      return d.toLocaleDateString("pt-BR", {
        weekday: "long", day: "2-digit", month: "long", year: "numeric"
      });
    } catch (e) {
      return iso;
    }
  }

  function validarAgenda(dados) {
    var ok = true;
    var erros = [
      ["ag-nome", dados.nome ? "" : "Preencha seu nome."],
      ["ag-pet", dados.pet ? "" : "Preencha o nome do pet."],
      ["ag-tel", telefoneValido(dados.telefone) ? "" : "Informe um WhatsApp válido com DDD."],
      ["ag-servico", dados.servico ? "" : "Escolha o serviço."],
      ["ag-data", dataValida(dados.data) ? "" : "Escolha uma data a partir de hoje."],
      ["periodo", dados.periodo ? "" : "Escolha manhã ou tarde."]
    ];
    erros.forEach(function (par) {
      var alvo = par[0] === "periodo"
        ? formAgenda.querySelector('input[name="periodo"]')
        : document.getElementById(par[0]);
      if (!alvo) return;
      mostrarErro(alvo, par[1]);
      if (par[1]) ok = false;
    });
    return ok;
  }

  function montarMensagem(dados) {
    var linhas = [
      "Olá! Quero agendar um horário na Amoreca Pet Spa.",
      "",
      "Tutor(a): " + dados.nome,
      "Pet: " + dados.pet,
      "WhatsApp: " + dados.telefone,
      "Serviço: " + dados.servico,
      "Data: " + dataHumana(dados.data),
      "Período: " + dados.periodo
    ];
    if (dados.obs) linhas.push("Observações: " + dados.obs);
    linhas.push("", "Pode me confirmar se tem horário disponível?");
    return linhas.join("\n");
  }

  function salvarRascunho(dados) {
    try {
      dados.salvoEm = Date.now();
      localStorage.setItem(CHAVE_RASCUNHO, JSON.stringify(dados));
      localStorage.removeItem(CHAVE_DISPENSADO);
    } catch (e) { /* modo privado: segue sem recuperação */ }
  }

  function lerRascunho() {
    try {
      var bruto = localStorage.getItem(CHAVE_RASCUNHO);
      if (!bruto) return null;
      var d = JSON.parse(bruto);
      /* rascunho vale por 30 dias */
      if (!d || !d.salvoEm || Date.now() - d.salvoEm > 30 * 24 * 3600 * 1000) {
        localStorage.removeItem(CHAVE_RASCUNHO);
        return null;
      }
      return d;
    } catch (e) { return null; }
  }

  if (formAgenda) {
    var campoData = formAgenda.querySelector("#ag-data");
    if (campoData) {
      var agora = new Date();
      var pad = function (n) { return (n < 10 ? "0" : "") + n; };
      campoData.min = agora.getFullYear() + "-" + pad(agora.getMonth() + 1) + "-" + pad(agora.getDate());
    }

    /* salva o rascunho enquanto ele preenche (recuperação de desistência) */
    formAgenda.addEventListener("input", function (ev) {
      var d = dadosFormulario();
      if (d.nome || d.pet || d.telefone || d.servico || d.data) salvarRascunho(d);
      if (ev.target && ev.target.id) mostrarErro(ev.target, "");
    });
    formAgenda.addEventListener("change", function (ev) {
      if (ev.target && ev.target.id) mostrarErro(ev.target, "");
    });

    formAgenda.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var dados = dadosFormulario();
      if (!validarAgenda(dados)) {
        var invalido = formAgenda.querySelector(".campo--invalido input, .campo--invalido select");
        if (invalido) invalido.focus();
        track("agenda_form_invalido");
        return;
      }
      salvarRascunho(dados);
      track("agenda_enviar_whatsapp");
      var url = "https://wa.me/" + (cfg.whatsapp || "") +
        "?text=" + encodeURIComponent(montarMensagem(dados));
      window.open(url, "_blank", "noopener");
      try { sessionStorage.setItem("amoreca_agendou", "1"); } catch (e) {}
      setTimeout(esconderFaixa, 300);
      var ok = document.getElementById("agenda-ok");
      if (ok) {
        ok.hidden = false;
        ok.textContent = "Abrimos o WhatsApp com a mensagem pronta — é só apertar enviar. " +
          "Guardamos seu preenchimento aqui, caso precise retomar.";
      }
    });
  }

  /* ---------- F13b — faixa de recuperação de desistência ----- */
  var faixa = document.getElementById("recupera");

  function dispensadoRecentemente() {
    try {
      var t = Number(localStorage.getItem(CHAVE_DISPENSADO) || 0);
      return !!t && Date.now() - t < 7 * 24 * 3600 * 1000; /* some por 7 dias */
    } catch (e) { return true; }
  }

  function resumoRascunho(d) {
    var partes = [];
    if (d.pet) partes.push(d.pet);
    if (d.servico) partes.push(d.servico);
    if (d.data) partes.push(dataHumana(d.data));
    return partes.length ? " Continuar: " + partes.join(" · ") + "." : "";
  }

  function esconderFaixa() {
    if (faixa) faixa.hidden = true;
  }

  if (faixa) {
    var rascunho = lerRascunho();
    var jaEnviou = false;
    try { jaEnviou = sessionStorage.getItem("amoreca_agendou") === "1"; } catch (e) {}

    if (rascunho && !jaEnviou && !dispensadoRecentemente()) {
      document.getElementById("resumo-rascunho").textContent = resumoRascunho(rascunho);
      document.getElementById("wa-rascunho").href =
        "https://wa.me/" + (cfg.whatsapp || "") +
        "?text=" + encodeURIComponent(montarMensagem(rascunho));
      faixa.hidden = false;
      track("agenda_recuperacao_exibida");
    }

    document.getElementById("retomar-btn").addEventListener("click", function () {
      var d = lerRascunho();
      if (d && formAgenda) {
        formAgenda.querySelector("#ag-nome").value = d.nome || "";
        formAgenda.querySelector("#ag-pet").value = d.pet || "";
        formAgenda.querySelector("#ag-tel").value = d.telefone || "";
        formAgenda.querySelector("#ag-servico").value = d.servico || "";
        formAgenda.querySelector("#ag-data").value = d.data || "";
        formAgenda.querySelector("#ag-obs").value = d.obs || "";
        if (d.periodo) {
          var radio = formAgenda.querySelector(
            'input[name="periodo"][value="' + String(d.periodo).replace(/"/g, "") + '"]');
          if (radio) radio.checked = true;
        }
      }
      esconderFaixa();
      track("agenda_recuperacao_retomar");
      var alvo = document.getElementById("agendar");
      if (alvo) alvo.scrollIntoView({ behavior: "smooth", block: "start" });
      if (formAgenda) {
        setTimeout(function () {
          var f = formAgenda.querySelector("#ag-nome");
          if (f) f.focus({ preventScroll: true });
        }, 500);
      }
    });

    document.getElementById("dispensar-btn").addEventListener("click", function () {
      try { localStorage.setItem(CHAVE_DISPENSADO, String(Date.now())); } catch (e) {}
      esconderFaixa();
      track("agenda_recuperacao_dispensada");
    });
  }

  /* ---------- Inicialização --------------------------------- */
  document.addEventListener("DOMContentLoaded", function () {
    montarWhatsapp();
    montarDadosComerciais();
    headerScroll();
    menuMobile();
    scrollSuave();
    animacoesScroll();
    galeria();
    ctasGaleria();
    fotosInteiras();
  });
})();
