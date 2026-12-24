/* Mapa do campus atrás do calendário: o fundo desliza mais devagar que os cards e o circular vai até a parada do dia.

   O desenho é img/mapa-campus.svg (1 unidade = 1 metro), girado para a Av. Prof. Luciano Gualberto ficar na horizontal.
   As paradas ficam presas à avenida, então o mapa e elas andam juntos. Nada roda enquanto está tudo parado. */
window.criarMapa = (opcoes) => {
  "use strict";
  const { secao, trilho, itens, dias, calmo } = opcoes;

  // Posições no desenho, em metros: borda esquerda, primeira e última parada.
  const BORDA = -1800, COMECO = -730, FIM = 600;
  const MOLA = [42, 11.6];   // [rigidez, freio] do circular

  const folha = secao.querySelector("[data-mapa]"), pista = secao.querySelector("[data-pista]"), circular = secao.querySelector("[data-circular]");
  const n = dias.length, ultima = n - 1;

  pista.querySelector("ol").innerHTML = dias.map((d, i) =>
    `<li style="--i:${i}"><button class="parada" type="button" aria-label="${d.semana}, ${d.num} de ${d.mesLongo}">${d.num}</button></li>`).join("");
  const paradas = [...pista.querySelectorAll(".parada")];

  /* ---------- Fundo ---------- */
  let escala = 1, inicio = 0, curso = 0;   // curso: quanto o mapa desliza do primeiro ao último dia, em px
  const limitar = (v) => Math.min(1, Math.max(0, v));
  const rolagem = () => { const fim = trilho.scrollWidth - trilho.clientWidth; return fim > 4 ? limitar(trilho.scrollLeft / fim) : 0; };
  const deslizar = () => {
    // Com "reduzir movimento", o fundo só anda onde é preciso para alcançar as paradas (telas estreitas).
    const x = inicio - curso * (calmo() && curso < 320 ? .5 : rolagem());
    pista.style.transform = `translate3d(${x.toFixed(1)}px,0,0)`;
    folha.style.transform = `translate3d(${(x - (COMECO - BORDA) * escala).toFixed(1)}px,0,0)`;
  };
  const medir = () => {
    const l = secao.clientWidth;
    escala = l < 700 ? .9 : Math.max(.8, l / 2700);
    secao.style.setProperty("--escala", escala);
    secao.style.setProperty("--vao", `${(FIM - COMECO) / ultima * escala}px`);
    inicio = itens[0].offsetLeft + itens[0].offsetWidth / 2;       // a primeira parada fica embaixo do primeiro card
    curso = (FIM - COMECO) * escala - (l - 2 * inicio);            // e a última, embaixo do último
    deslizar(); por(pos);
  };

  /* ---------- Circular ---------- */
  let pos = 0, vel = 0, alvo = 0, lado = 1, pedido = 0, antes = 0;   // posições em número de paradas (0 a 7)
  const por = (p) => {
    const x = p * (FIM - COMECO) / ultima * escala;
    circular.style.transform = `translate3d(${x.toFixed(1)}px,0,0)`;
    circular.style.setProperty("--roda", `${(x / 6.8).toFixed(2)}rad`);
  };
  const quadro = (ts) => {
    pedido = 0;
    const dt = Math.min(.05, Math.max(.001, (ts - antes) / 1000)); antes = ts;
    for (let j = 0; j < 4; j++) { vel += ((alvo - pos) * MOLA[0] - vel * MOLA[1]) * dt / 4; pos += vel * dt / 4; }
    if (Math.abs(alvo - pos) < .002 && Math.abs(vel) < .02) { pos = alvo; vel = 0; } else andar();
    por(pos);
  };
  const andar = () => { if (!pedido) pedido = requestAnimationFrame((ts) => { if (ts - antes > 100) antes = ts - 16; quadro(ts); }); };
  const levar = (para) => {
    alvo = para;
    const vez = Math.round(para);
    paradas.forEach((p, i) => { p.classList.toggle("parada--vez", i === vez); if (i === vez) p.setAttribute("aria-current", "true"); else p.removeAttribute("aria-current"); });
    if (calmo()) { pos = alvo; vel = 0; por(pos); return; }
    const novo = para > pos + .06 ? 1 : para < pos - .06 ? -1 : lado;
    if (novo !== lado) { lado = novo; circular.classList.toggle("circular--volta", lado < 0); }
    if (para !== pos || vel) andar();
  };

  /* ---------- Entradas ---------- */
  // Rolando os cards, o circular acompanha e estaciona na parada mais próxima. Um dia escolhido (parada, mouse
  // ou teclado) prende o circular nele até a pessoa mexer de novo no calendário.
  let presa = false, espera = 0, ultimaRolagem = 0, demora = 0;
  const irPara = (i) => { presa = true; levar(i); };
  trilho.addEventListener("scroll", () => {
    deslizar(); ultimaRolagem = performance.now();
    if (presa) return;
    levar(rolagem() * ultima);
    clearTimeout(espera); espera = setTimeout(() => { if (!presa) levar(Math.round(rolagem() * ultima)); }, 150);
  }, { passive: true });
  ["pointerdown", "wheel", "touchstart", "keydown"].forEach((e) => secao.addEventListener(e, () => { presa = false; }, { passive: true }));

  itens.forEach((li, i) => {
    const card = li.firstElementChild;
    card.addEventListener("pointerenter", (e) => {
      if (e.pointerType !== "mouse" || performance.now() - ultimaRolagem < 250) return;   // foi o card que passou, não o mouse
      clearTimeout(demora); demora = setTimeout(irPara, 90, i);
    });
    card.addEventListener("pointerleave", () => clearTimeout(demora));
    card.addEventListener("focus", () => { if (card.matches(":focus-visible")) irPara(i); });
  });

  const mostrar = (i) => {   // traz o card do dia para a tela e dá um pulinho nele
    irPara(i);
    const li = itens[i], folga = parseFloat(getComputedStyle(trilho).scrollPaddingLeft) || 0, x = li.offsetLeft - trilho.scrollLeft;
    const cabe = x >= folga - 2 && x + li.offsetWidth <= trilho.clientWidth - folga + 2;
    if (!cabe) trilho.scrollTo({ left: li.offsetLeft - (trilho.clientWidth - li.offsetWidth) / 2, behavior: calmo() ? "auto" : "smooth" });
    if (!calmo()) li.animate([{ translate: "0 0" }, { translate: "0 -12px", easing: "ease-in" }, { translate: "0 0" }], { duration: 460, delay: cabe ? 60 : 420, easing: "ease-out" });
  };
  paradas.forEach((p, i) => {
    p.addEventListener("click", () => mostrar(i));
    p.addEventListener("focus", () => { if (p.matches(":focus-visible")) mostrar(i); });
  });

  addEventListener("resize", medir);
  medir(); levar(Math.round(rolagem() * ultima)); pos = alvo; por(pos);
  return { irPara };
};
