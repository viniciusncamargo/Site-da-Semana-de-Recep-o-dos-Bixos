/* Tinta da abertura: pinceladas que seguem o mouse, respingos no clique e a onda que troca de slide.

   Como funciona: cada gota é um círculo macio somado em uma textura (o "campo"), com um canal por cor.
   O sombreador corta esse campo em um limite, o que junta as gotas próximas como tinta de verdade,
   e calcula o brilho a partir do relevo. Sem WebGL2, o site usa manchas simples em CSS (classe .sem-tinta). */
/* ---------- Base comum: sombreadores e utilitários, usados aqui e em fotos.js ---------- */
window.TintaGL = (() => {
  "use strict";
  const MARGEM = 36;         // folga em volta da textura, para o contorno não ser cortado na beirada
  const COMUM = `#version 300 es
  precision highp float;
  uniform vec2 tam;        // tamanho da tela de pintura, em px de CSS
  uniform float piso;      // onde termina a abertura
  uniform float tempo;
  out vec4 saida;
  float sorte(float n){ n = fract(n * .1031); n *= n + 33.33; n *= n + n; return fract(n); }
  float sorte2(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float ruido(vec2 p){
    vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
    return mix(mix(sorte2(i), sorte2(i + vec2(1,0)), f.x), mix(sorte2(i + vec2(0,1)), sorte2(i + vec2(1,1)), f.x), f.y);
  }
  // Ruído suave (gradiente), para o contorno ondular sem quinas
  vec2 rumo(vec2 p){ float a = sorte2(p) * 6.2832; return vec2(cos(a), sin(a)); }
  float onda2(vec2 p){
    vec2 i = floor(p), f = fract(p), u = f * f * f * (f * (f * 6. - 15.) + 10.);
    return mix(mix(dot(rumo(i), f), dot(rumo(i + vec2(1,0)), f - vec2(1,0)), u.x),
               mix(dot(rumo(i + vec2(0,1)), f - vec2(0,1)), dot(rumo(i + vec2(1,1)), f - vec2(1,1)), u.x), u.y);
  }
  float junta(float a, float b, float k){ float h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25; }
  // Distância até uma borda horizontal com gotas escorrendo (negativa = dentro da tinta).
  float gotas(vec2 p, float y, float celula, float longo, float semente){
    float d = p.y - y - (ruido(vec2(p.x / (celula * 1.7), semente)) - .5) * celula * .35;
    float c = floor(p.x / celula);
    for (float i = -1.; i <= 1.; i++) {
      float n = c + i, a = sorte(n + semente), b = sorte(n * 1.7 + semente + 4.);
      float raio = celula * mix(.13, .25, b);
      float x = (n + .5 + (sorte(n + semente + 9.) - .5) * .42) * celula;
      float desce = longo * (.12 + .88 * a * a);
      vec2 q = vec2(p.x - x, p.y - clamp(p.y, y - 40., y + desce));
      d = junta(d, length(q) - raio, celula * .32);
    }
    return d;
  }
  float bordaFinal(vec2 p){ return gotas(p, piso - 6., 74., 46., 3.); }
  // Longe do fim da abertura não há borda: evita a conta em quase toda a tela.
  bool longeDaBorda(vec2 p){ return p.y < piso - 70.; }
  vec2 rumoBorda(vec2 p){ return vec2(bordaFinal(p + vec2(1,0)) - bordaFinal(p - vec2(1,0)), bordaFinal(p + vec2(0,1)) - bordaFinal(p - vec2(0,1))) * .5; }
  // Luz do alto, à esquerda: clareia a borda de cima, escurece a de baixo e põe um brilho molhado.
  vec3 ilumina(vec3 cor, vec2 g, float forca){
    vec3 n = normalize(vec3(-g, 1.)), luz = normalize(vec3(-.45, -.75, .95)), meio = normalize(luz + vec3(0,0,1));
    float dif = (dot(n, luz) - luz.z) * forca;
    // A sombra puxa para um tom mais saturado da própria cor, nunca para o cinza
    vec3 c = mix(cor, cor * cor * vec3(.96, .90, .97), clamp(-dif * .55, 0., .7));
    c = mix(c, vec3(1.), clamp(dif * .45, 0., .4));
    float esp = max(pow(max(dot(n, meio), 0.), 60.) - pow(meio.z, 60.), 0.);
    return mix(c, vec3(1.), esp * .6 * forca);
  }`;

  const V_TELA = `#version 300 es
  in vec2 q; void main(){ gl_Position = vec4(q, 0., 1.); }`;

  const V_GOTA = `#version 300 es
  in vec2 q; in vec4 gota; in float canal; uniform vec2 tam;
  out vec2 v; flat out vec4 peso;
  void main(){
    v = q;
    peso = vec4(canal == 0., canal == 1., canal == 2., canal == 3.) * gota.w;
    vec2 p = (gota.xy + q * gota.z + MARGEM) / (tam + 2. * MARGEM) * 2. - 1.;
    gl_Position = vec4(p.x, -p.y, 0., 1.);
  }`.replaceAll("MARGEM", MARGEM.toFixed(1));
  const F_GOTA = `#version 300 es
  precision mediump float; in vec2 v; flat in vec4 peso; out vec4 saida;
  void main(){ float k = max(0., 1. - dot(v, v)); saida = peso * k * k; }`;

  const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  const programa = (gl, v, f) => {
    const p = gl.createProgram();
    [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(([tipo, fonte]) => {
      const s = gl.createShader(tipo);
      gl.shaderSource(s, fonte); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    });
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p));
    const u = {};
    for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) {
      const nome = gl.getActiveUniform(p, i).name; u[nome.replace("[0]", "")] = gl.getUniformLocation(p, nome);
    }
    return { p, u, a: (nome) => gl.getAttribLocation(p, nome) };
  };
  const quadro = (gl, prog) => {
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(prog.a("q")); gl.vertexAttribPointer(prog.a("q"), 2, gl.FLOAT, false, 0, 0);
    return vao;
  };
  return { MARGEM, COMUM, V_TELA, V_GOTA, F_GOTA, rgb, programa, quadro };
})();

/* ---------- Abertura ---------- */
window.criarTinta = (hero, opcoes) => {
  "use strict";
  const { calmo } = opcoes;
  const { MARGEM, COMUM, V_TELA, V_GOTA, F_GOTA, rgb, programa, quadro } = window.TintaGL;

  /* ---------- Ajustes ---------- */
  const PAPEL = "#fbfbfe";
  const SLIDES = [
    { fundo: PAPEL, borda: 0, cores: ["#ffcb3a", "#ff7352", "#b59dff", "#5f90ff"] },
    { fundo: "#ffd84d", borda: 1, cores: ["#ffffff", "#ff7352", "#b59dff", "#5f90ff"] },
  ];
  const SOBRA = 84;          // quanto a tinta escorre abaixo da abertura, em px
  const ONDA_MS = 1500;      // duração da onda que troca de slide
  const VIDA = 3400;         // tempo até a pincelada do mouse secar e sumir
  const MAX = 1500;          // máximo de gotas ao mesmo tempo

  const base = hero.querySelector(".hero__tinta");
  const onda = hero.querySelector(".hero__onda");

  /* ---------- Sombreadores ---------- */
  const F_BASE = COMUM + `
  uniform sampler2D campo; uniform vec3 cores[4]; uniform vec3 fundo; uniform float temBorda; uniform float escala;
  const float T = .25;
  vec4 ler(vec2 p){ return texture(campo, (vec2(p.x, tam.y - p.y) + MARGEM) / (tam + 2. * MARGEM)); }
  float relevo(vec4 f){ float s = f.x + f.y + f.z + f.w; return smoothstep(T - .02, T + .5, s); }
  void main(){
    vec2 p = vec2(gl_FragCoord.x, tam.y * escala - gl_FragCoord.y) / escala;
    float aa = .75 / escala;
    bool longe = longeDaBorda(p);
    float db = longe ? -99. : bordaFinal(p);
    if (db > aa) { saida = vec4(0.); return; }
    vec2 w = vec2(onda2(p / 88. + tempo * .05), onda2(p / 88. + 31. - tempo * .04));
    w += vec2(onda2(p / 27. + 7.), onda2(p / 27. + 53.)) * .16;
    vec2 q = p + w * 24.;
    vec4 f = ler(q);
    float s = f.x + f.y + f.z + f.w;

    // Fundo do slide, com a borda de tinta escorrendo embaixo
    float rampa = longe ? 0. : 1. - smoothstep(0., 13., -db);
    vec2 gb = rampa > 0. ? rumoBorda(p) : vec2(0.);
    vec3 cor = rampa > 0. ? ilumina(fundo, gb * rampa * .9, temBorda) : fundo;

    // Sombra curta da tinta sobre o papel
    vec4 fs = ler(q - vec2(3., 6.));
    cor *= 1. - .10 * smoothstep(T - .1, T + .12, fs.x + fs.y + fs.z + fs.w);

    float larg = max(fwidth(s), .002);
    float dentro = smoothstep(T - larg * .7, T + larg * .7, s);
    if (dentro > 0.) {
      // A cor mais forte vence, com divisa nítida entre as tintas
      float m1 = -1., m2 = -1.; int i1 = 0, i2 = 0;
      for (int i = 0; i < 4; i++) {
        float k = f[i];
        if (k > m1) { m2 = m1; i2 = i1; m1 = k; i1 = i; } else if (k > m2) { m2 = k; i2 = i; }
      }
      float dif = m1 - m2, ld = max(fwidth(dif), .003);
      vec3 tinta = mix(cores[i2], cores[i1], clamp(.5 + dif / (ld * 2.), .5, 1.));
      const float e = 2.5;
      vec4 fx1 = ler(q + vec2(e,0)), fx0 = ler(q - vec2(e,0)), fy1 = ler(q + vec2(0,e)), fy0 = ler(q - vec2(0,e));
      vec2 g = vec2(relevo(fx1) - relevo(fx0), relevo(fy1) - relevo(fy0)) * 4.6;
      // Vinco leve onde duas cores se encontram
      float vinco = exp(-dif * dif * 90.) * step(.06, m2);
      tinta = ilumina(tinta, g, 1.) * (1. - .07 * vinco);
      cor = mix(cor, tinta, dentro);
      if (rampa > 0.) cor = mix(cor, ilumina(cor, gb * rampa * .8, 1.), dentro * (1. - temBorda));
    }
    float a = smoothstep(aa, -aa, db);
    saida = vec4(cor * a, a);
  }`.replaceAll("MARGEM", MARGEM.toFixed(1));

  const F_ONDA = COMUM + `
  uniform vec3 camadas[3]; uniform float p01; uniform float escala; uniform float temBorda;
  float frente(vec2 p, float i){
    float t = clamp(p01 * 1.34 - i * .17, 0., 1.);
    float y = mix(-240., piso + SOBRA_PX + 40., min(1., t * t * (2.6 - 1.45 * t)));
    float vivo = sin(t * 3.14159);
    return gotas(p, y, mix(96., 128., i * .5), 60. + 210. * vivo, 11. + i * 17.);
  }
  void main(){
    vec2 p = vec2(gl_FragCoord.x, tam.y * escala - gl_FragCoord.y) / escala;
    float aa = .75 / escala, d3[3];
    // Começa pela camada mais alta que já cobre o ponto por inteiro
    int k0 = 0; vec4 o = vec4(0.);
    for (int k = 2; k >= 0; k--) { d3[k] = frente(p, float(k)); if (d3[k] < -18.) { o = vec4(camadas[k], 1.); k0 = k + 1; break; } }
    for (int k = k0; k < 3; k++) {
      float i = float(k), d = d3[k];
      if (d > 22.) continue;
      vec2 g = vec2(frente(p + vec2(1,0), i) - frente(p - vec2(1,0), i), frente(p + vec2(0,1), i) - frente(p - vec2(0,1), i)) * .5;
      float a = smoothstep(aa, -aa, d);
      float sombra = .16 * (1. - smoothstep(0., 20., d)) * (1. - a);
      o = vec4(o.rgb * (1. - sombra), o.a + sombra * (1. - o.a));
      vec3 c = ilumina(camadas[k], g * (1. - smoothstep(0., 17., -d)) * .95, 1.);
      o = mix(o, vec4(c, 1.), a);
    }
    // A mesma borda do fim da abertura, para a troca não dar salto
    if (o.a > 0. && !longeDaBorda(p)) {
      float fim = bordaFinal(p);
      o.rgb = ilumina(o.rgb, rumoBorda(p) * (1. - smoothstep(0., 13., -fim)) * .9, temBorda * o.a);
      o *= smoothstep(aa, -aa, fim);
    }
    saida = o;
  }`.replace("SOBRA_PX", SOBRA.toFixed(1));

  /* ---------- WebGL ---------- */
  const OPC = { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false };
  let gl, glo, pGota, pBase, pOnda, vaoGota, vaoBase, vaoOnda, bufGotas, tex, fbo;
  const dados = new Float32Array(MAX * 5);
  let viva = true, ondaAtual = null;   // ondaAtual: { p, para, aoCobrir } enquanto a onda passa
  const desistir = () => {
    viva = false; hero.classList.add("sem-tinta"); hero.classList.remove("com-tinta"); onda.hidden = true;
    const o = ondaAtual; ondaAtual = null; if (o) o.aoCobrir();
  };
  try {
    gl = base.getContext("webgl2", OPC); glo = onda.getContext("webgl2", OPC);
    if (!gl || !glo) throw new Error("sem WebGL2");
    const flutua = gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float");
    if (!flutua) throw new Error("sem textura de ponto flutuante");
    pGota = programa(gl, V_GOTA, F_GOTA); pBase = programa(gl, V_TELA, F_BASE); pOnda = programa(glo, V_TELA, F_ONDA);
    vaoBase = quadro(gl, pBase); vaoOnda = quadro(glo, pOnda); vaoGota = quadro(gl, pGota);
    bufGotas = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bufGotas); gl.bufferData(gl.ARRAY_BUFFER, dados.byteLength, gl.DYNAMIC_DRAW);
    const aG = pGota.a("gota"), aC = pGota.a("canal");
    gl.enableVertexAttribArray(aG); gl.vertexAttribPointer(aG, 4, gl.FLOAT, false, 20, 0); gl.vertexAttribDivisor(aG, 1);
    gl.enableVertexAttribArray(aC); gl.vertexAttribPointer(aC, 1, gl.FLOAT, false, 20, 16); gl.vertexAttribDivisor(aC, 1);
    tex = gl.createTexture(); fbo = gl.createFramebuffer();
  } catch (e) { desistir(); return null; }
  [base, onda].forEach((c) => c.addEventListener("webglcontextlost", desistir));
  hero.classList.add("com-tinta");

  /* ---------- Tamanho ---------- */
  let L = 0, A = 0, H = 0, escala = 1, teto = 1.6;   // largura, altura com a sobra, altura da abertura
  const medir = () => {
    const l = hero.clientWidth, h = hero.clientHeight;
    const e = Math.min(devicePixelRatio || 1, teto, Math.sqrt(3.4e6 / (l * (h + SOBRA))));
    if (l === L && h === H && e === escala) return false;
    const mudou = l !== L || Math.abs(h - H) > 90;
    L = l; H = h; A = h + SOBRA; escala = e;
    [base, onda].forEach((c) => { c.width = Math.round(L * e); c.height = Math.round(A * e); });
    const cl = Math.ceil(L / 2) + MARGEM, ca = Math.ceil(A / 2) + MARGEM;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, cl, ca, 0, gl.RGBA, gl.HALF_FLOAT, null);
    [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v));
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    return mudou;
  };

  /* ---------- Gotas ---------- */
  // Fixas: fazem o desenho de cada slide e voltam ao lugar. Soltas: pinceladas e respingos, que secam e somem.
  let fixas = [], soltas = [], slide = 0, agora = 0, nascimento = 0;
  const semear = (s) => () => ((s = Math.imul(s ^ (s >>> 15), 1 | s) + 0x6d2b79f5 | 0), ((s ^ (s >>> 14)) >>> 0) / 4294967296);
  const curva = (pts, passo) => {   // Catmull-Rom com pontos a cada "passo" px
    const saida = []; let sobra = 0, ant = null;
    for (let i = 0; i < pts.length - 1; i++) {
      const [a, b, c, d] = [pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(pts.length - 1, i + 2)]];
      for (let k = 0; k < 60; k++) {
        const t = k / 60, t2 = t * t, t3 = t2 * t;
        const f = (j) => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3);
        const p = [f(0), f(1), f(2)];
        if (ant) { sobra += Math.hypot(p[0] - ant[0], p[1] - ant[1]); if (sobra >= passo) { saida.push([...p, Math.atan2(p[1] - ant[1], p[0] - ant[0])]); sobra = 0; } }
        else saida.push([...p, 0]);
        ant = p;
      }
    }
    return saida;
  };
  const fixa = (x, y, r, c, atraso, peso = 1) => fixas.push({ x, y, hx: x, hy: y, vx: 0, vy: 0, r, c, peso, nasce: nascimento + atraso });

  // Faixa larga com as quatro tintas lado a lado, como um pincel enorme.
  // "partes" diz quanto da largura cada cor ocupa.
  const faixa = (pts, largura, cores, partes, atraso, dura) => {
    const soma = partes.reduce((a, b) => a + b, 0);
    let ini = 0; const vias = partes.map((p) => { const v = { meio: ((ini + p / 2) / soma - .5) * largura, larg: p / soma * largura }; ini += p; return v; });
    const linha = curva(pts, largura * .085);
    linha.forEach(([x, y, k, ang], i) => {
      const s = i / linha.length;
      cores.forEach((c, j) => {
        const lado = vias[j].meio * k, r = vias[j].larg * .78 * k, passo = largura * .085;
        fixa(x - Math.sin(ang) * lado, y + Math.cos(ang) * lado, r / .66, c, atraso + s * dura + j * 60, passo / (1.067 * r / .66));
      });
    });
  };
  // Respingos em volta do desenho, nunca por cima dele.
  const pingos = (sorte, n, cx, cy, espalha, rMin, rMax, cores, atraso, livre = () => true) => {
    const desenho = fixas.slice();
    for (let i = 0, k = 0; i < n && k < 400; k++) {
      const ang = sorte() * 6.283, d = espalha * (.35 + .65 * Math.sqrt(sorte())), r = rMin + (rMax - rMin) * sorte() ** 2.4;
      const x = cx + Math.cos(ang) * d, y = cy + Math.sin(ang) * d;
      if (!livre(x, y) || desenho.some((g) => Math.hypot(g.x - x, g.y - y) < g.r * .72 + r + 10)) continue;
      fixa(x, y, r / .707, cores[Math.floor(sorte() * cores.length)], atraso + sorte() * 500); i++;
    }
  };
  // Mancha com braços, como um balão de tinta que estourou.
  const estouro = (sorte, x, y, r, c, atraso, bracos = 13) => {
    fixa(x, y, r / .707, c, atraso);
    const giro = sorte() * 6.283;
    for (let i = 0; i < bracos; i++) {
      const ang = giro + (i + (sorte() - .5) * .7) / bracos * 6.283, alcance = r * (1.05 + sorte() * .95), g = r * (.10 + sorte() * .12);
      const passos = Math.max(3, Math.round((alcance - r * .7) / (g * .55)));
      for (let k = 0; k <= passos; k++) {
        const s = k / passos, d = r * .7 + (alcance - r * .7) * s;
        fixa(x + Math.cos(ang) * d, y + Math.sin(ang) * d, g * (1.25 - .75 * s + .55 * s ** 6) / .66, c, atraso + 60 + s * 170, .5);
      }
      fixa(x + Math.cos(ang) * alcance, y + Math.sin(ang) * alcance, g * (.9 + sorte() * .5) / .707, c, atraso + 230);
      if (sorte() > .45) { const d = alcance + r * (.18 + sorte() * .4); fixa(x + Math.cos(ang) * d, y + Math.sin(ang) * d, g * (.35 + sorte() * .5) / .707, c, atraso + 300); }
    }
  };

  // Desenho de cada slide. Mede o texto para a tinta ficar em volta dele, e não por baixo do parágrafo.
  const compor = (recomeca) => {
    fixas = []; if (recomeca) nascimento = agora;
    const texto = hero.querySelectorAll(".slide")[slide];
    const alto = texto.firstElementChild.offsetTop, vao = (alto + 68) / 2;
    const direita = Math.max(...[...texto.querySelectorAll("p:not(.h1)")].map((p) => p.offsetLeft + p.offsetWidth));
    const sorte = semear(slide ? 77 : 2027), pe = L < 760, X = (v) => v * L, Y = (v) => v * H, u = Math.min(L, H * 1.7);
    if (slide === 0) {
      if (pe) {
        const g = Math.min(u * .30, alto * .42), m = Math.min(vao, H * .22);
        faixa([[X(1.12), m + g * .85, 1.1], [X(.86), m + g * .4, 1], [X(.60), m - g * .1, .9], [X(.38), m + g * .2, .9], [X(.16), m - g * .3, 1], [X(-.14), m - g * .1, 1.1]], g, [0, 1, 2, 3], [1.3, 1, .7, 1], 80, 850);
        pingos(sorte, 9, X(.55), Y(.2), u * .5, 3, 8, [0, 1, 2, 3], 600, (x, y) => y > 84 && y < alto - 8);
        estouro(sorte, X(.93), Y(.93), u * .11, 1, 760, 11);
      } else {
        faixa([[X(1.06), Y(-.10), 1.25], [X(.90), Y(.08), 1.1], [X(.72), Y(.24), .95], [X(.70), Y(.50), .9], [X(.86), Y(.64), 1], [X(.88), Y(.86), 1.12], [X(.74), Y(1.10), 1.3]], u * .25, [0, 1, 2, 3], [1.55, 1, .62, .95], 80, 1050);
        estouro(sorte, Math.max(X(.60), direita + u * .07), Y(.80), u * .036, 1, 980, 11);
        pingos(sorte, 15, X(.70), Y(.62), u * .24, 3, 12, [1, 3, 3, 2], 800, (x, y) => x > direita + 18 && y > Y(.56));
      }
    } else if (pe) {
      estouro(sorte, X(.80), alto * .58, Math.min(u * .165, alto * .18), 1, 60, 14);
      estouro(sorte, X(.30), alto * .47, Math.min(u * .10, alto * .12), 3, 200, 12);
      estouro(sorte, X(.95), Y(.92), u * .12, 2, 340, 12);
      pingos(sorte, 8, X(.5), Y(.24), u * .5, 3, 8, [0, 1, 2, 3], 400, (x, y) => y > 84 && y < alto - 8);
    } else {
      estouro(sorte, X(.83), Y(.42), u * .150, 1, 60, 17);
      estouro(sorte, X(.955), Y(.76), u * .105, 3, 220, 15);
      estouro(sorte, X(.69), Y(.80), u * .068, 2, 360, 13);
      estouro(sorte, X(.95), Y(.13), u * .060, 0, 460, 12);
      pingos(sorte, 18, X(.82), Y(.5), u * .30, 3, 13, [0, 1, 2, 3], 420);
    }
  };

  const solta = (o) => { if (fixas.length + soltas.length >= MAX) soltas.splice(0, 20); soltas.push({ vx: 0, vy: 0, atrito: 0, peso: 1, vida: VIDA, entra: 90, nasce: agora, ...o }); };
  const escorrer = (x, y, r, c, ate) => solta({ x, y, r: r / .707, c, vy: ate * 1.5, atrito: 1.5, vida: VIDA * .95, rastro: r, ult: y });
  const respingo = (x, y) => {
    const c = corAtual(true), c2 = (c + 1 + Math.floor(Math.random() * 3)) % 4, r = 26 + Math.random() * 14;
    solta({ x, y, r: r / .707, c, entra: 150 });
    const n = 13 + Math.floor(Math.random() * 6), giro = Math.random() * 6.283;
    for (let i = 0; i < n; i++) {
      const ang = giro + (i + Math.random() * .8) / n * 6.283, v = 260 + Math.random() * 620, g = 4 + Math.random() ** 2 * 11;
      solta({ x: x + Math.cos(ang) * r * .4, y: y + Math.sin(ang) * r * .4, r: g / .707, c: i % 5 === 4 ? c2 : c, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v, atrito: 7, rastro: g, ult: null, vida: VIDA * (.7 + Math.random() * .4) });
    }
    if (Math.random() > .35) escorrer(x + (Math.random() - .5) * r, y + r * .5, 6 + Math.random() * 3, c, 60 + Math.random() * 90);
    empurrar(x, y, 0, 0, 170, 900);
  };
  const empurrar = (x, y, vx, vy, raio, explode = 0) => {
    for (const g of fixas) {
      const dx = g.x - x, dy = g.y - y, d = Math.hypot(dx, dy);
      if (d > raio || g.nasce > agora) continue;
      const k = (1 - d / raio) ** 2;
      g.vx += (vx * .32 + dx / (d + 8) * explode) * k; g.vy += (vy * .32 + dy / (d + 8) * explode) * k;
    }
  };

  /* ---------- Pincel ---------- */
  let cor = 0;
  const corAtual = (troca) => (troca ? (cor = (cor + 1) % 4) : cor);
  const pincel = { on: false, x: 0, y: 0, ax: 0, ay: 0, vel: 0, andou: 0, sobra: 0, t: 0 };
  const mover = (x, y) => {
    const parado = agora - pincel.t > 420;
    if (!pincel.on || parado) { Object.assign(pincel, { on: true, x, y, vel: 0, sobra: 0 }); if (parado) { corAtual(true); pincel.andou = 0; } }
    pincel.ax = x; pincel.ay = y; pincel.t = agora;
  };
  const pintar = (dt) => {
    if (!pincel.on) return;
    // O pincel persegue o cursor com um pequeno atraso: a linha sai curva e sem quinas.
    const k = 1 - Math.exp(-dt * 17), nx = pincel.x + (pincel.ax - pincel.x) * k, ny = pincel.y + (pincel.ay - pincel.y) * k;
    const dx = nx - pincel.x, dy = ny - pincel.y, d = Math.hypot(dx, dy);
    if (d < .4) return;
    pincel.vel += (d / dt - pincel.vel) * .18;
    empurrar(nx, ny, dx / dt * .16, dy / dt * .16, 120);
    const r = Math.max(9, 25 - pincel.vel * .007) * (L < 760 ? .8 : 1), passo = r * .5, nxu = -dy / d, nyu = dx / d;
    let s = pincel.sobra;
    for (; s < d; s += passo) {
      const x = pincel.x + dx * s / d, y = pincel.y + dy * s / d;
      const peso = passo / (1.067 * r / .66);
      solta({ x, y, r: r / .66, c: cor, peso, entra: 130 });
      solta({ x: x + nxu * r * .95, y: y + nyu * r * .95, r: r * .42 / .66, c: (cor + 1) % 4, peso: passo / (1.067 * r * .42 / .66), entra: 130, vida: VIDA * .85 });
      if (Math.random() < .05) escorrer(x, y + r * .4, 4 + Math.random() * 3, cor, 40 + Math.random() * 90);
      if (pincel.vel > 900 && Math.random() < .16) {
        const g = 2.5 + Math.random() * 5, lado = Math.random() > .5 ? 1 : -1;
        solta({ x, y, r: g / .707, c: cor, vx: dx / dt * .25 + nxu * lado * 260, vy: dy / dt * .25 + nyu * lado * 260, atrito: 6, vida: VIDA * .8 });
      }
    }
    pincel.sobra = s - d; pincel.andou += d; pincel.x = nx; pincel.y = ny;
    if (pincel.andou > 1100) { pincel.andou = 0; corAtual(true); }
  };

  /* ---------- Quadro a quadro ---------- */
  const elastico = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : 1 + 2.4 * (t - 1) ** 3 + 1.4 * (t - 1) ** 2);
  const mexer = (dt) => {
    for (const g of fixas) {
      if (g.vx || g.vy || g.x !== g.hx || g.y !== g.hy) {
        g.vx += ((g.hx - g.x) * 30 - g.vx * 6.5) * dt; g.vy += ((g.hy - g.y) * 30 - g.vy * 6.5) * dt;
        g.x += g.vx * dt; g.y += g.vy * dt;
        if (Math.abs(g.vx) + Math.abs(g.vy) + Math.abs(g.hx - g.x) + Math.abs(g.hy - g.y) < .05) { g.x = g.hx; g.y = g.hy; g.vx = g.vy = 0; }
      }
    }
    for (const g of soltas) {
      if (!g.atrito) continue;
      const f = Math.exp(-g.atrito * dt);
      g.x += g.vx * dt; g.y += g.vy * dt; g.vx *= f; g.vy *= f;
      if (g.rastro) {
        // Rastro fino que liga a gota à mancha e se rompe primeiro
        const [ux, uy] = g.ultimo || (g.ultimo = [g.x, g.y]);
        if (Math.hypot(g.x - ux, g.y - uy) > g.rastro * .55) {
          soltas.push({ x: g.x, y: g.y, r: g.rastro * .55 / .66, c: g.c, peso: .5, vida: g.vida * .5, entra: 60, nasce: agora, atrito: 0 });
          g.ultimo = [g.x, g.y];
        }
      }
    }
    soltas = soltas.filter((g) => agora - g.nasce < g.vida);
  };
  const desenhar = () => {
    let n = 0;
    const por = (x, y, r, w, c) => { if (n >= MAX || r <= 0) return; const o = n++ * 5; dados[o] = x; dados[o + 1] = y; dados[o + 2] = r; dados[o + 3] = w; dados[o + 4] = c; };
    const t = agora / 1000;
    for (const g of fixas) {
      const e = elastico((agora - g.nasce) / 520);
      if (e > 0) por(g.x + Math.sin(t * .55 + g.hy * .012) * 5, g.y + Math.cos(t * .48 + g.hx * .011) * 5, g.r * e, g.peso, g.c);
    }
    for (const g of soltas) {
      const id = agora - g.nasce, entra = Math.min(1, id / g.entra), fim = Math.max(0, (id / g.vida - .5) / .5);
      const some = 1 - fim * fim * (3 - 2 * fim);
      por(g.x, g.y, g.r * (.35 + .65 * entra) * (.45 + .55 * some), g.peso * 1.6 * some, g.c);
    }
    const S = SLIDES[slide];
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.viewport(0, 0, Math.ceil(L / 2) + MARGEM, Math.ceil(A / 2) + MARGEM);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.useProgram(pGota.p); gl.bindVertexArray(vaoGota); gl.uniform2f(pGota.u.tam, L, A);
    gl.bindBuffer(gl.ARRAY_BUFFER, bufGotas); gl.bufferSubData(gl.ARRAY_BUFFER, 0, dados, 0, n * 5);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n); gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, base.width, base.height);
    gl.useProgram(pBase.p); gl.bindVertexArray(vaoBase);
    const u = pBase.u;
    gl.uniform2f(u.tam, L, A); gl.uniform1f(u.piso, H); gl.uniform1f(u.tempo, t); gl.uniform1f(u.escala, escala); gl.uniform1f(u.temBorda, S.borda);
    gl.uniform3fv(u.cores, S.cores.flatMap(rgb)); gl.uniform3fv(u.fundo, rgb(S.fundo));
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };

  const desenharOnda = (dt) => {
    const o = ondaAtual; o.p = Math.min(1, o.p + dt * 1000 / ONDA_MS);
    const S = SLIDES[o.para], de = SLIDES[slide];
    glo.viewport(0, 0, onda.width, onda.height); glo.clearColor(0, 0, 0, 0); glo.clear(glo.COLOR_BUFFER_BIT);
    glo.useProgram(pOnda.p); glo.bindVertexArray(vaoOnda);
    const u = pOnda.u;
    glo.uniform2f(u.tam, L, A); glo.uniform1f(u.piso, H); glo.uniform1f(u.escala, escala); glo.uniform1f(u.p01, o.p);
    glo.uniform1f(u.temBorda, S.borda); if (u.tempo) glo.uniform1f(u.tempo, 0);
    glo.uniform3fv(u.camadas, [de.cores[o.para ? 1 : 3], S.cores[2], S.fundo].flatMap(rgb));
    glo.drawArrays(glo.TRIANGLE_STRIP, 0, 4);
    if (o.p < 1) return;
    // Tudo coberto: troca o slide por baixo e tira a onda da frente.
    ondaAtual = null; slide = o.para; soltas = []; compor(true); o.aoCobrir(); desenhar();
    onda.hidden = true;
  };

  let pedido = 0, antes = 0, visivel = true, segura = false, lentos = 0, pular = false;
  const passo = (ts) => {
    pedido = 0;
    if (!viva) return;
    const real = Math.max(.001, (ts - antes) / 1000), dt = Math.min(.05, real); antes = ts; agora += dt * 1000;
    // Computador lento: diminui a resolução da tinta em vez de travar.
    lentos = dt > .042 ? lentos + 1 : Math.max(0, lentos - .5);
    if (lentos > 24 && teto > .7) { teto = Math.max(.7, Math.min(teto, escala) * .75); lentos = 0; medir(); }
    pintar(dt); mexer(dt);
    // Parada (só ondulando) ou sendo coberta pela onda, metade dos quadros basta.
    const quieta = !soltas.length && !ondaAtual && fixas.every((g) => agora - g.nasce > 600 && !g.vx);
    pular = (quieta || !!ondaAtual) && !pular;
    if (!pular) desenhar();
    if (ondaAtual) desenharOnda(Math.min(.15, real));
    rodar();
  };
  const rodar = () => { if (!pedido && viva && !segura && !calmo() && (visivel || ondaAtual)) pedido = requestAnimationFrame((ts) => { if (ts - antes > 200) antes = ts - 16; passo(ts); }); };
  const parada = () => { agora += 1e5; compor(); soltas = []; desenhar(); };

  /* ---------- Entradas ---------- */
  const local = (e) => { const r = hero.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  hero.addEventListener("pointermove", (e) => { if (e.pointerType !== "touch" && viva && !calmo()) mover(...local(e)); });
  hero.addEventListener("pointerleave", () => (pincel.on = false));
  hero.addEventListener("click", (e) => { if (viva && !calmo() && !e.target.closest("a, button")) { respingo(...local(e)); rodar(); } });

  medir(); compor(true);
  if (calmo()) parada(); else rodar();
  const ajustar = () => { if (!viva) return; if (calmo()) parada(); else { compor(); desenhar(); } };
  new ResizeObserver(() => { if (viva && medir()) ajustar(); else if (viva) desenhar(); }).observe(hero);
  document.fonts?.ready.then(ajustar);   // a fonte do título muda a posição do texto

  return {
    get ativa() { return viva; },
    get ocupada() { return !!ondaAtual; },
    visivel(v) { visivel = v; if (v) rodar(); },
    segurar(v) { segura = v; if (!v) rodar(); },
    // Troca de slide: a onda cobre o texto antigo e só então chama aoCobrir().
    trocar(i, aoCobrir) {
      const para = i % SLIDES.length;
      if (!viva || calmo()) { slide = para; aoCobrir(); if (viva) parada(); return; }
      onda.hidden = false; ondaAtual = { p: 0, para, aoCobrir }; rodar();
    },
  };
};
