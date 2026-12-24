# Site da Semana de Recepção Poli 2027

Site estático (HTML, CSS e JavaScript puros, sem build), com as cores e fontes do site do Grêmio. Funciona no GitHub Pages ou em qualquer hospedagem estática, e até abrindo o `index.html` direto no navegador.

## Como editar o conteúdo

Quase tudo fica em **`dados/recepcao.js`**: datas, eventos, textos do hero, kit bixo, contatos, FAQ e "Conheça a Poli".

- **Fotos dos dias:** coloque as imagens em `img/` e liste-as no campo `fotos` do dia, ex.: `fotos: ["img/dia-1-2026-a.jpg", "img/dia-1-2026-b.jpg"]`. Elas aparecem embaixo da programação do dia, em "Em anos anteriores" (até 5 fotos). Sem fotos, essa parte não aparece.
- **Imagens dos dias:** cada dia tem um campo `cena`, com o nome do desenho: `bienio`, `torre`, `barraca`, `gol`, `foguete`, `camping`, `masp` ou `livro`. O mesmo desenho aparece no card e, largo, no topo da página do dia. Se a programação mudar, é só trocar o nome. Os desenhos ficam em `js/cenas.js`.
- **Fotos do kit:** coloque a imagem em `img/` e escreva o caminho no campo `foto` do item, ex.: `foto: "img/kit-caneca.jpg"`. O ideal é uma foto de uns 1200 px de largura, com o produto no centro e espaço em volta, sobretudo embaixo, onde fica a descrição. Sem foto, aparece o desenho do campo `desenho` (os desenhos ficam em `js/kit.js`).
- **Tinta da abertura:** as cores de cada slide, a duração da onda e o tempo de secagem ficam no início de `js/tinta.js`.
- **"POLI USP" escrito a dedo:** o caminho de cada traço fica em `js/letras.js` (lista `TRACOS`). Quando a escrita começa e quanto dura é a linha `ESCRITA`, em `js/tinta.js`.
- **Tinta dos dias:** as cores dos cards e da página de cada dia ficam em `TINTAS`, no início de `js/site.js`. A velocidade fica no início de `js/cards.js`.
- **Fotos de fundo:** ficam em `img/fundo-*.webp` (as que terminam em `-p` são as do celular, em pé). Ao trocar uma, use o mesmo nome e atualize o autor em `creditosFotos`, porque a licença exige o crédito. A cor da tinta em volta de cada foto está em `data-anel`, no `index.html`.
- **Mapa do calendário:** `img/mapa-campus.svg` foi desenhado com dados reais do OpenStreetMap, e a licença (ODbL) exige o crédito que aparece no rodapé. As paradas do circular saem sozinhas da lista de dias. A velocidade dele fica no início de `js/mapa.js`.
- **Fundo do FAQ:** os desenhos ficam em `js/rabiscos.js` (cada um é um traço numa caixa de 64 por 64). As cores são `--faq-fundo` e `--faq-risco`, no topo de `css/estilo.css`.
- **Links que ainda não existem:** deixe `""`. O botão aparece como "em breve".
- **Programação definitiva:** troque `provisorio: true` por `false` para tirar o selo "Programação provisória".
- **Antes de publicar uma mudança:** aumente o número depois de `?v=` nos doze arquivos citados no `index.html`, para o navegador não usar uma versão antiga guardada.

## Estrutura

```
index.html          estrutura das seções
css/estilo.css      visual (cores no topo do arquivo)
js/site.js          hero rotativo, calendário, página do dia, menu e sumário
js/cenas.js         imagens dos dias: a do card e a paisagem no topo da página
js/pincelada.js     pincelada que o card solta quando vira (WebGL2)
js/cards.js         tinta que enche os cards do calendário e o topo de cada dia (WebGL2)
js/fotos.js         fotos de fundo que a tinta revela ao rolar (WebGL2)
js/kit.js           painéis do kit bixo que se abrem
js/mapa.js          mapa do campus atrás do calendário e o circular com as paradas
js/rabiscos.js      rabiscos do fundo do FAQ, que ganham cor perto do mouse
js/letras.js        "POLI USP" escrito a dedo na mancha da abertura
js/tinta.js         tinta da abertura: pincel, respingos e troca de slide (WebGL2)
dados/recepcao.js   todo o conteúdo editável
img/                logo, favicon, rato e fotos
```

## Rodar localmente

```sh
python -m http.server 8000
```

Depois acesse http://localhost:8000. Cada dia tem um endereço próprio: `#dia-1` a `#dia-8`.
