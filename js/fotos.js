/* Fotos de fundo reveladas pela tinta: ao rolar, uma mancha se abre e a foto cresce até ocupar a faixa inteira.

   A foto é um <img> comum. Por cima dela, um <canvas> pinta a cor da página e abre o buraco em forma de mancha;
   quando a foto está toda à mostra, o <canvas> some. Sem WebGL2 ou com movimento reduzido, a foto só aparece. */
window.criarFotos = (opcoes) => {
  "use strict";
  const { calmo } = opcoes;
  const { COMUM, V_TELA, rgb, programa, quadro } = window.TintaGL;

  const DES = 520, GRADE = 260;   // lado do desenho da mancha e da textura que o guarda
  const PARALAXE = .16;       // quanto a foto fica para trás em relação à página (0 = presa)
  const ANEIS = { azul: ["#ffcb3a", "#ff7352"], claro: ["#ff7352", "#b59dff"], noite: ["#5f90ff", "#ffcb3a"] };

  const F_FOTO = COMUM + `
  uniform sampler2D mapa; uniform vec2 centro; uniform float zoom, escala, semente; uniform vec3 capa, anel1, anel2;
  const float G1 = 24., G2 = 16., LARG = 40.;   // largura dos dois anéis de tinta, em px
  // Distância até a beira da mancha, em px (positiva = dentro)
  float dist(vec2 p){
    vec2 q = (p - centro) / zoom, c = clamp(q, -DESENHO * .5 + 2., DESENHO * .5 - 2.);
    return (texture(mapa, c / DESENHO + .5).x - length(q - c)) * zoom;
  }
  void main(){
    vec2 p = vec2(gl_FragCoord.x, tam.y * escala - gl_FragCoord.y) / escala;
    float aa = .75 / escala;
    if (zoom < .02) { saida = vec4(capa, 1.); return; }
    vec2 w = vec2(onda2(p / 110. + semente), onda2(p / 110. + 31. + semente)) + vec2(onda2(p / 34. + 7.), onda2(p / 34. + 53.)) * .16;
    vec2 q = p + w * 26.;
    float d = dist(q);
    if (d > LARG + 18.) { saida = vec4(0.); return; }
    vec2 rumo = vec2(dist(q + vec2(1.5,0)) - dist(q - vec2(1.5,0)), dist(q + vec2(0,1.5)) - dist(q - vec2(0,1.5))) / 3.;
    // A divisa entre as cores ondula por conta própria, como tinta que se espalhou
    float g1 = G1 + onda2(p / 70. + 90. + semente) * 13., larg = LARG + onda2(p / 52. + 140. + semente) * 11.;
    float a = (1. - smoothstep(larg - 2., larg + 13., d)) * .36; vec3 cor = vec3(0.);   // sombra da tinta sobre a foto
    vec3 tinta = mix(anel1, anel2, smoothstep(g1 - aa, g1 + aa, d));
    // Relevo: sobe na beira de fora, desce na de dentro, com um vinco leve entre as cores
    float inclina = (1. - smoothstep(0., 12., d)) - smoothstep(larg - 11., larg, d) - .3 * smoothstep(g1 - 6., g1, d) * step(d, g1) + .3 * (1. - smoothstep(g1, g1 + 6., d)) * step(g1, d);
    tinta = ilumina(tinta, -rumo * inclina * 1.05, 1.);
    float noAnel = smoothstep(larg + aa, larg - aa, d), fora = smoothstep(aa, -aa, d);
    cor = mix(cor, tinta, noAnel); a = mix(a, 1., noAnel);
    cor = mix(cor, capa * (1. - .13 * smoothstep(-14., 0., d)), fora); a = mix(a, 1., fora);
    saida = vec4(cor * a, a);
  }`.replaceAll("DESENHO", DES.toFixed(1));

  // Desenho da mancha: um miolo com braços e pingos em volta, cada foto com o seu.
  // Guarda, para cada ponto, a distância até a beira; ampliar a mancha não perde nitidez.
  const mancha = (semente) => {
    let s = semente; const sorte = () => ((s = Math.imul(s ^ (s >>> 15), 1 | s) + 0x6d2b79f5 | 0), ((s ^ (s >>> 14)) >>> 0) / 4294967296);
    const R = 88, n = 13, giro = sorte() * 6.283, tracos = [];   // [x0, y0, x1, y1, raio inicial, raio final]
    for (let i = 0; i < n; i++) {
      const ang = giro + (i + (sorte() - .5) * .65) / n * 6.283, ate = R * (1.2 + sorte() * .85), b = R * (.10 + sorte() * .10), cx = Math.cos(ang), cy = Math.sin(ang);
      tracos.push([cx * R * .8, cy * R * .8, cx * ate, cy * ate, b * 1.25, b * .7], [cx * ate, cy * ate, cx * ate, cy * ate, b * (1 + sorte() * .5), b]);
      if (sorte() > .3) { const d = ate + R * (.26 + sorte() * .4), r = b * (.4 + sorte() * .6); tracos.push([cx * d, cy * d, cx * d, cy * d, r, r]); }
    }
    const mapa = new Float32Array(GRADE * GRADE), junta = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
    for (let j = 0; j < GRADE; j++) for (let i = 0; i < GRADE; i++) {
      const x = ((i + .5) / GRADE - .5) * DES, y = ((j + .5) / GRADE - .5) * DES;
      let d = Math.hypot(x, y) - R;
      for (const [x0, y0, x1, y1, r0, r1] of tracos) {
        const ux = x1 - x0, uy = y1 - y0, m = ux * ux + uy * uy, t = m ? Math.min(1, Math.max(0, ((x - x0) * ux + (y - y0) * uy) / m)) : 0;
        d = junta(d, Math.hypot(x - x0 - ux * t, y - y0 - uy * t) - r0 - (r1 - r0) * t, 13);
      }
      mapa[j * GRADE + i] = -d;
    }
    return mapa;
  };

  const fotos = [...document.querySelectorAll("[data-foto]")].map((el, i) => ({ el, i, img: el.querySelector("img"), tela: el.querySelector("canvas"), p: 0, visto: -1, perto: false, L: 0, A: 0 }));

  /* ---------- WebGL, criado só quando a foto está perto de aparecer ---------- */
  const semTinta = (f) => { f.falhou = true; f.p = 1; f.tela.hidden = true; f.el.parentElement.style.setProperty("--p", "1"); };
  const preparar = (f) => {
    if (f.gl || f.falhou) return;
    try {
      const gl = f.tela.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false });
      if (!gl) throw new Error("sem WebGL2");
      f.prog = programa(gl, V_TELA, F_FOTO); f.vao = quadro(gl, f.prog);
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, GRADE, GRADE, 0, gl.RED, gl.FLOAT, mancha(97 + f.i * 41));
      [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v));
      f.tela.addEventListener("webglcontextlost", () => semTinta(f));
      f.gl = gl;
    } catch (e) { semTinta(f); }
  };

  const medir = (f) => {
    const L = f.el.clientWidth, A = f.el.clientHeight;
    if (L === f.L && A === f.A) return;
    f.L = L; f.A = A; f.escala = Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(2.2e6 / (L * A)));
    f.tela.width = Math.round(L * f.escala); f.tela.height = Math.round(A * f.escala); f.visto = -1;
  };
  const desenhar = (f) => {
    const cheia = f.p > .996;
    f.tela.hidden = cheia; f.el.parentElement.style.setProperty("--p", f.p.toFixed(3)); f.visto = f.p;
    if (cheia || !f.gl) return;
    const { gl, prog: { p, u } } = f, cx = f.L * Number(f.el.dataset.x || .5), cy = f.A * Number(f.el.dataset.y || .5);
    // Ampliação que cobre a faixa inteira: até o canto mais distante, contando só o miolo da mancha
    const longe = Math.hypot(Math.max(cx, f.L - cx), Math.max(cy, f.A - cy));
    gl.viewport(0, 0, f.tela.width, f.tela.height); gl.useProgram(p); gl.bindVertexArray(f.vao);
    gl.uniform2f(u.tam, f.L, f.A); gl.uniform2f(u.centro, cx, cy); gl.uniform1f(u.escala, f.escala); gl.uniform1f(u.semente, f.i * 5.3);
    gl.uniform1f(u.zoom, (longe + 110) / 84 * f.p ** 2.1);
    const [a1, a2] = ANEIS[f.el.dataset.anel] || ANEIS.claro;
    gl.uniform3fv(u.capa, rgb(f.el.dataset.capa)); gl.uniform3fv(u.anel1, rgb(a1)); gl.uniform3fv(u.anel2, rgb(a2));
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };

  /* ---------- Rolagem ---------- */
  let pedido = 0, antes = 0;
  const alvo = (r) => { const v = innerHeight - r.top, ini = innerHeight * .06; return Math.min(1, Math.max(0, (v - ini) / (Math.min(r.height, innerHeight) * .97 - ini))); };
  const passo = (ts) => {
    pedido = 0; const dt = Math.min(.1, (ts - antes) / 1000); antes = ts; let mexendo = false;
    for (const f of fotos) {
      if (!f.perto) continue;
      const r = f.el.getBoundingClientRect();
      f.img.style.transform = `translate3d(0, ${((r.top + r.height / 2 - innerHeight / 2) * -PARALAXE).toFixed(1)}px, 0)`;
      if (f.falhou) continue;
      // A foto só começa a aparecer depois de carregada
      const a = f.img.complete ? alvo(r) : 0;
      f.p += (a - f.p) * (1 - Math.exp(-dt * 8));
      if (Math.abs(a - f.p) < .002) f.p = a; else mexendo = true;
      medir(f);
      if (f.p !== f.visto) desenhar(f);
    }
    if (mexendo) rodar();
  };
  const rodar = () => { if (!pedido) pedido = requestAnimationFrame((ts) => { if (ts - antes > 200) antes = ts - 16; passo(ts); }); };

  if (calmo()) { fotos.forEach(semTinta); return; }
  const obs = new IntersectionObserver((es) => es.forEach((e) => {
    const f = fotos.find((x) => x.el === e.target); f.perto = e.isIntersecting;
    if (f.perto) { preparar(f); medir(f); if (!f.falhou) desenhar(f); rodar(); }
  }), { rootMargin: "500px 0px" });
  fotos.forEach((f) => { f.el.classList.add("foto--tinta"); obs.observe(f.el); f.img.addEventListener("load", rodar); });
  addEventListener("scroll", rodar, { passive: true });
  addEventListener("resize", rodar);
};
