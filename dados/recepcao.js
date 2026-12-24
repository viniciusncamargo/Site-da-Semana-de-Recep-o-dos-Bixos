/*
  Conteúdo do site da Semana de Recepção Poli 2027.
  Edite só este arquivo para mudar textos, datas, eventos, links e fotos.

  - Fotos: coloque o arquivo em img/ e escreva o caminho, ex.: "img/dia-1-2026-a.jpg".
    Elas aparecem na página do dia, embaixo da programação. Com o campo "fotos" vazio, essa parte não aparece.
  - cena: a imagem de cada dia, no card e no topo da página dele. As opções são bienio, torre, barraca, gol, foguete, camping, masp e livro.
  - Links que ainda não existem ficam como "" e o botão aparece como "em breve".
  - provisorio: true mostra o aviso "Programação provisória" no calendário.
*/
window.RECEPCAO = {
  // Autores das fotos de fundo. A licença exige o crédito: se trocar uma foto, atualize aqui.
  creditosFotos: [
    { texto: "campus, Rafael Vianna Croffi", link: "https://commons.wikimedia.org/wiki/File:Cidade_Universit%C3%A1ria_USP.jpg", licenca: "CC BY 2.0", licencaLink: "https://creativecommons.org/licenses/by/2.0/deed.pt-br" },
    { texto: "Praça do Relógio, Rafael Vianna Croffi", link: "https://commons.wikimedia.org/wiki/File:Na_torre_do_Rel%C3%B3gio_USP_(11143914244).jpg", licenca: "CC BY 2.0", licencaLink: "https://creativecommons.org/licenses/by/2.0/deed.pt-br" },
    { texto: "Torre do Relógio, VictorAyabe", link: "https://commons.wikimedia.org/wiki/File:Torre_do_Rel%C3%B3gio_-_S%C3%A3o_Paulo_-_2026.09.12.jpg", licenca: "CC BY-SA 4.0", licencaLink: "https://creativecommons.org/licenses/by-sa/4.0/deed.pt-br" }
  ],

  ano: 2027,
  provisorio: true,
  periodo: "22 de fevereiro a 1º de março",

  hero: [
    {
      titulo: "Bem-vindos à mais foda do Brasil!",
      texto: "Você passou na Poli. Agora vem a melhor semana do ano: oito dias para conhecer a escola, a cidade universitária e as pessoas que vão estar com você nos próximos cinco anos.",
      nota: "E já garanta o seu kit bixo para chegar com a cara da Poli.",
      botao: { rotulo: "Ver a programação", href: "#calendario" }
    },
    {
      titulo: "Seu kit bixo está esperando.",
      texto: "Camiseta, caneca e tudo o que você vai usar na semana de recepção e no resto do curso. As unidades são limitadas: garanta o seu antes de chegar.",
      nota: "",
      botao: { rotulo: "Garantir meu kit", href: "#kit" }
    }
  ],

  dias: [
    {
      data: "2027-02-22", tema: "Chegada", cena: "bienio",
      resumo: "Recepção no Biênio, boas-vindas e o primeiro tour pela Poli.",
      intro: "O primeiro dia é para chegar com calma, encontrar a sua turma e entender onde fica cada coisa. Os veteranos esperam vocês no Biênio desde cedo.",
      fotos: [],
      eventos: [
        { hora: "08:00", titulo: "Recepção no Biênio", local: "Prédio do Biênio", onde: "poli", texto: "Os veteranos recebem cada bixo na entrada, entregam o crachá e levam até a sua turma." },
        { hora: "10:00", titulo: "Boas-vindas do Grêmio", local: "Anfiteatro do Biênio", onde: "poli", texto: "Quem somos, o que o Grêmio faz por você e como a semana vai funcionar." },
        { hora: "12:00", titulo: "Primeiro bandejão", local: "Restaurante Central", onde: "poli", texto: "Almoço juntos no bandejão, com os veteranos mostrando o caminho." },
        { hora: "14:00", titulo: "Tour pela Poli", local: "Saída do Biênio", onde: "poli", texto: "Um passeio pelos prédios dos cursos, laboratórios, biblioteca e os lugares onde a vida acontece." }
      ]
    },
    {
      data: "2027-02-23", tema: "Cidade Universitária", cena: "torre",
      resumo: "Conhecer a USP além da Poli: circulares, bandejões e o CEPE.",
      intro: "A Poli fica dentro de uma cidade. Hoje vocês aprendem a se virar nela: ônibus circular, bandejões, bibliotecas e o centro esportivo.",
      fotos: [],
      eventos: [
        { hora: "09:00", titulo: "Rolê pela Cidade Universitária", local: "Ponto do circular no Biênio", onde: "poli", texto: "De circular pelos principais pontos da USP, com paradas no CEPE, na Praça do Relógio e no Centro Esportivo." },
        { hora: "13:00", titulo: "Como sobreviver na USP", local: "Anfiteatro do Biênio", onde: "poli", texto: "Júpiter, e-mail USP, carteirinha, bolsas e auxílios, explicados por quem já passou por isso." },
        { hora: "16:00", titulo: "Gincana por curso", local: "Gramado do Biênio", onde: "poli", texto: "Provas rápidas para conhecer a turma. O curso vencedor ganha o direito de se gabar a semana inteira." }
      ]
    },
    {
      data: "2027-02-24", tema: "Grêmio e entidades", cena: "barraca",
      resumo: "O Grêmio, os centros acadêmicos e quem faz a Poli acontecer.",
      intro: "A Poli é muito mais do que aula. Hoje os centros acadêmicos e as entidades se apresentam e contam como entrar.",
      fotos: [],
      eventos: [
        { hora: "10:00", titulo: "Apresentação dos centros acadêmicos", local: "Anfiteatro do Biênio", onde: "poli", texto: "Cada curso conhece o seu centro acadêmico e os veteranos que vão acompanhar a turma." },
        { hora: "14:00", titulo: "Tarde das entidades", local: "Vão do Biênio", onde: "poli", texto: "Jornal, cursinho, projetos sociais e grupos de cultura montam mesas para conversar com os bixos." },
        { hora: "19:00", titulo: "Cine Poli", local: "Anfiteatro do Biênio", onde: "poli", texto: "Filme e pipoca para fechar o dia." }
      ]
    },
    {
      data: "2027-02-25", tema: "Esportes", cena: "gol",
      resumo: "A Atlética apresenta as modalidades e os jogos da semana.",
      intro: "Dia de conhecer a Atlética, as modalidades e os treinos. Venha com roupa de esporte: vai ter jogo.",
      fotos: [],
      eventos: [
        { hora: "10:00", titulo: "Apresentação da Atlética", local: "Anfiteatro do Biênio", onde: "poli", texto: "Modalidades, horários de treino, campeonatos e como entrar nos times." },
        { hora: "14:00", titulo: "Jogos de integração", local: "CEPEUSP", onde: "fora", texto: "Futebol, vôlei, basquete e outras modalidades misturando bixos e veteranos." },
        { hora: "18:00", titulo: "Bateria", local: "CEPEUSP", onde: "fora", texto: "Ensaio aberto da bateria para quem quiser experimentar." }
      ]
    },
    {
      data: "2027-02-26", tema: "Extensões", cena: "foguete",
      resumo: "Feira de Extensão: os grupos que constroem carros, foguetes e robôs.",
      intro: "Sexta é o dia das extensões. Mais de cinquenta grupos mostram o que fazem: competições, projetos sociais, pesquisa e tecnologia, e como entrar no processo seletivo.",
      fotos: [],
      eventos: [
        { hora: "09:00", titulo: "Feira de Extensão", local: "Vão do Biênio", onde: "poli", texto: "Estandes de todos os grupos de extensão, com protótipos, carros e robôs para ver de perto." },
        { hora: "14:00", titulo: "Bate-papo com os grupos", local: "Salas do Biênio", onde: "poli", texto: "Conversas curtas sobre processos seletivos, rotina e o que dá para aprender em cada grupo." },
        { hora: "20:00", titulo: "Calourada", local: "Local a divulgar", onde: "fora", texto: "A festa da semana de recepção, para comemorar a primeira semana de Poli." }
      ]
    },
    {
      data: "2027-02-27", tema: "Fora da Poli", cena: "camping",
      resumo: "Integração fora do campus, com bixos e veteranos de todos os cursos.",
      intro: "No sábado a recepção sai da Poli. Um dia inteiro de integração para conhecer gente de todos os cursos.",
      fotos: [],
      eventos: [
        { hora: "10:00", titulo: "Dia de integração", local: "Local a divulgar", onde: "fora", texto: "Atividades, jogos e almoço com os veteranos. Os detalhes de transporte saem no grupo de WhatsApp." }
      ]
    },
    {
      data: "2027-02-28", tema: "Rolê por São Paulo", cena: "masp",
      resumo: "Um passeio leve pela cidade para quem chegou agora.",
      intro: "Muita gente acabou de se mudar para São Paulo. O domingo é para conhecer a cidade com calma, junto com os veteranos.",
      fotos: [],
      eventos: [
        { hora: "10:00", titulo: "Passeio pela cidade", local: "Ponto de encontro a divulgar", onde: "fora", texto: "Paulista, parques e o caminho de metrô até a USP, para quem ainda está se ambientando." }
      ]
    },
    {
      data: "2027-03-01", tema: "Primeiro dia de aula", cena: "livro",
      resumo: "Começo das aulas e o encerramento da semana de recepção.",
      intro: "Começam as aulas. Os veteranos ajudam a achar as salas e, no fim do dia, a semana termina com todo mundo junto.",
      fotos: [],
      eventos: [
        { hora: "08:00", titulo: "Primeira aula", local: "Prédio do Biênio", onde: "poli", texto: "Os veteranos ficam nos corredores para ajudar quem não achar a sala." },
        { hora: "17:00", titulo: "Encerramento da recepção", local: "Gramado do Biênio", onde: "poli", texto: "Foto oficial da turma de 2027 e o fim da semana de recepção." }
      ]
    }
  ],

  kit: {
    preco: "",
    precoNota: "Preço a divulgar",
    link: "",
    itens: [
      // foto: "" mostra o desenho do item. Com a foto (ex.: "img/kit-caneca.jpg"), ela ocupa o painel inteiro.
      { nome: "Camiseta oficial", texto: "A camiseta da turma de 2027, para usar na semana e nos jogos.", desenho: "camiseta", foto: "" },
      { nome: "Caneca", texto: "Para o café antes da primeira aula.", desenho: "caneca", foto: "" },
      { nome: "Sacochila", texto: "Leve e resistente, para o dia a dia na Cidade Universitária.", desenho: "sacochila", foto: "" },
      { nome: "Estojo", texto: "Para caneta, lapiseira e tudo o que vai para a prova.", desenho: "estojo", foto: "" },
      { nome: "Régua", texto: "Para as primeiras aulas de desenho.", desenho: "regua", foto: "" },
      { nome: "Adesivos", texto: "Para o notebook, a garrafa e onde mais couber.", desenho: "adesivos", foto: "" }
    ],
    passos: [
      "Abra a loja do kit bixo pelo botão acima.",
      "Escolha o tamanho da camiseta e faça o pagamento.",
      "Retire o kit no estande do Grêmio no primeiro dia da semana de recepção."
    ]
  },

  contatos: {
    whatsapp: [
      { nome: "Bixos Poli 2027", texto: "Grupo geral com avisos da semana de recepção.", href: "" },
      { nome: "Grupo do seu curso", texto: "Cada curso tem o seu grupo, organizado pelo centro acadêmico.", href: "" }
    ],
    redes: [
      { nome: "Instagram do Grêmio", usuario: "@gremiopolitecnico", href: "https://instagram.com/gremiopolitecnico", icone: "instagram" },
      { nome: "YouTube do Grêmio", usuario: "@gremiopolitecnico", href: "https://www.youtube.com/@gremiopolitecnico", icone: "youtube" },
      { nome: "Instagram da Atlética", usuario: "Atlética Poli", href: "", icone: "instagram" }
    ],
    sites: [
      { nome: "Escola Politécnica", usuario: "poli.usp.br", href: "https://www.poli.usp.br/" },
      { nome: "Grêmio Politécnico", usuario: "gremiopolitecnico.com.br", href: "https://www.gremiopolitecnico.com.br/" },
      { nome: "Júpiter Web", usuario: "matrícula e notas", href: "https://uspdigital.usp.br/jupiterweb/" }
    ]
  },

  faq: [
    { p: "Que roupa usar na semana de recepção?", r: "Roupa confortável, que você não se importe de sujar, e tênis. Tem tour a pé, gincana e jogos. No dia de esportes, venha com roupa de treino. Traga protetor solar e uma garrafa de água." },
    { p: "Os trotes são obrigatórios?", r: "Não. Toda atividade é opcional e ninguém pode obrigar você a fazer nada. Se algo te deixar desconfortável, fale com qualquer pessoa do Grêmio ou do seu centro acadêmico." },
    { p: "Como chego à Poli?", r: "A Poli fica na Cidade Universitária, no Butantã. A estação Butantã do metrô (linha 4-Amarela) tem ônibus circulares gratuitos até o campus. O guia completo está no site da Poli, em \"Como chegar\".", link: { rotulo: "Como chegar à Poli", href: "https://www.poli.usp.br/a-poli-2/como-chegar/" } },
    { p: "Onde nos encontramos no primeiro dia?", r: "No Prédio do Biênio, a partir das 8h. Os veteranos estarão na entrada para receber você e levar até a sua turma." },
    { p: "O que eu preciso levar?", r: "Documento com foto, celular carregado, garrafa de água e um pouco de dinheiro ou cartão para o bandejão. Não precisa de material de aula na semana de recepção." },
    { p: "Quanto custa o bandejão?", r: "Os restaurantes da USP têm preço subsidiado para alunos. Você paga com o cartão USP ou pelo aplicativo, e os veteranos mostram como no primeiro dia." },
    { p: "Preciso participar de todos os dias?", r: "Não, mas vale a pena. Cada dia mostra uma parte diferente da Poli, e é na semana de recepção que a maioria das amizades do curso começa." },
    { p: "Com quem falo se tiver algum problema?", r: "Procure qualquer pessoa com a camiseta do Grêmio ou do seu centro acadêmico, ou mande mensagem no grupo de WhatsApp dos bixos." }
  ],

  conheca: [
    { titulo: "Esportes", texto: "A Atlética tem times em dezenas de modalidades, do futebol ao rúgbi, e disputa campeonatos universitários o ano inteiro.", link: "", rotulo: "Conhecer a Atlética" },
    { titulo: "Duplo diploma", texto: "A Poli tem acordos com escolas de engenharia da Europa e de outros países para você estudar fora e sair com dois diplomas.", link: "https://www.poli.usp.br/", rotulo: "Ver os programas" },
    { titulo: "Extensões", texto: "Grupos que constroem carros, aviões, foguetes e robôs, ou que levam a engenharia para a comunidade.", link: "https://www.gremiopolitecnico.com.br/", rotulo: "Ver os grupos" },
    { titulo: "Iniciação científica", texto: "Desde o primeiro ano dá para pesquisar com um professor, com ou sem bolsa, em quase todas as áreas da engenharia.", link: "https://www.poli.usp.br/", rotulo: "Como começar" },
    { titulo: "Cultura", texto: "Coral, teatro, bateria e grupos de música, abertos para quem nunca fez nada disso antes.", link: "https://www.gremiopolitecnico.com.br/", rotulo: "Ver os grupos" },
    { titulo: "Projetos sociais", texto: "O Grêmio mantém aulas de reforço, bolsas de idiomas e projetos que levam a Poli às escolas públicas.", link: "https://www.gremiopolitecnico.com.br/", rotulo: "Conhecer os projetos" },
    { titulo: "Empresas juniores", texto: "Consultorias e projetos reais para empresas, feitos e geridos por alunos.", link: "", rotulo: "Saber mais" },
    { titulo: "Intercâmbio", texto: "Além do duplo diploma, há intercâmbios de um semestre ou um ano em universidades parceiras.", link: "https://www.poli.usp.br/", rotulo: "Ver as opções" }
  ]
};
