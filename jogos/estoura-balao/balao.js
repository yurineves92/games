// Estoura Balão!: tela, loja, controles e som. As regras ficam em motor.js e os números em dados.js.
(() => {
  const { BALOES, BICHOS, ESPINHO, DIFICULDADES, MAPAS, ONDAS, AVISOS, W, H } = BALAO_DADOS;
  const { Partida, ALVOS, FOGUETE_T } = BalaoMotor;
  const Arte = BalaoArte;
  const TAU = Math.PI * 2, DT = 1 / 60;
  const $ = id => document.getElementById(id);
  const canvas = $('game'), g = canvas.getContext('2d');
  const TIPOS = Object.keys(BICHOS), ITENS = [...TIPOS, 'espinho'];
  const SAVE = 'estoura-balao_partida';
  const NOME_ALVO = { primeiro: '1º da fila', ultimo: 'último', forte: 'mais forte', perto: 'mais perto' };

  const settings = { mapa: 'quermesse', dif: 'normal', modo: 'ondas' };
  const codes = Arcade.codes('estoura-balao', {
    KONAMI: 'Vidas infinitas',
    QUENTAO: 'Comece com 5.000 moedas a mais',
    ROJAO: 'Foguetório sem espera',
  }, $('codeMount'));

  let estado = 'menu';                 // menu | jogo | pausa | fim
  let P = null, demo = null;           // partida atual e a demonstração do menu
  let trapaca = false;
  let escolhido = null;                // tipo na mão (loja)
  let foco = null;                     // bicho selecionado no mapa
  let cursor = { x: W / 2, y: H / 2, visivel: false, toque: false };
  let vel = 1, auto = false, tempoAuto = 0, hi = 0;
  let escala = 1, fundo = null, fundoMapa = '';
  let fx = [], aviso = null, tremor = 0, clarao = 0, agora = 0;

  const chave = (dif, inf) => (inf ? 'infinito-' : '') + dif;
  const hiKey = (dif, inf) => 'estoura-balao_hi_' + chave(dif, inf);
  const fmt = n => Math.floor(n).toLocaleString('pt-BR');

  /* ---------- som ---------- */
  const calmo = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  let ultPop = 0;
  const som = {
    pop() { const t = performance.now(); if (t - ultPop < 45) return; ultPop = t; Sfx.tone(520 + Math.random() * 380, 0.06, 'triangle', 0.11, 180); Sfx.noise(0.04, 0.09, 3500, 0, 'highpass', 900); },
    explosao() { Sfx.noise(0.25, 0.2, 1200); },
    gigante() { Sfx.explode(); },
    gelo() { Sfx.tone(1500, 0.15, 'sine', 0.04, 700); },
    colocar() { Sfx.tone(260, 0.09, 'square', 0.09, 520); },
    melhorar() { [523, 784, 1047].forEach((f, i) => Sfx.tone(f, 0.09, 'square', 0.08, null, i * 0.06)); },
    vender() { Sfx.tone(700, 0.08, 'square', 0.07); Sfx.tone(930, 0.12, 'square', 0.07, null, 0.07); },
    nao() { Sfx.tone(140, 0.12, 'sawtooth', 0.07); },
    vazou() { Sfx.tone(300, 0.3, 'sawtooth', 0.12, 80); },
    onda() { Sfx.tone(392, 0.12, 'square', 0.09); Sfx.tone(587, 0.2, 'square', 0.09, null, 0.12); },
    foguetorio() { for (let i = 0; i < 7; i++) { Sfx.noise(0.3, 0.25, 2200, i * 0.09); Sfx.tone(900 + i * 90, 0.2, 'sine', 0.05, 200, i * 0.09); } },
  };
  // Xotezinho original: baixo, triângulo e sanfona em 16 colcheias por compasso duplo.
  const Musica = (() => {
    const BAIXO = [[110, 165], [147, 220], [165, 247], [110, 165]];
    const MEL = [
      [440, 0, 554, 0, 659, 659, 554, 0], [587, 0, 740, 0, 880, 740, 587, 0], [659, 0, 831, 0, 988, 831, 659, 0], [880, 0, 659, 554, 440, 0, 0, 0],
      [554, 554, 659, 0, 554, 440, 0, 0], [740, 740, 880, 0, 740, 587, 0, 0], [831, 740, 659, 0, 494, 554, 587, 0], [554, 0, 494, 0, 440, 0, 0, 0],
    ];
    const C = 0.19;
    let prox = 0, i = 0;
    return {
      tique() {
        if (estado !== 'jogo' || Sfx.isMuted()) { prox = 0; return; }
        const ac = Sfx.ensure(); if (!ac) return;
        if (prox < ac.currentTime) prox = ac.currentTime + 0.05;
        while (prox < ac.currentTime + 0.25) {
          const d = prox - ac.currentTime, comp = (i >> 3) % 8, p = i % 8, b = BAIXO[comp % 4];
          if (p === 0 || p === 3) Sfx.tone(b[0], 0.2, 'triangle', 0.11, null, d);
          if (p === 4) Sfx.tone(b[1], 0.2, 'triangle', 0.1, null, d);
          if (p % 2 === 0 || p === 3) Sfx.noise(0.03, 0.025, 7000, d, 'highpass', 5000);
          if (MEL[comp][p]) Sfx.tone(MEL[comp][p], 0.17, 'sawtooth', 0.02, null, d);
          i++; prox += C;
        }
      },
    };
  })();

  /* ---------- partida ---------- */
  const opcoes = () => ({ vidasInfinitas: codes.has('KONAMI'), fogueteLivre: codes.has('ROJAO'), moedasExtras: codes.has('QUENTAO') ? 5000 : 0 });
  function lerSave() {
    try { return JSON.parse(Arcade.store.get(SAVE, 'null')); } catch (e) { return null; }
  }
  function apagarSave() { Arcade.store.set(SAVE, 'null'); }
  function salvar() { if (P && P.livre && (P.onda || P.torres.length)) Arcade.store.set(SAVE, JSON.stringify({ ...P.salvar(), trapaca })); }

  function comecar(p, trapaceou) {
    P = p; trapaca = trapaceou;
    escolhido = null; foco = null; fx = []; aviso = null; tempoAuto = 0; tremor = 0; clarao = 0;
    hi = +Arcade.store.get(hiKey(P.dif, P.infinito), 0) || 0;
    estado = 'jogo';
    mostrar(null);
    avisar(P.onda ? `De volta! Próxima: onda ${P.onda + 1}` : 'Coloque seus bichos e solte a onda!', 3);
    dica(null); atualizarLoja();
  }
  function novo() {
    apagarSave();
    comecar(new Partida({ mapa: settings.mapa, dif: settings.dif, infinito: settings.modo === 'infinito', ...opcoes() }), codes.any());
  }
  function continuar() {
    const s = lerSave();
    let p = null;
    try { p = Partida.carregar(s, opcoes()); } catch (e) { /* save estragado */ }
    if (!p) { apagarSave(); sincronizarMenu(); return; }
    comecar(p, !!s.trapaca || codes.any());
  }
  function pausar(sim) {
    if (sim && estado === 'jogo') {
      estado = 'pausa'; escolhido = null;
      const s = lerSave();
      $('pauseInfo').textContent = P.livre ? 'Partida salva: dá para voltar ao menu e continuar depois.' : s ? `Se for para o menu agora, a partida volta para antes da onda ${s.onda + 1}.` : 'Se for para o menu agora, esta partida se perde.';
      mostrar('pausePanel');
    } else if (!sim && estado === 'pausa') { estado = 'jogo'; mostrar(null); }
  }
  function acabou() {
    estado = 'fim';
    const ganhou = P.fim === 'vitoria', pts = Math.floor(P.pontos), k = chave(P.dif, P.infinito);
    apagarSave();
    escolhido = null; foco = null;
    $('overTitle').textContent = ganhou ? 'A MATA ESTÁ SALVA!' : 'FOGO NA MATA!';
    $('overScore').textContent = fmt(pts);
    $('overInfo').textContent = ganhou
      ? 'O Balãozão virou papel picado e a festa continua até o sol raiar. Sem balão, claro.'
      : `Os balões passaram na onda ${P.onda}. Os bombeiros já estão a caminho. Tente outra turma!`;
    const rec = !trapaca && pts > hi;
    if (rec) { hi = pts; Arcade.store.set(hiKey(P.dif, P.infinito), pts); }
    $('overRecord').hidden = !rec;
    const craque = P.torres.slice().sort((a, b) => b.pops - a.pops)[0];
    $('overStats').innerHTML = [
      `Mapa: <b>${MAPAS[P.mapa].nome}</b> · ${DIFICULDADES[P.dif].nome}${P.infinito ? ' · Infinito' : ''}`,
      `Onda: <b>${P.onda}</b> · Vidas: <b>${P.opts.vidasInfinitas ? '∞' : P.vidas}</b>`,
      `Balões estourados: <b>${fmt(P.estouros)}</b>`,
      craque ? `Craque da festa: <b>${BICHOS[craque.tipo].nome}</b>, com ${fmt(craque.pops)} estouros` : '',
      trapaca ? 'Código ligado: recorde não vale.' : '',
    ].filter(Boolean).map(t => `<li>${t}</li>`).join('');
    Ranking.gameOver($('rankBox'), { board: 'estoura-balao-' + k, score: pts, cheated: trapaca });
    if (ganhou) Sfx.win(); else Sfx.lose();
    mostrar('overPanel');
    atualizarLoja();
  }

  function mostrar(painel) {
    $('overlay').hidden = !painel;
    for (const id of ['menuPanel', 'pausePanel', 'overPanel']) $(id).hidden = id !== painel;
    if (painel) $(painel).scrollTop = 0;
  }
  function menu() { estado = 'menu'; P = null; escolhido = null; foco = null; fx = []; aviso = null; criarDemo(); sincronizarMenu(); mostrar('menuPanel'); atualizarLoja(); }
  // Com partida salva, JOGO NOVO pede um segundo clique antes de apagar.
  let confirmaNovo = false;
  const temSave = () => { const s = lerSave(); return !!(s && s.v === 1 && s.onda > 0 && MAPAS[s.mapa] && DIFICULDADES[s.dif]); };
  function pedirNovo() {
    if (estado === 'menu' && !confirmaNovo && temSave()) { confirmaNovo = true; $('bNovo').textContent = 'APAGAR A PARTIDA SALVA?'; return; }
    novo();
  }
  function sincronizarMenu() {
    confirmaNovo = false; $('bNovo').textContent = 'JOGO NOVO';
    const M = MAPAS[settings.mapa], d = DIFICULDADES[settings.dif];
    $('modeInfo').textContent = `${M.nome}: trilha ${M.grau.toLowerCase()}, pontos ×${String(M.pontos).replace('.', ',')}. ${d.vidas} vidas, ${d.moedas} moedas${settings.modo === 'infinito' ? ', e as ondas não acabam nunca' : ''}.`;
    const s = lerSave(), ok = s && s.v === 1 && MAPAS[s.mapa] && DIFICULDADES[s.dif], b = $('bContinuar');
    b.hidden = !ok;
    if (ok) b.textContent = `CONTINUAR: ${MAPAS[s.mapa].nome.toUpperCase()}, ONDA ${s.onda + 1}`;
    if (estado === 'menu') { hi = +Arcade.store.get(hiKey(settings.dif, settings.modo === 'infinito'), 0) || 0; hud(); }
  }
  // Demonstração atrás do menu: uma turma pronta enfrentando ondas no mapa escolhido.
  function criarDemo() {
    demo = new Partida({ mapa: settings.mapa, dif: 'facil', infinito: true, vidasInfinitas: true, moedasExtras: 1e6 });
    demo.onda = 11;
    const pts = [];
    for (let x = 40; x < W; x += 30) for (let y = 60; y < H; y += 30) pts.push([x, y]);
    pts.sort((a, b) => demo.distTrilha(...a).dist - demo.distTrilha(...b).dist);
    for (const [i, t] of ['tucano', 'capivara', 'tatu', 'jacare', 'preguica', 'lobo', 'tatu', 'onca'].entries()) {
      const p = pts.find(([x, y]) => demo.podeColocar(t, x, y) && demo.torres.every(o => Math.hypot(o.x - x, o.y - y) > 130));
      if (!p) continue;
      const b = demo.colocar(t, ...p);
      if (i % 2) demo.melhorar(b, 'a'); else { demo.melhorar(b, 'b'); demo.melhorar(b, 'b'); }
    }
  }

  /* ---------- loja ---------- */
  function icone(cv, tipo, op) {
    const c = cv.getContext('2d');
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height);
    c.setTransform(cv.width / 60, 0, 0, cv.width / 60, cv.width / 2, cv.height / 2);
    if (tipo === 'espinho') { c.scale(1.6, 1.6); Arte.espinho(c); } else Arte.bicho(c, tipo, { sombra: false, ...op });
  }
  ITENS.forEach((tipo, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.dataset.tipo = tipo;
    b.innerHTML = `<span class="tecla no-touch">${i + 1}</span><canvas width="92" height="92"></canvas><span>${tipo === 'espinho' ? ESPINHO.nome : BICHOS[tipo].nome}</span><span class="p"></span>`;
    icone(b.querySelector('canvas'), tipo);
    b.addEventListener('pointerdown', e => {
      if (e.button || estado !== 'jogo') return;
      arrasto = { tipo, id: e.pointerId, x: e.clientX, y: e.clientY, saiu: false };
      if (b.hasPointerCapture && b.hasPointerCapture(e.pointerId)) b.releasePointerCapture(e.pointerId);
    });
    b.addEventListener('click', () => { b.blur(); if (ignorarClique) { ignorarClique = false; return; } pegar(tipo); });
    b.addEventListener('pointerenter', () => dica(tipo));
    $('cartas').appendChild(b);
  });
  let arrasto = null, ignorarClique = false;

  function dica(tipo) {
    const el = $('dica');
    if (!tipo) { el.innerHTML = 'Escolha um bicho e clique no mapa para colocar. Clique num bicho do mapa para melhorar.'; return; }
    const T = tipo === 'espinho' ? ESPINHO : BICHOS[tipo];
    el.innerHTML = `<b>${T.nome}</b>: ${T.desc}`;
  }
  const falta = custo => { const n = custo - Math.floor(P.moedas); return n === 1 ? 'Falta 1 moeda' : `Faltam ${n} moedas`; };
  function pegar(tipo) {
    if (estado !== 'jogo') return;
    Sfx.ensure();
    if (escolhido === tipo) { soltar(); return; }
    if (P.moedas < P.custo(tipo)) { som.nao(); avisar(falta(P.custo(tipo)), 1.2); dica(tipo); return; }
    escolhido = tipo; foco = null;
    dica(tipo); atualizarLoja();
  }
  function soltar() { escolhido = null; atualizarLoja(); }
  function focar(t) { foco = t; escolhido = null; atualizarLoja(); }

  function colocarEm(x, y, manter) {
    const tipo = escolhido;
    if (!tipo) return false;
    if (!P.colocar(tipo, x, y)) {
      som.nao();
      avisar(P.moedas < P.custo(tipo) ? 'Moedas insuficientes' : tipo === 'espinho' ? 'O mandacaru vai em cima da trilha' : 'Aqui não dá para colocar', 1.2);
      return false;
    }
    if (!manter && tipo !== 'espinho' || P.moedas < P.custo(tipo)) escolhido = null;
    salvar(); atualizarLoja();
    return true;
  }
  function usar(x, y, manter, toque) {
    if (estado !== 'jogo') return;
    if (escolhido) { colocarEm(x, y, manter); return; }
    // no toque a área é maior, porque no celular os bichos ficam pequenos
    const lim = toque ? Math.max(24, 26 / escalaCss()) : 24;
    let m = null, md = lim;
    for (const t of P.torres) { const d = Math.hypot(t.x - x, t.y - y); if (d < md) { md = d; m = t; } }
    focar(m === foco ? null : m);
  }
  function melhorar(cam) {
    if (estado !== 'jogo' || !foco) return;
    if (P.melhorar(foco, cam)) { salvar(); atualizarLoja(); }
    else {
      som.nao();
      const m = P.melhoria(foco, cam);
      if (m.trava === 'moedas') avisar(falta(m.custo), 1.2);
    }
  }
  function vender() { if (estado === 'jogo' && foco && P.vender(foco)) { foco = null; salvar(); atualizarLoja(); } }
  function mudarAlvo(a) { if (!foco) return; foco.alvo = a || ALVOS[(ALVOS.indexOf(foco.alvo) + 1) % ALVOS.length]; salvar(); atualizarLoja(); }
  function soltarOnda() {
    if (estado !== 'jogo') return;
    Sfx.ensure();
    if (P.iniciarOnda()) { tempoAuto = 0; atualizarLoja(); }
  }
  function mudarVel() { vel = vel % 3 + 1; $('bVel').textContent = vel + '×'; $('bVel').classList.toggle('on', vel > 1); }
  function mudarAuto() { auto = !auto; $('bAuto').classList.toggle('on', auto); $('bAuto').setAttribute('aria-pressed', auto); }
  function foguete() { if (estado === 'jogo' && !P.soltarFoguete()) { som.nao(); if (!P.baloes.length) avisar('Guarde o foguetório para quando tiver balão!', 1.4); } }

  // Textos e estados da lateral. Chamado a cada ação e algumas vezes por segundo.
  const poe = (el, txt) => { if (el.textContent !== txt) el.textContent = txt; };
  let fichaChave = '';
  function hud() {
    const p = P;
    poe($('hOnda'), p ? (p.infinito ? `${p.onda}` : `${p.onda}/${ONDAS.length}`) : '—');
    poe($('hVidas'), p ? (p.opts.vidasInfinitas ? '∞' : String(p.vidas)) : '—');
    $('hVidas').classList.toggle('perigo', !!p && !p.opts.vidasInfinitas && p.vidas <= p.D.vidas * 0.25);
    poe($('hMoedas'), p ? fmt(p.moedas) : '—');
    poe($('hPontos'), p ? fmt(p.pontos) : '0');
    poe($('hHi'), fmt(hi));
  }
  function atualizarLoja() {
    hud();
    const jogando = estado === 'jogo' && P, bo = $('bOnda');
    $('pauseBtn').disabled = !jogando;
    canvas.classList.toggle('pondo', !!(jogando && escolhido));
    for (const b of $('cartas').children) {
      const custo = P ? P.custo(b.dataset.tipo) : (b.dataset.tipo === 'espinho' ? ESPINHO.preco : BICHOS[b.dataset.tipo].preco);
      poe(b.querySelector('.p'), String(custo));
      b.classList.toggle('caro', !!P && P.moedas < custo);
      b.classList.toggle('on', escolhido === b.dataset.tipo);
    }
    bo.disabled = !jogando || !P.podeIniciar;
    bo.classList.toggle('pulsa', !!(jogando && P.livre));
    poe(bo, !jogando ? '▶ SOLTAR ONDA' : P.soltando ? `ONDA ${P.onda}…` : !P.podeIniciar ? 'ÚLTIMA ONDA!' : P.livre ? `▶ SOLTAR ONDA ${P.onda + 1}` : `▶▶ ADIANTAR ${P.onda + 1}`);
    const bf = $('bFoguete'), espera = P && !P.opts.fogueteLivre ? P.foguete : 0;
    bf.disabled = !jogando || espera > 0;
    poe(bf, espera > 0 ? `🎆 ${Math.ceil(espera)}s` : '🎆 PRONTO');

    if (foco && (!P || !P.torres.includes(foco))) foco = null;
    $('painelLoja').hidden = !!foco; $('painelBicho').hidden = !foco;
    if (!foco) { fichaChave = ''; return; }
    const t = foco, T = BICHOS[t.tipo];
    const k = [t.id, t.a, t.b].join();
    if (k !== fichaChave) { fichaChave = k; icone($('fichaCv'), t.tipo, { a: t.a, b: t.b }); }
    poe($('fichaNome'), T.nome);
    const s = t.s;
    poe($('fichaInfo'), t.tipo === 'barraca' ? `+${s.renda} moedas por onda` : t.tipo === 'lobo' ? `${t.vizinhos} vizinho${t.vizinhos === 1 ? '' : 's'} dançando` : `${fmt(t.pops)} estouros · ${s.camo ? 'vê camuflado' : 'não vê camuflado'}`);
    $('alvos').hidden = ['lobo', 'barraca', 'preguica'].includes(t.tipo);
    $('alvos').style.display = $('alvos').hidden ? 'none' : '';
    for (const b of $('alvos').children) b.classList.toggle('on', b.dataset.alvo === t.alvo);
    for (const [cam, el] of [['a', $('upA')], ['b', $('upB')]]) {
      const m = P.melhoria(t, cam);
      const html = m.up
        ? `<span class="n"><span>${'■'.repeat(t[cam])}${'□'.repeat(3 - t[cam])} ${m.up.nome}</span><span class="p">${m.trava === 'caminho' ? '🔒' : m.custo}</span></span><small>${m.trava === 'caminho' ? 'O outro caminho já está no nível 3.' : m.up.desc}</small>`
        : `<span class="n"><span>■■■ ${T[cam][2].nome}</span><span class="p">MÁX.</span></span><small>${T[cam][2].desc}</small>`;
      if (el.dataset.html !== html) { el.dataset.html = html; el.innerHTML = html; }
      el.disabled = !jogando || m.trava === 'max' || m.trava === 'caminho';
      el.classList.toggle('caro', m.trava === 'moedas');
    }
    poe($('bVender'), `VENDER POR ${fmt(P.valorVenda(t))}`);
  }

  /* ---------- eventos da simulação ---------- */
  function avisar(txt, dur = 2.5, forte = false) { aviso = { txt, t: dur, dur, forte }; }
  function consumir(p, mudo) {
    for (const e of p.eventos) {
      if (fx.length > 500) fx.splice(0, 150);
      switch (e.t) {
        case 'pop':
          fx.push({ k: 'pop', x: e.x, y: e.y, cor: e.cor, r: e.r, t: 0, d: 0.22, a: Math.random() * TAU });
          if (!mudo) som.pop();
          break;
        case 'gigante':
          fx.push({ k: 'boom', x: e.x, y: e.y, r: e.r * 2.4, t: 0, d: 0.5 });
          for (let i = 0; i < 26; i++) papel(e.x, e.y);
          tremor = 0.35; if (!mudo) som.gigante();
          break;
        case 'explosao': fx.push({ k: 'boom', x: e.x, y: e.y, r: e.r, t: 0, d: 0.28 }); if (!mudo) som.explosao(); break;
        case 'gelo': fx.push({ k: 'gelo', x: e.x, y: e.y, r: e.r, t: 0, d: 0.4 }); if (!mudo) som.gelo(); break;
        case 'chama': fx.push({ k: 'chama', x: e.x, y: e.y, ang: e.ang, alc: e.alc, abre: e.abre, t: 0, d: 0.22 }); break;
        case 'mira': fx.push({ k: 'mira', x: e.x, y: e.y, x2: e.x2, y2: e.y2, t: 0, d: 0.12 }); break;
        case 'imune': if (Math.random() < 0.3) fx.push({ k: 'texto', x: e.x, y: e.y - 14, txt: 'TIM!', cor: '#fff', t: 0, d: 0.4 }); break;
        case 'colocar': fx.push({ k: 'gelo', x: e.x, y: e.y, r: 34, t: 0, d: 0.3, cor: '#fff' }); if (!mudo) som.colocar(); break;
        case 'melhorar': fx.push({ k: 'gelo', x: e.x, y: e.y, r: 44, t: 0, d: 0.45, cor: '#ffd400' }); if (!mudo) som.melhorar(); break;
        case 'vender': if (!mudo) som.vender(); break;
        case 'vazou':
          if (mudo) break;
          fx.push({ k: 'texto', x: Math.min(W - 50, Math.max(50, e.x)), y: Math.min(H - 30, Math.max(40, e.y)), txt: '-' + e.n, cor: '#ff3b5c', t: 0, d: 1 });
          clarao = 0.4; som.vazou();
          break;
        case 'onda':
          if (mudo) break;
          som.onda(); avisar(AVISOS[e.n] || `ONDA ${e.n}`, AVISOS[e.n] ? 4 : 1.4, true);
          break;
        case 'adiantou': fx.push({ k: 'texto', x: e.x, y: e.y + 60, txt: 'ADIANTOU! BÔNUS', cor: '#39ff14', t: 0, d: 1 }); break;
        case 'fimOnda':
          if (mudo) break;
          if (P.livre) avisar(`Onda ${e.n} vencida! +${e.renda} moedas${e.cura ? `, +${e.cura} vidas` : ''}`, 2.2);
          break;
        case 'foguetorio': for (let i = 0; i < 9; i++) fx.push({ k: 'fogos', x: 60 + Math.random() * (W - 120), y: 50 + Math.random() * (H - 120), cor: ['#ff2bd6', '#ffd400', '#00e5ff', '#39ff14'][i % 4], t: -i * 0.07, d: 0.7 }); tremor = 0.3; som.foguetorio(); break;
      }
    }
    p.eventos.length = 0;
  }
  function papel(x, y) { const a = Math.random() * TAU, v = 60 + Math.random() * 200; fx.push({ k: 'papel', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, cor: Arcade.pick(['#ff2bd6', '#ffd400', '#00e5ff', '#39ff14', '#fff']), t: 0, d: 0.9, a }); }

  /* ---------- desenho ---------- */
  // Balões comuns são pré-desenhados: são centenas na tela.
  const sprites = new Map();
  function spriteBalao(tipo, camo) {
    const k = tipo + (camo ? '*' : '');
    let s = sprites.get(k);
    if (!s) {
      const r = BALOES[tipo].r, m = r * 1.75, px = Math.ceil(m * 2 * escala);
      s = { cv: document.createElement('canvas'), m };
      s.cv.width = s.cv.height = px;
      const c = s.cv.getContext('2d');
      c.setTransform(px / (m * 2), 0, 0, px / (m * 2), px / 2, px / 2);
      Arte.balao(c, tipo, r, camo);
      sprites.set(k, s);
    }
    return s;
  }
  function desenharBalao(b) {
    const s = spriteBalao(b.tipo, b.camo), gig = b.T.gigante;
    const bal = Math.sin(agora * 4 + b.id) * (b.parado > 0 ? 0 : 1);
    g.save();
    g.translate(b.x, b.y + bal * 1.5);
    if (b.camo) g.globalAlpha = 0.8;
    if (b.tipo === 'zepelim') { const q = BalaoMotor.ponto(P_().trilhas[b.trilha], b.d + 20); if (q[0] < b.x - 1) g.scale(-1, 1); } else g.rotate(bal * 0.07);
    if (b.golpe > 0 && b.T.hp > 1) g.scale(1.07, 0.95);
    g.drawImage(s.cv, -s.m, -s.m, s.m * 2, s.m * 2);
    g.globalAlpha = 1;
    if (b.gelo > 0) { g.fillStyle = 'rgba(125,249,255,.5)'; g.strokeStyle = '#fff'; g.lineWidth = 1.2; g.beginPath(); g.rect(-b.r, -b.r, b.r * 2, b.r * 2); g.fill(); g.stroke(); }
    g.restore();
    if (b.queimaT > 0) { g.fillStyle = `rgba(255,${120 + Math.random() * 100 | 0},0,.85)`; g.beginPath(); g.arc(b.x + (Math.random() - 0.5) * b.r, b.y - b.r * 0.6 - Math.random() * 7, 2 + Math.random() * 3, 0, TAU); g.fill(); }
    if (b.hpMax > 1 && b.hp < b.hpMax) {
      const w = gig ? b.r * 1.8 : 24, y = b.y - b.r - 11;
      g.fillStyle = '#000'; g.fillRect(b.x - w / 2 - 1, y - 1, w + 2, gig ? 7 : 5);
      g.fillStyle = b.hp / b.hpMax > 0.4 ? '#39ff14' : '#ff3b5c'; g.fillRect(b.x - w / 2, y, w * Math.max(0, b.hp / b.hpMax), gig ? 5 : 3);
    }
  }
  function desenharTiro(p) {
    g.save(); g.translate(p.x, p.y); g.rotate(p.ang);
    if (p.arma === 'dardo') { g.fillStyle = p.nivel === 3 ? '#ffd400' : '#fff'; g.beginPath(); g.moveTo(9, 0); g.lineTo(-7, -3); g.lineTo(-7, 3); g.fill(); g.fillStyle = '#ff2bd6'; g.fillRect(-10, -2.5, 4, 5); }
    else if (p.arma === 'espinho') { g.fillStyle = '#ffe0b0'; g.beginPath(); g.moveTo(8, 0); g.lineTo(-5, -3.2); g.lineTo(-5, 3.2); g.fill(); }
    else if (p.arma === 'brasa') { g.fillStyle = '#ff6a00'; g.beginPath(); g.ellipse(0, 0, 9, 4.5, 0, 0, TAU); g.fill(); g.fillStyle = '#ffd400'; g.beginPath(); g.ellipse(2, 0, 5, 2.4, 0, 0, TAU); g.fill(); }
    else if (p.arma === 'pamonha') { g.rotate(agora * 12); Arte.pamonha(g); }
    else { g.fillStyle = '#ffe066'; g.beginPath(); g.arc(0, 0, 3.5, 0, TAU); g.fill(); }
    g.restore();
  }
  function desenharFx(f) {
    if (f.t < 0) return;
    const q = f.t / f.d, u = 1 - q;
    g.save();
    g.globalAlpha = Math.max(0, u);
    switch (f.k) {
      case 'pop':
        g.strokeStyle = f.cor; g.lineWidth = 3; g.beginPath();
        for (let i = 0; i < 6; i++) { const a = f.a + i / 6 * TAU, r0 = f.r * (0.5 + q), r1 = f.r * (0.9 + q * 1.1); g.moveTo(f.x + Math.cos(a) * r0, f.y + Math.sin(a) * r0); g.lineTo(f.x + Math.cos(a) * r1, f.y + Math.sin(a) * r1); }
        g.stroke(); break;
      case 'boom':
        g.fillStyle = '#ff8a00'; g.beginPath(); g.arc(f.x, f.y, f.r * (0.4 + 0.6 * Math.sqrt(q)), 0, TAU); g.fill();
        g.fillStyle = '#ffe066'; g.beginPath(); g.arc(f.x, f.y, f.r * 0.6 * u, 0, TAU); g.fill(); break;
      case 'gelo':
        g.globalAlpha = u * 0.5; g.strokeStyle = f.cor || '#7df9ff'; g.lineWidth = 5; g.beginPath(); g.arc(f.x, f.y, f.r * Math.sqrt(q), 0, TAU); g.stroke();
        if (!f.cor) { g.globalAlpha = u * 0.2; g.fillStyle = '#7df9ff'; g.fill(); }
        break;
      case 'chama':
        g.translate(f.x, f.y); g.rotate(f.ang);
        for (const [cor, k] of [['#ff5a00', 1], ['#ffb000', 0.75], ['#fff0a0', 0.45]]) { g.globalAlpha = u * 0.6; g.fillStyle = cor; g.beginPath(); g.moveTo(16, 0); g.arc(0, 0, f.alc * k * (0.6 + 0.4 * q), -f.abre * k, f.abre * k); g.fill(); }
        break;
      case 'mira': g.strokeStyle = '#fff6b8'; g.lineWidth = 2.5 * u; g.beginPath(); g.moveTo(f.x, f.y); g.lineTo(f.x2, f.y2); g.stroke(); break;
      case 'papel': g.translate(f.x + f.vx * f.t, f.y + f.vy * f.t + 160 * f.t * f.t); g.rotate(f.a + f.t * 9); g.fillStyle = f.cor; g.fillRect(-4, -2.5, 8, 5); break;
      case 'texto': texto(f.txt, f.x, f.y - q * 22, 17, f.cor); break;
      case 'fogos':
        g.strokeStyle = f.cor; g.lineWidth = 3.5; g.beginPath();
        for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, r = 90 * Math.sqrt(q); g.moveTo(f.x + Math.cos(a) * r * 0.6, f.y + Math.sin(a) * r * 0.6); g.lineTo(f.x + Math.cos(a) * r, f.y + Math.sin(a) * r); }
        g.stroke(); break;
    }
    g.restore();
  }
  function texto(t, x, y, tam, cor) {
    g.font = `900 ${tam}px Orbitron, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = tam * 0.28; g.lineJoin = 'round'; g.strokeStyle = '#0a0414'; g.strokeText(t, x, y); g.fillStyle = cor; g.fillText(t, x, y);
  }
  function circulo(x, y, r, ok) {
    if (r > 2000) return;
    g.beginPath(); g.arc(x, y, r, 0, TAU);
    g.fillStyle = ok ? 'rgba(255,255,255,.13)' : 'rgba(255,40,70,.22)'; g.fill();
    g.lineWidth = 2; g.strokeStyle = ok ? 'rgba(255,255,255,.7)' : '#ff3b5c'; g.stroke();
  }
  const P_ = () => P || demo;
  function desenhar() {
    const p = P_();
    if (fundoMapa !== p.mapa) {
      fundo = document.createElement('canvas'); fundo.width = canvas.width; fundo.height = canvas.height;
      const c = fundo.getContext('2d'); c.scale(escala, escala); Arte.mapa(c, p.mapa); fundoMapa = p.mapa;
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.drawImage(fundo, 0, 0);
    const tr = tremor > 0 && !calmo ? tremor * 14 : 0;
    g.setTransform(escala, 0, 0, escala, (Math.random() - 0.5) * tr * escala, (Math.random() - 0.5) * tr * escala);

    for (const e of p.espinhos) { g.save(); g.translate(e.x, e.y); g.scale(0.9, 0.9); Arte.espinho(g, e.n / ESPINHO.usos); g.restore(); }
    if (foco) circulo(foco.x, foco.y, foco.s.alc, true);
    for (const b of p.baloes) if (!b.T.gigante) desenharBalao(b);
    const ord = p.torres.slice().sort((a, b) => a.y - b.y);
    for (const t of ord) {
      g.save(); g.translate(t.x, t.y);
      const sanfona = t.tipo === 'lobo' ? (Math.sin(agora * 7) + 1) / 2 : 0;
      Arte.bicho(g, t.tipo, { ang: t.ang, k: t.tipo === 'lobo' ? sanfona : Math.max(0, t.acao / 0.18), a: t.a, b: t.b });
      if (t.apoio) { g.globalAlpha = 0.7; texto('♪', 17, -17 + Math.sin(agora * 5 + t.id) * 3, 12, '#ff9ae8'); }
      g.restore();
    }
    for (const b of p.baloes) if (b.T.gigante) desenharBalao(b);
    for (const t of p.tiros) desenharTiro(t);
    for (const f of fx) desenharFx(f);

    if (P && escolhido && cursor.visivel) {
      const { x, y } = cursor, ok = P.podeColocar(escolhido, x, y);
      if (escolhido !== 'espinho') circulo(x, y, BICHOS[escolhido].base.alc, ok);
      g.save(); g.translate(x, y); g.globalAlpha = 0.85;
      if (escolhido === 'espinho') { circulo(0, 0, 12, ok); Arte.espinho(g); } else Arte.bicho(g, escolhido);
      g.restore();
    } else if (P && cursor.tecla) {
      g.strokeStyle = '#fff'; g.lineWidth = 2.5; g.beginPath(); g.arc(cursor.x, cursor.y, 11, 0, TAU);
      g.moveTo(cursor.x - 17, cursor.y); g.lineTo(cursor.x + 17, cursor.y); g.moveTo(cursor.x, cursor.y - 17); g.lineTo(cursor.x, cursor.y + 17); g.stroke();
    }
    if (aviso && P) {
      const a = Math.min(1, aviso.t / 0.35, (aviso.dur - aviso.t) / 0.12 + 0.2);
      g.save(); g.globalAlpha = Math.max(0, a);
      g.font = '900 22px Orbitron, sans-serif';
      let tam = aviso.forte ? 24 : 18;
      g.font = `900 ${tam}px Orbitron, sans-serif`;
      const larg = g.measureText(aviso.txt).width; if (larg > W - 60) tam *= (W - 60) / larg;
      const lw = Math.min(W - 30, larg + 40);
      g.fillStyle = 'rgba(10,4,20,.78)'; g.fillRect(W / 2 - lw / 2, 48, lw, 40);
      texto(aviso.txt, W / 2, 69, tam, aviso.forte ? '#ffd400' : '#fff');
      g.restore();
    }
    if (clarao > 0) { g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = `rgba(255,40,60,${clarao * (calmo ? 0.15 : 0.5)})`; g.fillRect(0, 0, canvas.width, canvas.height); }
  }

  /* ---------- controles ---------- */
  const escalaCss = () => canvas.clientWidth / W || 1;
  let deslizou = false, toqueIni = null;
  function noMapa(e) {
    const r = canvas.getBoundingClientRect(), toque = e.pointerType === 'touch';
    const y = e.clientY - (toque && escolhido && deslizou ? 34 : 0); // arrastando, o bicho aparece acima do dedo; num toque simples, no ponto tocado
    return { x: (e.clientX - r.left - canvas.clientLeft) / escalaCss(), y: (y - r.top - canvas.clientTop) / escalaCss(), toque };
  }
  const dentro = p => p.x >= 0 && p.y >= 0 && p.x <= W && p.y <= H;
  function moverCursor(p) { cursor.x = p.x; cursor.y = p.y; cursor.visivel = dentro(p); cursor.toque = p.toque; cursor.tecla = false; }
  let apertou = null;
  canvas.addEventListener('pointerdown', e => {
    if (estado !== 'jogo') return;
    Sfx.ensure();
    deslizou = false; toqueIni = { x: e.clientX, y: e.clientY };
    if (e.button === 2) { escolhido ? soltar() : focar(null); return; }
    if (e.button) return;
    const p = noMapa(e);
    moverCursor(p);
    // no mouse, coloca ao apertar; no toque, o dedo ajusta a posição e coloca ao soltar
    if (p.toque && escolhido) apertou = e.pointerId; else usar(p.x, p.y, e.shiftKey, p.toque);
    try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ponteiro já liberado */ }
  });
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  addEventListener('pointermove', e => {
    if (arrasto && e.pointerId === arrasto.id && !arrasto.saiu && Math.hypot(e.clientX - arrasto.x, e.clientY - arrasto.y) > 14) {
      arrasto.saiu = true; deslizou = true;
      if (escolhido !== arrasto.tipo) pegar(arrasto.tipo);
    }
    if (apertou === e.pointerId && Math.hypot(e.clientX - toqueIni.x, e.clientY - toqueIni.y) > 12) deslizou = true;
    if (estado === 'jogo') moverCursor(noMapa(e));
  });
  addEventListener('pointerup', e => {
    if (arrasto && e.pointerId === arrasto.id) {
      const a = arrasto; arrasto = null;
      if (a.saiu) {
        ignorarClique = !!(e.target.closest && e.target.closest('#cartas'));
        setTimeout(() => { ignorarClique = false; }, 0);
        const p = noMapa(e);
        if (estado === 'jogo' && escolhido === a.tipo) { if (dentro(p)) usar(p.x, p.y, false, p.toque); else soltar(); }
      }
    } else if (apertou === e.pointerId) {
      apertou = null;
      const p = noMapa(e);
      if (escolhido && dentro(p)) usar(p.x, p.y, false, true);
    }
    if (e.pointerType === 'touch') cursor.visivel = false;
  });
  addEventListener('pointercancel', e => {
    if (arrasto && e.pointerId === arrasto.id) { if (arrasto.saiu) soltar(); arrasto = null; }
    if (apertou === e.pointerId) apertou = null;
    cursor.visivel = false;
  });

  const teclas = {};
  addEventListener('keydown', e => {
    if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.toLowerCase();
    if (k === 'm' && !e.repeat) { Arcade.toggleMute(); return; }
    if (estado === 'pausa') { if ((k === 'p' || k === 'escape') && !e.repeat) { pausar(false); e.preventDefault(); } return; }
    if (estado !== 'jogo') return;
    if (k.startsWith('arrow')) { teclas[k] = true; e.preventDefault(); return; }
    const noBotao = e.target && e.target.tagName === 'BUTTON' && (k === ' ' || k === 'enter');
    if (e.repeat || noBotao) return;
    if (k >= '1' && k <= '9') pegar(ITENS[k - 1]);
    else if (k === ' ') { soltarOnda(); e.preventDefault(); }
    else if (k === 'enter') { usar(cursor.x, cursor.y, e.shiftKey); e.preventDefault(); }
    else if (k === 'v') mudarVel();
    else if (k === 'f') foguete();
    else if (k === 'q') melhorar('a');
    else if (k === 'e') melhorar('b');
    else if (k === 'x') vender();
    else if (k === 'tab' && foco && e.target === document.body) { mudarAlvo(); e.preventDefault(); }
    else if (k === 'p') pausar(true);
    else if (k === 'escape') { if (escolhido) soltar(); else if (foco) focar(null); else pausar(true); }
  });
  addEventListener('keyup', e => { teclas[e.key.toLowerCase()] = false; });
  addEventListener('blur', () => { for (const k in teclas) teclas[k] = false; });

  let padAntes = {};
  function controles(dt) {
    const gp = Arcade.gamepad();
    let dx = (teclas.arrowright ? 1 : 0) - (teclas.arrowleft ? 1 : 0), dy = (teclas.arrowdown ? 1 : 0) - (teclas.arrowup ? 1 : 0);
    if (gp) {
      dx += gp.lx; dy += gp.ly;
      const bateu = b => gp[b] && !padAntes[b];
      if (bateu('start')) { if (estado === 'jogo') pausar(true); else if (estado === 'pausa') pausar(false); else if (estado === 'menu' && temSave()) continuar(); else if (estado === 'menu' || estado === 'fim') novo(); } else if (estado === 'jogo') {
        if (bateu('a')) usar(cursor.x, cursor.y, false);
        if (bateu('b')) { if (escolhido) soltar(); else focar(null); }
        if (bateu('x')) melhorar('a');
        if (bateu('y')) melhorar('b');
        if (bateu('rt')) soltarOnda();
        if (bateu('lt')) foguete();
        for (const [b, s] of [['lb', -1], ['rb', 1]]) if (bateu(b)) {
          const i = escolhido ? ITENS.indexOf(escolhido) : s > 0 ? -1 : 0;
          for (let n = 1; n <= ITENS.length; n++) { const t = ITENS[(i + s * n + ITENS.length * 2) % ITENS.length]; if (P.moedas >= P.custo(t)) { if (t !== escolhido) pegar(t); break; } }
          cursor.visivel = true; cursor.tecla = true;
        }
      }
      padAntes = gp;
    }
    if (estado === 'jogo' && (dx || dy)) {
      cursor.x = Math.max(0, Math.min(W, cursor.x + dx * 330 * dt)); cursor.y = Math.max(0, Math.min(H, cursor.y + dy * 330 * dt));
      cursor.visivel = true; cursor.tecla = true;
    }
  }

  $('bOnda').addEventListener('click', e => { e.currentTarget.blur(); soltarOnda(); });
  $('bVel').addEventListener('click', e => { e.currentTarget.blur(); mudarVel(); });
  $('bAuto').addEventListener('click', e => { e.currentTarget.blur(); mudarAuto(); });
  $('bFoguete').addEventListener('click', e => { e.currentTarget.blur(); foguete(); });
  $('bFechar').addEventListener('click', () => focar(null));
  $('upA').addEventListener('click', e => { e.currentTarget.blur(); melhorar('a'); });
  $('upB').addEventListener('click', e => { e.currentTarget.blur(); melhorar('b'); });
  $('bVender').addEventListener('click', e => { e.currentTarget.blur(); vender(); });
  $('alvos').addEventListener('click', e => { const b = e.target.closest('[data-alvo]'); if (b) { b.blur(); mudarAlvo(b.dataset.alvo); } });
  $('pauseBtn').addEventListener('click', e => { e.currentTarget.blur(); pausar(true); });
  $('overlay').addEventListener('click', e => {
    const b = e.target.closest('[data-action]');
    if (!b) return;
    Sfx.ensure(); b.blur();
    ({ start: pedirNovo, continuar, resume: () => pausar(false), menu })[b.dataset.action]();
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pausar(true); });

  /* ---------- laço principal ---------- */
  let antes = performance.now(), acum = 0, tLoja = 0;
  function quadro(t) {
    const dt = Math.min(0.1, (t - antes) / 1000); antes = t; agora += dt;
    controles(dt);
    const rodando = estado === 'jogo', p = P_();
    if (rodando || estado === 'menu') {
      acum += dt * (rodando ? vel : 1);
      let n = 0;
      while (acum >= DT && n++ < 20) { p.passo(DT); acum -= DT; if (p.fim) break; }
      if (n >= 20) acum = 0;
      if (rodando) {
        const tinha = p.eventos.some(e => e.t === 'fimOnda');
        consumir(p, false);
        if (p.fim) acabou();
        else {
          if (tinha) salvar();
          if (auto && P.livre && P.onda) { tempoAuto += dt; if (tempoAuto > 1.5) soltarOnda(); }
        }
      } else {
        consumir(demo, true);
        if (demo.livre) { demo.iniciarOnda(); if (demo.onda > 24) demo.onda = 11; }
      }
      for (const f of fx) f.t += dt;
      fx = fx.filter(f => f.t < f.d);
      if (aviso && (aviso.t -= dt) <= 0) aviso = null;
      tremor = Math.max(0, tremor - dt); clarao = Math.max(0, clarao - dt);
    }
    tLoja += dt;
    if (P && tLoja > 0.12) { tLoja = 0; atualizarLoja(); }
    desenhar();
    Musica.tique();
    requestAnimationFrame(quadro);
  }
  function ajustar() {
    escala = Arcade.fit(canvas, W, H, $('gameWrap'));
    sprites.clear(); fundoMapa = '';
  }

  Arcade.bindSettings($('menuPanel'), settings, 'estoura-balao_', k => { if (k === 'mapa') { fx = []; criarDemo(); } sincronizarMenu(); });
  Arcade.bindMute($('muteBtn'));
  addEventListener('resize', ajustar);
  if (window.ResizeObserver) new ResizeObserver(ajustar).observe($('gameWrap'));
  dica(null);
  ajustar();
  menu();
  requestAnimationFrame(quadro);
})();
