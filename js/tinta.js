/* Tinta da abertura: pinceladas que seguem o mouse, respingos no clique e a onda que troca de slide.

   Como funciona: cada gota é um círculo macio somado em uma textura (o "campo"), com um canal por cor.
   O sombreador corta esse campo em um limite, o que junta as gotas próximas da mesma cor como tinta de verdade,
   e calcula o brilho a partir do relevo. Sem WebGL2, o site usa manchas simples em CSS (classe .sem-tinta). */
/* ---------- Base comum: sombreadores e utilitários, usados aqui e em fotos.js ---------- */
window.TintaGL = (() => {
  "use strict";
  const MARGEM = 36;         // folga em volta da textura, para o contorno não ser cortado na beirada
  const POR_CAMADA = 48;     // filetes de tinta em cada camada da cortina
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
  // Cortina de tinta escorrendo, para as trocas de tela. Devolve a distância (negativa = dentro) e o rumo dela, para a luz.
  // Cada filete faz um caminho torto, engrossa por onde já passou e gruda nos vizinhos. Quem os move é a função cortina, abaixo.
  uniform vec4 filetes[FILETES];   // x, ponta, raio e até onde já está todo coberto atrás dele
  uniform vec4 faixa[3];           // por camada: largura da célula, quanto o filete abre, e o trecho em que há borda
  vec3 escorre(vec2 p, int camada){
    vec4 fx = faixa[camada];
    if (p.y < fx.z) return vec3(-99., 0., 1.);
    if (p.y > fx.w) return vec3(99., 0., 1.);
    float s = p.x / fx.x, c = floor(s), f = s - c, k = fx.x * .26;
    int n = camada * POR_CAMADA + int(c) + 1;
    float y0 = filetes[n].w, y1 = filetes[n + 1].w;
    vec3 d = vec3(p.y - mix(y0, y1, f * f * (3. - 2. * f)), (y0 - y1) * 6. * f * (1. - f) / fx.x, 1.);
    d /= length(d.yz);
    if (d.x < -40.) return d;
    for (int i = -1; i <= 1; i++) {
      vec4 g = filetes[n + i];
      float atras = g.y - p.y, meia = g.z * mix(1., .56, smoothstep(g.z, g.z * 5., atras)) + max(0., atras - g.z * 4.) * fx.y;
      vec2 q = vec2(p.x - g.x - sin(p.y * .015 + g.x) * g.z * .6, max(0., g.z - atras));
      float l = max(length(q), .001), e = l - meia, h = max(k - abs(d.x - e), 0.) / k;
      d = vec3(min(d.x, e) - h * h * k * .25, mix(d.yz, q / l, d.x < e ? h * .5 : 1. - h * .5));
    }
    return d;
  }
  uniform float cresce;    // quanto as gotas da borda já escorreram para fora da abertura (0 a 1)
  float bordaFinal(vec2 p){ return gotas(p, piso + 12. - 18. * cresce, 74., 60. * cresce - 14., 3.); }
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
  }`.replace("FILETES", String(POR_CAMADA * 3)).replace("POR_CAMADA", String(POR_CAMADA));

  // Posição dos filetes em cada camada. t vai de 0 a 1; alto é até onde a tinta desce.
  const acaso = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const cortina = (largura, alto, camadas) => {
    const filetes = new Float32Array(POR_CAMADA * 12), faixa = new Float32Array(12);
    camadas.forEach(({ t, celula, semente }, k) => {
      const cel = Math.max(celula, largura / (POR_CAMADA - 4));
      let cima = Infinity, baixo = -Infinity;
      for (let i = 0; i < POR_CAMADA; i++) {
        const n = i + semente * 100, a = acaso(n), b = acaso(n + .37), raio = cel * (.085 + .115 * b * b);
        const dura = .88 - .34 * b;   // gota pesada desce mais rápido
        let u = Math.min(1, Math.max(0, (t - (1 - dura) * a) / dura));
        u += .14 * Math.sin(u * 15 + a * 6.28) * u * (1 - u);   // e aos trancos: segura, junta e solta
        const ponta = (alto + raio * 3 + 40) * u ** 1.3 - raio * 1.4;
        const coberto = (alto + cel * 1.8) * t ** (1.6 + .6 * acaso(n + .71)) - cel * (.5 + .8 * acaso(n + .13));
        filetes.set([(i - .5 + (acaso(n + .59) - .5) * .5) * cel, ponta, raio, coberto], (k * POR_CAMADA + i) * 4);
        cima = Math.min(cima, coberto); baixo = Math.max(baixo, ponta, coberto);
      }
      faixa.set([cel, cel * .85 / alto, cima - 40, baixo + 40], k * 4);
    });
    return { filetes, faixa };
  };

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
  return { MARGEM, COMUM, V_TELA, V_GOTA, F_GOTA, rgb, programa, quadro, cortina };
})();

/* ---------- Abertura ---------- */
window.criarTinta = (hero, opcoes) => {
  "use strict";
  const { calmo } = opcoes;
  const { MARGEM, COMUM, V_TELA, V_GOTA, F_GOTA, rgb, programa, quadro, cortina } = window.TintaGL;

  /* ---------- Ajustes ---------- */
  const PAPEL = "#fcfcfe";
  // A última cor de cada slide é escura como o texto: fica nas manchas, mas não na tinta do mouse, que passa por baixo do título.
  // A ordem diz quem fica por cima quando duas tintas se cruzam, da de baixo para a de cima.
  const SLIDES = [
    { fundo: PAPEL, borda: 0, cores: ["#ffd970", "#ffb800", "#8d9bff", "#14145c"], ordem: [3, 0, 1, 2] },
    { fundo: "#ffb800", borda: 1, cores: ["#ffffff", "#8d9bff", "#fff0c7", "#14145c"], ordem: [3, 1, 0, 2] },
  ];
  const ESCRITA = [760, 2500];   // quando o dedo começa a escrever "POLI USP" e quanto tempo leva, em ms
  const SOBRA = 84;          // quanto a tinta escorre abaixo da abertura, em px
  const ONDA_MS = 1900;      // duração da tinta escorrendo que troca de slide
  const CLARAS = 3;          // quantas cores de cada slide a tinta do mouse usa
  const VIDA = 3400;         // tempo até a pincelada do mouse secar e sumir
  const MAX = 1500;          // máximo de gotas ao mesmo tempo

  const base = hero.querySelector(".hero__tinta");
  const onda = hero.querySelector(".hero__onda");

  /* ---------- Sombreadores ---------- */
  const F_BASE = COMUM + `
  uniform sampler2D campo; uniform vec3 cores[4]; uniform int ordem[4]; uniform vec3 fundo; uniform float temBorda; uniform float escala;
  uniform sampler2D letras; uniform vec4 quadroLetras; uniform vec4 lugar; uniform float avanco;   // lugar: centro, tamanho e nível da textura
  const float T = .25;
  vec4 letra(vec2 l){ return textureLod(letras, (l - quadroLetras.xy) / quadroLetras.zw, lugar.w); }   // altura, cobertura, quando foi escrita e sulco do dedo
  float escrita(vec4 l){ return l.y * smoothstep(0., .006, avanco - l.z); }
  vec4 ler(vec2 p){ return texture(campo, (vec2(p.x, tam.y - p.y) + MARGEM) / (tam + 2. * MARGEM)); }
  vec4 relevo(vec4 f){ return smoothstep(vec4(T - .02), vec4(T + .5), f); }
  vec4 sombras(vec4 f){ return smoothstep(vec4(T - .1), vec4(T + .12), f); }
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

    // Fundo do slide, com a borda de tinta escorrendo embaixo
    float rampa = longe ? 0. : 1. - smoothstep(0., 13., -db);
    vec2 gb = rampa > 0. ? rumoBorda(p) : vec2(0.);
    vec3 cor = rampa > 0. ? ilumina(fundo, gb * rampa * .9, temBorda) : fundo;

    // Sombra curta da tinta sobre o papel
    vec4 fs = sombras(ler(q - vec2(3., 6.)));
    float sombra = .10 * max(max(fs.x, fs.y), max(fs.z, fs.w));
    cor *= 1. - sombra;

    // Cada cor é uma mancha inteira, com contorno e luz próprios. A de cima cobre a de baixo e faz sombra nela.
    vec4 larg = max(fwidth(f), vec4(.002)) * .7, cobre = smoothstep(T - larg, T + larg, f);
    float dentro = 0.;
    bool perto = max(max(cobre.x, cobre.y), max(cobre.z, cobre.w)) > 0.;
    mat4 r = mat4(0.);
    if (perto) {
      const float e = 2.5;
      r = mat4(relevo(ler(q + vec2(e,0))), relevo(ler(q - vec2(e,0))), relevo(ler(q + vec2(0,e))), relevo(ler(q - vec2(0,e))));
    }
    vec4 gx = (r[0] - r[1]) * 4.6, gy = (r[2] - r[3]) * 4.6;
    for (int n = 0; n < 4; n++) {
      int c = ordem[n];
      cor *= 1. - .2 * fs[c] * (1. - cobre[c]) * dentro;
      if (cobre[c] > 0.) {
        vec3 tinta = ilumina(cores[c], vec2(gx[c], gy[c]), 1.);
        if (rampa > 0.) tinta = mix(tinta, ilumina(tinta, gb * rampa * .8, 1.), 1. - temBorda);
        cor = mix(cor, tinta, cobre[c]); dentro += cobre[c] * (1. - dentro);
      }
      if (n > 0 || avanco <= 0.) continue;
      // O nome escrito com o dedo (js/letras.js) fica logo acima da mancha escura, com a mesma luz da tinta
      vec2 l = (p + w * 2.5 - lugar.xy) / lugar.z, dl = abs(l - quadroLetras.xy - quadroLetras.zw * .5) - quadroLetras.zw * .5;
      if (max(dl.x, dl.y) < -3.) {
        vec4 t = letra(l); float e = max(1., 1. / (escala * lugar.z)), nome = escrita(t);
        cor *= 1. - .16 * escrita(letra(l - vec2(1.5, 3.))) * (1. - nome) * dentro;
        vec2 g = vec2(letra(l + vec2(e,0)).x - letra(l - vec2(e,0)).x, letra(l + vec2(0,e)).x - letra(l - vec2(0,e)).x) / (4. * e);
        cor = mix(cor, ilumina(cores[1] * clamp(1. + t.w * .045, .88, 1.), g, 1.), nome); dentro += nome * (1. - dentro);
      }
    }
    float a = smoothstep(aa, -aa, db) * smoothstep(0., 18., tam.y - p.y);
    // Sem borda, o papel é a própria página: só a tinta e a sombra são opacas, para não tapar o texto logo abaixo.
    saida = temBorda > .5 ? vec4(cor * a, a) : vec4(cor * dentro, dentro + sombra * (1. - dentro)) * a;
  }`.replaceAll("MARGEM", MARGEM.toFixed(1));

  const F_ONDA = COMUM + `
  uniform vec3 camadas[3]; uniform float escala; uniform float temBorda;
  void main(){
    vec2 p = vec2(gl_FragCoord.x, tam.y * escala - gl_FragCoord.y) / escala;
    float aa = .75 / escala; vec3 d3[3];
    // Começa pela camada mais alta que já cobre o ponto por inteiro
    int k0 = 0; vec4 o = vec4(0.);
    for (int k = 2; k >= 0; k--) { d3[k] = escorre(p, k); if (d3[k].x < -18.) { o = vec4(camadas[k], 1.); k0 = k + 1; break; } }
    for (int k = k0; k < 3; k++) {
      float d = d3[k].x;
      if (d > 22.) continue;
      float a = smoothstep(aa, -aa, d);
      float sombra = .16 * (1. - smoothstep(0., 20., d)) * (1. - a);
      o = vec4(o.rgb * (1. - sombra), o.a + sombra * (1. - o.a));
      vec3 c = ilumina(camadas[k], d3[k].yz * (1. - smoothstep(0., 17., -d)) * .95, 1.);
      o = mix(o, vec4(c, 1.), a);
    }
    // A mesma borda do fim da abertura, para a troca não dar salto
    if (o.a > 0. && !longeDaBorda(p)) {
      float fim = bordaFinal(p);
      o.rgb = ilumina(o.rgb, rumoBorda(p) * (1. - smoothstep(0., 13., -fim)) * .9, temBorda * o.a);
      o *= smoothstep(aa, -aa, fim);
    }
    saida = o;
  }`;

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
  let nome = null, mancha = null;   // o desenho das letras e a mancha em que elas são escritas: { x, y, k, desde }
  const semear = (s) => () => ((s = Math.imul(s ^ (s >>> 15), 1 | s) + 0x6d2b79f5 | 0), ((s ^ (s >>> 14)) >>> 0) / 4294967296);
  const fixa = (x, y, r, c, atraso, peso = 1) => fixas.push({ x, y, hx: x, hy: y, vx: 0, vy: 0, r, c, peso, nasce: nascimento + atraso });

  // Respingos em volta do desenho, nunca por cima dele.
  // Gota solta. As escuras não caem atrás do menu, que também é escuro.
  const gota = (x, y, r, c, atraso) => { if (c !== 3 || y - r > 72) fixa(x, y, r / .707, c, atraso); };
  const pingos = (sorte, n, cx, cy, espalha, rMin, rMax, cores, atraso, livre = () => true) => {
    const desenho = fixas.slice();
    for (let i = 0, k = 0; i < n && k < 400; k++) {
      const ang = sorte() * 6.283, d = espalha * (.35 + .65 * Math.sqrt(sorte())), r = rMin + (rMax - rMin) * sorte() ** 2.4;
      const x = cx + Math.cos(ang) * d, y = cy + Math.sin(ang) * d;
      if (!livre(x, y) || desenho.some((g) => Math.hypot(g.x - x, g.y - y) < g.r * .72 + r + 10)) continue;
      gota(x, y, r, cores[Math.floor(sorte() * cores.length)], atraso + sorte() * 500); i++;
    }
  };
  // Mancha com braços, como um balão de tinta que estourou. Onde não está livre, o braço encolhe e não solta gota.
  const estouro = (sorte, x, y, r, c, atraso, bracos = 13, livre = () => true) => {
    fixa(x, y, r / .707, c, atraso);
    const giro = sorte() * 6.283;
    for (let i = 0; i < bracos; i++) {
      const ang = giro + (i + (sorte() - .5) * .7) / bracos * 6.283, longe = r * (1.05 + sorte() * .95), g = r * (.10 + sorte() * .12);
      const cabe = (d) => livre(x + Math.cos(ang) * d, y + Math.sin(ang) * d), alcance = cabe(longe) ? longe : r * .95;
      const passos = Math.max(3, Math.round((alcance - r * .7) / (g * .55)));
      for (let k = 0; k <= passos; k++) {
        const s = k / passos, d = r * .7 + (alcance - r * .7) * s;
        fixa(x + Math.cos(ang) * d, y + Math.sin(ang) * d, g * (1.25 - .75 * s + .55 * s ** 6) / .66, c, atraso + 60 + s * 170, .5);
      }
      fixa(x + Math.cos(ang) * alcance, y + Math.sin(ang) * alcance, g * (.9 + sorte() * .5) / .707, c, atraso + 230);
      if (sorte() > .45) { const d = longe + r * (.18 + sorte() * .4), rg = g * (.35 + sorte() * .5); if (cabe(d)) gota(x + Math.cos(ang) * d, y + Math.sin(ang) * d, rg, c, atraso + 300); }
    }
  };

  // Desenho de cada slide. Mede o texto para a tinta ficar em volta dele, e não por baixo do parágrafo.
  const compor = (recomeca) => {
    fixas = []; mancha = null; if (recomeca) nascimento = agora;
    const texto = hero.querySelectorAll(".slide")[slide];
    const alto = texto.firstElementChild.offsetTop;
    const direita = Math.max(...[...texto.querySelectorAll("p:not(.h1)")].map((p) => p.offsetLeft + p.offsetWidth));
    const sorte = semear(slide ? 77 : 204), pe = L < 760, X = (v) => v * L, Y = (v) => v * H, u = Math.min(L, H * 1.7);
    if (slide === 0) {
      if (pe) {
        const r = Math.min(u * .2, alto * .18); mancha = { x: X(.62), y: alto * .59, k: r / 160 };
        estouro(sorte, mancha.x, mancha.y, r, 3, 60, 14);
        estouro(sorte, X(.13), alto * .6, Math.min(u * .10, alto * .12), 0, 200, 12);
        estouro(sorte, X(.95), Y(.92), u * .12, 1, 340, 12);
        pingos(sorte, 8, X(.5), Y(.24), u * .5, 3, 8, [0, 1, 2, 3], 400, (x, y) => y > 84 && y < alto - 8);
      } else {
        const r = Math.min(u * .136, (L - direita) / 2.95); mancha = { x: Math.min(Math.max(X(.83), direita + r * 1.9), L - r * 1.02), y: Y(.6), k: r / 196 };   // longe do parágrafo e inteira na tela
        // A escura não estica braços por trás das claras, para não sobrar um pedacinho aparecendo do outro lado
        const claras = [[X(.955), Y(.13), u * .082, 0, 200, 14], [X(.7), Y(.15), u * .042, 1, 330, 13], [Math.max(X(.68), direita + u * .11), Y(.87), u * .052, 2, 450, 12]];
        estouro(sorte, mancha.x, mancha.y, r, 3, 60, 19, (x, y) => claras.every(([a, b, raio]) => Math.hypot(x - a, y - b) > raio * 2));
        claras.forEach((m) => estouro(sorte, ...m));
        pingos(sorte, 18, X(.80), Y(.52), u * .32, 3, 13, [0, 1, 2, 3], 420, (x, y) => x > Math.max(X(.62), direita + 18) || (x > direita + 18 && y > Y(.6)));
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
      pingos(sorte, 18, X(.82), Y(.5), u * .30, 3, 13, [0, 1, 2], 420, (x, y) => x > direita + 16 || y < alto - 20);
    }
  };

  const solta = (o) => { if (fixas.length + soltas.length >= MAX) soltas.splice(0, 20); soltas.push({ vx: 0, vy: 0, atrito: 0, peso: 1, vida: VIDA, entra: 90, nasce: agora, ...o }); };
  const escorrer = (x, y, r, c, ate) => solta({ x, y, r: r / .707, c, vy: ate * 1.5, atrito: 1.5, vida: VIDA * .95, rastro: r, ult: y });
  const respingo = (x, y) => {
    const c = corAtual(true), c2 = (c + 1 + Math.floor(Math.random() * 2)) % CLARAS, r = 26 + Math.random() * 14;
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
  const corAtual = (troca) => (troca ? (cor = (cor + 1) % CLARAS) : cor);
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
    const r = Math.max(7.5, 20 - pincel.vel * .0056) * (L < 760 ? .8 : 1), passo = r * .5, nxu = -dy / d, nyu = dx / d;
    let s = pincel.sobra;
    for (; s < d; s += passo) {
      const x = pincel.x + dx * s / d, y = pincel.y + dy * s / d;
      const peso = passo / (1.067 * r / .66);
      solta({ x, y, r: r / .66, c: cor, peso, entra: 130 });
      solta({ x: x + nxu * r * .95, y: y + nyu * r * .95, r: r * .42 / .66, c: (cor + 1) % CLARAS, peso: passo / (1.067 * r * .42 / .66), entra: 130, vida: VIDA * .85 });
      if (Math.random() < .05) escorrer(x, y + r * .4, 3.4 + Math.random() * 2.4, cor, 40 + Math.random() * 90);
      if (pincel.vel > 900 && Math.random() < .16) {
        const g = 2.2 + Math.random() * 4, lado = Math.random() > .5 ? 1 : -1;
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
  let cresce = 1;   // gotas da borda de baixo: escorrem para fora da abertura quando a tinta chega lá
  const suave = (v) => v * v * (3 - 2 * v);
  // Quanto do nome já foi escrito: até 1 são as letras, até 1.25 a gota que escorre delas. 0 sem nome na tela.
  const escrevendo = () => (nome && mancha ? Math.min(1.25, Math.max(0, (agora - Math.max(nascimento + ESCRITA[0], nome.pronto)) / ESCRITA[1])) : 0);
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
    // Sem borda escorrendo, as manchas podem passar do fim da abertura. Quando a onda vem, o limite volta ao lugar.
    const folga = S.borda ? 0 : (SOBRA + 30) * (1 - Math.min(1, (ondaAtual?.p || 0) * 1.6));
    gl.uniform2f(u.tam, L, A); gl.uniform1f(u.piso, H + folga); gl.uniform1f(u.tempo, t); gl.uniform1f(u.escala, escala); gl.uniform1f(u.temBorda, S.borda); gl.uniform1f(u.cresce, suave(cresce));
    gl.uniform3fv(u.cores, S.cores.flatMap(rgb)); gl.uniform1iv(u.ordem, S.ordem); gl.uniform3fv(u.fundo, rgb(S.fundo));
    gl.uniform1i(u.letras, 1); gl.uniform1f(u.avanco, escrevendo());
    if (nome && mancha) {   // as letras balançam junto com a mancha
      gl.uniform4f(u.quadroLetras, nome.x0, nome.y0, nome.L, nome.A);
      gl.uniform4f(u.lugar, mancha.x + Math.sin(t * .55 + mancha.y * .012) * 5, mancha.y + Math.cos(t * .48 + mancha.x * .011) * 5, mancha.k, Math.max(0, Math.log2(nome.F / (escala * mancha.k))));
    }
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };

  const desenharOnda = (dt) => {
    const o = ondaAtual; o.p = Math.min(1, o.p + dt * 1000 / ONDA_MS);
    const S = SLIDES[o.para], de = SLIDES[slide];
    glo.viewport(0, 0, onda.width, onda.height); glo.clearColor(0, 0, 0, 0); glo.clear(glo.COLOR_BUFFER_BIT);
    glo.useProgram(pOnda.p); glo.bindVertexArray(vaoOnda);
    const u = pOnda.u;
    glo.uniform2f(u.tam, L, A); glo.uniform1f(u.piso, H); glo.uniform1f(u.escala, escala);
    const larga = Math.min(1, Math.max(.68, L / 640));
    const c = cortina(L, H + SOBRA, [0, 1, 2].map((k) => ({ t: Math.min(1, Math.max(0, o.p * 1.36 - k * .18)), celula: (92 + 13 * k) * larga, semente: 1 + k })));
    glo.uniform4fv(u.filetes, c.filetes); glo.uniform4fv(u.faixa, c.faixa);
    glo.uniform1f(u.temBorda, S.borda); glo.uniform1f(u.cresce, suave(cresce)); if (u.tempo) glo.uniform1f(u.tempo, 0);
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
    if (cresce < 1 && !(ondaAtual?.p < .35)) cresce = Math.min(1, cresce + dt / 1.7);
    pintar(dt); mexer(dt);
    // Parada (só ondulando) ou sendo coberta pela onda, metade dos quadros basta.
    const n = escrevendo(), quieta = !soltas.length && !ondaAtual && cresce === 1 && (!mancha || n === 0 || n === 1.25) && fixas.every((g) => agora - g.nasce > 600 && !g.vx);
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
  window.desenharLetras?.().then((d) => {
    if (!viva) return;
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, d.l, d.a, 0, gl.RGBA, gl.FLOAT, d.mapa); gl.generateMipmap(gl.TEXTURE_2D);
    [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v));
    gl.activeTexture(gl.TEXTURE0);
    nome = { ...d, mapa: null, pronto: calmo() ? -1e9 : agora }; ajustar();
  });

  return {
    get ativa() { return viva; },
    get ocupada() { return !!ondaAtual; },
    visivel(v) { visivel = v; if (v) rodar(); },
    segurar(v) { segura = v; if (!v) rodar(); },
    // Troca de slide: a onda cobre o texto antigo e só então chama aoCobrir().
    trocar(i, aoCobrir) {
      const para = i % SLIDES.length;
      if (!viva || calmo()) { slide = para; cresce = 1; aoCobrir(); if (viva) parada(); return; }
      if (SLIDES[para].borda && !SLIDES[slide].borda) cresce = 0;
      onda.hidden = false; ondaAtual = { p: 0, para, aoCobrir }; rodar();
    },
  };
};
