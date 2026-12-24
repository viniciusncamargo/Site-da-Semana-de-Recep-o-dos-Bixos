/* Kit bixo: um painel por item. O painel escolhido se alarga e mostra a foto e a descrição; os outros se estreitam.

   Enquanto um item não tem foto (campo "foto" vazio em dados/recepcao.js), o painel mostra o desenho dele.
   Há sempre um painel aberto, então a seção não muda de altura. As medidas e os tempos ficam em css/estilo.css. */
window.criarKit = (opcoes) => {
  "use strict";
  const { secao, itens, esc, calmo } = opcoes;

  const CORES = ["#8d9bff", "#fff0c7", "#c9d0ff", "#fff"];   // em rodízio
  const ENTRADA = 900;   // da chegada na seção até o primeiro painel abrir, em ms

  // Desenhos de traço em caixa de 64: [forma preenchida, detalhes]. A chave é o campo "desenho" do item.
  const DESENHOS = {
    camiseta: ["M23 10L8 18l5 12 6-3v28h26V27l6 3 5-12-15-8c-3 6-15 6-18 0z", "M27 38h10"],
    caneca: ["M12 22h30v24a9 9 0 0 1-9 9H21a9 9 0 0 1-9-9z", "M42 28h5a7 7 0 0 1 0 15h-5M21 15c0-4 4-4 4-8M31 15c0-4 4-4 4-8"],
    sacochila: ["M17 17q15-7 30 0l4 36a5 5 0 0 1-5 5H18a5 5 0 0 1-5-5z", "M16 24q16-7 32 0M25 15v6M32 14v6M39 15v6M17 18C4 26 4 44 13 54M47 18c13 8 13 26 4 36M25 40h14"],
    estojo: ["M13 20h38a8 8 0 0 1 8 8v12a8 8 0 0 1-8 8H13a8 8 0 0 1-8-8V28a8 8 0 0 1 8-8z", "M5 31h39l8 8M13 28v6M21 28v6M29 28v6M37 28v6M50 41l4-4"],
    regua: ["M33.3 2.2L46.7 6.1A3 3 0 0 1 48.8 9.8L34.4 59.7A3 3 0 0 1 30.7 61.8L17.3 57.9A3 3 0 0 1 15.2 54.2L29.6 4.3A3 3 0 0 1 33.3 2.2z", "M47.4 14.6L38.7 12.1M45.5 21.3L40.7 19.9M43.5 28.0L34.9 25.5M41.6 34.8L36.8 33.4M39.7 41.5L31.0 39.0M37.8 48.2L32.9 46.8M35.8 54.9L27.2 52.5"],
    adesivos: ["M36 8H16a8 8 0 0 0-8 8v32a8 8 0 0 0 8 8h32a8 8 0 0 0 8-8V28z", "M36 8v12a8 8 0 0 0 8 8h12M21 38c3 7 15 7 18 0M23 28v.1M34 30v.1"],
  };

  const miolo = (it) => {
    if (it.foto) return `<img src="${esc(it.foto)}" alt="" loading="lazy" decoding="async">`;
    const d = DESENHOS[it.desenho];
    return (d ? `<svg class="painel__desenho" viewBox="0 0 64 64" aria-hidden="true"><path d="${d[0]}"/><path d="${d[1]}"/></svg>` : "") + '<span class="painel__aviso">Foto oficial em breve</span>';
  };

  const lista = secao.querySelector("[data-kit-itens]");
  lista.style.setProperty("--n", itens.length);
  lista.innerHTML = itens.map((it, i) => `<li class="painel" style="--i:${i};--cor:${CORES[i % CORES.length]}">
      ${miolo(it)}
      <span class="painel__nome" aria-hidden="true">${esc(it.nome)}</span>
      <div class="painel__ficha" id="kit-item-${i}"><h3>${esc(it.nome)}</h3><p>${esc(it.texto)}</p></div>
      <button class="painel__botao" type="button" aria-expanded="false" aria-controls="kit-item-${i}" aria-label="${esc(it.nome)}"></button>
    </li>`).join("");
  const paineis = [...lista.children];

  let aberto = -1;
  const abrir = (i) => {
    if (i === aberto) return;
    aberto = i;
    paineis.forEach((p, k) => { p.classList.toggle("aberto", k === i); p.querySelector("button").setAttribute("aria-expanded", k === i); });
  };
  paineis.forEach((p, i) => {
    p.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") abrir(i); });
    p.querySelector("button").addEventListener("focus", (e) => { if (e.target.matches(":focus-visible")) abrir(i); });
    p.addEventListener("click", () => abrir(i));
  });

  /* ---------- Chegada ---------- */
  // Os painéis sobem um a um e o compasso desenha o círculo, uma vez só.
  // Empilhados (tela estreita), abrir um painel aumenta a seção: ali o primeiro já nasce aberto, para nada mudar de lugar.
  if (calmo() || matchMedia("(max-width: 900px)").matches) abrir(0);
  if (calmo()) return;
  secao.classList.add("espera");
  const obs = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    obs.disconnect();
    secao.classList.replace("espera", "chegou");
    setTimeout(() => { if (aberto < 0) abrir(0); }, ENTRADA);
  }, { rootMargin: "0px 0px -18% 0px" });
  obs.observe(lista);
};
