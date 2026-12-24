/* "POLI USP" escrito com o dedo na mancha escura da abertura, como tinta no corpo.

   Aqui fica só a forma: para cada ponto, a altura da tinta, a cobertura e o momento em que o dedo passa por ali.
   A cor, a luz e a escrita acontecem no sombreador de js/tinta.js, junto com o resto da tinta.
   As medidas são em px na tela de 1440 px de largura, a partir do centro da mancha. */
window.desenharLetras = async () => {
  "use strict";
  const X0 = -212, Y0 = -192, L = 392, A = 396, F = innerWidth < 760 ? 1 : 1.5;   // canto, tamanho e pontos por px
  const DEDO = 14.5, SECO = .24;                           // meia largura do traço e trecho final em que a tinta falha

  // Cada traço, na ordem em que a mão pinta. O último é a gota que escorre do S.
  const TRACOS = [
    [[-180, -137], [-178, -97], [-169, -55], [-167, -14]], [[-183, -130], [-148, -143], [-114, -132], [-109, -100], [-135, -76], [-171, -69]],   // P
    [[-29, -150], [-60, -137], [-73, -99], [-62, -53], [-29, -30], [-9, -35]], [[-41, -147], [-11, -144], [14, -110], [15, -66], [-12, -33], [-31, -33]],   // O
    [[45, -156], [47, -114], [55, -70], [58, -40]], [[57, -37], [86, -40], [117, -50]],   // L
    [[138, -166], [145, -123], [145, -82], [151, -45]],   // I
    [[-152, 23], [-149, 70], [-136, 118], [-104, 141], [-74, 117], [-71, 66], [-79, 16]],   // U
    [[24, 26], [-2, 10], [-33, 24], [-35, 56], [-3, 71], [27, 88], [25, 122], [-7, 137], [-35, 123]],   // S
    [[57, 8], [56, 46], [62, 86], [61, 125]], [[54, 14], [88, 4], [119, 17], [122, 47], [95, 69], [61, 73]],   // P
    [[-10, 138], [-9, 160], [-10, 184]],
  ];
  const GOTA = TRACOS.length - 1;

  const suave = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const sorte = (i, j) => { let h = Math.imul(i, 374761393) + Math.imul(j, 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 2147483648 - 1; };
  const ruido = (x, y) => {
    const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
    const a = sorte(i, j), b = sorte(i + 1, j), c = sorte(i, j + 1), d = sorte(i + 1, j + 1);
    return (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) * 1.9;
  };
  // Curva que passa por todos os pontos, em segmentos de uns 4 px: [x, y, distância desde o começo]
  const curva = (pts) => {
    const q = [pts[0].map((v, k) => 2 * v - pts[1][k]), ...pts, pts.at(-1).map((v, k) => 2 * v - pts.at(-2)[k])], s = [[...pts[0], 0]];
    for (let i = 1; i < q.length - 2; i++) {
      const [a, b, c, d] = q.slice(i - 1, i + 3), n = Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 4);
      for (let k = 1; k <= n; k++) {
        const t = k / n, [x, y] = [0, 1].map((e) => .5 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t * t + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t ** 3)), p = s.at(-1);
        s.push([x, y, p[2] + Math.hypot(x - p[0], y - p[1])]);
      }
    }
    return s;
  };

  const l = L * F, a = A * F, mapa = new Float32Array(l * a * 4), perto = new Float32Array(l * a).fill(9);   // altura, cobertura, quando, sulco
  for (let i = 2; i < mapa.length; i += 4) mapa[i] = 9;
  const curvas = TRACOS.map(curva), PAUSA = 34;   // o dedo sai da tela entre um traço e outro
  const total = curvas.slice(0, GOTA).reduce((s, c) => s + c.at(-1)[2] + PAUSA, 0);

  let inicio = 0;
  const folga = () => new Promise((ok) => setTimeout(ok));   // um traço por vez, para não travar a chegada da página
  for (let n = 0; n < curvas.length; n++) {
    await folga();
    const c = curvas[n], comp = c.at(-1)[2], gota = n === GOTA, r = gota ? 3.4 : DEDO, m = r + 9, sem = n * 57.3;
    const x0 = Math.max(0, Math.floor((Math.min(...c.map((p) => p[0])) - m - X0) * F)), x1 = Math.min(l, Math.ceil((Math.max(...c.map((p) => p[0])) + m - X0) * F));
    const y0 = Math.max(0, Math.floor((Math.min(...c.map((p) => p[1])) - m - Y0) * F)), y1 = Math.min(a, Math.ceil((Math.max(...c.map((p) => p[1])) + m - Y0) * F));
    const ponto = (i, j, segs) => {
      const u = (i + .5) / F + X0, v = (j + .5) / F + Y0, torto = gota ? .3 : 1;
      const x = u + (ruido(u / 38 + sem, v / 38) * 1.7 + ruido(u / 7, v / 7 + sem) * .5) * torto, y = v + (ruido(u / 38, v / 38 + sem + 9) * 1.7 + ruido(u / 7 + sem, v / 7 + 40) * .5) * torto;
      let menor = m * m, dist = 0, lado = 0;
      for (const k of segs) {
        const p = c[k - 1], q = c[k], dx = q[0] - p[0], dy = q[1] - p[1], livre = ((x - p[0]) * dx + (y - p[1]) * dy) / (dx * dx + dy * dy), t = Math.min(1, Math.max(0, livre));
        const ex = x - p[0] - dx * t, ey = y - p[1] - dy * t, d = ex * ex + ey * ey;
        // Depois da ponta a distância continua contando, para os sulcos seguirem retos até o fim
        if (d < menor) { menor = d; dist = p[2] + (q[2] - p[2]) * (k === c.length - 1 ? Math.max(0, livre) : t); lado = (dx * ey - dy * ex) / (q[2] - p[2]); }
      }
      if (menor >= m * m) return;
      const d = Math.sqrt(menor), t = Math.min(1, dist / comp);
      const meia = gota ? r * (.72 + .85 * suave(.72, 1, t)) : r * (1 + .07 * ruido(t * 9, sem)) * (1.08 - .14 * t), dentro = meia - d;
      if (dentro < -5) return;
      const o = j * l + i, quando = gota ? 1 + .22 * t : (inicio + Math.min(dist, comp + 6)) / total;
      if (quando < perto[o]) perto[o] = quando;
      if (dentro < -.4) return;
      // Sulcos que o dedo deixa ao longo do traço, e a tinta que vai acabando
      const s = lado / r, sulco = gota ? 0 : (ruido(s * 4.6 + sem, dist / 60) + ruido(s * 9.5 + sem, dist / 44 + 7) * .7) * 1.05;
      const falha = gota ? 0 : suave(comp * (1 - SECO), comp + DEDO * .8, dist), resta = .62 - (sulco * .24 + falha * .86 + ruido(u / 3.2, v / 3.2) * .035);
      const cobre = suave(-.35, .75, dentro) * suave(-.09, .09, resta);
      if (cobre < .004) return;
      const alta = gota ? (1 - Math.exp(-dentro / 1.8)) * 3.2
        : ((1 - Math.exp(-dentro / 3.4)) * (3.4 + 1.4 * Math.exp(-((dist / (r * .9)) ** 2))) + 1.9 * Math.exp(-(((dentro - 5.2) / 3.6) ** 2)) + sulco * .62 * suave(3, 9, dentro)) * suave(-.16, .2, resta);
      const e = o * 4;
      mapa[e] += (alta - mapa[e]) * cobre; mapa[e + 1] += (1 - mapa[e + 1]) * cobre; mapa[e + 2] = Math.min(mapa[e + 2], quando); mapa[e + 3] += (sulco - mapa[e + 3]) * cobre;
    };
    // Em blocos de 8 x 8 pontos: cada um só olha os segmentos que passam perto dele
    for (let bj = y0; bj < y1; bj += 8) for (let bi = x0; bi < x1; bi += 8) {
      const bx = (bi + 4) / F + X0, by = (bj + 4) / F + Y0, alcance = m + 6 / F + 9, segs = [];
      for (let k = 1; k < c.length; k++) if (Math.hypot(c[k][0] - bx, c[k][1] - by) < alcance) segs.push(k);
      if (segs.length) for (let j = bj; j < Math.min(y1, bj + 8); j++) for (let i = bi; i < Math.min(x1, bi + 8); i++) ponto(i, j, segs);
    }
    if (!gota) inicio += comp + PAUSA;
  }
  for (let o = 0; o < perto.length; o++) if (mapa[o * 4 + 2] > 8) mapa[o * 4 + 2] = perto[o];
  return { mapa, l, a, x0: X0, y0: Y0, L, A, F };
};
