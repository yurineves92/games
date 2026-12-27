// Dados do Estoura Balão!: balões, bichos (torres), mapas, dificuldades e ondas.
// Sem DOM: o jogo, a revista (edicoes/09) e os testes de balanceamento usam este mesmo arquivo.
(raiz => {
  /* ---------- balões ----------
     hp: resistência da camada · vel: px por segundo · filhos: o que sai de dentro ao estourar
     imune: classes de dano que não fazem nada ('ponta', 'explosao', 'fogo', 'gelo') */
  const BALOES = {
    azul: { nome: 'Azul', hp: 1, vel: 58, r: 13, cor: '#2f8bff', cor2: '#bfe0ff', filhos: [], imune: [] },
    verde: { nome: 'Verde', hp: 1, vel: 68, r: 13, cor: '#22c55e', cor2: '#d4ffd0', filhos: ['azul'], imune: [] },
    amarelo: { nome: 'Amarelo', hp: 1, vel: 80, r: 14, cor: '#ffd400', cor2: '#fff6b8', filhos: ['verde'], imune: [] },
    laranja: { nome: 'Laranja', hp: 1, vel: 104, r: 14, cor: '#ff8a00', cor2: '#ffe0b0', filhos: ['amarelo'], imune: [] },
    rosa: { nome: 'Rosa', hp: 1, vel: 138, r: 14, cor: '#ff2bd6', cor2: '#ffd0f5', filhos: ['laranja'], imune: [] },
    carvao: { nome: 'Carvão', hp: 1, vel: 78, r: 14, cor: '#3a3a4a', cor2: '#ff5a2a', filhos: ['rosa', 'rosa'], imune: ['explosao', 'fogo'] },
    geada: { nome: 'Geada', hp: 1, vel: 88, r: 14, cor: '#d8f6ff', cor2: '#6ad8ff', filhos: ['rosa', 'rosa'], imune: ['gelo'] },
    lata: { nome: 'Lata', hp: 1, vel: 62, r: 15, cor: '#9aa4b8', cor2: '#eef2ff', filhos: ['carvao', 'geada'], imune: ['ponta'] },
    barro: { nome: 'Barro', hp: 10, vel: 96, r: 16, cor: '#b4562a', cor2: '#ffc890', filhos: ['carvao', 'geada'], imune: [] },
    mestre: { nome: 'Balão-Mestre', hp: 160, vel: 44, r: 32, cor: '#00c8e6', cor2: '#ffd400', filhos: ['barro', 'barro', 'barro', 'barro'], imune: [], gigante: true },
    zepelim: { nome: 'Zepelim Junino', hp: 600, vel: 30, r: 40, cor: '#ff3b5c', cor2: '#ffffff', filhos: ['mestre', 'mestre', 'mestre', 'mestre'], imune: [], gigante: true },
    balaozao: { nome: 'Balãozão', hp: 1600, vel: 21, r: 52, cor: '#8b3bff', cor2: '#ffd400', filhos: ['zepelim', 'zepelim'], imune: [], gigante: true },
  };
  // Peso: quantas vidas o balão tira se escapar (soma de todas as camadas).
  const peso = t => BALOES[t].peso || (BALOES[t].peso = BALOES[t].hp + BALOES[t].filhos.reduce((s, f) => s + peso(f), 0));
  for (const t in BALOES) peso(t);

  /* ---------- bichos ----------
     base: atributos iniciais. Cada caminho (a, b) tem 3 melhorias; `f` altera os atributos.
     Só um dos caminhos pode chegar ao nível 3. classe 'tudo' estoura qualquer balão. */
  const BASE = {
    alc: 100, rec: 1, dano: 1, furo: 1, n: 1, classe: 'ponta', camo: false, gigante: 0,
    raio: 0, estilhacos: 0, atordoa: 0, atordoaGig: 0, congela: 0, lento: 0, lentoT: 0, fragil: 0,
    queima: 0, abre: 0.45, renda: 0, juros: 0, jurosMax: 0, cura: 0,
    bRec: 1, bAlc: 1, bCamo: false, bDano: 0, bTudo: false, bRenda: 0, bFuro: 1, aura: 0,
  };
  const BICHOS = {
    tucano: {
      nome: 'Tucano', preco: 200, cor: '#ff8a00', ataque: 'tiro',
      desc: 'Atira dardos com o bico. Barato e confiável.',
      base: { alc: 125, rec: 0.9, furo: 2 },
      a: [
        { nome: 'Bico Afiado', preco: 140, desc: 'Cada dardo fura mais 2 balões.', f: s => { s.furo += 2; } },
        { nome: 'Bico de Aço', preco: 260, desc: '+1 de dano e mais 2 de furo.', f: s => { s.dano += 1; s.furo += 2; } },
        { nome: 'Tucano-Rei', preco: 1900, desc: 'Lança dourada: +4 de dano, fura 18 e atravessa até lata.', f: s => { s.dano += 4; s.furo += 12; s.classe = 'tudo'; s.gigante += 6; } },
      ],
      b: [
        { nome: 'Olho Vivo', preco: 160, desc: 'Mais alcance e enxerga balões camuflados.', f: s => { s.alc += 25; s.camo = true; } },
        { nome: 'Três Dardos', preco: 420, desc: 'Atira 3 dardos de uma vez.', f: s => { s.n = 3; } },
        { nome: 'Rajada', preco: 2100, desc: 'Atira 3 vezes mais rápido.', f: s => { s.rec /= 3; } },
      ],
    },
    tatu: {
      nome: 'Tatu-bola', preco: 300, cor: '#c98a5a', ataque: 'giro',
      desc: 'Gira e solta 8 espinhos em volta. Ótimo nas curvas.',
      base: { alc: 82, rec: 1.35, n: 8 },
      a: [
        { nome: 'Giro Rápido', preco: 210, desc: 'Gira 35% mais rápido.', f: s => { s.rec *= 0.74; } },
        { nome: 'Giro Maluco', preco: 380, desc: 'Mais 50% de velocidade.', f: s => { s.rec *= 0.667; } },
        { nome: 'Furacão', preco: 2600, desc: '16 lâminas, +1 de dano e fura mais 3.', f: s => { s.n = Math.max(s.n, 16); s.dano += 1; s.furo += 3; } },
      ],
      b: [
        { nome: 'Espinho Longo', preco: 150, desc: 'Mais alcance e fura mais 1.', f: s => { s.alc += 22; s.furo += 1; } },
        { nome: 'Casco Cheio', preco: 340, desc: '12 espinhos por giro.', f: s => { s.n = Math.max(s.n, 12); } },
        { nome: 'Casco em Brasa', preco: 2300, desc: 'Espinhos em brasa: +3 de dano e furam qualquer balão.', f: s => { s.dano += 3; s.classe = 'tudo'; s.furo += 1; } },
      ],
    },
    capivara: {
      nome: 'Capivara', preco: 540, cor: '#a86a3a', ataque: 'bomba',
      desc: 'Arremessa pamonhas explosivas. Estoura lata, mas não carvão.',
      base: { alc: 135, rec: 1.55, raio: 48, furo: 16, classe: 'explosao' },
      a: [
        { nome: 'Pamonha Grande', preco: 320, desc: 'Explosão maior, pega mais balões.', f: s => { s.raio += 16; s.furo += 12; } },
        { nome: 'Pamonha Apimentada', preco: 700, desc: '+1 de dano e +8 nos gigantes.', f: s => { s.dano += 1; s.gigante += 8; } },
        { nome: 'Pamonha Atômica', preco: 3600, desc: 'Explosão enorme, +4 de dano, +25 nos gigantes. Estoura até carvão.', f: s => { s.raio += 32; s.dano += 4; s.furo += 40; s.gigante += 25; s.classe = 'tudo'; } },
      ],
      b: [
        { nome: 'Braço Forte', preco: 330, desc: 'Arremessa 35% mais rápido e mais longe.', f: s => { s.rec *= 0.74; s.alc += 20; } },
        { nome: 'Milho Voador', preco: 720, desc: 'A explosão espalha 8 grãos que furam.', f: s => { s.estilhacos = 8; } },
        { nome: 'Pamonha do Sono', preco: 2900, desc: 'Atordoa por 1 s e arremessa muito mais rápido.', f: s => { s.atordoa = 1; s.rec *= 0.6; s.dano += 1; } },
      ],
    },
    preguica: {
      nome: 'Preguiça', preco: 420, cor: '#7df9ff', ataque: 'gelo',
      desc: 'Sopra raspadinha e congela tudo em volta. Devagar, mas sempre.',
      base: { alc: 92, rec: 2.3, furo: 40, classe: 'gelo', congela: 1.1 },
      a: [
        { nome: 'Gelo Grosso', preco: 260, desc: 'Congela por mais tempo.', f: s => { s.congela += 0.6; } },
        { nome: 'Pé Frio', preco: 380, desc: 'Depois de descongelar, o balão anda a 55% por 3 s.', f: s => { s.lento = 0.55; s.lentoT = 3; } },
        { nome: 'Era do Gelo', preco: 2700, desc: 'Muito mais alcance, +3 de dano e deixa até gigante lento.', f: s => { s.alc += 50; s.dano += 3; s.furo += 60; s.lentoGig = 0.6; } },
      ],
      b: [
        { nome: 'Sopro Rápido', preco: 280, desc: 'Sopra 30% mais rápido, com mais alcance.', f: s => { s.rec *= 0.77; s.alc += 14; } },
        { nome: 'Gelo Cortante', preco: 520, desc: '+1 de dano e enxerga camuflados.', f: s => { s.dano += 1; s.camo = true; } },
        { nome: 'Gelo Quebradiço', preco: 2400, desc: 'Balão congelado leva +2 de dano dos outros bichos.', f: s => { s.fragil = 2; s.congela += 0.3; s.rec *= 0.85; } },
      ],
    },
    onca: {
      nome: 'Onça', preco: 380, cor: '#ffc93a', ataque: 'mira',
      desc: 'Zarabatana de precisão: acerta em qualquer lugar do mapa.',
      base: { alc: 9999, rec: 1.65, dano: 2 },
      a: [
        { nome: 'Zarabatana de Prata', preco: 340, desc: '+2 de dano e fura lata.', f: s => { s.dano += 2; s.classe = 'tudo'; } },
        { nome: 'Tiro Certeiro', preco: 1300, desc: '+3 de dano, +10 nos gigantes.', f: s => { s.dano += 3; s.gigante += 10; } },
        { nome: 'Rainha da Mata', preco: 4600, desc: '+13 de dano, +60 nos gigantes, e o tiro atordoa.', f: s => { s.dano += 13; s.gigante += 60; s.atordoa = 0.6; s.atordoaGig = 0.35; } },
      ],
      b: [
        { nome: 'Olhos na Noite', preco: 260, desc: 'Enxerga balões camuflados.', f: s => { s.camo = true; } },
        { nome: 'Fôlego', preco: 480, desc: 'Atira 40% mais rápido.', f: s => { s.rec /= 1.4; } },
        { nome: 'Sopro Duplo', preco: 3200, desc: 'Atira 2 vezes mais rápido, com +1 de dano.', f: s => { s.rec /= 2; s.dano += 1; } },
      ],
    },
    jacare: {
      nome: 'Jacaré', preco: 650, cor: '#39ff14', ataque: 'chama',
      desc: 'Comeu pimenta e cospe fogo em leque. Derrete lata, mas não carvão.',
      base: { alc: 98, rec: 0.6, furo: 8, classe: 'fogo' },
      a: [
        { nome: 'Bocão', preco: 360, desc: 'Leque mais largo, pega mais 6 balões.', f: s => { s.abre += 0.2; s.furo += 6; } },
        { nome: 'Malagueta', preco: 780, desc: 'O balão fica queimando por 3 s.', f: s => { s.queima = 2; } },
        { nome: 'Dragão do Pantanal', preco: 4200, desc: 'Muito mais alcance, +3 de dano, +8 nos gigantes. Queima até carvão.', f: s => { s.alc += 45; s.dano += 3; s.queima += 4; s.gigante += 8; s.furo += 14; s.classe = 'tudo'; } },
      ],
      b: [
        { nome: 'Fôlego de Fogo', preco: 340, desc: 'Cospe 35% mais rápido.', f: s => { s.rec *= 0.74; } },
        { nome: 'Olho de Jacaré', preco: 460, desc: 'Mais alcance e enxerga camuflados.', f: s => { s.camo = true; s.alc += 20; } },
        { nome: 'Lança-chamas', preco: 3700, desc: 'Fogo sem parar: 3 vezes mais rápido.', f: s => { s.rec /= 3; s.dano += 1; } },
      ],
    },
    lobo: {
      nome: 'Lobo-guará', preco: 850, cor: '#ff5e3a', ataque: 'apoio',
      desc: 'Sanfoneiro: os bichos perto dele atacam 15% mais rápido.',
      base: { alc: 105, bRec: 0.87 },
      a: [
        { nome: 'Lamparina', preco: 480, desc: 'Os vizinhos enxergam balões camuflados.', f: s => { s.bCamo = true; } },
        { nome: 'Arrasta-pé', preco: 1200, desc: 'Vizinhos 33% mais rápidos.', f: s => { s.bRec = 0.75; } },
        { nome: 'Rei do Baião', preco: 4400, desc: 'Vizinhos com +1 de dano e furando qualquer balão.', f: s => { s.bDano = 1; s.bTudo = true; } },
      ],
      b: [
        { nome: 'Fole Largo', preco: 350, desc: 'Mais alcance para ele e +12% para os vizinhos.', f: s => { s.alc += 20; s.bAlc = 1.12; } },
        { nome: 'Passa o Chapéu', preco: 800, desc: 'Rende 25 moedas por vizinho a cada onda (até 8).', f: s => { s.bRenda = 25; } },
        { nome: 'Quadrilha', preco: 3000, desc: 'Vizinhos furam 60% mais, e balões por perto ficam 25% mais lentos.', f: s => { s.bFuro = 1.6; s.aura = 0.75; } },
      ],
    },
    barraca: {
      nome: 'Barraca', preco: 900, cor: '#ff2bd6', ataque: 'renda',
      desc: 'Barraca de quermesse: rende 90 moedas no fim de cada onda.',
      base: { alc: 34, renda: 90 },
      a: [
        { nome: 'Milho na Brasa', preco: 520, desc: 'Rende +60 por onda.', f: s => { s.renda += 60; } },
        { nome: 'Pescaria', preco: 1200, desc: 'Rende +130 por onda.', f: s => { s.renda += 130; } },
        { nome: 'Festa da Cidade', preco: 5200, desc: 'Rende +620 por onda.', f: s => { s.renda += 620; } },
      ],
      b: [
        { nome: 'Cofrinho', preco: 500, desc: 'Juros: 6% das suas moedas por onda, até 120.', f: s => { s.juros = 0.06; s.jurosMax = 120; } },
        { nome: 'Canja da Vó', preco: 750, desc: 'Recupera 2 vidas por onda.', f: s => { s.cura = 2; } },
        { nome: 'Correio Elegante', preco: 3400, desc: 'Rende +300 e recupera mais 4 vidas por onda.', f: s => { s.renda += 300; s.cura += 4; } },
      ],
    },
  };
  const ESPINHO = { nome: 'Mandacaru', preco: 40, usos: 12, max: 25, desc: 'Espinhos para pôr em cima da trilha: estouram 12 balões.' };

  /* ---------- dificuldades ---------- */
  const DIFICULDADES = {
    facil: { nome: 'Fácil', vidas: 200, moedas: 750, preco: 0.85, vel: 0.92, gigantes: 0.6, pontos: 0.6 },
    normal: { nome: 'Normal', vidas: 120, moedas: 650, preco: 1, vel: 1, gigantes: 0.85, pontos: 1 },
    dificil: { nome: 'Difícil', vidas: 70, moedas: 650, preco: 1.08, vel: 1.07, gigantes: 0.9, pontos: 1.5 },
  };

  /* ---------- mapas (800 x 600) ----------
     trilhas: pontos do caminho (as curvas são arredondadas pelo motor)
     obst: círculos onde não dá para construir */
  const MAPAS = {
    quermesse: {
      nome: 'Quermesse', grau: 'Fácil', pontos: 1,
      trilhas: [[[-60, 120], [630, 120], [630, 250], [150, 250], [150, 385], [670, 385], [670, 505], [330, 505], [330, 660]]],
      obst: [
        { x: 735, y: 60, r: 34, t: 'arvore' }, { x: 60, y: 540, r: 36, t: 'arvore' }, { x: 60, y: 330, r: 28, t: 'arvore' },
        { x: 405, y: 318, r: 24, t: 'fogueira' }, { x: 745, y: 555, r: 30, t: 'arvore' }, { x: 190, y: 480, r: 24, t: 'arvore' },
      ],
    },
    praia: {
      nome: 'Praia do Forró', grau: 'Média', pontos: 1.15,
      trilhas: [[[860, 90], [520, 90], [520, 220], [705, 220], [705, 365], [410, 365], [410, 180], [215, 180], [215, 465], [565, 465], [565, 660]]],
      obst: [
        { x: 70, y: 560, r: 105, t: 'agua' }, { x: 20, y: 420, r: 80, t: 'agua' }, { x: 200, y: 600, r: 70, t: 'agua' },
        { x: 325, y: 60, r: 28, t: 'coqueiro' }, { x: 80, y: 90, r: 30, t: 'coqueiro' }, { x: 730, y: 520, r: 30, t: 'coqueiro' }, { x: 610, y: 300, r: 22, t: 'fogueira' },
      ],
    },
    serra: {
      nome: 'Serra da Neblina', grau: 'Difícil', pontos: 1.35,
      trilhas: [[[-60, 480], [180, 480], [180, 150], [400, 150], [400, 430], [625, 430], [625, -60]]],
      obst: [
        { x: 70, y: 90, r: 44, t: 'pedra' }, { x: 290, y: 285, r: 34, t: 'pedra' }, { x: 510, y: 80, r: 36, t: 'pinheiro' }, { x: 735, y: 510, r: 46, t: 'pedra' },
        { x: 290, y: 535, r: 32, t: 'pinheiro' }, { x: 740, y: 200, r: 30, t: 'pinheiro' }, { x: 60, y: 330, r: 28, t: 'pinheiro' },
      ],
    },
    lua: {
      nome: 'Lua de São Jorge', grau: 'Cabulosa', pontos: 1.6,
      trilhas: [
        [[-60, 110], [250, 110], [250, 300], [435, 300], [435, 110], [645, 110], [645, 300], [860, 300]],
        [[-60, 490], [250, 490], [250, 300], [435, 300], [435, 490], [645, 490], [645, 300], [860, 300]],
      ],
      obst: [
        { x: 90, y: 300, r: 48, t: 'cratera' }, { x: 540, y: 300, r: 34, t: 'cratera' }, { x: 340, y: 60, r: 28, t: 'cratera' },
        { x: 345, y: 545, r: 28, t: 'cratera' }, { x: 745, y: 90, r: 36, t: 'cratera' }, { x: 745, y: 510, r: 36, t: 'cratera' },
      ],
    },
  };

  /* ---------- ondas ----------
     [tipo, quantidade, intervalo (s), começo (s), camuflado] */
  const C = true;
  const ONDAS = [
    [['azul', 20, 0.9, 0]],
    [['azul', 32, 0.65, 0]],
    [['azul', 20, 0.6, 0], ['verde', 6, 1, 6]],
    [['azul', 22, 0.5, 0], ['verde', 15, 0.7, 5]],
    [['verde', 28, 0.55, 0]],
    [['azul', 15, 0.4, 0], ['verde', 15, 0.5, 4], ['amarelo', 5, 1, 9]],
    [['verde', 22, 0.45, 0], ['amarelo', 9, 0.8, 5]],
    [['azul', 25, 0.25, 0], ['verde', 20, 0.4, 5], ['amarelo', 13, 0.6, 9]],
    [['amarelo', 28, 0.5, 0]],
    [['verde', 65, 0.22, 0]],
    [['amarelo', 14, 0.5, 0], ['laranja', 8, 0.9, 5]],
    [['amarelo', 22, 0.4, 0], ['laranja', 11, 0.7, 6]],
    [['verde', 40, 0.2, 0], ['amarelo', 26, 0.35, 6]],
    [['azul', 40, 0.15, 0], ['laranja', 22, 0.5, 5]],
    [['amarelo', 20, 0.4, 0], ['laranja', 10, 0.6, 5], ['rosa', 9, 0.8, 9]],
    [['laranja', 15, 0.5, 0], ['verde', 14, 0.7, 5, C]],
    [['laranja', 34, 0.35, 0]],
    [['rosa', 26, 0.45, 0]],
    [['laranja', 16, 0.4, 0], ['geada', 6, 1.2, 4], ['rosa', 10, 0.5, 9]],
    [['carvao', 8, 1.1, 0], ['geada', 4, 1.1, 7]],
    [['rosa', 40, 0.3, 0], ['amarelo', 14, 0.6, 5, C]],
    [['carvao', 11, 0.8, 0], ['geada', 11, 0.8, 5]],
    [['rosa', 22, 0.4, 0], ['lata', 5, 1.8, 5]],
    [['laranja', 20, 0.4, 0, C], ['geada', 15, 0.6, 5]],
    [['rosa', 30, 0.3, 0], ['barro', 4, 2, 6]],
    [['lata', 10, 1, 0], ['carvao', 16, 0.6, 5]],
    [['azul', 90, 0.07, 0], ['verde', 70, 0.09, 6], ['amarelo', 55, 0.12, 12], ['laranja', 40, 0.18, 18], ['rosa', 28, 0.25, 25]],
    [['barro', 9, 1.2, 0], ['rosa', 16, 0.5, 6, C]],
    [['lata', 18, 0.6, 0], ['geada', 24, 0.4, 5]],
    [['barro', 6, 1.4, 0], ['mestre', 1, 1, 7]],
    [['carvao', 34, 0.35, 0], ['geada', 34, 0.35, 5]],
    [['barro', 20, 0.8, 0]],
    [['lata', 24, 0.5, 0], ['rosa', 36, 0.3, 5, C]],
    [['rosa', 130, 0.1, 0]],
    [['barro', 14, 0.8, 0], ['mestre', 2, 5, 6]],
    [['barro', 24, 0.6, 0], ['carvao', 18, 0.5, 6, C]],
    [['lata', 34, 0.35, 0], ['barro', 14, 0.7, 5], ['mestre', 2, 4, 9]],
    [['geada', 36, 0.3, 0], ['mestre', 5, 3, 4]],
    [['barro', 26, 0.5, 0], ['zepelim', 1, 1, 6]],
    [['barro', 16, 0.8, 0], ['mestre', 4, 3, 5], ['balaozao', 1, 1, 10]],
  ];
  const AVISOS = {
    11: 'Balão laranja é rápido! Congele com a Preguiça.',
    16: 'Balões CAMUFLADOS! Só bicho com Olho Vivo ou lamparina enxerga.',
    19: 'Balão de GEADA não congela.',
    20: 'Balão de CARVÃO não liga para fogo nem explosão.',
    23: 'Balão de LATA! Dardo comum não fura: use explosão ou fogo.',
    25: 'Balão de BARRO aguenta 10 pancadas.',
    30: 'BALÃO-MESTRE a caminho!',
    39: 'ZEPELIM JUNINO no horizonte!',
    40: 'É ELE: O BALÃOZÃO!',
  };
  // Modo infinito: depois da 40, quantidade limitada e resistência subindo 9% por onda.
  function onda(n) {
    if (n <= ONDAS.length) return { grupos: ONDAS[n - 1], forca: 1, pressa: 1 };
    const k = n - ONDAS.length;
    const grupos = [];
    if (k % 3 === 1) grupos.push(['lata', Math.min(60, 26 + k), 0.25, 0], ['mestre', Math.min(16, 4 + (k >> 1)), 1.6, 3]);
    if (k % 3 === 2) grupos.push(['rosa', Math.min(90, 40 + k * 2), 0.12, 0, C], ['zepelim', Math.min(10, 2 + (k >> 2)), 2.5, 3]);
    if (k % 3 === 0) grupos.push(['barro', Math.min(50, 20 + k), 0.4, 0, k % 2 === 0], ['balaozao', Math.min(8, 1 + (k / 6 | 0)), 5, 4]);
    return { grupos, forca: Math.pow(1.09, k), pressa: 1 + Math.min(0.6, k * 0.012) };
  }

  raiz.BALAO_DADOS = { BALOES, BASE, BICHOS, ESPINHO, DIFICULDADES, MAPAS, ONDAS, AVISOS, onda, W: 800, H: 600, LARGURA: 40 };
})(typeof window !== 'undefined' ? window : globalThis);
