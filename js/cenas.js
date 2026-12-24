/* Imagens dos dias: uma paisagem só, que continua de um card para o outro, com um marco por dia.
   A semana começa e termina com o sol nascendo. Para trocar a imagem de um dia, mude o campo "cena" em dados/recepcao.js.

   criarCena faz a imagem do card, e criarCapa a mesma paisagem, larga, para o topo da página do dia.
   Tudo é SVG de formas simples, em 290 x 190. O que tem a classe "cena__..." se mexe quando o card ganha cor
   e quando a página do dia abre (css/estilo.css). */
(() => {
  "use strict";
  const L = 290, A = 190, PASSO = 308;   // PASSO: distância entre dois cards, para o chão emendar

  const NOITE = "#06063f", AZUL = "#14145c", MEDIO = "#34349c", CEU = "#8d9bff", CLARO = "#c9d0ff";
  const ANIL = "#2a2a86", SOL = "#ffb800", MEL = "#ffd970", CREME = "#fff0c7", BRANCO = "#fff";

  /* ---------- Formas ---------- */
  const caixa = (x, y, l, a, cor, r = 0) => `<rect x="${x}" y="${y}" width="${l}" height="${a}" rx="${r}" fill="${cor}"/>`;
  const bola = (x, y, r, cor) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${cor}"/>`;
  const forma = (d, cor) => `<path d="${d}" fill="${cor}"/>`;
  const traco = (d, cor, l = 2, extra = "") => `<path d="${d}" fill="none" stroke="${cor}" stroke-width="${l}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
  const sombra = (x, y, l) => `<ellipse cx="${x}" cy="${y}" rx="${l}" ry="4" fill="${NOITE}" opacity=".14"/>`;
  const nuvem = (x, y, s, o = 1) => `<g class="nuvem"><g transform="translate(${x} ${y}) scale(${s})" opacity="${o}">${caixa(0, 0, 62, 14, BRANCO, 7)}${caixa(15, -10, 30, 20, BRANCO, 10)}</g></g>`;
  const arvore = (x, y, a, cor, luz) => caixa(x - 1.75, y - a * .5, 3.5, a * .5 + 1, NOITE) + `<ellipse cx="${x}" cy="${y - a * .62}" rx="${a * .27}" ry="${a * .38}" fill="${cor}"/>`
    + forma(`M${x} ${y - a}a${a * .27} ${a * .38} 0 0 0 0 ${a * .76}a${a * .17} ${a * .38} 0 0 1 0 ${-a * .76}Z`, luz);
  const pico = (x, b, l, a) => forma(`M${x - l} ${b}L${x} ${b - a}L${x + l} ${b}Z`, MEDIO) + forma(`M${x} ${b - a}l${l * .24} ${a * .24}l${-l * .16} ${a * .09}l${-l * .12} ${-a * .08}l${-l * .18} ${a * .02}Z`, CLARO);
  // Prédio com a base em b. Parte das janelas só acende quando a cena se mexe.
  const janelas = (x, y, cols, lin, sem) => { let j = ["", ""]; for (let i = 0; i < cols; i++) for (let k = 0; k < lin; k++) { const n = (i * 7 + k * 5 + sem) % 5; if (n < 3) j[n ? 0 : 1] += caixa(x + i * 9, y + k * 12, 4.5, 6.5, n === 1 ? MEL : SOL, .8); } return j[0] + `<g class="cena__acende">${j[1]}</g>`; };
  const predio = (x, b, l, a, cor, sem) => caixa(x, b - a, l, a, cor) + janelas(x + 5, b - a + 8, Math.floor((l - 5) / 9), Math.floor((a - 40) / 12), sem);

  // Chão e colina do fundo: curvas contínuas de ponta a ponta da semana.
  const chao = (x) => 168 + 5 * Math.sin(x / 171 + .6) + 3 * Math.sin(x / 67);
  const colina = (x) => 136 + 11 * Math.sin(x / 118 + 1) + 5 * Math.sin(x / 47 + 2);
  const curva = (f, larg, fim) => { let d = `M0 ${fim}`; for (let x = 0; x < larg + 10; x += 10) d += `L${x} ${f(x).toFixed(1)}`; return d + `V${fim}Z`; };

  /* ---------- Cenas ---------- */
  // Cada cena recebe y(x), a altura do chão, e devolve o que fica atrás do chão e o que fica em pé sobre ele.
  const CENAS = {
    bienio: { ceu: MEL, longe: "#ffcb45", desenho: (y) => {
      const b = y(145);
      let s = `<g class="cena__sobe">${bola(204, 92, 40, SOL)}</g>` + nuvem(30, 66, .62, .9);
      let p = caixa(56, b - 88, 178, 56, BRANCO) + caixa(50, b - 94, 190, 8, AZUL, 2);
      for (let k = 0; k < 9; k++) for (let j = 0; j < 2; j++) p += caixa(63 + k * 18.6, b - 79 + j * 22, 13.5, 15, (k * 2 + j * 3) % 7 === 2 ? SOL : CEU, 1.5);
      p += caixa(56, b - 32, 178, 5, AZUL) + caixa(72, b - 27, 146, 29, CLARO);
      for (let k = 0; k < 8; k++) p += caixa(58 + k * 24.2, b - 28, 5, 30, AZUL);
      p += caixa(131, b - 27, 28, 29, NOITE);
      return [s, sombra(145, b + 2, 104) + arvore(28, y(28) + 2, 66, AZUL, MEDIO) + arvore(264, y(264) + 3, 78, AZUL, MEDIO) + p];
    } },
    torre: { ceu: CLARO, longe: "#b4bdff", desenho: (y) => {
      const b = y(140) + 3;
      let p = forma(`M112 ${b}V28L152 14V${b}Z`, BRANCO) + forma(`M152 ${b}V14L168 24V${b}Z`, AZUL);
      for (let k = 0; k < 9; k++) p += caixa(156.5, 36 + k * 14, 7, 8, k % 4 === 1 ? SOL : MEDIO, 1);
      p += traco(`M121 84q11 -9 22 -4M121 96q11 8 22 -2M124 112v14q8 6 16 -3v-14M121 142q11 -10 22 -5`, CEU, 3.2);
      p += bola(132, 52, 15, AZUL) + bola(132, 52, 11.5, SOL) + `<g class="cena__ponteiro">${traco("M132 52V44.5", AZUL, 2.6)}</g>` + traco("M132 52L137 55", AZUL, 2.6);
      return [nuvem(24, 74, .9) + nuvem(204, 62, .8), sombra(142, b, 44) + arvore(48, y(48) + 3, 82, AZUL, MEDIO) + arvore(84, y(84) + 3, 52, MEDIO, "#5458c8") + arvore(236, y(236) + 3, 70, AZUL, MEDIO) + p];
    } },
    barraca: { ceu: SOL, longe: "#f2ab00", desenho: (y) => {
      const b = y(145) + 4, cores = [AZUL, BRANCO, CEU];
      const fio = (t) => (t < .5 ? [-10 + 310 * t, 46 + 4 * 26 * t * 2 * (1 - t * 2) * .5 + 6 * t] : [-10 + 310 * t, 49 + 4 * 26 * (t * 2 - 1) * (2 - t * 2) * .5 - 6 * (t - .5)]);
      let f = "M" + Array.from({ length: 41 }, (_, k) => fio(k / 40).map((v) => v.toFixed(1)).join(" ")).join("L"); f = traco(f, NOITE, 1.8);
      for (let k = 0; k < 15; k++) { const [x, h] = fio((k + .5) / 15); f += forma(`M${(x - 7.5).toFixed(1)} ${h.toFixed(1)}h15l-7.5 15Z`, cores[k % 3]); }
      const barraca = (x, l, a, par, frente) => {
        const base = y(x + l / 2) + 4, n = 6, w = l / n; let t = caixa(x + 5, base - a, 4, a, NOITE) + caixa(x + l - 9, base - a, 4, a, NOITE) + caixa(x, base - a * .36, l, a * .36, frente, 3) + caixa(x - 4, base - a * .42, l + 8, a * .08, NOITE, 3);
        for (let k = 0; k < n; k++) t += forma(`M${x + 8 + k * (l - 16) / n} ${base - a - 14}h${(l - 16) / n + .4}L${x - 5 + (k + 1) * (l + 10) / n + .3} ${base - a * .72}a${w * .54} 7 0 0 1 ${-(l + 10) / n - .3} 0Z`, par[k % 2]);
        return t;
      };
      return [`<g class="cena__balanca">${f}</g>`, sombra(145, b, 78) + `<g transform="translate(0 3)">` + barraca(-34, 78, 62, [CEU, BRANCO], AZUL) + barraca(246, 78, 62, [CEU, BRANCO], AZUL) + "</g>"
        + barraca(84, 122, 84, [AZUL, BRANCO], CEU) + forma(`M145 ${b - 26}l3.4 7.2 7.8 1 -5.7 5.4 1.4 7.8 -6.9 -3.8 -6.9 3.8 1.4 -7.8 -5.7 -5.4 7.8 -1Z`, BRANCO)
        + caixa(106, b - 45, 12, 10, BRANCO, 2) + traco(`M118 ${b - 43}a3.5 3.5 0 0 1 0 6`, BRANCO, 2) + caixa(166, b - 39, 24, 4, BRANCO, 1) + caixa(169, b - 43, 20, 4, MEL, 1)];
    } },
    gol: { ceu: CEU, longe: "#7b89f4", desenho: (y) => {
      const b = y(190) + 1, x0 = 118, x1 = 262, t = b - 86; let rede = "";
      for (let k = 1; k < 12; k++) rede += `M${x0 + k * 12} ${t}L${x0 + 8 + k * 10.7} ${b}`;
      for (let k = 1; k < 8; k++) rede += `M${x0 + k} ${t + k * 11}H${x1 - k}`;
      const c = 62, h = y(62) - 14;
      const pent = Array.from({ length: 5 }, (_, k) => [Math.sin(k * 1.2566), -Math.cos(k * 1.2566)]);
      const bolaGol = `<g class="cena__chute"><g transform="translate(${c} ${h})">${bola(0, 0, 19, AZUL)}${bola(0, 0, 16.5, BRANCO)}${forma("M" + pent.map(([p, q]) => `${(p * 7).toFixed(1)} ${(q * 7).toFixed(1)}`).join("L") + "Z", AZUL)}${traco(pent.map(([p, q]) => `M${(p * 7).toFixed(1)} ${(q * 7).toFixed(1)}L${(p * 13).toFixed(1)} ${(q * 13).toFixed(1)}`).join(""), AZUL, 2.4)}</g></g>`;
      return [nuvem(56, 66, .8), `<g class="cena__apaga">${sombra(c, y(62) + 5, 17)}</g>` + traco(rede, BRANCO, 1.3, 'opacity=".75"') + traco(`M${x0} ${b}V${t}H${x1}V${b}`, BRANCO, 6.5) + traco(`M84 ${h - 18}Q112 ${h - 62} 158 ${h - 48}`, BRANCO, 3, 'stroke-dasharray=".1 9"') + bolaGol];
    } },
    foguete: { ceu: CLARO, longe: "#b4bdff", desenho: (y) => {
      const b = y(145) + 1; let torre = caixa(188, b - 112, 5, 112, AZUL) + caixa(206, b - 112, 5, 112, AZUL), x = "";
      for (let k = 0; k < 5; k++) x += `M190 ${b - 108 + k * 21}L208 ${b - 87 + k * 21}M208 ${b - 108 + k * 21}L190 ${b - 87 + k * 21}`;
      torre += traco(x, AZUL, 2.2) + caixa(166, b - 78, 24, 4, AZUL);
      const f = `<g class="cena__decola"><path class="cena__fogo" d="M133 ${b - 16}q12 46 12 46q0 0 12 -46Z" fill="${SOL}"/>`
        + forma(`M124 ${b - 52}l-17 26v16l22 -12Z`, AZUL) + forma(`M166 ${b - 52}l17 26v16l-22 -12Z`, NOITE)
        + forma(`M145 ${b - 138}C167 ${b - 116} 171 ${b - 66} 164 ${b - 16}H126C119 ${b - 66} 123 ${b - 116} 145 ${b - 138}Z`, BRANCO) + forma(`M145 ${b - 138}C167 ${b - 116} 171 ${b - 66} 164 ${b - 16}H152C160 ${b - 70} 158 ${b - 112} 145 ${b - 138}Z`, "#dfe3ff")
        + forma(`M145 ${b - 138}C154 ${b - 129} 160 ${b - 116} 163.5 ${b - 101}H126.5C130 ${b - 116} 136 ${b - 129} 145 ${b - 138}Z`, SOL) + bola(145, b - 78, 12, AZUL) + bola(145, b - 78, 7.5, CEU) + caixa(122.5, b - 44, 45, 6, SOL) + caixa(133, b - 16, 24, 6, NOITE, 2) + "</g>";
      const fumo = [[104, 9], [120, 14], [141, 11], [160, 15], [182, 9]].map(([c, r]) => bola(c, b + 2, r, BRANCO)).join("");
      return [nuvem(28, 72, .95) + nuvem(232, 86, .7) + torre + f + fumo, ""];
    } },
    camping: { ceu: SOL, longe: "#f2a500", desenho: (y) => {
      const s = `<g class="cena__desce">${bola(150, 92, 42, CREME)}</g>` + forma("M-10 178L58 88L102 140L156 74L222 146L258 104L320 178Z", MEDIO) + forma("M58 88L75 108L62 114L50 107L45 105ZM156 74L176 96L160 105L146 97L137 97ZM258 104L271 120L260 125L246 118Z", CLARO) + forma("M-10 190V152Q60 122 130 150T300 140V190Z", AZUL);
      const pinheiro = (x, a) => { const b = y(x) + 3; return caixa(x - 2, b - a * .16, 4, a * .16, NOITE) + forma(`M${x} ${b - a}l${a * .17} ${a * .34}h${-a * .07}l${a * .14} ${a * .28}h${-a * .08}l${a * .13} ${a * .26}h${-a * .58}l${a * .13} ${-a * .26}h${-a * .08}l${a * .14} ${-a * .28}h${-a * .07}Z`, NOITE); };
      const b = y(178) + 6;
      return [s, pinheiro(30, 88) + pinheiro(62, 62) + pinheiro(262, 78) + sombra(178, b, 52) + forma(`M130 ${b}L172 ${b - 54}L226 ${b}Z`, BRANCO) + forma(`M172 ${b - 54}L226 ${b}H196Z`, CEU) + forma(`M150 ${b}L172 ${b - 40}L186 ${b}Z`, NOITE) + `<path class="cena__acende" d="M157 ${b}L172 ${b - 28}L181 ${b}Z" fill="${SOL}"/>` + traco(`M172 ${b - 54}l-3 -5M172 ${b - 54}l4 -5`, NOITE, 2.2)];
    } },
    masp: { noite: true, ceu: AZUL, longe: "#1e1e74", desenho: (y) => {
      const b = y(145) + 3;
      let s = [[24, 64], [96, 52], [112, 34], [166, 30], [244, 66], [262, 58], [128, 62]].map(([x, h], k) => bola(x, h, k % 3 ? 1.2 : 1.9, BRANCO)).join("") + bola(196, 62, 17, CREME) + bola(204, 56, 15, AZUL);
      s += predio(-4, A, 32, 92, MEDIO, 1) + predio(222, A, 32, 100, ANIL, 2) + predio(258, A, 36, 78, MEDIO, 4) + predio(86, A, 30, 78, ANIL, 3);
      s += caixa(36, 112, 40, 78, CEU) + caixa(43, 99, 26, 14, CEU) + caixa(50, 88, 12, 12, CEU) + traco("M56 88V71", CEU, 2.4) + forma("M56 70h13l-3 4 3 4h-13Z", SOL) + janelas(42, 119, 4, 4, 2).replaceAll(MEL, AZUL).replaceAll(SOL, AZUL);
      const p = sombra(150, b, 88) + caixa(84, b - 50, 132, 32, BRANCO) + Array.from({ length: 9 }, (_, k) => caixa(89 + k * 13.8, b - 45, 11, 22, k % 4 === 2 ? MEL : CEU, 1)).join("") + caixa(78, b - 58, 144, 9, SOL) + caixa(78, b - 58, 10, 60, SOL) + caixa(212, b - 58, 10, 60, SOL) + caixa(84, b - 20, 132, 4, NOITE);
      return [s, p];
    } },
    livro: { ceu: MEL, longe: "#ffcb45", desenho: (y) => {
      const b = y(145) + 6; let raios = "";
      for (let k = 0; k < 9; k++) { const a = Math.PI * (1 + (k + .5) / 9), [c, s] = [Math.cos(a), Math.sin(a)]; raios += `M${(145 + c * 56).toFixed(1)} ${(b - 46 + s * 56).toFixed(1)}L${(145 + c * 70).toFixed(1)} ${(b - 46 + s * 70).toFixed(1)}`; }
      const folha = (m) => `<g transform="translate(145 ${b}) scale(${m} 1)">` + forma("M0 -3C24 -15 60 -14 94 -7V-52C60 -62 24 -60 0 -42Z", m > 0 ? "#eceeff" : BRANCO) + traco("M18 -38Q46 -48 78 -42M18 -28Q46 -38 78 -32M18 -18Q46 -28 60 -26", CEU, 3) + "</g>";
      return [`<g class="cena__sobe">${traco(raios, SOL, 6)}${bola(145, b - 46, 44, SOL)}</g>`, sombra(145, b + 4, 100) + forma(`M145 ${b + 4}C116 ${b - 3} 84 ${b - 2} 44 ${b + 1}V${b - 46}H246V${b + 1}C206 ${b - 2} 174 ${b - 3} 145 ${b + 4}Z`, AZUL) + folha(-1) + folha(1) + traco(`M145 ${b - 42}V${b - 4}`, CLARO, 2)];
    } },
  };

  const cenaDe = (nome) => CENAS[nome] || { ceu: CLARO, longe: "#b4bdff", desenho: () => ["", ""] };   // sem cena: só a paisagem
  window.ceuDaCena = (nome) => ({ cor: cenaDe(nome).ceu, noite: !!cenaDe(nome).noite });   // noite: o texto por cima fica claro

  // i: posição do dia na semana, para o chão continuar o do card vizinho.
  window.criarCena = (nome, i) => {
    const c = cenaDe(nome), corte = `chao-${i}`, aqui = (f) => (x) => f(i * PASSO + x);
    const [tras, frente] = c.desenho(aqui(chao));
    // visibility: o corte precisa valer também na cópia do card, enquanto o original está escondido (virada, em site.js)
    return `<svg class="cena" viewBox="0 0 ${L} ${A}" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><clipPath id="${corte}"><path visibility="visible" d="${curva(aqui(chao), L, -60)}"/></clipPath>
      <g clip-path="url(#${corte})">${caixa(-200, -60, 700, 260, c.ceu)}${forma(curva(aqui(colina), L, A), c.longe)}${tras}</g>${frente}</svg>`;
  };

  /* ---------- Topo da página do dia ---------- */
  // O que completa a paisagem dos lados do marco. p: { larg, alt, dx, dy, livre, y, sorte }, onde dx e dy levam as medidas da
  // cena para as da capa, y(x) é a altura do chão e "livre" é até onde vai o texto. Devolve [céu, longe, em pé no chão].
  const vizinho = (p, x, folga = 0) => x < p.dx - folga || x > p.dx + L + folga;
  const bosque = (p, folga = 8) => {
    let s = "";
    for (let x = p.livre + 8; x < p.larg; x += 20 + p.sorte() * 48) {
      const perto = x < p.dx ? .55 + .45 * Math.min(1, (x - p.livre) / 110) : 1, a = (28 + p.sorte() * 36) * perto, escura = p.sorte() > .4;   // menores perto do texto
      if (vizinho(p, x, folga)) s += arvore(x, p.y(x) + 3, a, escura ? AZUL : MEDIO, escura ? MEDIO : "#5458c8");
    }
    return [p.livre ? nuvem(p.larg * .5, p.dy * .3 + 34, 1.05, .95) + nuvem(p.larg * .9, p.dy * .5 + 20, .8, .9) : "", "", s];
  };
  const ARREDORES = {
    // Varal de bandeirinhas preso em postes, que continua para a direita
    barraca: (p) => {
      const [ceu, , pe] = bosque(p, 56), poste = (x) => caixa(p.dx + x - 1.5, p.dy + 44, 3, 150, NOITE) + bola(p.dx + x, p.dy + 44, 3.4, NOITE);
      return [ceu, [-10, 300, 610].map(poste).join("") + `<g transform="translate(${p.dx + 310} ${p.dy})">${CENAS.barraca.desenho((x) => p.y(x + p.dx + 310) - p.dy)[0]}</g>`, pe];
    },
    // Refletores do campo
    gol: (p) => {
      const [ceu, , pe] = bosque(p);
      const refletor = (x, a) => { const b = p.y(p.dx + x) + 6; let s = caixa(p.dx + x - 2, b - a, 4, a, AZUL) + caixa(p.dx + x - 19, b - a - 13, 38, 21, AZUL, 3); for (let k = 0; k < 8; k++) s += bola(p.dx + x - 13.5 + (k % 4) * 9, b - a - 7 + (k > 3) * 9, 3, k % 3 ? CREME : MEL); return s; };
      return [ceu, p.larg > L + 90 ? refletor(302, 128) + refletor(20, 104) : "", pe];
    },
    camping: (p) => {
      const b = p.dy + 172, { dx, dy, larg, alt } = p;
      return ["", pico(dx - 66, b, 70, 64) + pico(dx + 356, b, 74, 78) + pico(dx + 446, b, 66, 56) + pico(dx + 560, b, 84, 70)
        + forma(`M0 ${alt}V${dy + 160}Q${dx * .5} ${dy + 138} ${dx - 4} ${dy + 151}H${dx + 2}V${alt}ZM${dx + 296} ${alt}V${dy + 141}Q${dx + 380} ${dy + 128} ${Math.max(larg, dx + 400) + 9} ${dy + 146}V${alt}Z`, AZUL), ""];
    },
    masp: (p) => {
      let ceu = ["", ""], longe = "";
      for (let k = 0; k < 26; k++) ceu[k % 2] += bola(p.livre + p.sorte() * (p.larg - p.livre), p.livre ? 12 + p.sorte() * (p.dy + 60) : p.dy + 6 + p.sorte() * 66, p.sorte() > .7 ? 1.7 : 1, BRANCO);
      for (let x = p.livre, k = 0; x < p.larg; x += 30 + p.sorte() * 10, k++) {
        const l = 28 + p.sorte() * 12, a = 44 + p.sorte() * 30 + Math.min(1, (x - p.livre) / 90) * 22;   // mais baixos perto do texto
        if (vizinho(p, x + (x < p.dx ? l - 6 : 0), 0)) longe += predio(x, p.alt, l, a, p.sorte() > .5 ? MEDIO : ANIL, k);
      }
      return [`<g class="estrelas">${ceu[0]}</g>${ceu[1]}`, longe, ""];
    },
  };

  // larg e alt: tamanho da capa nas medidas do desenho. cx: centro do marco. livre: até onde vai o texto (0 quando ele fica em cima).
  // São três camadas (céu, fundo e chão), que sobem uma depois da outra quando se troca de dia.
  window.criarCapa = (nome, i, { larg, alt, cx, livre }) => {
    const c = cenaDe(nome), dx = cx - L / 2, dy = alt - A, naCapa = (f) => (x) => f(i * PASSO + x - dx) + dy;
    let s = 7 + i * 13; const sorte = () => (s = (s * 16807) % 2147483647) / 2147483647;   // sempre igual para o mesmo dia
    for (let k = 0; k < 3; k++) sorte();
    const [tras, frente] = c.desenho((x) => chao(i * PASSO + x)), marco = (g) => `<g transform="translate(${dx} ${dy})">${g}</g>`;
    const [ceu, longe, pe] = (ARREDORES[nome] || bosque)({ larg, alt, dx, dy, livre, y: naCapa(chao), sorte });
    return `<svg class="capa" viewBox="0 0 ${larg} ${alt}" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><g class="capa__ceu">${ceu}</g>
      <g class="capa__fundo">${forma(curva(naCapa(colina), larg, alt + 60), c.longe)}${longe}${marco(tras)}</g>
      <g class="capa__chao"><path class="capa__terra" d="${curva(naCapa(chao), larg, alt + 60)}"/>${pe}${marco(frente)}</g></svg>`;
  };
})();
