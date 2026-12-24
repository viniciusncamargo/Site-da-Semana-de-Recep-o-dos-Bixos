/* Semana de Recepção Poli 2027: monta o site a partir de dados/recepcao.js. */
(() => {
  "use strict";

  const D = window.RECEPCAO;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const calmo = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const alturaTopo = () => $("#topo").offsetHeight;

  const SEMANA = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];
  const MESES = ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"];
  const MESES_LONGOS = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

  // Cores da tinta dos dias, em rodízio: as mesmas quatro da abertura.
  const TINTAS = ["#8d9bff", "#ffd970", "#c9d0ff", "#ffb800"];

  // Datas "AAAA-MM-DD" lidas no fuso local (new Date("2027-02-22") seria meia-noite UTC).
  const dias = D.dias.map((d, i) => {
    const [a, m, dd] = d.data.split("-").map(Number);
    const dt = new Date(a, m - 1, dd);
    return {
      ...d, i, n: i + 1, id: `dia-${i + 1}`, cor: TINTAS[i % TINTAS.length],
      num: dd, mes: MESES[m - 1], mesLongo: MESES_LONGOS[m - 1],
      semana: SEMANA[dt.getDay()], semanaCurta: SEMANA[dt.getDay()].slice(0, 3),
    };
  });

  const seta = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  const externo = (href) => /^https?:/.test(href) ? ' target="_blank" rel="noopener"' : "";

  /* ---------- Conteúdo ---------- */
  $$("[data-periodo]").forEach((el) => (el.textContent = D.periodo.charAt(0).toUpperCase() + D.periodo.slice(1)));
  if (D.provisorio) $("[data-provisorio]").hidden = false;

  const itemMenu = (d) => `<li><a href="#${d.id}"><span class="mega__num">${d.num}<small>${d.mes}</small></span><strong>${esc(d.semana)} · ${esc(d.tema)}</strong><span class="desc">${esc(d.resumo)}</span></a></li>`;
  $("[data-mega-dias]").innerHTML = dias.map(itemMenu).join("");
  $("[data-gaveta-dias]").innerHTML = dias.map((d) => `<li><a href="#${d.id}"><b>${d.semanaCurta} ${d.num}/${String(MESES.indexOf(d.mes) + 1).padStart(2, "0")}</b>${esc(d.tema)}</a></li>`).join("");

  const cardHTML = (d) => {
    const max = 3, ev = d.eventos.slice(0, max), resto = d.eventos.length - max;
    return `<button class="card" type="button" style="--cor:${d.cor}" data-abrir="${d.id}" aria-label="${esc(`${d.semana}, ${d.num} de ${d.mesLongo}: ${d.tema}. Ver o dia`)}">
      <canvas class="card__tinta" width="0" height="0"></canvas>
      ${window.criarCena(d.cena, d.i)}
      <span class="card__cab"><span class="card__semana">${esc(d.semana)}</span><span class="card__dia">Dia ${d.n}</span></span>
      <span class="card__num">${d.num}<small>${d.mes}</small></span>
      <h3 class="card__tema">${esc(d.tema)}</h3>
      <ul class="card__eventos">${ev.map((e) => `<li><b>${esc(e.hora)}</b><span>${esc(e.titulo)}</span></li>`).join("")}${resto > 0 ? `<li><b></b><span class="card__mais">+ ${resto} ${resto > 1 ? "atividades" : "atividade"}</span></li>` : ""}</ul>
      <span class="card__ver">Ver o dia ${seta}</span>
    </button>`;
  };
  $("[data-cards]").innerHTML = dias.map((d) => `<li>${cardHTML(d)}</li>`).join("");

  // Kit
  const K = D.kit;
  $("[data-kit-preco]").outerHTML = K.preco ? `<b>${esc(K.preco)}</b>` : `<span class="nota">${esc(K.precoNota || "Preço a divulgar")}</span>`;
  $("[data-kit-passos]").innerHTML = K.passos.map((p) => `<li>${esc(p)}</li>`).join("");
  const linkKit = $("[data-kit-link]");
  if (K.link) { linkKit.href = K.link; linkKit.target = "_blank"; linkKit.rel = "noopener"; linkKit.insertAdjacentHTML("beforeend", seta); }
  else { linkKit.setAttribute("aria-disabled", "true"); linkKit.textContent = "Loja do kit abre em breve"; }
  window.criarKit?.({ secao: $("#kit"), itens: K.itens, esc, calmo });

  // Contatos
  const ICONES = {
    whatsapp: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.5l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3Z"/></svg>',
    instagram: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="17.5" cy="6.5" r="1.3" fill="currentColor"/></svg>',
    youtube: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="4" fill="none" stroke="currentColor" stroke-width="2"/><path d="M10 9v6l5-3z" fill="currentColor"/></svg>',
    site: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3Z" fill="none" stroke="currentColor" stroke-width="2"/></svg>',
  };
  const linkContato = (c, icone, zap) => {
    const corpo = `<span class="ico${zap ? " ico--zap" : ""}">${ICONES[icone]}</span><span><strong>${esc(c.nome)}</strong><small>${esc(c.usuario || c.texto || "")}</small></span>`;
    return c.href
      ? `<li><a href="${esc(c.href)}"${externo(c.href)}>${corpo}<span class="ir">${seta}</span></a></li>`
      : `<li><div class="vazio">${corpo}<span class="ir">em breve</span></div></li>`;
  };
  $("[data-whatsapp]").innerHTML = D.contatos.whatsapp.map((c) => linkContato(c, "whatsapp", true)).join("");
  $("[data-redes]").innerHTML = D.contatos.redes.map((c) => linkContato(c, c.icone || "instagram")).join("");
  $("[data-sites]").innerHTML = D.contatos.sites.map((c) => linkContato(c, "site")).join("");

  // FAQ
  $("[data-faq]").innerHTML = D.faq.map((f) => `<details class="pergunta"><summary>${esc(f.p)}<i aria-hidden="true"></i></summary>
    <div class="resposta"><p>${esc(f.r)}</p>${f.link ? `<a href="${esc(f.link.href)}"${externo(f.link.href)}>${esc(f.link.rotulo)} →</a>` : ""}</div></details>`).join("");
  $$(".pergunta").forEach((p) => {
    p.addEventListener("toggle", () => p.classList.toggle("abrindo", p.open));
    // Aberto, o bloco inteiro fecha ao clicar (menos em links ou ao selecionar um trecho do texto).
    p.addEventListener("click", (e) => {
      if (!p.open || e.target.closest("summary, a")) return;
      const s = getSelection();
      if (!s.isCollapsed && p.contains(s.anchorNode)) return;
      p.open = false;
    });
  });

  // Rabiscos do fundo (js/rabiscos.js), nas cores da tinta
  window.criarRabiscos?.({ secao: $("#faq"), cores: TINTAS });

  // Conheça a Poli
  $("[data-conheca]").innerHTML = D.conheca.map((c) => `<li><h3>${esc(c.titulo)}</h3><p>${esc(c.texto)}</p>${c.link
    ? `<a href="${esc(c.link)}"${externo(c.link)}>${esc(c.rotulo || "Saiba mais")} ${seta}</a>`
    : `<span class="embreve">Link em breve</span>`}</li>`).join("");

  /* ---------- Hero rotativo ---------- */
  const hero = $(".hero");
  const TEMPO = 7000;
  hero.style.setProperty("--tempo", TEMPO + "ms");
  // Cada palavra do título entra um pouco depois da anterior.
  const palavras = (t) => t.split(" ").map((p, k) => `<span class="palavra" style="--k:${k}">${esc(p)}</span>`).join(" ");
  $("[data-hero]").innerHTML = D.hero.map((s, i) => `<div class="slide${i === 0 ? " ativo" : ""}" id="slide-${i}" role="tabpanel" aria-roledescription="slide" aria-label="${i + 1} de ${D.hero.length}"${i ? ' aria-hidden="true"' : ""}>
      ${i === 0 ? "<h1>" : '<p class="h1" role="heading" aria-level="2">'}${palavras(s.titulo)}${i === 0 ? "</h1>" : "</p>"}
      <p>${esc(s.texto)}</p>
      ${s.nota ? `<p class="nota">${esc(s.nota)}</p>` : ""}
      <a class="botao ${i === 0 ? "botao--sol" : "botao--claro"}" href="${esc(s.botao.href)}">${esc(s.botao.rotulo)} ${seta}</a>
    </div>`).join("");
  $("[data-hero-pontos]").innerHTML = D.hero.map((_, i) => `<button type="button" role="tab" aria-controls="slide-${i}" aria-selected="${i === 0}" aria-label="Mensagem ${i + 1}"><i></i></button>`).join("");

  // Tinta atrás do texto e onda que troca de slide (js/tinta.js). Sem suporte, a troca é direta.
  const tinta = window.criarTinta?.(hero, { calmo }) || null;

  let atual = 0, timer = null, inicioT = 0, resta = TEMPO, pausas = new Set(), trocando = false, fila = -1;
  const mostrar = (i) => {
    const alvo = (i + D.hero.length) % D.hero.length;
    if (trocando) { fila = alvo; return; }
    if (alvo === atual) return;
    clearTimeout(timer); trocando = true;
    const virar = () => {
      trocando = false; atual = alvo;
      $$(".slide", hero).forEach((s, k) => { s.classList.toggle("ativo", k === atual); s.toggleAttribute("aria-hidden", k !== atual); });
      $$("[data-hero-pontos] button").forEach((b, k) => b.setAttribute("aria-selected", k === atual));
      hero.dataset.ativo = String(atual);
      resta = TEMPO; agendar();
      if (fila >= 0) { const f = fila; fila = -1; mostrar(f); }
    };
    if (tinta?.ativa) tinta.trocar(alvo, virar); else virar();
  };
  const agendar = () => {
    clearTimeout(timer);
    if (pausas.size || trocando) return;
    inicioT = performance.now();
    timer = setTimeout(() => mostrar(atual + 1), resta);
  };
  const pausar = (motivo) => {
    if (!pausas.size) { clearTimeout(timer); resta = Math.max(0, resta - (performance.now() - inicioT)); }
    pausas.add(motivo); hero.classList.add("pausado");
  };
  const retomar = (motivo) => {
    if (!pausas.delete(motivo)) return;
    if (!pausas.size) { hero.classList.remove("pausado"); agendar(); }
  };
  // Pausa para quem está lendo ou vai clicar; pintar no resto da tela não segura a troca.
  hero.addEventListener("pointerover", (e) => {
    if (e.pointerType !== "mouse") return;
    if (e.target.closest(".slide p:not(.h1), .slide .botao, .hero__controles")) pausar("mouse"); else retomar("mouse");
  });
  hero.addEventListener("pointerleave", () => retomar("mouse"));
  hero.addEventListener("focusin", () => pausar("foco"));
  hero.addEventListener("focusout", (e) => !hero.contains(e.relatedTarget) && retomar("foco"));
  document.addEventListener("visibilitychange", () => (document.hidden ? pausar("aba") : retomar("aba")));
  $$("[data-hero-pontos] button").forEach((b, k) => b.addEventListener("click", () => mostrar(k)));
  new IntersectionObserver(([e]) => {
    const vendo = e.intersectionRatio > .15;
    tinta?.visivel(vendo);
    if (vendo) retomar("fora"); else pausar("fora");
  }, { threshold: [0, .15, .16] }).observe(hero);
  // Com um dia aberto (ou o card virando), a abertura para, e a virada fica com o computador só para ela.
  const segurarAbertura = (sim) => { tinta?.segurar(sim); if (sim) pausar("dia"); else retomar("dia"); };
  agendar();

  /* ---------- Calendário: trilho com cards que crescem ao entrar ---------- */
  const trilho = $("[data-trilho]");
  const itens = $$(".trilho__lista > li");
  // Observa o <li> (que não é escalado) para não realimentar a medida.
  const obsCards = new IntersectionObserver((entradas) => {
    entradas.forEach((e) => {
      const r = Math.min(1, e.intersectionRatio * 1.12);
      e.target.firstElementChild.style.setProperty("--s", (0.84 + 0.16 * r).toFixed(3));
    });
  }, { root: trilho, threshold: Array.from({ length: 21 }, (_, i) => i / 20) });
  itens.forEach((li) => obsCards.observe(li));

  const passo = () => (itens[1]?.offsetLeft - itens[0]?.offsetLeft) || 300;
  const [btnVolta, btnVai] = $$("[data-cal]");
  $$("[data-cal]").forEach((b) => b.addEventListener("click", () => trilho.scrollBy({ left: Number(b.dataset.cal) * passo() * 2, behavior: calmo() ? "auto" : "smooth" })));
  const atualizarSetas = () => {
    btnVolta.disabled = trilho.scrollLeft < 4;
    btnVai.disabled = trilho.scrollLeft + trilho.clientWidth > trilho.scrollWidth - 4;
  };
  trilho.addEventListener("scroll", atualizarSetas, { passive: true });
  addEventListener("resize", atualizarSetas);
  atualizarSetas();
  trilho.addEventListener("keydown", (e) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    trilho.scrollBy({ left: (e.key === "ArrowRight" ? 1 : -1) * passo(), behavior: calmo() ? "auto" : "smooth" });
  });

  // Arrastar com o mouse (no toque, a rolagem nativa já resolve)
  let arraste = null, arrastou = false;
  trilho.addEventListener("pointerdown", (e) => {
    if (e.pointerType !== "mouse" || e.button !== 0) return;
    arraste = { x: e.clientX, s: trilho.scrollLeft, id: e.pointerId }; arrastou = false;
  });
  trilho.addEventListener("pointermove", (e) => {
    if (!arraste) return;
    const dx = e.clientX - arraste.x;
    if (!arrastou && Math.abs(dx) > 6) { arrastou = true; trilho.classList.add("arrastando"); trilho.setPointerCapture(arraste.id); }
    if (arrastou) trilho.scrollLeft = arraste.s - dx;
  });
  const soltar = () => {
    if (!arraste) return;
    arraste = null;
    if (arrastou) {
      // Reativa o snap a partir da posição atual, sem salto
      const x = trilho.scrollLeft;
      trilho.classList.remove("arrastando");
      trilho.scrollLeft = x;
    }
  };
  trilho.addEventListener("pointerup", soltar);
  trilho.addEventListener("pointercancel", soltar);
  trilho.addEventListener("click", (e) => { if (arrastou) { e.preventDefault(); e.stopPropagation(); arrastou = false; } }, true);
  trilho.addEventListener("dragstart", (e) => e.preventDefault());

  // Tinta que enche o card com o mouse (no toque, o card da vez) e cobre o topo do dia ao trocar (js/cards.js)
  const cartoes = window.criarCards({ trilho, cards: $$("[data-abrir]"), calmo });

  // Mapa do campus no fundo e o circular com uma parada por dia (js/mapa.js)
  const mapa = window.criarMapa({ secao: $("#calendario"), trilho, itens, dias, calmo });

  /* ---------- Página do dia ---------- */
  const telaDia = $("#dia");
  const conteudoDia = $("[data-dia-conteudo]");
  const rolagemDia = $("[data-dia-rolagem]");
  const ondaDia = $("[data-dia-onda]");
  let diaAberto = -1, animando = false;

  const fotosHTML = (d) => {
    const fotos = (d.fotos || []).map((f) => (typeof f === "string" ? { src: f, legenda: "" } : f));
    if (!fotos.length) return "";
    return `<section class="dia__fotos" aria-labelledby="fotos-titulo"><h2 id="fotos-titulo">Em anos anteriores</h2>
      <div class="galeria">${fotos.slice(0, 5).map((f) => `<figure><img src="${esc(f.src)}" alt="${esc(f.legenda || `Foto de ${d.tema} em anos anteriores`)}" loading="lazy"></figure>`).join("")}</div></section>`;
  };
  // Paisagem do topo (js/cenas.js): ao lado do texto nas telas largas e embaixo dele nas estreitas, como no CSS.
  let larguraCapa = 0;
  const larguraDia = () => (telaDia.hidden ? raiz : rolagemDia).clientWidth;
  const capaDia = (d) => {
    const l = larguraCapa = larguraDia(), aoLado = l > 900, alt = aoLado ? 466 : 400;
    const k = aoLado ? Math.min(2, Math.max(1.45, l / 660)) : Math.min(1.7, l / 290);   // tamanho do desenho
    const coluna = Math.min(l, 1256);
    return { k, html: window.criarCapa(d.cena, d.i, { larg: l / k, alt: alt / k, cx: (l / 2 + (aoLado ? coluna * .265 : 0)) / k, livre: aoLado ? (l / 2 - coluna * .07) / k : 0 }) };
  };
  const paginaDia = (d) => `
    <header class="dia__cab${window.ceuDaCena(d.cena).noite ? " noite" : ""}">
      <div class="dia__capa"></div>
      <span class="dia__num" aria-hidden="true">${d.num}</span>
      <div><p class="data">${esc(d.semana)}, ${d.num} de ${d.mesLongo} · Dia ${d.n} de ${dias.length}</p><h1 id="dia-titulo" tabindex="-1">${esc(d.tema)}</h1></div>
      <p class="intro">${esc(d.intro)}</p>
    </header>
    <div class="dia__corpo">
      <div class="dia__secoes">
        <section aria-labelledby="prog-titulo">
          <h2 id="prog-titulo">Programação</h2>
          <ol class="linha-tempo">${d.eventos.map((e) => `<li class="evento">
            <span class="evento__hora">${esc(e.hora)}</span>
            <div><h3>${esc(e.titulo)}</h3>
              <p class="evento__local">${esc(e.local)} <span class="tag${e.onde === "fora" ? " tag--fora" : ""}">${e.onde === "fora" ? "Fora da Poli" : "Na Poli"}</span></p>
              <p>${esc(e.texto)}</p></div></li>`).join("")}</ol>
        </section>
        <aside class="dia__lado">
          <h3>Antes de sair de casa</h3>
          <p>Confira as dicas de roupa e como chegar nas dúvidas frequentes. Mudanças de última hora saem no grupo de WhatsApp dos bixos.</p>
          <a class="botao" href="#faq">Ver as dúvidas</a>
          ${D.provisorio ? '<span class="selo">Programação provisória</span>' : ""}
        </aside>
      </div>
      ${fotosHTML(d)}
      <nav class="dia__outros" aria-label="Outros dias">${dias.map((o) => `<a href="#${o.id}"${o.i === d.i ? ' aria-current="page"' : ""}><span>${o.semanaCurta}</span><b>${o.num}</b></a>`).join("")}</nav>
    </div>`;

  // Cores do dia, na página e na cópia dela que aparece na virada
  const pintarBarra = (d) => $(".dia__barra", telaDia).classList.toggle("noite", window.ceuDaCena(d.cena).noite);
  const pintarDia = (el, d) => { el.style.setProperty("--cor", d.cor); el.style.setProperty("--ceu", window.ceuDaCena(d.cena).cor); };
  const montarCapa = () => {
    const { k, html } = capaDia(dias[diaAberto]), cab = $(".dia__cab", conteudoDia);
    cab.style.setProperty("--k", k.toFixed(3));
    $(".dia__capa", cab).innerHTML = html;
  };
  // Com a página aberta, a paisagem ganha vida: o sol sobe, a bola entra no gol, as nuvens andam.
  const animarCapa = () => { const c = $(".capa", conteudoDia); c.getBoundingClientRect(); c.classList.add("capa--viva"); };
  const pararCapa = () => $$(".nuvem, .cena__decola, .cena__balanca", conteudoDia).forEach((n) => { n.style.translate = getComputedStyle(n).translate; n.style.animation = "none"; });

  const preencherDia = (i, entrada = true) => {
    const d = dias[i];
    diaAberto = i;
    pintarDia(telaDia, d); pintarBarra(d);
    conteudoDia.innerHTML = paginaDia(d);
    montarCapa();
    conteudoDia.classList.remove("entra");
    if (entrada) { void conteudoDia.offsetWidth; conteudoDia.classList.add("entra"); }
    $("[data-dia-ir='-1']").disabled = i === 0;
    $("[data-dia-ir='1']").disabled = i === dias.length - 1;
    rolagemDia.scrollTop = 0;
    document.title = `${d.tema} · Semana de Recepção Poli ${D.ano}`;
  };

  // Largura útil (sem a barra de rolagem), usada também pelo CSS em --lateral.
  const raiz = document.documentElement;
  const medirLargura = () => { if (!raiz.classList.contains("dia-aberto")) raiz.style.setProperty("--vw", raiz.clientWidth + "px"); };
  medirLargura();
  addEventListener("resize", medirLargura);
  addEventListener("resize", () => { if (!telaDia.hidden && larguraDia() !== larguraCapa) { montarCapa(); animarCapa(); } });

  const mostrarTelaDia = () => {
    raiz.style.setProperty("--barra", innerWidth - raiz.clientWidth + "px");
    raiz.classList.add("dia-aberto");
    telaDia.hidden = false;
    rolagemDia.scrollTop = 0;
    animarCapa();
  };
  const esconderTelaDia = () => {
    telaDia.hidden = true;
    raiz.classList.remove("dia-aberto");
    medirLargura();
  };

  const visivel = (r) => r.width > 0 && r.right > 0 && r.left < innerWidth && r.bottom > alturaTopo() && r.top < innerHeight;

  // Monta os dois lados: o card na frente e a página do dia, em tamanho real, no verso.
  const criarVirada = (card, rolagem = 0) => {
    const W = raiz.clientWidth, H = innerHeight - alturaTopo();
    const r = card.getBoundingClientRect(), naTela = visivel(r);
    const el = document.createElement("div");
    el.className = "virada";
    el.inert = true;
    el.setAttribute("aria-hidden", "true");
    el.innerHTML = `<div class="virada__fundo"></div>
      <div class="virada__face virada__frente">${card.outerHTML}</div>
      <div class="virada__face virada__verso">${rolagemDia.innerHTML}</div>`;
    $$("[id]", el).forEach((n) => n.removeAttribute("id"));
    const frente = $(".virada__frente", el), verso = $(".virada__verso", el);
    const w = card.offsetWidth, h = card.offsetHeight;
    Object.assign(frente.style, { width: w + "px", height: h + "px" });
    // Tamanho do card no centro da tela, com o mesmo formato
    const centro = Math.min(1.1, (H - 32) / h, (W - 32) / w);
    $(".card", frente).style.visibility = "visible";
    $(".dia__conteudo", verso).classList.remove("entra");   // a cópia já aparece pronta
    verso.style.width = W + "px";
    pintarDia(verso, dias[diaAberto]);
    document.body.appendChild(el);
    // Reduzida, a página mostra só a coluna de conteúdo, sem as margens laterais das telas largas
    const coluna = Math.min(W, $(".dia__corpo", verso).offsetWidth);
    // Altura suficiente para preencher o card quando está reduzida
    const altura = Math.max(H, h * coluna / w);
    verso.style.height = altura + "px";
    const x = naTela ? r.left + r.width / 2 : W / 2;
    return {
      el, frente, verso, fundo: $(".virada__fundo", el), W, H, w, h, centro, coluna, altura, rolagem, naTela, sombra: getComputedStyle(card).boxShadow,
      sentido: x <= W / 2 ? 1 : -1,   // gira na direção em que se move
      // Centro e escala do card no lugar dele; vindo do menu, com o card fora da tela, começa no centro.
      x,
      y: naTela ? r.top + r.height / 2 - alturaTopo() : H / 2,
      escala: naTela ? r.width / w : .9,
    };
  };

  /* 1) O card sai do lugar, vai ao centro e gira, sempre no formato original (frente e verso têm o mesmo tamanho).
     2) Parado no centro, o verso expande desse formato até o da tela, e a página cresce junto com a largura. */
  const VIRA = .54; // fim do giro e começo da expansão (0 a 1)
  const RAIO = 14;  // cantos do card
  const limita = (t) => Math.min(1, Math.max(0, t));
  const suave = (t) => t * t * t * (t * (6 * t - 15) + 10);
  const suaveLeve = (t) => t * t * (3 - 2 * t);
  const poseVirada = (v, t) => {
    const vai = suave(limita(t / VIRA)), abre = suaveLeve(limita((t - VIRA) / (1 - VIRA)));
    const escala = v.escala + (v.centro - v.escala) * vai, w = v.w * escala, h = v.h * escala;
    return { vai, abre, escala, x: v.x + (v.W / 2 - v.x) * vai, y: v.y + (v.H / 2 - v.y) * vai, larg: w + (v.W - w) * abre, alt: h + (v.H - h) * abre };
  };
  const quadrosVirada = (v) => {
    const sentido = v.sentido;
    const N = 72, meio = VIRA / 2;
    const tempos = [...new Set([...Array.from({ length: N + 1 }, (_, k) => k / N), meio, VIRA])].sort((p, q) => p - q);
    const frente = [], verso = [], fundo = [], conteudo = [];
    for (const t of tempos) {
      const { vai, abre, escala, x, y, larg, alt } = poseVirada(v, t);
      const angulo = 180 * vai * sentido;
      // Gira em torno do próprio centro; k é a escala do lado (largura e altura dele em tamanho natural)
      const pose = (giro, k, l, a) => `translate(${x}px, ${y}px) perspective(1600px) rotateY(${giro}deg) scale(${k}) translate(${-l / 2}px, ${-a / 2}px)`;
      if (t <= meio) frente.push({ offset: t, transform: pose(angulo, escala, v.w, v.h), opacity: v.naTela ? 1 : limita(t / .1) });
      if (t >= meio) {
        const reduzida = v.w * escala / v.coluna, k = reduzida + (1 - reduzida) * abre;
        const visivelLarg = larg / k, visivelAlt = alt / k;
        // Os cantos só ficam retos quando as bordas já encostam nas da tela
        const raio = RAIO * v.centro * limita((1 - abre) / .04) / k;
        verso.push({
          offset: t, opacity: 1,
          transform: pose(angulo - 180 * sentido, k, v.W, visivelAlt),
          clipPath: `inset(0px ${Math.max(0, (v.W - visivelLarg) / 2)}px ${Math.max(0, v.altura - visivelAlt)}px round ${raio}px)`,
        });
      }
      fundo.push({ offset: t, opacity: .5 * vai });
      conteudo.push({ offset: t, transform: `translateY(${-v.rolagem * abre}px)` });
    }
    // Fora do seu trecho, cada lado fica invisível
    const f = frente.at(-1), b = verso[0];
    frente.push({ ...f, opacity: 0 }, { ...f, offset: 1, opacity: 0 });
    verso.unshift({ ...b, offset: 0, opacity: 0 }, { ...b, opacity: 0 });
    return { frente, verso, fundo, conteudo };
  };
  const animarVirada = async (v, ida) => {
    const q = quadrosVirada(v);
    const op = { duration: ida ? 1250 : 1050, direction: ida ? "normal" : "reverse", fill: "both", easing: "linear" };
    const anims = [v.frente.animate(q.frente, op), v.verso.animate(q.verso, op), v.fundo.animate(q.fundo, op)];
    // Se a página estava rolada ao fechar, ela volta ao topo enquanto encolhe
    if (v.rolagem) anims.push($(".dia__conteudo", v.verso).animate(q.conteudo, op));
    // A sombra nasce junto com o movimento, sem aparecer de repente
    const sombra = "0 30px 60px -20px rgba(0, 0, 44, .45)";
    anims.push($(".card", v.frente).animate([{ boxShadow: v.sombra }, { boxShadow: sombra, offset: .2 }, { boxShadow: sombra }], op));
    // A pincelada acompanha o relógio da virada (js/pincelada.js)
    const tinta = window.criarPincelada({ atras: v.fundo, W: v.W, H: v.H, cor: dias[diaAberto].cor, pose: (t) => poseVirada(v, t), lado: v.sentido, escala: v.w * v.centro / 310 });
    const pintar = () => {
      if (!v.el.isConnected) { tinta.soltar(); return; }
      const t = Math.min(1, anims[0].currentTime / op.duration);
      tinta.desenhar(ida ? t : 1 - t);
      requestAnimationFrame(pintar);
    };
    if (tinta) pintar();
    await Promise.all(anims.map((a) => a.finished.catch(() => {})));
  };

  // Se o endereço mudou durante a animação (ex.: botão voltar), acerta a tela ao terminar.
  const terminarAnimacao = () => {
    animando = false; segurarAbertura(diaAberto >= 0);
    if (indiceDoHash() !== diaAberto) rota(true);
  };

  async function abrirDia(i, animar = true) {
    if (i < 0 || i >= dias.length || animando) return;
    fecharMega(); fecharGaveta();
    if (diaAberto >= 0) {
      // Já está aberto: a tinta do novo dia cobre o topo, e só então o conteúdo troca
      if (i === diaAberto) return;
      rolagemDia.scrollTop = 0;
      const altura = Math.round($(".dia__cab", conteudoDia).getBoundingClientRect().bottom - telaDia.getBoundingClientRect().top);
      cartoes.cobrirTopo(ondaDia, altura, window.ceuDaCena(dias[i].cena).cor, () => { preencherDia(i); animarCapa(); $("#dia-titulo").focus({ preventScroll: true }); });
      if (!calmo()) setTimeout(() => pintarBarra(dias[i]), 340);   // os botões trocam de cor quando a tinta passa por trás deles
      diaAberto = i;
      return;
    }
    animando = true; segurarAbertura(true);
    const card = $(`[data-abrir="${dias[i].id}"]`);
    if (animar && !calmo()) {
      preencherDia(i, false);
      cartoes.prender(i, !visivel(card.getBoundingClientRect()));
      const v = criarVirada(card);
      cartoes.acompanhar(i, $(".card__tinta", v.frente));
      card.style.visibility = "hidden";
      await animarVirada(v, true);
      mostrarTelaDia();
      v.el.remove();
      card.style.visibility = "";
    } else {
      preencherDia(i);
      cartoes.prender(i, true);
      mostrarTelaDia();
      if (!calmo()) telaDia.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 250 });
    }
    $("#dia-titulo").focus({ preventScroll: true });
    terminarAnimacao();
  }

  async function fecharDia(animar = true) {
    if (diaAberto < 0 || animando) return;
    animando = true;
    cartoes.concluirTopo();
    cartoes.prender(diaAberto, true);
    const card = $(`[data-abrir="${dias[diaAberto].id}"]`);
    const rolagem = rolagemDia.scrollTop;
    pararCapa();
    esconderTelaDia();
    if (animar && !calmo()) {
      // Leva o calendário e o card para a tela antes de medir
      const sec = $("#calendario");
      const topoSec = sec.getBoundingClientRect().top + scrollY - alturaTopo();
      const fora = scrollY > topoSec + sec.offsetHeight - 200 || scrollY < topoSec - innerHeight + 300;
      if (fora) scrollTo({ top: topoSec, behavior: "instant" });
      const li = card.parentElement;
      const alvoX = li.offsetLeft - parseFloat(getComputedStyle(trilho).scrollPaddingLeft || 0);
      if (li.offsetLeft < trilho.scrollLeft || li.offsetLeft + li.offsetWidth > trilho.scrollLeft + trilho.clientWidth) trilho.scrollTo({ left: alvoX, behavior: "instant" });
      mapa.irPara(diaAberto);
      // Mede o card já no tamanho final, sem esperar a transição de aumento
      card.style.transition = "none";
      card.style.setProperty("--s", "1");
      card.style.visibility = "hidden";
      const v = criarVirada(card, rolagem);
      await animarVirada(v, false);
      card.style.visibility = "";
      card.style.transition = "";
      v.el.remove();
    }
    document.title = `Semana de Recepção Poli ${D.ano}`;
    diaAberto = -1;
    card.focus({ preventScroll: true });
    cartoes.soltar();
    terminarAnimacao();
  }

  // Rotas: #dia-N abre o dia; qualquer outro endereço fecha.
  const indiceDoHash = () => { const m = /^#dia-(\d+)$/.exec(location.hash); return m ? Number(m[1]) - 1 : -1; };
  let abertoPorClique = false;
  const rota = async (animar = true) => {
    const i = indiceDoHash();
    if (i >= 0 && i < dias.length) return abrirDia(i, animar);
    if (diaAberto >= 0) {
      abertoPorClique = false;
      const destino = location.hash && location.hash !== "#calendario" ? document.getElementById(location.hash.slice(1)) : null;
      await fecharDia(!destino);
      if (destino) destino.scrollIntoView({ behavior: calmo() ? "auto" : "smooth" });
    }
  };
  addEventListener("hashchange", () => rota(true));

  $$("[data-abrir]").forEach((c) => c.addEventListener("click", () => {
    abertoPorClique = true;
    location.hash = c.dataset.abrir;
  }));
  $("[data-fechar-dia]").addEventListener("click", () => {
    if (abertoPorClique && history.length > 1) { abertoPorClique = false; history.back(); }
    else location.hash = "calendario";
  });
  $$("[data-dia-ir]").forEach((b) => b.addEventListener("click", () => {
    const i = diaAberto + Number(b.dataset.diaIr);
    if (i >= 0 && i < dias.length) location.replace("#" + dias[i].id);
  }));
  conteudoDia.addEventListener("click", (e) => {
    const a = e.target.closest('a[href^="#dia-"]');
    if (a) { e.preventDefault(); location.replace(a.getAttribute("href")); }
  });
  addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    if (!$("#mega").hidden) { fecharMega(); $(".topo__link--menu").focus(); }
    else if (!$("#gaveta").hidden) fecharGaveta();
    else if (diaAberto >= 0) $("[data-fechar-dia]").click();
  });

  /* ---------- Cabeçalho: mega menu, gaveta e sumário ---------- */
  const btnMega = $(".topo__link--menu"), mega = $("#mega");
  function fecharMega() { mega.hidden = true; btnMega.setAttribute("aria-expanded", "false"); }
  btnMega.addEventListener("click", () => {
    const abrir = mega.hidden;
    mega.hidden = !abrir; btnMega.setAttribute("aria-expanded", String(abrir));
  });
  document.addEventListener("click", (e) => { if (!mega.hidden && !mega.contains(e.target) && !btnMega.contains(e.target)) fecharMega(); });
  mega.addEventListener("click", (e) => { if (e.target.closest("a")) fecharMega(); });

  const btnGaveta = $(".topo__menu"), gaveta = $("#gaveta");
  function fecharGaveta() { gaveta.hidden = true; btnGaveta.setAttribute("aria-expanded", "false"); document.body.classList.remove("travado"); }
  btnGaveta.addEventListener("click", () => {
    if (gaveta.hidden) { gaveta.hidden = false; btnGaveta.setAttribute("aria-expanded", "true"); document.body.classList.add("travado"); }
    else fecharGaveta();
  });
  gaveta.addEventListener("click", (e) => { if (e.target.closest("a")) fecharGaveta(); });

  // Links de seção também fecham a página do dia (via hashchange). Se o hash não mudar, rola mesmo assim.
  $$('a[href^="#"]:not([href^="#dia-"])').forEach((a) => a.addEventListener("click", (e) => {
    if (a.getAttribute("href") === location.hash) {
      e.preventDefault();
      if (diaAberto >= 0) rota(); else document.getElementById(a.getAttribute("href").slice(1))?.scrollIntoView({ behavior: calmo() ? "auto" : "smooth" });
    }
  }));

  const topo = $("#topo");
  const marcarTopo = () => topo.classList.toggle("rolou", scrollY > 8);
  addEventListener("scroll", marcarTopo, { passive: true }); marcarTopo();

  const linksSecao = $$(".topo__link[data-secao]");
  const obsSecoes = new IntersectionObserver((entradas) => {
    entradas.forEach((e) => {
      if (!e.isIntersecting) return;
      linksSecao.forEach((l) => l.classList.toggle("ativo", l.dataset.secao === e.target.id));
    });
  }, { rootMargin: "-45% 0px -50% 0px" });
  $$("main > section").forEach((s) => obsSecoes.observe(s));

  /* ---------- Fotos de fundo (js/fotos.js) ---------- */
  window.criarFotos?.({ calmo });
  $("[data-creditos]").innerHTML = "Fotos de fundo: " + D.creditosFotos.map((c) => `<a href="${esc(c.link)}"${externo(c.link)}>${esc(c.texto)}</a> (<a href="${esc(c.licencaLink)}"${externo(c.licencaLink)}>${esc(c.licenca)}</a>)`).join(", ") + '. Recortadas e com ajuste de cor. Mapa do campus: © colaboradores do <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>.';

  /* ---------- Revelar ao rolar ---------- */
  const revelar = $$(".secao h2, .secao__sub, .contato__grade, .faq__lista, .conheca__grade");
  if (!calmo()) {
    revelar.forEach((el) => el.classList.add("revela"));
    const obsRevela = new IntersectionObserver((entradas) => entradas.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("visivel"); obsRevela.unobserve(e.target); }
    }), { rootMargin: "0px 0px -8% 0px" });
    revelar.forEach((el) => obsRevela.observe(el));
  }

  // Endereço inicial: abre direto um dia (#dia-3) sem animação.
  if (indiceDoHash() >= 0) rota(false);
})();
