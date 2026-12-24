/* Tinta da virada: ao girar, o card dá uma pincelada na cor do dia, que nasce atrás dele, cresce para os dois lados e escorre.
   A página do dia nunca é coberta: a tinta fica em um canvas entre o fundo escuro e o card. Na volta, tudo toca ao contrário.

   A tinta são gotas que se juntam (os mesmos sombreadores da abertura, em tinta.js), e tudo é calculado só a partir do
   instante t da virada, de 0 a 1. Sem WebGL2, a virada acontece sem a tinta. */
window.criarPincelada = (() => {
  "use strict";
  const COMECA = .1, PINTA = .43;   // quando a tinta sai de trás do card e quanto leva para chegar às pontas
  const CERDAS = 8, FIOS = 12;      // riscos lado a lado no traço e fios que escorrem dele
  const MAX = 3200;                 // gotas por quadro
  const T = window.TintaGL, M = T.MARGEM;

  const limita = (t) => Math.min(1, Math.max(0, t));
  const suave = (t) => t * t * (3 - 2 * t), suaveInversa = (y) => .5 - Math.sin(Math.asin(1 - 2 * y) / 3);

  /* ---------- Traço ---------- */
  // pose(t): centro e tamanho do card, ou da página, naquele instante. lado: 1 se ele anda para a direita, -1 para a esquerda.
  // Devolve gotas(t, por), que chama por(x, y, raio, força) para cada gota, e a área que elas ocupam: { x, y, l, a }.
  const criarTraco = (pose, lado, W, H, S) => {
    const saiu = pose(COMECA), fim = pose(.54), estreita = W < 700, meio = 31 * S;
    // No celular sobra pouco espaço dos lados: o traço fica mais em pé e aparece em cima e embaixo da página
    const sobe = fim.alt * (estreita ? 1.22 : .26), borda = W / 2 * (estreita ? .86 : .93);
    // De uma ponta à outra, passando de onde o card saiu e um pouco além das bordas da página
    const x1 = fim.x + lado * Math.min(fim.larg * 1.16, borda);
    const x0 = lado * Math.min(lado * (fim.x - lado * Math.min(fim.larg * 1.12, borda)), lado * saiu.x);
    const trilha = (u) => [x0 + (x1 - x0) * u, fim.y + sobe * (.5 - suave(u)) + Math.sin(u * 7.2 + 1) * 13 * S];
    const normal = (u) => { const [a, b] = trilha(u - .01), [c, d] = trilha(u + .01), h = Math.hypot(c - a, d - b) * Math.sign(c - a); return [(b - d) / h, (c - a) / h]; };
    const passos = Math.hypot(x1 - x0, sobe) / (8.4 * S);

    // O traço nasce no lugar do card (nasce, de 0 a 1 na trilha) e chega a cada ponto u em um instante
    const nasce = limita((saiu.x - x0) / (x1 - x0));
    const chega = (u) => COMECA + PINTA * suaveInversa(limita(u < nasce ? (nasce - u) / nasce : (u - nasce) / Math.max(1 - nasce, .001)));

    const r = Math.random;
    const cerdas = Array.from({ length: CERDAS }, (_, k) => ({ o: (k + .5) / CERDAS * 2 - 1, r: (7 + r() * 4.5) * S, de: r() ** 1.5 * .075, ate: 1 - r() ** 1.3 * .13, f: r() * 6.3 }));
    // Os fios ficam nas duas pontas, porque o meio está atrás da página
    const fios = Array.from({ length: FIOS }, (_, i) => {
      const n = FIOS / 2, u = i < n ? .02 + (i + r()) / n * .33 : .67 + (i - n + r()) / n * .3;
      return { u, longo: (34 + r() ** 1.5 * 190) * S, r: (3 + r() * 4) * S, espera: .03 + r() * .07 };
    });

    const alto = Math.max(...fios.map((f) => f.longo)) + 26 * S, folga = meio * 1.3 + 24;
    const esq = Math.max(0, Math.floor(Math.min(x0, x1) - folga)), dir = Math.min(W, Math.ceil(Math.max(x0, x1) + folga));
    const cima = Math.max(0, Math.floor(fim.y - sobe / 2 - 13 * S - folga)), baixo = Math.min(H, Math.ceil(fim.y + sobe / 2 + 13 * S + folga + alto));
    const area = { x: esq, y: cima, l: dir - esq, a: baixo - cima };

    const gotas = (t, por) => {
      const cresce = suave(limita((t - COMECA) / PINTA)), desce = 26 * S * limita((t - .5) / .5) ** 1.6;
      if (cresce <= 0) return;
      const linha = ([xa, ya, ra], [xb, yb, rb]) => {
        const c = Math.hypot(xb - xa, yb - ya), n = Math.max(1, Math.ceil(c / (Math.min(ra, rb) * .7 + .6)));
        for (let k = 0; k < n; k++) { const u = k / n, raio = (ra + (rb - ra) * u) / .66; por(xa + (xb - xa) * u, ya + (yb - ya) * u, raio, Math.min(1, c / n / (1.067 * raio))); }
      };
      for (const c of cerdas) {
        const de = Math.max(c.de, nasce * (1 - cresce)), ate = Math.min(c.ate, nasce + (1 - nasce) * cresce);
        if (ate <= de + .004) continue;
        const n = Math.ceil((ate - de) * passos);
        for (let k = 0, antes; k <= n; k++) {
          const u = de + (ate - de) * k / n, [x, y] = trilha(u), [nx, ny] = normal(u);
          const aperto = .7 + .42 * Math.sin(Math.PI * Math.min(1, u * 1.08)), bico = Math.min(1, (u - de) / .05 + .45) * Math.min(1, (ate - u) / .05 + .35);
          const o = c.o * meio * aperto + Math.sin(u * 15 + c.f) * 2.2 * S;
          const ponto = [x + nx * o, y + ny * o + desce * (.4 + .6 * Math.sin(u * 9 + 2) ** 2), c.r * aperto * bico];
          if (antes) linha(antes, ponto);
          antes = ponto;
        }
      }
      for (const f of fios) {
        const q = (t - chega(f.u) - f.espera) / .62;
        if (q <= 0) continue;
        const [x, y] = trilha(f.u), topo = y + meio * .55 + desce, longo = meio * .5 + f.longo * (1 - Math.exp(-2.6 * q)) * Math.min(1, q * 3 + .15), raio = f.r * Math.min(1, q * 9);
        let antes = [x, topo - desce, raio * 1.5];
        for (let k = 1; k <= 8; k++) {   // fino no meio, com uma gota na ponta
          const u = k / 8, ponto = [x + Math.sin(u * 3 + f.u * 40) * 1.6, topo + longo * u, raio * (1.35 - .8 * Math.min(1, u * 2) + .55 * Math.max(0, (u - .6) / .4) ** 1.6)];
          linha(antes, ponto); antes = ponto;
        }
        por(antes[0], antes[1], raio * 1.77, 1);
      }
    };
    return { gotas, area };
  };

  /* ---------- Desenho ---------- */
  let G = null;   // o mesmo canvas serve para todas as viradas
  const montar = () => {
    const tela = document.createElement("canvas"), gl = tela.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false });
    if (!gl || !(gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float"))) return null;
    const pGota = T.programa(gl, T.V_GOTA, T.F_GOTA), pTela = T.programa(gl, T.V_TELA, T.COMUM + `
    uniform sampler2D campo; uniform vec3 cor; uniform float escala; const float C = .25;
    float ler(vec2 p){ return texture(campo, (vec2(p.x, tam.y - p.y) + ${M.toFixed(1)}) / (tam + ${(2 * M).toFixed(1)})).x; }
    float relevo(vec2 p){ return smoothstep(C - .02, C + .62, ler(p)); }
    void main(){
      vec2 p = vec2(gl_FragCoord.x, tam.y * escala - gl_FragCoord.y) / escala;
      float f = ler(p), s = ler(p - vec2(3., 8.)), aa = max(fwidth(f), .002) * .7;
      if (max(f, s) < C - .12) { saida = vec4(0.); return; }
      float a = smoothstep(C - aa, C + aa, f), sombra = .2 * smoothstep(C - .1, C + .12, s) * (1. - a);
      vec2 g = vec2(relevo(p + vec2(2, 0)) - relevo(p - vec2(2, 0)), relevo(p + vec2(0, 2)) - relevo(p - vec2(0, 2))) * 3.4;
      saida = vec4(ilumina(cor, g, 1.) * a, a + sombra);
    }`);
    const vaoTela = T.quadro(gl, pTela), vaoGota = T.quadro(gl, pGota), buf = gl.createBuffer(), tex = gl.createTexture(), fbo = gl.createFramebuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, MAX * 20, gl.DYNAMIC_DRAW);
    [["gota", 4, 0], ["canal", 1, 16]].forEach(([nome, n, em]) => { const a = pGota.a(nome); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, n, gl.FLOAT, false, 20, em); gl.vertexAttribDivisor(a, 1); });
    gl.bindTexture(gl.TEXTURE_2D, tex);
    [["MIN_FILTER", "LINEAR"], ["MAG_FILTER", "LINEAR"], ["WRAP_S", "CLAMP_TO_EDGE"], ["WRAP_T", "CLAMP_TO_EDGE"]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, gl["TEXTURE_" + k], gl[v]));
    // Um desenho de 1 px, para o navegador compilar tudo agora e o primeiro clique não engasgar
    tela.width = tela.height = 1;
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, 1, 1, 0, gl.RGBA, gl.HALF_FLOAT, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    gl.useProgram(pGota.p); gl.bindVertexArray(vaoGota); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 1);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.useProgram(pTela.p); gl.bindVertexArray(vaoTela); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    tela.addEventListener("webglcontextlost", () => { G = null; });
    return { tela, gl, pTela, pGota, vaoTela, vaoGota, buf, tex, fbo, dados: new Float32Array(MAX * 5) };
  };
  // Prepara tudo com o site já carregado
  const garantir = () => { try { G ||= montar(); } catch (e) { G = null; } return G; };
  addEventListener("load", () => (window.requestIdleCallback || setTimeout)(garantir));

  // Põe o canvas logo depois do elemento "atras" e devolve { desenhar(t), soltar() }, ou null sem WebGL2.
  return ({ atras, W, H, cor, pose, lado, escala }) => {
    if (!garantir()) return null;
    const { gl, tela, pTela, pGota, vaoTela, vaoGota, buf, tex, fbo, dados } = G, dpr = Math.min(devicePixelRatio || 1, 1.6);
    const { gotas, area: { x: ox, y: oy, l, a } } = criarTraco(pose, lado, W, H, Math.min(1.15, Math.max(.8, escala)));
    tela.className = "virada__tinta"; tela.width = Math.round(l * dpr); tela.height = Math.round(a * dpr);
    Object.assign(tela.style, { left: ox + "px", top: oy + "px", width: l + "px", height: a + "px" });
    atras.after(tela);
    const cl = Math.ceil((l + 2 * M) * .6), ca = Math.ceil((a + 2 * M) * .6);   // o campo das gotas pode ser menor que a tela
    gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, cl, ca, 0, gl.RGBA, gl.HALF_FLOAT, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    gl.clearColor(0, 0, 0, 0);
    return {
      desenhar(t) {
        // O que está atrás do card, ou da página, não precisa ser desenhado (a folga cobre a perspectiva do giro)
        const p = pose(t), tapaX = p.larg * Math.abs(Math.cos(Math.PI * p.vai)) * .44 - 36, tapaY = p.alt * .44 - 36;
        let n = 0, x0 = l, x1 = 0, y0 = a, y1 = 0;
        gotas(t, (x, y, raio, forca) => {
          if (n === MAX || raio < .6 || (Math.abs(x - p.x) < tapaX && Math.abs(y - p.y) < tapaY)) return;
          x -= ox; y -= oy;
          dados.set([x, y, raio, forca, 0], n++ * 5);
          x0 = Math.min(x0, x - raio); x1 = Math.max(x1, x + raio); y0 = Math.min(y0, y - raio); y1 = Math.max(y1, y + raio);
        });
        gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.clear(gl.COLOR_BUFFER_BIT);
        if (!n) return;
        gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, cl, ca); gl.clear(gl.COLOR_BUFFER_BIT);
        gl.useProgram(pGota.p); gl.bindVertexArray(vaoGota); gl.uniform2f(pGota.u.tam, l, a);
        gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, dados, 0, n * 5);
        gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); gl.disable(gl.BLEND);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, tela.width, tela.height);
        gl.enable(gl.SCISSOR_TEST); gl.scissor(Math.floor(x0 * dpr), Math.floor((a - y1 - 10) * dpr), Math.ceil((x1 - x0 + 5) * dpr), Math.ceil((y1 - y0 + 12) * dpr));
        gl.useProgram(pTela.p); gl.bindVertexArray(vaoTela);
        gl.uniform2f(pTela.u.tam, l, a); gl.uniform1f(pTela.u.escala, dpr); gl.uniform3fv(pTela.u.cor, T.rgb(cor)); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        gl.disable(gl.SCISSOR_TEST);
      },
      soltar() { tela.remove(); tela.width = tela.height = 0; },
    };
  };
})();
