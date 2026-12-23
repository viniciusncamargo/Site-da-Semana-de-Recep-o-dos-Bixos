# Site da Semana de Recepção Poli 2027

Site estático (HTML, CSS e JavaScript puros, sem build), com as cores e fontes do site do Grêmio. Funciona no GitHub Pages ou em qualquer hospedagem estática, e até abrindo o `index.html` direto no navegador.

## Como editar o conteúdo

Quase tudo fica em **`dados/recepcao.js`**: datas, eventos, textos do hero, kit bixo, contatos, FAQ e "Conheça a Poli".

- **Fotos dos dias:** coloque as imagens em `img/` e liste-as no campo `fotos` do dia, ex.: `fotos: ["img/dia-1-2026-a.jpg", "img/dia-1-2026-b.jpg"]`. A galeria usa até 5 fotos.
- **Fotos do kit:** campo `foto` de cada item do kit.
- **Imagem do hero:** campo `imagem` de cada slide (a imagem fica atrás do texto, com um véu azul).
- **Links que ainda não existem:** deixe `""`. O botão aparece como "em breve".
- **Programação definitiva:** troque `provisorio: true` por `false` para tirar o selo "Programação provisória".
- **Antes de publicar uma mudança:** aumente o número depois de `?v=` nos três arquivos citados no `index.html`, para o navegador não usar uma versão antiga guardada.
- **Rato da Poli:** substitua `img/rato-da-poli.svg` pela arte oficial (SVG de uma cor só; o site pinta a silhueta com a cor do slide).

## Estrutura

```
index.html          estrutura das seções
css/estilo.css      visual (cores no topo do arquivo)
js/site.js          hero rotativo, calendário, página do dia, menu e sumário
dados/recepcao.js   todo o conteúdo editável
img/                logo, favicon, rato e fotos
```

## Rodar localmente

```sh
python -m http.server 8000
```

Depois acesse http://localhost:8000. Cada dia tem um endereço próprio: `#dia-1` a `#dia-8`.
