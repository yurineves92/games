// Motor do Estoura Balão!: a simulação inteira, sem DOM e sem desenho.
// O jogo (balao.js) chama passo(1/60), desenha o estado e consome a lista `eventos`.
(raiz => {
  const D = raiz.BALAO_DADOS;
  const { BALOES, BASE, BICHOS, ESPINHO, DIFICULDADES, MAPAS, ONDAS, W, H, LARGURA } = D;
  const TAU = Math.PI * 2;
  const PASSO_TRILHA = 2;               // distância entre amostras da trilha
  const R_BICHO = 19;                   // metade do espaço que cada bicho ocupa
  const CEL = 50, COLS = W / CEL, LINS = H / CEL;
  const VENDA = 0.7, PLACAR_MAX = 9999999;
  const ALVOS = ['primeiro', 'ultimo', 'forte', 'perto'];
  const FOGUETE_T = 60;

  /* ---------- trilhas ---------- */
  // Arredonda as quinas e devolve pontos igualmente espaçados.
  function amostrar(pts) {
    const R = 34, denso = [pts[0]];
    for (let i = 1; i < pts.length - 1; i++) {
      const [ax, ay] = pts[i - 1], [bx, by] = pts[i], [cx, cy] = pts[i + 1];
      const l1 = Math.hypot(ax - bx, ay - by), l2 = Math.hypot(cx - bx, cy - by);
      const r = Math.min(R, l1 / 2, l2 / 2);
      const p = [bx + (ax - bx) / l1 * r, by + (ay - by) / l1 * r], q = [bx + (cx - bx) / l2 * r, by + (cy - by) / l2 * r];
      for (let k = 0; k <= 12; k++) {
        const t = k / 12, u = 1 - t;
        denso.push([u * u * p[0] + 2 * u * t * bx + t * t * q[0], u * u * p[1] + 2 * u * t * by + t * t * q[1]]);
      }
    }
    denso.push(pts[pts.length - 1]);
    const out = [denso[0]];
    let falta = PASSO_TRILHA;
    for (let i = 1; i < denso.length; i++) {
      let [x0, y0] = denso[i - 1];
      const [x1, y1] = denso[i];
      let l = Math.hypot(x1 - x0, y1 - y0);
      while (l >= falta) {
        x0 += (x1 - x0) / l * falta; y0 += (y1 - y0) / l * falta;
        l = Math.hypot(x1 - x0, y1 - y0);
        out.push([x0, y0]);
        falta = PASSO_TRILHA;
      }
      falta -= l;
    }
    return { pts: out, len: (out.length - 1) * PASSO_TRILHA };
  }
  function ponto(tr, d) {
    const f = Math.max(0, Math.min(tr.len, d)) / PASSO_TRILHA, i = Math.min(tr.pts.length - 2, f | 0), t = f - i;
    const a = tr.pts[i], b = tr.pts[i + 1];
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  }
  const cacheTrilhas = {};
  const trilhasDe = mapa => cacheTrilhas[mapa] || (cacheTrilhas[mapa] = MAPAS[mapa].trilhas.map(amostrar));

  /* ---------- atributos ---------- */
  function atributos(tipo, a, b) {
    const s = { ...BASE, ...BICHOS[tipo].base };
    for (let i = 0; i < a; i++) BICHOS[tipo].a[i].f(s);
    for (let i = 0; i < b; i++) BICHOS[tipo].b[i].f(s);
    return s;
  }

  class Partida {
    // opts: { mapa, dif, infinito, vidasInfinitas, fogueteLivre, moedasExtras }
    constructor(opts) {
      this.opts = opts;
      this.mapa = opts.mapa; this.dif = opts.dif; this.infinito = !!opts.infinito;
      this.D = DIFICULDADES[this.dif];
      this.trilhas = trilhasDe(this.mapa);
      this.moedas = this.D.moedas + (opts.moedasExtras || 0);
      this.vidas = this.D.vidas;
      this.pontos = 0; this.estouros = 0; this.vazados = 0;
      this.onda = 0; this.ativas = [];
      this.baloes = []; this.torres = []; this.tiros = []; this.espinhos = [];
      this.foguete = 0;                  // segundos até o foguetório ficar pronto
      this.eventos = [];
      this.fim = null;                   // 'vitoria' | 'derrota'
      this.t = 0; this.seq = 1;
      this.grade = Array.from({ length: COLS * LINS }, () => []);
    }
    // Em quadro muito cheio, só os efeitos visuais repetidos são descartados.
    ev(t, x, y, extra) { if (this.eventos.length < 400 || (t !== 'pop' && t !== 'imune' && t !== 'explosao')) this.eventos.push({ t, x, y, ...extra }); }
    pontuar(n) { this.pontos = Math.min(PLACAR_MAX, this.pontos + n * this.D.pontos * MAPAS[this.mapa].pontos); }

    /* ---------- loja ---------- */
    preco(v) { return Math.round(v * this.D.preco / 5) * 5; }
    distTrilha(x, y) {
      let m = Infinity, melhor = null;
      this.trilhas.forEach((tr, k) => {
        for (let i = 0; i < tr.pts.length; i += 3) {
          const p = tr.pts[i], q = (p[0] - x) ** 2 + (p[1] - y) ** 2;
          if (q < m) { m = q; melhor = { trilha: k, d: i * PASSO_TRILHA, x: p[0], y: p[1] }; }
        }
      });
      return { ...melhor, dist: Math.sqrt(m) };
    }
    podeColocar(tipo, x, y) {
      if (tipo === 'espinho') {
        if (x < 4 || y < 4 || x > W - 4 || y > H - 4) return false;
        return this.espinhos.length < ESPINHO.max && this.distTrilha(x, y).dist < LARGURA / 2 + 6
          && !this.espinhos.some(e => Math.hypot(e.x - x, e.y - y) < 14);
      }
      if (x < R_BICHO || y < R_BICHO || x > W - R_BICHO || y > H - R_BICHO) return false;
      if (this.distTrilha(x, y).dist < LARGURA / 2 + R_BICHO - 3) return false;
      if (MAPAS[this.mapa].obst.some(o => Math.hypot(o.x - x, o.y - y) < o.r + R_BICHO - 6)) return false;
      return !this.torres.some(t => Math.hypot(t.x - x, t.y - y) < R_BICHO * 2);
    }
    custo(tipo) { return this.preco(tipo === 'espinho' ? ESPINHO.preco : BICHOS[tipo].preco); }
    colocar(tipo, x, y) {
      const c = this.custo(tipo);
      if (this.fim || this.moedas < c || !this.podeColocar(tipo, x, y)) return null;
      this.moedas -= c;
      if (tipo === 'espinho') {
        const e = { x, y, n: ESPINHO.usos, vistos: new Set() };
        this.espinhos.push(e);
        this.ev('colocar', x, y);
        return e;
      }
      const t = { id: this.seq++, tipo, x, y, a: 0, b: 0, alvo: 'primeiro', gasto: c, pops: 0, cd: 0, ang: 0, acao: 0 };
      this.torres.push(t);
      this.recalcular();
      this.ev('colocar', x, y);
      return t;
    }
    // Próxima melhoria do caminho: { up, custo, trava } (trava = motivo de não poder, ou null).
    melhoria(t, cam) {
      const n = t[cam], outro = t[cam === 'a' ? 'b' : 'a'];
      if (n >= 3) return { up: null, trava: 'max' };
      const up = BICHOS[t.tipo][cam][n], custo = this.preco(up.preco);
      if (n === 2 && outro >= 3) return { up, custo, trava: 'caminho' };
      return { up, custo, trava: this.moedas < custo ? 'moedas' : null };
    }
    melhorar(t, cam) {
      const m = this.melhoria(t, cam);
      if (this.fim || m.trava) return false;
      this.moedas -= m.custo; t.gasto += m.custo; t[cam]++;
      this.recalcular();
      this.ev('melhorar', t.x, t.y);
      return true;
    }
    valorVenda(t) { return Math.floor(t.gasto * VENDA); }
    vender(t) {
      const i = this.torres.indexOf(t);
      if (i < 0 || this.fim) return false;
      this.moedas += this.valorVenda(t);
      this.torres.splice(i, 1);
      this.recalcular();
      this.ev('vender', t.x, t.y);
      return true;
    }
    // Aplica melhorias e o apoio dos lobos-guará. Apoios iguais não somam: vale o melhor de cada tipo.
    recalcular() {
      for (const t of this.torres) t.s = atributos(t.tipo, t.a, t.b);
      const lobos = this.torres.filter(t => t.tipo === 'lobo');
      for (const l of lobos) l.vizinhos = 0;
      for (const t of this.torres) {
        t.apoio = false;
        if (t.tipo === 'lobo') continue;
        let rec = 1, alc = 1, dano = 0, furo = 1, camo = false, tudo = false;
        for (const l of lobos) {
          if (Math.hypot(l.x - t.x, l.y - t.y) > l.s.alc) continue;
          l.vizinhos++;
          t.apoio = true;
          rec = Math.min(rec, l.s.bRec); alc = Math.max(alc, l.s.bAlc);
          dano = Math.max(dano, l.s.bDano); furo = Math.max(furo, l.s.bFuro);
          camo = camo || l.s.bCamo; tudo = tudo || l.s.bTudo;
        }
        if (t.tipo === 'barraca') continue;
        t.s.rec *= rec; t.s.alc *= alc; t.s.dano += dano; t.s.furo = Math.ceil(t.s.furo * furo);
        t.s.camo = t.s.camo || camo;
        if (tudo) t.s.classe = 'tudo';
      }
    }

    /* ---------- ondas ---------- */
    get soltando() { return this.ativas.some(o => o.fila.length); }
    get podeIniciar() { return !this.fim && !this.soltando && (this.infinito || this.onda < ONDAS.length); }
    get livre() { return !this.ativas.length && !this.fim; }
    iniciarOnda() {
      if (!this.podeIniciar) return false;
      // Chamar a próxima com balões ainda na trilha vale bônus.
      if (this.onda && this.baloes.length) { const b = 50 + this.onda * 10; this.pontuar(b); this.ev('adiantou', W / 2, 60); }
      const n = ++this.onda, { grupos, forca, pressa } = D.onda(n), fila = [];
      for (const [tipo, qtd, cada, ini, camo] of grupos) for (let i = 0; i < qtd; i++) fila.push({ t: ini + i * cada, tipo, camo: !!camo });
      fila.sort((a, b) => a.t - b.t);
      this.ativas.push({ n, t: 0, fila, i: 0, vivos: 0, forca, pressa });
      this.ev('onda', 0, 0, { n });
      return true;
    }
    fecharOnda(o) {
      this.ativas.splice(this.ativas.indexOf(o), 1);
      let renda = 90 + o.n * 2, cura = 0;
      for (const t of this.torres) {
        if (t.tipo === 'barraca') { renda += t.s.renda + Math.min(t.s.jurosMax, Math.floor(this.moedas * t.s.juros)); cura += t.s.cura; }
        if (t.tipo === 'lobo') renda += t.s.bRenda * Math.min(8, t.vizinhos);
      }
      this.moedas += renda;
      if (cura) this.vidas = Math.max(this.vidas, Math.min(this.D.vidas, this.vidas + cura));
      this.pontuar(o.n * 50);
      this.ev('fimOnda', 0, 0, { n: o.n, renda, cura });
      // olha a última onda iniciada, não a que fechou: adiantando, a 40 pode acabar antes da 39
      if (!this.infinito && this.onda >= ONDAS.length && !this.ativas.length) {
        this.pontuar(5000 + (this.opts.vidasInfinitas ? 0 : this.vidas / this.D.vidas * 15000));
        this.fim = 'vitoria';
        this.ev('vitoria', 0, 0);
      }
    }
    nascer(tipo, trilha, d, onda, camo, fam) {
      const T = BALOES[tipo], hpMax = T.hp > 1 ? Math.round(T.hp * onda.forca * (T.gigante ? this.D.gigantes : 1)) : T.hp;
      const b = {
        id: this.seq++, tipo, T, trilha, d, onda, camo, fam, hp: hpMax, hpMax, r: T.r,
        x: 0, y: 0, parado: 0, gelo: 0, lentoT: 0, lento: 1, fragil: 0, queimaT: 0, queima: 0, queimaCd: 0, queimaDe: null, queimaCl: 'fogo', morto: false, golpe: 0,
      };
      [b.x, b.y] = ponto(this.trilhas[trilha], d);
      onda.vivos++;
      this.baloes.push(b);
      return b;
    }

    /* ---------- dano ---------- */
    imune(b, classe) { return classe !== 'tudo' && b.T.imune.includes(classe); }
    // `extra` é o dano a mais contra gigantes. Devolve true se fez efeito.
    ferir(b, dano, classe, torre, extra = 0, resto = false) {
      if (b.morto) return false;
      if (this.imune(b, classe)) { this.ev('imune', b.x, b.y); return false; }
      if (b.T.gigante) dano += extra;
      if (b.fragil > 0 && !resto) dano += 2;
      b.hp -= dano; b.golpe = 0.08;
      if (b.hp <= 0) this.estourar(b, -b.hp, classe, torre);
      return true;
    }
    estourar(b, sobra, classe, torre) {
      b.morto = true;
      b.onda.vivos--;
      this.estouros++;
      this.moedas += b.onda.n > ONDAS.length ? 0.4 : 1;
      this.pontuar(b.T.gigante ? b.T.hp : 10);
      if (torre) torre.pops++;
      this.ev(b.T.gigante ? 'gigante' : 'pop', b.x, b.y, { cor: b.T.cor, r: b.r });
      const fam = [...b.fam, b.id];
      b.T.filhos.forEach((f, i) => {
        const espaco = b.T.gigante ? 18 : 9;
        const c = this.nascer(f, b.trilha, Math.max(0, b.d - i * espaco), b.onda, b.camo, fam);
        c.lentoT = b.lentoT; c.lento = b.lento; c.parado = b.T.gigante ? 0 : b.parado; c.gelo = b.T.gigante ? 0 : b.gelo; c.fragil = b.fragil;
        c.queimaT = b.queimaT; c.queima = b.queima; c.queimaCd = b.queimaCd; c.queimaDe = b.queimaDe; c.queimaCl = b.queimaCl;
        if (f === 'geada') { c.parado = 0; c.gelo = 0; c.fragil = 0; }
        // O dano que sobrou passa para as camadas de dentro (gigante segura tudo).
        if (sobra > 0 && !b.T.gigante && !this.imune(c, classe)) this.ferir(c, sobra, classe, torre, 0, true);
      });
    }
    efeitos(b, s, torre) {
      if (b.morto) return;
      const g = b.T.gigante;
      if (s.atordoa && !g) b.parado = Math.max(b.parado, s.atordoa);
      if (s.atordoaGig && g) b.parado = Math.max(b.parado, s.atordoaGig);
      if (s.queima && !this.imune(b, s.classe)) { b.queimaT = 3; b.queima = Math.max(b.queima, s.queima); b.queimaDe = torre; b.queimaCl = s.classe; }
    }
    // Todos os balões que tocam o círculo, até `max`, do mais adiantado para o mais atrasado.
    noCirculo(x, y, r, camo, max = Infinity) {
      const l = [];
      for (const b of this.baloes) {
        if (b.morto || (b.camo && !camo)) continue;
        const k = r + b.r * 0.7;
        if ((b.x - x) ** 2 + (b.y - y) ** 2 <= k * k) l.push(b);
      }
      if (l.length > max) { l.sort((p, q) => this.resta(p) - this.resta(q)); l.length = max; }
      return l;
    }
    resta(b) { return this.trilhas[b.trilha].len - b.d; }

    /* ---------- bichos ---------- */
    escolher(t) {
      const { alc, camo, classe } = t.s;
      let melhor = null, nota = -Infinity;
      for (const b of this.baloes) {
        if (b.morto || (b.camo && !camo) || this.imune(b, classe)) continue;
        if (b.x < -8 || b.y < -8 || b.x > W + 8 || b.y > H + 8) continue;
        const q = (b.x - t.x) ** 2 + (b.y - t.y) ** 2, k = alc + b.r * 0.6;
        if (q > k * k) continue;
        const v = t.alvo === 'ultimo' ? this.resta(b) : t.alvo === 'forte' ? b.T.peso * 1e5 - this.resta(b) : t.alvo === 'perto' ? -q : -this.resta(b);
        if (v > nota) { nota = v; melhor = b; }
      }
      return melhor;
    }
    vel(b) { return b.parado > 0 ? 0 : b.T.vel * this.D.vel * b.onda.pressa * (b.lentoT > 0 ? b.lento : 1); }
    prever(b, dist, velTiro) {
      const d = b.d + this.vel(b) * dist / velTiro;
      return ponto(this.trilhas[b.trilha], d);
    }
    disparar(t, ang, arma, vel, alcance) {
      const s = t.s;
      this.tiros.push({
        arma, x: t.x + Math.cos(ang) * 14, y: t.y + Math.sin(ang) * 14, vx: Math.cos(ang) * vel, vy: Math.sin(ang) * vel, ang,
        resta: alcance, furo: s.furo, dano: s.dano, classe: s.classe, camo: s.camo, s, torre: t, vistos: new Set(), r: 5, nivel: Math.max(t.a, t.b),
      });
    }
    atacar(t, b) {
      const s = t.s, at = BICHOS[t.tipo].ataque;
      t.ang = Math.atan2(b.y - t.y, b.x - t.x);
      t.acao = 0.18;
      if (at === 'tiro') {
        const [px, py] = this.prever(b, Math.hypot(b.x - t.x, b.y - t.y), 620);
        t.ang = Math.atan2(py - t.y, px - t.x);
        for (let i = 0; i < s.n; i++) this.disparar(t, t.ang + (i - (s.n - 1) / 2) * 0.2, 'dardo', 620, s.alc * 1.7);
        this.ev('tiro', t.x, t.y);
      } else if (at === 'giro') {
        for (let i = 0; i < s.n; i++) this.disparar(t, i / s.n * TAU, t.b === 3 ? 'brasa' : 'espinho', 420, s.alc + 8);
        this.ev('giro', t.x, t.y);
      } else if (at === 'bomba') {
        const [px, py] = this.prever(b, Math.hypot(b.x - t.x, b.y - t.y), 460);
        t.ang = Math.atan2(py - t.y, px - t.x);
        this.disparar(t, t.ang, 'pamonha', 460, s.alc * 1.6);
        this.ev('lancar', t.x, t.y);
      } else if (at === 'mira') {
        this.ev('mira', t.x, t.y, { x2: b.x, y2: b.y });
        this.ferir(b, s.dano, s.classe, t, s.gigante);
        this.efeitos(b, s, t);
      } else if (at === 'gelo') {
        this.ev('gelo', t.x, t.y, { r: s.alc });
        for (const c of this.noCirculo(t.x, t.y, s.alc, s.camo, s.furo)) {
          if (this.imune(c, s.classe)) continue;
          if (!c.T.gigante) {
            c.parado = Math.max(c.parado, s.congela); c.gelo = Math.max(c.gelo, s.congela);
            if (s.fragil) c.fragil = Math.max(c.fragil, s.congela);
            if (s.lentoT) { c.lentoT = s.congela + s.lentoT; c.lento = s.lento; }
          } else if (s.lentoGig) { c.lentoT = 2.5; c.lento = s.lentoGig; }
          this.ferir(c, s.dano, s.classe, t, s.gigante, true);
        }
      } else if (at === 'chama') {
        this.ev('chama', t.x, t.y, { ang: t.ang, alc: s.alc, abre: s.abre });
        let n = 0;
        for (const c of this.noCirculo(t.x, t.y, s.alc, s.camo)) {
          if (n >= s.furo) break;
          let da = Math.abs(Math.atan2(c.y - t.y, c.x - t.x) - t.ang) % TAU;
          if (da > Math.PI) da = TAU - da;
          if (c !== b && da > s.abre) continue;
          if (this.imune(c, s.classe)) continue;
          n++;
          this.efeitos(c, s, t);
          this.ferir(c, s.dano, s.classe, t, s.gigante);
        }
      }
    }
    // Explosão não mira em camuflado, mas pega os que estiverem perto do alvo.
    explodir(p, x, y) {
      const s = p.s;
      this.ev('explosao', x, y, { r: s.raio });
      for (const b of this.noCirculo(x, y, s.raio, true, s.furo)) {
        if (this.imune(b, s.classe)) continue;
        this.efeitos(b, s, p.torre);
        this.ferir(b, s.dano, s.classe, p.torre, s.gigante);
      }
      for (let i = 0; i < s.estilhacos; i++) {
        const a = i / s.estilhacos * TAU + 0.2;
        this.tiros.push({ arma: 'milho', x, y, vx: Math.cos(a) * 380, vy: Math.sin(a) * 380, ang: a, resta: 75, furo: 2, dano: 1, classe: 'ponta', camo: s.camo, s, torre: p.torre, vistos: new Set(), r: 4, nivel: 1 });
      }
    }
    soltarFoguete() {
      if (this.fim || !this.baloes.length || (this.foguete > 0 && !this.opts.fogueteLivre)) return false;
      this.foguete = FOGUETE_T;
      this.ev('foguetorio', W / 2, H / 2);
      for (const b of this.baloes.slice()) if (b.x > 0 && b.y > 0 && b.x < W && b.y < H) this.ferir(b, 3, 'tudo', null, 77);
      return true;
    }

    /* ---------- simulação ---------- */
    passo(dt) {
      if (this.fim) return;
      this.t += dt;
      if (this.foguete > 0 && this.ativas.length) this.foguete = Math.max(0, this.foguete - dt);

      for (const o of this.ativas) {
        o.t += dt;
        while (o.fila.length && o.fila[0].t <= o.t) {
          const f = o.fila.shift();
          this.nascer(f.tipo, o.i++ % this.trilhas.length, 0, o, f.camo, []);
        }
      }

      // aura da Quadrilha
      for (const l of this.torres) {
        if (l.tipo !== 'lobo' || !l.s.aura) continue;
        for (const b of this.noCirculo(l.x, l.y, l.s.alc, true)) if (!(b.lentoT > 0 && b.lento < l.s.aura)) { b.lentoT = 0.2; b.lento = l.s.aura; }
      }

      for (const c of this.grade) c.length = 0;
      const vivos = this.baloes.slice();
      for (const b of vivos) {
        if (b.morto) continue;
        b.golpe -= dt;
        if (b.queimaT > 0) {
          b.queimaT -= dt; b.queimaCd -= dt;
          if (b.queimaCd <= 0) {
            b.queimaCd = 1;
            // carvão de dentro apaga a queimadura comum, mas não a do Dragão do Pantanal
            if (this.imune(b, b.queimaCl)) b.queimaT = 0; else this.ferir(b, b.queima, b.queimaCl, b.queimaDe, 0, true);
            if (b.morto) continue;
          }
        }
        b.d += this.vel(b) * dt;
        b.parado -= dt; b.gelo -= dt; b.lentoT -= dt; b.fragil -= dt;
        const tr = this.trilhas[b.trilha];
        if (b.d >= tr.len) {
          b.morto = true; b.onda.vivos--;
          let perda = b.T.peso;
          if (b.T.hp > 1) perda = Math.ceil(perda - b.T.hp + b.T.hp * Math.max(0, b.hp) / b.hpMax);
          this.vazados++;
          if (!this.opts.vidasInfinitas) this.vidas = Math.max(0, this.vidas - perda);
          this.ev('vazou', b.x, b.y, { n: perda });
          if (this.vidas <= 0) { this.fim = 'derrota'; this.ev('derrota', 0, 0); return; }
          continue;
        }
        [b.x, b.y] = ponto(tr, b.d);
        const x0 = Math.max(0, (b.x - b.r) / CEL | 0), x1 = Math.min(COLS - 1, (b.x + b.r) / CEL | 0);
        const y0 = Math.max(0, (b.y - b.r) / CEL | 0), y1 = Math.min(LINS - 1, (b.y + b.r) / CEL | 0);
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) this.grade[y * COLS + x].push(b);
      }

      for (const t of this.torres) {
        t.acao -= dt; t.cd -= dt;
        if (t.cd > 0 || t.tipo === 'lobo' || t.tipo === 'barraca') continue;
        const b = this.baloes.length ? this.escolher(t) : null;
        if (!b) { t.cd = 0; continue; }
        // soma em vez de atribuir, para não perder cadência com o passo fixo
        t.cd += t.s.rec;
        this.atacar(t, b);
      }

      const tiros = this.tiros;
      this.tiros = [];
      const ficam = [];
      for (const p of tiros) {
        p.x += p.vx * dt; p.y += p.vy * dt;
        p.resta -= Math.hypot(p.vx, p.vy) * dt;
        let vivo = p.resta > 0 && p.x > -20 && p.y > -20 && p.x < W + 20 && p.y < H + 20;
        const cx = p.x / CEL | 0, cy = p.y / CEL | 0;
        if (p.x >= 0 && p.y >= 0 && cx < COLS && cy < LINS) {
          for (const b of this.grade[cy * COLS + cx]) {
            if (b.morto || (b.camo && !p.camo) || p.vistos.has(b.id)) continue;
            const k = p.r + b.r;
            if ((b.x - p.x) ** 2 + (b.y - p.y) ** 2 > k * k) continue;
            // o tiro não acerta os filhos de um balão que ele mesmo estourou
            if (b.fam.some(f => p.vistos.has(f))) continue;
            if (p.arma === 'pamonha') { this.explodir(p, p.x, p.y); vivo = false; break; }
            p.vistos.add(b.id);
            const fez = this.ferir(b, p.dano, p.classe, p.torre, p.arma === 'milho' ? 0 : p.s.gigante);
            if (!fez || --p.furo <= 0) { vivo = false; break; }
          }
        }
        if (vivo) ficam.push(p);
      }
      this.tiros = ficam.concat(this.tiros);

      for (const e of this.espinhos) {
        if (e.n <= 0) continue;
        for (const b of this.noCirculo(e.x, e.y, 12, true)) {
          if (e.vistos.has(b.id) || b.fam.some(f => e.vistos.has(f))) continue;
          e.vistos.add(b.id);
          if (this.ferir(b, 1, 'ponta', null)) { if (--e.n <= 0) break; }
        }
      }
      if (this.espinhos.some(e => e.n <= 0)) this.espinhos = this.espinhos.filter(e => e.n > 0);

      this.baloes = this.baloes.filter(b => !b.morto);
      for (const o of this.ativas.slice()) if (!o.fila.length && o.vivos <= 0) this.fecharOnda(o);
    }

    /* ---------- salvar e continuar (só entre ondas) ---------- */
    salvar() {
      return {
        v: 1, mapa: this.mapa, dif: this.dif, infinito: this.infinito, onda: this.onda, moedas: this.moedas, vidas: this.vidas,
        pontos: this.pontos, estouros: this.estouros, vazados: this.vazados, foguete: this.foguete,
        torres: this.torres.map(t => [t.tipo, t.x, t.y, t.a, t.b, t.alvo, t.gasto, t.pops]),
        espinhos: this.espinhos.map(e => [e.x, e.y, e.n]),
      };
    }
    static carregar(s, opts) {
      if (!s || s.v !== 1 || !MAPAS[s.mapa] || !DIFICULDADES[s.dif]) return null;
      const nums = [s.onda, s.moedas, s.vidas, s.pontos];
      if (!nums.every(Number.isFinite) || !Array.isArray(s.torres) || !Array.isArray(s.espinhos)) return null;
      const p = new Partida({ ...opts, mapa: s.mapa, dif: s.dif, infinito: s.infinito, moedasExtras: 0 });
      for (const k of ['onda', 'moedas', 'vidas', 'pontos']) p[k] = s[k];
      for (const k of ['estouros', 'vazados', 'foguete']) p[k] = +s[k] || 0;
      for (const [tipo, x, y, a, b, alvo, gasto, pops] of s.torres) {
        if (!BICHOS[tipo] || !(a >= 0 && a <= 3 && b >= 0 && b <= 3)) return null;
        p.torres.push({ id: p.seq++, tipo, x, y, a, b, alvo: ALVOS.includes(alvo) ? alvo : 'primeiro', gasto, pops, cd: 0, ang: 0, acao: 0 });
      }
      for (const [x, y, n] of s.espinhos) p.espinhos.push({ x, y, n, vistos: new Set() });
      p.recalcular();
      return p;
    }
  }

  raiz.BalaoMotor = { Partida, atributos, ponto, trilhasDe, ALVOS, FOGUETE_T, R_BICHO };
})(typeof window !== 'undefined' ? window : globalThis);
