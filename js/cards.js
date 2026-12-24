/* Tinta do calendário: enche os cards e cobre o topo da página do dia quando ele muda.

   Um único canvas WebGL, fora da página, desenha a tinta (mesmos sombreadores da abertura) e copia o resultado
   para o canvas 2D de quem precisa. Só há desenho enquanto algo se move: card cheio é só cor de fundo (.card--cheio).
   Sem WebGL2 ou com "reduzir movimento", a cor entra com uma transição simples de CSS. */
window.criarCards = (opcoes) => {
  "use strict";
  const { trilho, cards, calmo } = opcoes;

  const TOPO_MS = 1000;                        // tempo da tinta escorrendo pelo topo da página do dia
  const SOBE = [52, 14.4], DESCE = [26, 10.2]; // mola [rigidez, freio] do card enchendo e esvaziando
  const CORRE = [150, 24];                     // enchendo depois do clique, para terminar antes de o card virar

  /* ---------- Desenho ---------- */
  let gl = null, prog, tela;
  const T = window.TintaGL;
  try {
    tela = document.createElement("canvas");
    gl = tela.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false });
    if (!gl) throw new Error("sem WebGL2");
    prog = T.programa(gl, T.V_TELA, T.COMUM + `
    uniform vec3 cor; uniform float y, celula, longo, semente, sentido, agito, escala;
    // sentido 1: a tinta escorre de cima (função cortina, em tinta.js). sentido -1: sobe de baixo, com os dedos de tinta para o alto.
    float nivel(vec2 p){
      float marola = agito * (sin(p.x * .023 + tempo * 6. + semente) * .6 + sin(p.x * .051 - tempo * 8.) * .4);
      return gotas(vec2(p.x, p.y * sentido), y * sentido + marola, celula, longo, semente);
    }
    void main(){
      vec2 p = vec2(gl_FragCoord.x, tam.y * escala - gl_FragCoord.y) / escala;
      vec3 e = sentido > 0. ? escorre(p, 0) : vec3(nivel(p), 0., 0.);
      float d = e.x, aa = .75 / escala;
      if (d > 15.) { saida = vec4(0.); return; }
      if (d < -18.) { saida = vec4(cor, 1.); return; }
      vec2 g = sentido > 0. ? e.yz : vec2(nivel(p + vec2(1,0)) - nivel(p - vec2(1,0)), nivel(p + vec2(0,1)) - nivel(p - vec2(0,1))) * .5;
      float a = smoothstep(aa, -aa, d), sombra = .10 * (1. - smoothstep(0., 13., d)) * (1. - a);
      vec3 c = ilumina(cor, g * (1. - smoothstep(0., 17., -d)) * .95, 1.);
      saida = vec4(c * a, a + sombra * (1. - a));
    }`);
    T.quadro(gl, prog); gl.useProgram(prog.p);
    tela.addEventListener("webglcontextlost", () => { gl = null; trilho.classList.add("sem-tinta"); });
  } catch (e) { gl = null; trilho.classList.add("sem-tinta"); }
  const simples = () => !gl || calmo();

  // Desenha a borda da tinta em um canvas da página, no tamanho em que ele aparece.
  const pintar = (alvo, l, a, dpr, o) => {
    const w = Math.round(l * dpr), h = Math.round(a * dpr);
    if (tela.width < w || tela.height < h) { tela.width = Math.max(tela.width, w); tela.height = Math.max(tela.height, h); }
    if (alvo.width !== w || alvo.height !== h) { alvo.width = w; alvo.height = h; }
    gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    const u = prog.u;
    gl.uniform2f(u.tam, l, a); gl.uniform1f(u.escala, dpr); gl.uniform1f(u.tempo, performance.now() / 1000 % 1000);
    gl.uniform3fv(u.cor, T.rgb(o.cor));
    ["y", "celula", "longo", "semente", "sentido", "agito"].forEach((k) => gl.uniform1f(u[k], o[k]));
    if (o.cortina) { gl.uniform4fv(u.filetes, o.cortina.filetes); gl.uniform4fv(u.faixa, o.cortina.faixa); }
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    const c = alvo.getContext("2d");
    c.clearRect(0, 0, w, h); c.drawImage(tela, 0, tela.height - h, w, h, 0, 0, w, h);
  };
  const limpar = (alvo) => { alvo.width = alvo.height = 0; };

  /* ---------- Cards ---------- */
  // n: quanto o card está cheio (0 a 1). copia: canvas do card que gira na virada, desenhado no lugar dele.
  const lista = cards.map((el, i) => ({ el, i, cor: el.style.getPropertyValue("--cor").trim(), tela: el.querySelector(".card__tinta"), n: 0, v: 0, alvo: 0, semente: 0, copia: null, corre: false }));
  let presa = -1, ativa = 0, naTela = false;
  const mouse = matchMedia("(hover: hover)");

  const desenharCard = (c) => {
    const l = c.el.clientWidth, a = c.el.clientHeight, vel = Math.min(3, Math.abs(c.v));
    const o = { cor: c.cor, y: a + 30 - c.n * (a + 62), celula: l / 5, longo: 6 + 34 * vel, semente: c.semente, sentido: -1, agito: 2 + 5 * vel };
    pintar(c.copia || c.tela, l, a, Math.min(2, devicePixelRatio || 1), o);   // durante a virada, o original está escondido
  };
  const cheio = (c, sim) => [c.el, c.copia?.parentElement].forEach((e) => e?.classList.toggle("card--cheio", sim));
  const terminar = (c) => {   // chegou: vira cor lisa (ou nada) e para de desenhar
    c.n = c.alvo; c.v = 0; cheio(c, c.n === 1);
    limpar(c.tela); if (c.copia) limpar(c.copia);
    c.copia = null; c.corre = false;
  };
  const levar = (c, alvo, ja = false) => {
    if (c.alvo === alvo && !ja) return;
    c.alvo = alvo; c.el.classList.toggle("card--pintado", alvo === 1);
    if (ja || simples()) { terminar(c); return; }
    if (c.n === 0) c.semente = Math.random() * 90;
    rodar();
  };

  // Um card fica cheio com o mouse ou o foco do teclado nele. No toque, é o card da vez na rolagem.
  const quer = (c) => c.i === presa || c.el.matches(":focus-visible") || (mouse.matches ? c.el.matches(":hover") : naTela && c.i === ativa);
  const reavaliar = () => lista.forEach((c) => levar(c, quer(c) ? 1 : 0));

  /* ---------- Topo da página do dia ---------- */
  let topo = null;   // { tela, l, a, t0, cor, semente, aoCobrir }
  const fimTopo = () => {
    const o = topo; if (!o) return;
    topo = null; o.aoCobrir(); limpar(o.tela); o.tela.hidden = true;
  };
  const desenharTopo = (agora) => {
    const t = Math.min(1, (agora - topo.t0) / TOPO_MS);
    if (t >= 1) { fimTopo(); return; }
    pintar(topo.tela, topo.l, topo.a, topo.dpr, {
      cor: topo.cor, y: 0, celula: 1, longo: 0, semente: 0, sentido: 1, agito: 0,
      cortina: T.cortina(topo.l, topo.a, [{ t, celula: topo.l < 760 ? 68 : 96, semente: topo.semente }]),
    });
  };

  /* ---------- Quadro a quadro ---------- */
  let pedido = 0, antes = 0;
  const passo = (ts) => {
    pedido = 0;
    const dt = Math.min(.05, Math.max(.001, (ts - antes) / 1000)); antes = ts;
    let anda = false;
    for (const c of lista) {
      if (c.n === c.alvo && !c.v) continue;
      if (simples()) { terminar(c); continue; }
      const [k, f] = c.corre ? CORRE : c.alvo ? SOBE : DESCE;
      for (let j = 0; j < 4; j++) { c.v += ((c.alvo - c.n) * k - c.v * f) * dt / 4; c.n += c.v * dt / 4; }
      if (Math.abs(c.alvo - c.n) < .012 && Math.abs(c.v) < .12) { terminar(c); continue; }
      desenharCard(c); cheio(c, false); anda = true;
    }
    if (topo) { if (simples()) fimTopo(); else desenharTopo(ts); anda = anda || !!topo; }
    if (anda) rodar();
  };
  const rodar = () => { if (!pedido) pedido = requestAnimationFrame((ts) => { if (ts - antes > 100) antes = ts - 16; passo(ts); }); };

  /* ---------- Entradas ---------- */
  lista.forEach((c) => ["pointerenter", "pointerleave", "focus", "blur"].forEach((e) => c.el.addEventListener(e, reavaliar)));
  const verVez = () => {
    const fim = trilho.scrollWidth - trilho.clientWidth;
    ativa = fim > 4 ? Math.round(Math.min(1, Math.max(0, trilho.scrollLeft / fim)) * (lista.length - 1)) : 0;
    reavaliar();
  };
  trilho.addEventListener("scroll", verVez, { passive: true });
  mouse.addEventListener("change", reavaliar);
  new IntersectionObserver(([e]) => { naTela = e.intersectionRatio > .55; reavaliar(); }, { threshold: [0, .55, .6] }).observe(trilho);

  return {
    // O card do dia aberto continua cheio. Com "ja", troca na hora, sem animação.
    prender(i, ja) {
      presa = i;
      if (ja) lista.forEach((c) => levar(c, c.i === i ? 1 : 0, true));
      else levar(lista[i], 1);
    },
    soltar() { presa = -1; verVez(); },
    // A cópia do card que vai girar continua enchendo de onde o original estava.
    acompanhar(i, copia) {
      const c = lista[i];
      if (c.n === 1 || !copia) return;
      c.copia = copia; c.corre = true; desenharCard(c);
    },
    // A tinta desce pelo topo da página do dia; aoCobrir troca o texto quando tudo está coberto.
    cobrirTopo(telaTopo, altura, cor, aoCobrir) {
      fimTopo();
      if (simples()) { aoCobrir(); return; }
      const l = telaTopo.parentElement.clientWidth, dpr = Math.min(devicePixelRatio || 1, 1.6, Math.sqrt(1.6e6 / (l * altura)));
      telaTopo.style.height = altura + "px"; telaTopo.hidden = false;
      topo = { tela: telaTopo, l, a: altura, dpr, cor, semente: Math.floor(Math.random() * 90), aoCobrir, t0: performance.now() };
      rodar();
    },
    concluirTopo: fimTopo,
  };
};
