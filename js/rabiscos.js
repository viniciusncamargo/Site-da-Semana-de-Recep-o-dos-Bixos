/* Rabiscos da vida na Poli atrás do FAQ, tom sobre tom. Ganham cor perto do mouse ou do dedo e quando uma pergunta abre.

   São SVGs espalhados numa grade irregular. O sorteio depende só da posição, então o desenho é sempre o mesmo.
   As cores do fundo e do traço ficam em css/estilo.css (--faq-fundo e --faq-risco). Nada roda enquanto está tudo parado. */
window.criarRabiscos = (opcoes) => {
  "use strict";
  const { secao, cores } = opcoes;

  const RAIO = 125;             // distância do mouse em que um rabisco acende, em px
  const ACESOS = 7, FICA = 1300; // ao abrir uma pergunta: quantos acendem e por quanto tempo, em ms

  /* ---------- Desenhos ---------- */
  // Cada um cabe em 64 x 64: [forma que ganha cor, detalhes só de traço].
  const circulo = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;
  const caixa = (x, y, l, a, r) => `M${x + r} ${y}h${l - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${a - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${2 * r - l}a${r} ${r} 0 0 1 ${-r} ${-r}v${2 * r - a}a${r} ${r} 0 0 1 ${r} ${-r}z`;
  const noCirculo = (volta, r) => `${(32 + Math.cos(volta * 2 * Math.PI) * r).toFixed(1)} ${(32 + Math.sin(volta * 2 * Math.PI) * r).toFixed(1)}`;
  const dentes = Array.from({ length: 32 }, (_, i) => noCirculo((i + (i % 4 < 2 ? .1 : -.1)) / 32, i % 4 < 2 ? 24 : 18)).join("L");
  const raios = Array.from({ length: 8 }, (_, i) => `M${noCirculo(i / 8, 18)}L${noCirculo(i / 8, 26)}`).join("");

  const DESENHOS = Object.values({
    calculadora: [caixa(15, 7, 34, 50, 7), caixa(22, 14, 20, 10, 2) + "M24 33h.1M32 33h.1M40 33h.1M24 41h.1M32 41h.1M40 41h.1M24 49h.1M32 49h8"],
    esquadro: ["M11 54V12l42 42z", "M20 45V34l11 11z"],
    engrenagem: [`M${dentes}z`, circulo(32, 32, 7)],
    capacete: ["M10 42a22 22 0 0 1 44 0z", "M5 42h54v6H5zM26 21v-5h12v5M26 21v12M38 21v12"],
    tenis: ["M7 42V22c5 4 11 3 14-2l15 14c5 3 12 3 16 5 4 2 5 6 5 10H10a3 3 0 0 1-3-3z", "M7 42h48M25 25l5-4M31 30l5-4"],
    garrafa: ["M26 19c0 6-7 6-7 14v20a4 4 0 0 0 4 4h18a4 4 0 0 0 4-4V33c0-8-7-8-7-14z", "M26 19V8h12v11M26 13h12M19 38h26"],
    oculos: ["M8 24h20v7a10 10 0 0 1-20 0zM36 24h20v7a10 10 0 0 1-20 0z", "M28 26c2-2 6-2 8 0M8 24l-4-2M56 24l4-2"],
    sol: [circulo(32, 32, 11), raios],
    caneca: ["M12 22h30v24a9 9 0 0 1-9 9H21a9 9 0 0 1-9-9z", "M42 28h5a7 7 0 0 1 0 15h-5M21 15c0-4 4-4 4-8M31 15c0-4 4-4 4-8"],
    circular: [caixa(5, 14, 54, 32, 7), "M5 32h54M18 14v18M32 14v18M46 14v18" + circulo(18, 47, 5) + circulo(46, 47, 5)],
    bandejao: [circulo(32, 32, 14), circulo(32, 32, 7) + "M6 12v9a4 4 0 0 0 8 0v-9M10 12v40M57 12c-6 4-6 14-6 20h6M57 12v40"],
    celular: [caixa(19, 6, 26, 52, 6), "M29 51h6M27 22l4 4 7-8"],
    camiseta: ["M23 10L8 18l5 12 6-3v28h26V27l6 3 5-12-15-8c-3 6-15 6-18 0z", "M27 38h10"],
    bola: [circulo(32, 32, 22), "M10 32h44M32 10v44M17 16c9 8 9 24 0 32M47 16c-9 8-9 24 0 32"],
    lapis: ["M10 54l3-13 28-28 10 10-28 28z", "M36 18l10 10M13 41l10 10"],
    livro: ["M32 17c-6-5-15-6-24-5v38c9-1 18 0 24 5 6-5 15-6 24-5V12c-9-1-18 0-24 5z", "M32 17v38M15 22c4 0 7 0 10 2M15 31c4 0 7 0 10 2"],
    lugar: ["M32 58S13 41 13 26a19 19 0 0 1 38 0c0 15-19 32-19 32z", circulo(32, 26, 7)],
    relogio: [circulo(32, 32, 23), "M32 18v14l9 6"],
    mochila: ["M14 30a18 18 0 0 1 36 0v22a5 5 0 0 1-5 5H19a5 5 0 0 1-5-5z", "M26 13V7h12v6M22 57V41h20v16M22 47h20M27 27h10"],
    duvida: ["M8 12h48v30H31L20 54V42H8z", "M27.500 23.500a4.500 4.500 0 1 1 6.500 4c-1.500.8-2 1.500-2 3M32 36v.1"],
    raio: ["M37 5L13 36h15l-4 23 27-33H35z", ""],
    atomo: [circulo(32, 32, 4), "M8 32c0-6 11-10 24-10s24 4 24 10-11 10-24 10S8 38 8 32zM20 53c-5-3-3-15 3-26S39 8 44 11s3 15-3 26-16 19-21 16zM44 53c5-3 3-15-3-26S25 8 20 11s-3 15 3 26 16 19 21 16z"],
  });

  /* ---------- Grade ---------- */
  const camada = document.createElement("div");
  camada.className = "rabiscos"; camada.setAttribute("aria-hidden", "true");
  secao.prepend(camada);

  let itens = [], largura = 0, linhas = 0;
  // Número de 0 a 1 que depende só da célula (e de k, para sortear mais de uma coisa por célula).
  const sorte = (l, c, k) => {
    let n = Math.imul(l * 374761 + c * 668265 + k * 97931 + 11, 1274126177);
    n = Math.imul(n ^ (n >>> 15), 2246822519);
    return ((n ^ (n >>> 13)) >>> 0) / 4294967296;
  };
  const completar = (altura) => {
    const estreito = largura < 760, passo = estreito ? 88 : 112, base = estreito ? 42 : 54, colunas = Math.ceil(largura / passo) + 1;
    const novos = [];
    for (; linhas * passo * .88 - 20 < altura; linhas++) {
      for (let c = -1; c < colunas; c++) {
        const lado = base * (.86 + sorte(linhas, c, 1) * .3), giro = (sorte(linhas, c, 2) - .5) * 44;
        const x = (c + (linhas % 2) / 2) * passo + (sorte(linhas, c, 3) - .5) * 20, y = linhas * passo * .88 - 20 + (sorte(linhas, c, 4) - .5) * 20;
        const k = (c + 1) * 7 + linhas * 10;   // vizinhos nunca repetem o desenho
        novos.push({ x, y, lado, cx: x + lado / 2, cy: y + lado / 2, ate: 0, sumido: false, aceso: false,
          html: `<svg class="rabisco" viewBox="0 0 64 64" style="left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;width:${lado.toFixed(1)}px;--giro:${giro.toFixed(1)}deg;--cor:${cores[(c + 1 + linhas + (linhas >> 1)) % cores.length]}">${DESENHOS[k % DESENHOS.length].map((d) => d && `<path d="${d}"/>`).join("")}</svg>` });
      }
    }
    if (!novos.length) return;
    const antes = camada.childElementCount;
    camada.insertAdjacentHTML("beforeend", novos.map((r) => r.html).join(""));
    novos.forEach((r, i) => { r.el = camada.children[antes + i]; delete r.html; });
    itens.push(...novos);
  };

  /* ---------- Espaço para o texto ---------- */
  const lista = secao.querySelector("[data-faq]"), textos = [...secao.querySelectorAll("h2, .secao__sub")];
  // Posição dentro da seção, sem contar o deslocamento da animação de entrada.
  const posicao = (el) => { let x = 0, y = 0; for (let e = el; e && e !== secao; e = e.offsetParent) { x += e.offsetLeft; y += e.offsetTop; } return { x, y }; };
  const linhasDeTexto = (el) => {
    const trecho = document.createRange(); trecho.selectNodeContents(el);
    const p = posicao(el), r = el.getBoundingClientRect();
    return [...trecho.getClientRects()].map((q) => [p.x + q.left - r.left - 14, p.y + q.top - r.top - 8, p.x + q.right - r.left + 14, p.y + q.bottom - r.top + 8]);
  };
  // O título acompanha a rolagem: os rabiscos somem para ele passar e voltam depois.
  // Também somem os que ficariam atrás das perguntas: só espia quem tem metade à mostra.
  const aMostra = (r, esq, dir) => Math.max(0, Math.min(esq, r.x + r.lado) - Math.max(0, r.x)) + Math.max(0, Math.min(largura, r.x + r.lado) - Math.max(dir, r.x));
  const abrirEspaco = () => {
    const caixas = textos.flatMap(linhasDeTexto), p = posicao(lista), dir = p.x + lista.offsetWidth, baixo = p.y + lista.offsetHeight;
    itens.forEach((r) => {
      const some = caixas.some((q) => r.x + r.lado > q[0] && r.x < q[2] && r.y + r.lado > q[1] && r.y < q[3])
        || (r.cy > p.y && r.cy < baixo && aMostra(r, p.x, dir) < r.lado / 2);
      if (some !== r.sumido) { r.sumido = some; r.el.classList.toggle("sumido", some); }
    });
  };

  /* ---------- Cor ---------- */
  let mouse = null, pedido = 0;
  const pintar = () => {
    pedido = 0;
    const s = secao.getBoundingClientRect(), agora = performance.now();
    if (s.bottom < 0 || s.top > innerHeight) mouse = null; else abrirEspaco();
    itens.forEach((r) => {
      const aceso = r.ate > agora || (!!mouse && Math.hypot(r.cx + s.left - mouse.x, r.cy + s.top - mouse.y) < RAIO);
      if (aceso !== r.aceso) { r.aceso = aceso; r.el.classList.toggle("aceso", aceso); }
    });
  };
  const pedir = () => { pedido ||= requestAnimationFrame(pintar); };
  const piscar = (escolhidos) => escolhidos.forEach((r, i) => setTimeout(() => {
    r.ate = performance.now() + FICA; pedir(); setTimeout(pedir, FICA + 20);
  }, i * 60));
  // Os rabiscos à mostra mais próximos de um ponto da tela.
  const perto = (x, y, quantos, alcance) => {
    const s = secao.getBoundingClientRect();
    return itens.map((r) => ({ r, d: Math.hypot(r.cx + s.left - x, r.cy + s.top - y) }))
      .filter(({ r, d }) => !r.sumido && d < alcance && r.cx > 0 && r.cx < largura && r.cy + s.top > 0 && r.cy + s.top < innerHeight)
      .sort((a, b) => a.d - b.d).slice(0, quantos).map(({ r }) => r);
  };

  secao.addEventListener("pointermove", (e) => { if (e.pointerType !== "touch") { mouse = { x: e.clientX, y: e.clientY }; pedir(); } });
  secao.addEventListener("pointerleave", () => { mouse = null; pedir(); });
  secao.addEventListener("pointerdown", (e) => { if (e.pointerType === "touch" && !e.target.closest(".pergunta")) piscar(perto(e.clientX, e.clientY, 4, RAIO)); });
  // "toggle" não sobe pela página, por isso é ouvido na descida.
  secao.addEventListener("toggle", (e) => {
    if (!e.target.open) return;
    const r = e.target.getBoundingClientRect();
    requestAnimationFrame(() => { completar(secao.offsetHeight); abrirEspaco(); piscar(perto(r.left + r.width / 2, r.top + r.height / 2, ACESOS, Infinity)); });
  }, true);
  addEventListener("scroll", () => { const s = secao.getBoundingClientRect(); if (s.bottom > 0 && s.top < innerHeight) pedir(); }, { passive: true });

  // Largura nova refaz a grade. Altura maior (pergunta aberta) só acrescenta linhas, sem mexer nas que já estão lá.
  const obs = new ResizeObserver(() => {
    const l = secao.clientWidth;
    if (!l) return;   // seção escondida pela página do dia
    if (l !== largura) { largura = l; linhas = 0; itens = []; camada.textContent = ""; }
    completar(secao.offsetHeight); abrirEspaco();
  });
  [secao, lista, ...textos].forEach((el) => obs.observe(el));
};
