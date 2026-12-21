(() => {
  const S = window.SITE || {};
  const mqReduzir = matchMedia("(prefers-reduced-motion: reduce)");
  const reduzir = mqReduzir.matches;
  document.documentElement.classList.toggle("estatico", reduzir);
  const celular = matchMedia("(max-width: 760px)").matches;

  /* ── Rolagem que toca o filme ─────────────────────────────────────────── */
  const cine = document.querySelector(".cine");
  const canvas = cine && cine.querySelector(".cine-canvas");
  if (cine && canvas && S.frames && S.frames.total) {
    const ctx = canvas.getContext("2d");
    const palco = cine.querySelector(".cine-palco");
    const total = S.frames.total;
    const padrao = celular ? S.frames.mobile : S.frames.desktop;
    const src = (i) => padrao.replace("{n}", String(i + 1).padStart(4, "0"));
    const quadros = new Array(total);
    const barra = cine.querySelector(".cine-progresso");
    const momentos = [...cine.querySelectorAll(".momento")];
    let alvo = 0, atual = 0, desenhado = -1;

    const carregar = (i) => {
      if (quadros[i]) return quadros[i];
      const img = new Image();
      img.decoding = "async";
      img.src = src(i);
      img.onload = () => { if (Math.round(atual) === i || desenhado === -1) desenhar(i, true); };
      return (quadros[i] = img);
    };

    // Carrega em passadas (1 a cada 8, depois 1 a cada 4…) para cobrir o filme inteiro cedo
    function preCarregar() {
      const fila = [], vistos = new Set([0]);
      for (const passo of [8, 4, 2, 1]) for (let i = 0; i < total; i += passo) if (!vistos.has(i)) { vistos.add(i); fila.push(i); }
      let k = 0;
      const lote = () => { for (let n = 0; n < 6 && k < fila.length; n++) carregar(fila[k++]); if (k < fila.length) setTimeout(lote, 40); };
      lote();
    }

    // Centro do recorte no celular, interpolado entre os pontos de config.js
    const foco = (S.frames.focoCelular || [[0, 0.5], [1, 0.5]]).slice().sort((a, b) => a[0] - b[0]);
    const focoEm = (p) => {
      if (p <= foco[0][0]) return foco[0][1];
      for (let k = 1; k < foco.length; k++) {
        const [p1, c1] = foco[k];
        if (p <= p1) { const [p0, c0] = foco[k - 1]; return c0 + (c1 - c0) * ((p - p0) / ((p1 - p0) || 1)); }
      }
      return foco[foco.length - 1][1];
    };

    const pronto = (i) => quadros[i] && quadros[i].complete && quadros[i].naturalWidth;
    const maisProximo = (i) => {
      for (let d = 0; d < total; d++) {
        if (pronto(i - d)) return i - d;
        if (pronto(i + d)) return i + d;
      }
      return -1;
    };

    const ajustar = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(canvas.clientWidth * dpr);
      canvas.height = Math.round(canvas.clientHeight * dpr);
      desenhado = -1;
      desenhar(Math.round(atual), true);
    };

    function desenhar(i, forcar) {
      const j = maisProximo(i);
      if (j < 0 || (j === desenhado && !forcar)) return;
      const img = quadros[j];
      const cw = canvas.width, ch = canvas.height;
      const escala = Math.max(cw / img.naturalWidth, ch / img.naturalHeight); // "cover"
      const w = img.naturalWidth * escala, h = img.naturalHeight * escala;
      const centro = celular ? focoEm(j / Math.max(1, total - 1)) : 0.5;
      const x = Math.min(0, Math.max(cw - w, cw / 2 - centro * w));
      ctx.drawImage(img, x, (ch - h) / 2, w, h);
      desenhado = j;
      canvas.classList.add("pronto");
      atualizarMomentos();
    }

    const progresso = () => {
      const r = cine.getBoundingClientRect();
      const curso = cine.offsetHeight - (palco ? palco.clientHeight : innerHeight);
      return Math.min(1, Math.max(0, -r.top / (curso || 1)));
    };

    let ladoAtual = "";
    // A imagem e cada linha compartilham o mesmo relógio, inclusive na volta.
    const faixas = momentos.map(m => ({
      m, de: Number(m.dataset.de || 0), ate: Number(m.dataset.ate || 1), linhas: [...m.children]
    }));
    const suavizar = valor => {
      const x = Math.max(0, Math.min(1, valor));
      return x * x * (3 - 2 * x);
    };
    let ultimoProgresso = -1;
    function atualizarMomentos() {
      if (desenhado < 0 || mqReduzir.matches) return;
      // Se a imagem pedida ainda não carregou, use a que está na tela.
      const posicao = desenhado === Math.round(atual) ? atual : desenhado;
      const p = posicao / Math.max(1, total - 1);
      if (ultimoProgresso === p) return;
      ultimoProgresso = p;
      if (barra) barra.style.setProperty("--andamento", p);
      let lado = "esquerda";
      for (const {m, de, ate, linhas} of faixas) {
        const ativo = p >= de && (p < ate || ate === 1);
        m.classList.toggle("ativo", ativo);
        if (!ativo) continue;
        lado = m.dataset.lado || lado;
        const margem = Math.min(0.042, (ate - de) / 4);
        linhas.forEach((linha, i) => {
          const atraso = 0.32 * i / Math.max(1, linhas.length - 1);
          const entrada = de === 0 ? 1 : suavizar(((p - de) / margem - atraso) / 0.68);
          const saida = ate === 1 ? 0 : suavizar(((p - ate + margem) / margem - atraso) / 0.68);
          const leitura = entrada * (1 - saida);
          const estilo = linha.style;
          estilo.setProperty("--leitura", leitura);
          estilo.setProperty("--subida", (1 - entrada - saida) * 0.85 + "em");
          estilo.setProperty("--visivel", leitura > 0.02 ? "visible" : "hidden");
          if (linha.classList.contains("destaque")) {
            estilo.setProperty("--recorte-topo", (saida * 110 - 5) + "%");
            estilo.setProperty("--recorte-base", ((1 - entrada) * 110 - 5) + "%");
          }
        });
      }
      if (lado !== ladoAtual) { cine.dataset.lado = lado; ladoAtual = lado; }
    }

    let raf = 0;
    const quadro = () => {
      alvo = progresso() * (total - 1);
      atual += (alvo - atual) * 0.18; // suaviza: sensação de filme, não de slide
      if (Math.abs(alvo - atual) < 0.05) atual = alvo;
      desenhar(Math.round(atual));
      atualizarMomentos();
      raf = requestAnimationFrame(quadro);
    };

    addEventListener("resize", ajustar);
    function iniciar() {
      cancelAnimationFrame(raf);
      document.documentElement.classList.toggle("estatico", mqReduzir.matches);
      if (mqReduzir.matches) return;
      carregar(0);
      ajustar();
      preCarregar();
      raf = requestAnimationFrame(quadro);
    }
    mqReduzir.addEventListener("change", iniciar);
    iniciar();
  }

  /* ── Topo, menu do celular, WhatsApp flutuante ────────────────────────── */
  const topo = document.querySelector(".topo");
  const whats = document.querySelector(".whats");
  const formEl = document.querySelector(".form");
  let formNaTela = false; // o botão flutuante some para não cobrir o "Enviar"
  const cineEl = document.querySelector(".cine");
  const aoRolar = () => {
    if (topo && cineEl) topo.classList.toggle("sobre-cine", cineEl.getBoundingClientRect().bottom > topo.offsetHeight);
    whats && whats.classList.toggle("visivel", scrollY > innerHeight * 0.6 && !formNaTela);
  };
  if (formEl) new IntersectionObserver(([e]) => { formNaTela = e.isIntersecting; aoRolar(); }).observe(formEl);
  addEventListener("scroll", aoRolar, { passive: true });
  aoRolar();

  const menu = document.querySelector(".menu");
  const menuBotao = document.querySelector(".menu-botao");
  if (menu && menuBotao) {
    const fechar = () => { menu.classList.remove("aberto"); topo.classList.remove("menu-aberto"); menuBotao.setAttribute("aria-expanded", "false"); menuBotao.textContent = "Menu"; };
    menuBotao.addEventListener("click", () => {
      const abrir = !menu.classList.contains("aberto");
      menu.classList.toggle("aberto", abrir);
      menuBotao.setAttribute("aria-expanded", String(abrir));
      menuBotao.textContent = abrir ? "Fechar" : "Menu";
      topo.classList.toggle("menu-aberto", abrir);
    });
    menu.querySelectorAll("a").forEach((a) => a.addEventListener("click", fechar));
    addEventListener("keydown", (e) => { if (e.key === "Escape") fechar(); });
  }

  /* ── Entrada discreta das seções (uma vez) ────────────────────────────── */
  const alvos = document.querySelectorAll("[data-revelar]");
  if (reduzir || !("IntersectionObserver" in window)) alvos.forEach((el) => el.classList.add("visto"));
  else {
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("visto"); io.unobserve(e.target); }
    }), { rootMargin: "0px 0px -12% 0px" });
    alvos.forEach((el) => io.observe(el));
  }
  document.querySelectorAll("[data-ano]").forEach((el) => (el.textContent = new Date().getFullYear()));

  /* ── Links de WhatsApp (botão flutuante e qualquer [data-whats]) ──────── */
  if (S.whatsapp) {
    const num = String(S.whatsapp.numero || "").replace(/\D/g, "");
    const url = `https://wa.me/${num}?text=${encodeURIComponent(S.whatsapp.mensagem || "")}`;
    document.querySelectorAll("[data-whats]").forEach((a) => { a.href = url; a.target = "_blank"; a.rel = "noopener"; });
  }

  /* ── Vídeos das telas: carregam perto da tela e só tocam o que se vê ─── */
  // Com movimento reduzido fica só o poster. A aba escondida e a aba do navegador em segundo plano pausam.
  const videos = [...document.querySelectorAll("video[data-src]")];
  const naTela = new Set();
  function tocarVideos() {
    videos.forEach((v) => {
      const ver = !mqReduzir.matches && !document.hidden && naTela.has(v) && !v.closest("[hidden]");
      if (ver) {
        if (!v.src) { v.src = v.dataset.src; v.load(); }
        const p = v.play();
        if (p) p.catch(() => {});
      } else if (!v.paused) v.pause();
    });
  }
  if (videos.length && "IntersectionObserver" in window) {
    const ioVideo = new IntersectionObserver((es) => {
      es.forEach((e) => (e.isIntersecting ? naTela.add(e.target) : naTela.delete(e.target)));
      tocarVideos();
    }, { rootMargin: "200px 0px" });
    videos.forEach((v) => ioVideo.observe(v));
    document.addEventListener("visibilitychange", tocarVideos);
    mqReduzir.addEventListener?.("change", tocarVideos);
  }

  /* ── Perfil: Sou ministro / Sou igreja ───────────────────────────────── */
  // Uma escolha só, usada no seletor de recursos, no plano em destaque e no formulário.
  const abas = [...document.querySelectorAll("[data-publico]")];
  const paineis = [...document.querySelectorAll("[data-painel]")];
  const planos = [...document.querySelectorAll("[data-plano]")];
  const radios = [...document.querySelectorAll('input[name="perfil"]')];
  const guardar = (v) => { try { localStorage.setItem("chamadoide-perfil", v); } catch (e) {} };
  const lembrado = () => { try { return localStorage.getItem("chamadoide-perfil"); } catch (e) { return null; } };
  function escolherPerfil(valor, focar) {
    if (!["ministro", "igreja"].includes(valor)) return;
    abas.forEach((a) => {
      const sim = a.dataset.publico === valor;
      a.setAttribute("aria-selected", String(sim));
      a.tabIndex = sim ? 0 : -1;
      if (sim && focar) a.focus();
    });
    paineis.forEach((p) => { p.hidden = p.dataset.painel !== valor; });
    tocarVideos();
    planos.forEach((p) => p.classList.toggle("em-destaque", p.dataset.plano === valor));
    radios.forEach((r) => { r.checked = r.value === valor; });
    guardar(valor);
  }
  if (abas.length) {
    abas.forEach((a, i) => {
      a.addEventListener("click", () => escolherPerfil(a.dataset.publico));
      a.addEventListener("keydown", (e) => {
        const passo = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
        if (e.key === "Home" || e.key === "End") { e.preventDefault(); escolherPerfil(abas[e.key === "Home" ? 0 : abas.length - 1].dataset.publico, true); }
        if (!passo) return;
        e.preventDefault();
        escolherPerfil(abas[(i + passo + abas.length) % abas.length].dataset.publico, true);
      });
    });
    radios.forEach((r) => r.addEventListener("change", () => r.checked && escolherPerfil(r.value)));
    escolherPerfil(lembrado() || "ministro");
  }

  /* ── Formulário → endpoint do próprio site ─────────────────────────────── */
  if (formEl && S.contato) {
    const status = formEl.querySelector(".form-status");
    const botao = formEl.querySelector("button[type=submit]");
    const inicio = formEl.elements.inicio;
    const aberto = Date.now();
    if (inicio) inicio.value = String(Math.floor(aberto / 1000));
    const avisar = (txt, tipo) => { status.textContent = txt; status.className = `form-status ${tipo || ""}`; };

    formEl.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      if (formEl.elements.site && formEl.elements.site.value) return; // campo isca preenchido: robô
      let valido = true;
      formEl.querySelectorAll("input[required], textarea[required]").forEach((c) => {
        let ok;
        if (c.type === "radio") ok = !!formEl.querySelector(`input[name="${c.name}"]:checked`);
        else if (c.type === "email") ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.value.trim());
        else if (c.type === "tel") ok = c.value.replace(/\D/g, "").length >= 10;
        else ok = c.value.trim().length > 1;
        c.closest(".campo").classList.toggle("erro", !ok);
        c.setAttribute("aria-invalid", String(!ok));
        if (!ok) valido = false;
      });
      if (!valido) return avisar("Confira os campos destacados", "falha");
      if ((Date.now() - aberto) / 1000 < (S.contato.tempoMinimo || 0)) return avisar(S.contato.rapido || "Envie de novo em alguns segundos", "falha");

      const dados = new FormData(formEl);
      dados.delete("site");
      botao.disabled = true;
      avisar("Enviando");
      try {
        const r = await fetch(S.contato.endpoint || formEl.action, {
          method: "POST",
          headers: { Accept: "application/json" },
          body: dados,
        });
        if (!r.ok) throw new Error(r.status);
        formEl.reset();
        escolherPerfil(lembrado() || "ministro");
        avisar(S.contato.sucesso || "Recebemos sua mensagem", "ok");
      } catch (e) {
        console.warn("Falha no envio do formulário:", e);
        avisar(S.contato.falha || "Não foi possível enviar agora", "falha");
      } finally {
        botao.disabled = false;
      }
    });
  }
})();
