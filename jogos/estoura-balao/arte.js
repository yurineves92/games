// Desenhos do Estoura Balão!: balões, bichos e cenários, tudo em canvas.
// Usado pelo jogo e pela revista (edicoes/09).
(raiz => {
  const D = raiz.BALAO_DADOS, TAU = Math.PI * 2;
  const { BALOES, BICHOS, MAPAS, W, H, LARGURA } = D;
  const ESC = '#140a1e';

  /* ---------- utilitários ---------- */
  const elipse = (g, x, y, rx, ry, cor, borda = 2, rot = 0) => {
    g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, TAU);
    g.fillStyle = cor; g.fill();
    if (borda) { g.lineWidth = borda; g.strokeStyle = ESC; g.stroke(); }
  };
  const forma = (g, d, cor, borda = 2, corBorda = ESC) => {
    const p = new Path2D(d);
    if (cor) { g.fillStyle = cor; g.fill(p); }
    if (borda) { g.lineWidth = borda; g.strokeStyle = corBorda; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(p); }
  };
  const olho = (g, x, y, r = 2.6) => {
    g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
    g.fillStyle = '#000'; g.beginPath(); g.arc(x + r * 0.3, y, r * 0.55, 0, TAU); g.fill();
  };
  const semente = n => { let s = n; return () => (s = (s * 16807) % 2147483647) / 2147483647; };

  /* ---------- balões juninos ---------- */
  function balao(g, tipo, r, camo) {
    const T = BALOES[tipo];
    g.save();
    if (T.gigante) { gigante(g, tipo, r); g.restore(); return; }
    // chama e boca do balão
    g.fillStyle = '#ffb000';
    g.beginPath(); g.moveTo(-r * 0.22, r * 0.98); g.quadraticCurveTo(0, r * 1.7, r * 0.22, r * 0.98); g.fill();
    const corpo = new Path2D();
    corpo.moveTo(0, -r * 1.12); corpo.lineTo(r, -r * 0.2); corpo.lineTo(r * 0.42, r); corpo.lineTo(-r * 0.42, r); corpo.lineTo(-r, -r * 0.2); corpo.closePath();
    g.fillStyle = T.cor; g.fill(corpo);
    g.save(); g.clip(corpo);
    // gomos de papel de seda
    g.fillStyle = T.cor2; g.globalAlpha = 0.85;
    g.beginPath(); g.moveTo(0, -r * 1.12); g.lineTo(r * 0.42, -r * 0.2); g.lineTo(r * 0.16, r); g.lineTo(-r * 0.16, r); g.lineTo(-r * 0.42, -r * 0.2); g.fill();
    g.globalAlpha = 1;
    if (tipo === 'lata') {
      g.strokeStyle = '#5a6478'; g.lineWidth = r * 0.12;
      for (const y of [-0.55, 0.05, 0.6]) { g.beginPath(); g.moveTo(-r, y * r); g.lineTo(r, y * r); g.stroke(); }
      g.fillStyle = '#5a6478'; for (const x of [-0.5, 0, 0.5]) { g.beginPath(); g.arc(x * r, -r * 0.24, r * 0.09, 0, TAU); g.fill(); }
    } else if (tipo === 'barro') {
      g.strokeStyle = '#5a2410'; g.lineWidth = r * 0.1;
      g.beginPath(); g.moveTo(-r * 0.6, -r * 0.5); g.lineTo(-r * 0.15, -r * 0.1); g.lineTo(-r * 0.4, r * 0.4); g.moveTo(r * 0.7, -r * 0.3); g.lineTo(r * 0.2, r * 0.15); g.lineTo(r * 0.35, r * 0.7); g.stroke();
    } else if (tipo === 'geada') {
      g.strokeStyle = '#1a7ab0'; g.lineWidth = r * 0.1;
      g.beginPath(); for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3; g.moveTo(Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55); g.lineTo(-Math.cos(a) * r * 0.55, -Math.sin(a) * r * 0.55); } g.stroke();
    } else {
      g.fillStyle = tipo === 'carvao' ? '#1a1a24' : T.cor;
      g.beginPath(); g.arc(0, 0, r * 0.2, 0, TAU); g.fill();
    }
    if (camo) {
      g.globalAlpha = 0.8; g.fillStyle = '#1c4a24';
      for (const [x, y, a] of [[-0.6, -0.3, 0.42], [0.45, 0.1, 0.4], [-0.2, 0.65, 0.35], [0.2, -0.75, 0.3]]) { g.beginPath(); g.ellipse(x * r, y * r, a * r, a * r * 0.65, 0.5, 0, TAU); g.fill(); }
      g.globalAlpha = 1;
    }
    g.fillStyle = 'rgba(255,255,255,.5)';
    g.beginPath(); g.ellipse(-r * 0.5, -r * 0.4, r * 0.1, r * 0.26, 0.6, 0, TAU); g.fill();
    g.restore();
    g.lineWidth = Math.max(1.4, r * 0.13); g.strokeStyle = camo ? '#7dff9a' : ESC; g.lineJoin = 'round'; g.stroke(corpo);
    g.restore();
  }
  function gigante(g, tipo, r) {
    const T = BALOES[tipo];
    g.lineJoin = 'round';
    if (tipo === 'mestre') { // estrela de papel
      g.beginPath();
      for (let i = 0; i < 16; i++) { const a = i / 16 * TAU - Math.PI / 2, k = i % 2 ? r * 0.72 : r * 1.05; g.lineTo(Math.cos(a) * k, Math.sin(a) * k); }
      g.closePath(); g.fillStyle = T.cor; g.fill(); g.lineWidth = 3; g.strokeStyle = ESC; g.stroke();
      for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(0, 0); const a = i / 8 * TAU - Math.PI / 2; g.lineTo(Math.cos(a) * r * 0.95, Math.sin(a) * r * 0.95); g.lineTo(Math.cos(a + TAU / 16) * r * 0.68, Math.sin(a + TAU / 16) * r * 0.68); g.fillStyle = i % 2 ? T.cor2 : '#ff2bd6'; g.fill(); }
      elipse(g, 0, 0, r * 0.42, r * 0.42, '#fff6b8', 2);
      olho(g, -r * 0.15, -r * 0.05, r * 0.11); olho(g, r * 0.15, -r * 0.05, r * 0.11);
      forma(g, `M${-r * 0.18} ${r * 0.17}Q0 ${r * 0.05} ${r * 0.18} ${r * 0.17}`, null, 2);
      return;
    }
    if (tipo === 'zepelim') {
      forma(g, `M${-r * 0.8} 0L${-r * 1.25} ${-r * 0.5}V${r * 0.5}Z`, '#ffd400', 3);
      const c = new Path2D(); c.ellipse(0, 0, r * 1.05, r * 0.62, 0, 0, TAU);
      g.fillStyle = T.cor; g.fill(c);
      g.save(); g.clip(c);
      for (let i = -3; i <= 3; i += 2) { g.fillStyle = '#fff'; g.fillRect(i * r * 0.3 - r * 0.14, -r, r * 0.28, r * 2); }
      g.restore();
      g.lineWidth = 3; g.strokeStyle = ESC; g.stroke(c);
      forma(g, `M${-r * 0.35} ${r * 0.58}h${r * 0.7}l${-r * 0.12} ${r * 0.28}h${-r * 0.46}Z`, '#8a5a2a', 2.5);
      olho(g, r * 0.62, -r * 0.1, r * 0.13);
      forma(g, `M${r * 0.4} ${-r * 0.32}L${r * 0.74} ${-r * 0.2}`, null, 3);
      return;
    }
    // Balãozão: balão junino enorme, de cara feia
    g.fillStyle = '#ffb000'; g.beginPath(); g.moveTo(-r * 0.3, r * 0.85); g.quadraticCurveTo(0, r * 1.5, r * 0.3, r * 0.85); g.fill();
    const c = new Path2D(`M0 ${-r * 1.05}L${r * 0.75} ${-r * 0.7}L${r} ${-r * 0.05}L${r * 0.45} ${r * 0.9}H${-r * 0.45}L${-r} ${-r * 0.05}L${-r * 0.75} ${-r * 0.7}Z`);
    g.fillStyle = T.cor; g.fill(c);
    g.save(); g.clip(c);
    ['#ff2bd6', '#ffd400', '#00e5ff'].forEach((cor, i) => {
      g.fillStyle = cor;
      const y = -r * 0.78 + i * r * 0.66;
      for (let x = -4; x <= 4; x++) { g.beginPath(); g.moveTo((x - 0.5) * r * 0.26, y); g.lineTo((x + 0.5) * r * 0.26, y); g.lineTo(x * r * 0.26, y + r * 0.2); g.fill(); }
    });
    g.restore();
    g.lineWidth = 4; g.strokeStyle = ESC; g.stroke(c);
    olho(g, -r * 0.3, -r * 0.12, r * 0.16); olho(g, r * 0.3, -r * 0.12, r * 0.16);
    forma(g, `M${-r * 0.52} ${-r * 0.38}L${-r * 0.14} ${-r * 0.24}M${r * 0.52} ${-r * 0.38}L${r * 0.14} ${-r * 0.24}`, null, 4);
    forma(g, `M${-r * 0.34} ${r * 0.3}Q0 ${r * 0.12} ${r * 0.34} ${r * 0.3}Q0 ${r * 0.46} ${-r * 0.34} ${r * 0.3}Z`, '#fff', 3);
  }

  /* ---------- bichos ----------
     Cada um olha para a direita, cabe num círculo de raio ~22. `k` (0..1) é o quanto está atacando. */
  const FIGURA = {
    tucano(g, k) {
      forma(g, 'M-20 14L-9 4L-6 14Z', '#1a1a2a');
      elipse(g, -3, 5, 12, 14, '#2a2a40', 2, 0.2);
      forma(g, 'M-10 0Q-14 12-2 16Q2 8-2 0Z', '#3d3d5c');
      elipse(g, 2, -8, 9, 9, '#2a2a40');
      elipse(g, 4, -4, 6, 6, '#fff', 0);
      g.save(); g.translate(k * 4, 0);
      forma(g, 'M7-13Q22-16 25-4Q18-7 8-3Z', '#ff8a00');
      forma(g, 'M8-3Q18-7 23-4Q17 1 9 0Z', '#ffd400', 1.6);
      forma(g, 'M21-11Q26-9 25-4L21-6Z', '#1a1a2a', 0);
      g.restore();
      elipse(g, 3, -10, 3.8, 3.8, '#00c8e6', 0); olho(g, 3, -10, 2.4);
      forma(g, 'M-5 18v4M1 18v4', null, 2.5, '#5aa0ff');
    },
    tatu(g, k) {
      g.save(); g.rotate(k * TAU);
      elipse(g, 0, 2, 17, 16, '#c98a5a');
      forma(g, 'M-15-3Q0-13 15-3M-17 4Q0-5 17 4M-14 11Q0 4 14 11', null, 2.2, '#7a4a2a');
      g.fillStyle = '#ffe0b0';
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; g.beginPath(); g.moveTo(Math.cos(a - 0.16) * 16, 2 + Math.sin(a - 0.16) * 15); g.lineTo(Math.cos(a) * 23, 2 + Math.sin(a) * 22); g.lineTo(Math.cos(a + 0.16) * 16, 2 + Math.sin(a + 0.16) * 15); g.fill(); }
      g.restore();
      if (k < 0.3) {
        forma(g, 'M8-6L10-16L14-7Z', '#ffb48a'); elipse(g, 13, 2, 8, 6.5, '#ffb48a'); elipse(g, 21, 4, 2, 2, '#5a2a1a', 0); olho(g, 13, 0, 2.3);
      }
    },
    capivara(g, k) {
      elipse(g, -5, 6, 16, 12, '#a86a3a');
      forma(g, 'M-14 15v5M-6 17v5M4 16v5', null, 4.5, '#6a3a1a');
      elipse(g, 9, -6, 11, 9, '#b87a48');
      forma(g, 'M12-10h9q3 0 3 5t-4 6h-8Z', '#a86a3a');
      elipse(g, 22, -6, 2, 2.4, '#3a1a0a', 0);
      elipse(g, 2, -14, 3.4, 3.4, '#8a5028', 1.6);
      olho(g, 10, -9, 2.4);
      // chapéu de palha
      forma(g, 'M-4-13Q6-19 17-14L15-17Q12-24 5-23T-2-15Z', '#ffd98a'); forma(g, 'M-1-16Q6-20 14-16', null, 2, '#ff3b5c');
      g.save(); g.translate(2 + k * 14, 6 - k * 10); g.rotate(-0.5 + k); pamonha(g); g.restore();
    },
    preguica(g, k) {
      elipse(g, 0, 6, 15, 14, '#b8a07a');
      elipse(g, 0, -7, 13, 12, '#c8b088');
      elipse(g, 0, -5, 10, 8.5, '#f3e6c8', 0);
      forma(g, 'M-10-6Q-5-9-2-5M10-6Q5-9 2-5', null, 4, '#6a4a2a');
      olho(g, -4.5, -6, 1.9); olho(g, 4.5, -6, 1.9);
      elipse(g, 0, -2, 2.4, 1.8, '#3a2010', 0); forma(g, 'M-4 1Q0 4 4 1', null, 1.6);
      // raspadinha
      g.save(); g.translate(13, 5 - k * 4);
      forma(g, 'M-5 0H7L4 13H-2Z', '#fff'); elipse(g, 1, -1, 7, 5.5, '#7df9ff'); forma(g, 'M3-5L8-14', null, 2, '#ff2bd6');
      g.restore();
      forma(g, 'M-12 4Q-18 10-13 16', null, 5, '#a88e66');
    },
    onca(g, k) {
      elipse(g, -4, 7, 14, 12, '#ffc93a');
      elipse(g, -9, -13, 4, 4, '#ffc93a'); elipse(g, 7, -14, 4, 4, '#ffc93a');
      elipse(g, 0, -5, 13, 11.5, '#ffd45a');
      g.fillStyle = '#3a2408';
      for (const [x, y, r] of [[-9, -6, 2], [-6, -12, 1.8], [1, -14, 1.8], [-10, 4, 2.2], [-4, 11, 2.2], [3, 14, 1.8], [-14, 9, 1.8], [8, -11, 1.5]]) { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
      elipse(g, 5, 0, 6, 4.6, '#fff', 0); elipse(g, 7, -2.5, 2.2, 1.6, '#3a1010', 0);
      olho(g, 0, -7, 2.7); olho(g, 8, -7.5, 2.4);
      // zarabatana
      g.save(); g.translate(9 - k * 4, 1); forma(g, 'M0-2.2H24V2.2H0Z', '#39ff14'); forma(g, 'M7-2v4M15-2v4', null, 1.6); g.restore();
    },
    jacare(g, k) {
      forma(g, 'M-14 6L-25 14L-10 14Z', '#2a9a1a');
      elipse(g, -4, 8, 14, 10, '#39c81e');
      forma(g, 'M-14-1l3-5 3 4 3-5 3 4 3-5 2 5Z', '#ffd400', 1.5);
      elipse(g, 2, -3, 9, 8, '#39c81e');
      const ab = k * 7;
      forma(g, `M4-8L23 ${-7 - ab}Q26 ${-3 - ab} 23 ${-1 - ab}L5-1Z`, '#39c81e');
      forma(g, `M5 0L22 ${1 + ab * 0.5}Q24 ${5 + ab * 0.5} 19 ${6 + ab * 0.5}L4 6Z`, '#2fae18');
      forma(g, `M10-1l2 3 2-3 2 3 2-3`, '#fff', 1);
      elipse(g, 4, -11, 4.6, 4.6, '#39c81e'); olho(g, 4.6, -11, 2.8);
      forma(g, 'M-12 17v4M4 17v4', null, 4.5, '#1f7a10');
      if (k > 0.1) forma(g, 'M24-2q8-5 12 2q-6 4-12 1Z', '#ff8a00', 0);
    },
    lobo(g, k) {
      forma(g, 'M-10 14v8M8 14v8', null, 4, '#1a1020');
      elipse(g, 0, 7, 13, 11, '#ff7a3a');
      forma(g, 'M-12-12L-14-26L-3-16ZM12-12L14-26L3-16Z', '#ff7a3a'); forma(g, 'M-11-15l-1-6 5 4ZM11-15l1-6-5 4Z', '#1a1020', 0);
      forma(g, 'M-13-10Q0-22 13-10Q11 2 0 6Q-11 2-13-10Z', '#ff7a3a');
      forma(g, 'M-6-3Q0-7 6-3Q5 4 0 5Q-5 4-6-3Z', '#fff', 0); elipse(g, 0, -1, 2.6, 2, '#000', 0);
      olho(g, -6, -8, 2.4); olho(g, 6, -8, 2.4);
      // sanfona
      const a = 9 + Math.sin(k * Math.PI) * 5;
      g.fillStyle = '#fff'; g.fillRect(-a, 6, a * 2, 12);
      g.strokeStyle = '#ff2bd6'; g.lineWidth = 1.6; g.beginPath(); for (let i = -3; i <= 3; i++) { g.moveTo(i * a / 4, 6); g.lineTo(i * a / 4, 18); } g.stroke();
      forma(g, `M${-a - 6} 5h6v14h-6ZM${a} 5h6v14h-6Z`, '#d01a3a');
    },
    barraca(g) {
      forma(g, 'M-17-4V19M17-4V19', null, 3.5, '#8a5a2a');
      forma(g, 'M-19 6H19V19H-19Z', '#8a4a20');
      forma(g, 'M-14 6v-6h8v6ZM-3 6l3-7 3 7ZM7 6v-5h8v5Z', '#ffd400', 1.5);
      forma(g, 'M-22-6L-15-20H15L22-6Z', '#ff2bd6');
      forma(g, 'M-8-20L-10-6H-1L0-20ZM8-20L10-6H22L15-20Z', '#fff', 0);
      forma(g, 'M-22-6L-15-20H15L22-6ZM-22-6q5 7 11 0q5 7 11 0q5 7 11 0q5 7 11 0', null, 2);
      forma(g, 'M-12 13h24', null, 2, '#ffd400');
    },
  };
  function pamonha(g) {
    forma(g, 'M-7-3Q0-8 7-3V4Q0 9-7 4Z', '#ffe066', 1.8); forma(g, 'M-2-6V7M-7 1H7', null, 1.8, '#22a03a'); forma(g, 'M-3-7q-4-4-6-1M1-7q3-5 6-2', null, 2, '#22a03a');
  }
  // Mandacaru (espinho da trilha). usos: 0..1
  function espinho(g, usos = 1) {
    forma(g, 'M-3 9V-9Q0-13 3-9V9ZM-3 3H-8V-4M3 1H8V-6', '#22a03a', 0);
    forma(g, 'M0 9V-9M-8-4V2H0M8-6V0H0', null, 5, '#22a03a');
    g.strokeStyle = '#fff'; g.lineWidth = 1; g.beginPath();
    const n = Math.max(2, Math.round(usos * 9));
    for (let i = 0; i < n; i++) { const a = i * 2.4, r = 5 + (i % 3) * 3; g.moveTo(Math.cos(a) * r, Math.sin(a) * r); g.lineTo(Math.cos(a) * (r + 4), Math.sin(a) * (r + 4)); }
    g.stroke();
    elipse(g, 0, -11, 2.6, 2.6, '#ff2bd6', 0);
  }
  // Bicho completo: figura, plaquinhas das melhorias e coroa no nível 3. ang: para onde olha.
  function bicho(g, tipo, { ang = 0, k = 0, a = 0, b = 0, sombra = true } = {}) {
    const max = Math.max(a, b);
    if (sombra) { g.fillStyle = 'rgba(0,0,0,.4)'; g.beginPath(); g.ellipse(0, 18, 18, 7, 0, 0, TAU); g.fill(); }
    if (max === 3) {
      g.save(); g.globalAlpha = 0.5; g.strokeStyle = a === 3 ? '#ffd400' : '#00e5ff'; g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 24, 0, TAU); g.stroke(); g.restore();
    }
    g.save();
    if (Math.cos(ang) < 0 && tipo !== 'barraca') g.scale(-1, 1);
    FIGURA[tipo](g, k);
    g.restore();
    if (max === 3 && tipo !== 'barraca') { g.save(); g.translate(0, -25); forma(g, 'M-7 3L-8-5L-3-1L0-7L3-1L8-5L7 3Z', a === 3 ? '#ffd400' : '#00e5ff', 1.6); g.restore(); }
    for (let i = 0; i < a; i++) { g.fillStyle = '#ffd400'; g.strokeStyle = ESC; g.lineWidth = 1; g.beginPath(); g.rect(-20 + i * 6, 21, 5, 5); g.fill(); g.stroke(); }
    for (let i = 0; i < b; i++) { g.fillStyle = '#00e5ff'; g.strokeStyle = ESC; g.lineWidth = 1; g.beginPath(); g.rect(15 - i * 6, 21, 5, 5); g.fill(); g.stroke(); }
  }

  /* ---------- cenários ---------- */
  const TEMA = {
    quermesse: { chao: '#123a22', chao2: '#184a2a', trilha: '#c89058', borda: '#7a4a24', luz: '#ffb000' },
    praia: { chao: '#6a5434', chao2: '#7a6340', trilha: '#e8cc90', borda: '#9a7a44', luz: '#00e5ff' },
    serra: { chao: '#1c2c40', chao2: '#24384e', trilha: '#8a90a8', borda: '#4a5068', luz: '#b26bff' },
    lua: { chao: '#2c2848', chao2: '#363256', trilha: '#b8b4d8', borda: '#6a64a0', luz: '#ff2bd6' },
  };
  const OBST = {
    arvore(g, r) { forma(g, `M${-r * 0.13} ${r * 0.2}h${r * 0.26}v${r * 0.75}h${-r * 0.26}Z`, '#6a3a1a'); elipse(g, -r * 0.35, 0, r * 0.55, r * 0.5, '#1d7a34'); elipse(g, r * 0.35, 0, r * 0.55, r * 0.5, '#1d7a34'); elipse(g, 0, -r * 0.35, r * 0.62, r * 0.55, '#28a046'); },
    pinheiro(g, r) { forma(g, `M${-r * 0.12} ${r * 0.5}h${r * 0.24}v${r * 0.45}h${-r * 0.24}Z`, '#5a3a2a'); for (let i = 0; i < 3; i++) forma(g, `M0 ${-r + i * r * 0.42}L${r * (0.45 + i * 0.14)} ${-r * 0.3 + i * r * 0.42}H${-r * (0.45 + i * 0.14)}Z`, ['#3aa08a', '#2f8a78', '#247060'][i]); },
    coqueiro(g, r) { forma(g, `M${-r * 0.1} ${r * 0.9}Q${r * 0.1} 0 0 ${-r * 0.3}`, null, r * 0.2, '#8a5a2a'); for (let i = 0; i < 6; i++) { g.save(); g.translate(0, -r * 0.35); g.rotate(i / 6 * TAU + 0.3); elipse(g, r * 0.45, 0, r * 0.5, r * 0.15, '#22a03a', 1.6); g.restore(); } elipse(g, 0, -r * 0.25, r * 0.14, r * 0.14, '#6a3a1a'); },
    pedra(g, r) { forma(g, `M${-r} ${r * 0.5}L${-r * 0.7} ${-r * 0.5}L${-r * 0.1} ${-r * 0.9}L${r * 0.6} ${-r * 0.6}L${r} ${r * 0.4}L${r * 0.4} ${r * 0.8}H${-r * 0.6}Z`, '#5a6280'); forma(g, `M${-r * 0.7} ${-r * 0.5}L${-r * 0.1} ${-r * 0.2}L${r * 0.6} ${-r * 0.6}M${-r * 0.1} ${-r * 0.2}L0 ${r * 0.8}`, null, 2, '#8a94b8'); },
    cratera(g, r) { elipse(g, 0, 0, r, r * 0.85, '#6a64a0', 0); elipse(g, r * 0.06, r * 0.08, r * 0.82, r * 0.66, '#1c1834', 0); },
    fogueira(g, r) { g.save(); g.globalAlpha = 0.35; elipse(g, 0, 0, r * 1.7, r * 1.7, '#ff8a00', 0); g.restore(); forma(g, `M${-r * 0.8} ${r * 0.7}L${r * 0.8} ${r * 0.2}M${r * 0.8} ${r * 0.7}L${-r * 0.8} ${r * 0.2}`, null, r * 0.26, '#6a3a1a'); forma(g, `M${-r * 0.5} ${r * 0.3}Q${-r * 0.6} ${-r * 0.4} 0 ${-r}Q${r * 0.6} ${-r * 0.4} ${r * 0.5} ${r * 0.3}Z`, '#ff6a00', 0); forma(g, `M${-r * 0.25} ${r * 0.3}Q${-r * 0.3} ${-r * 0.1} 0 ${-r * 0.5}Q${r * 0.3} ${-r * 0.1} ${r * 0.25} ${r * 0.3}Z`, '#ffd400', 0); },
  };
  function linha(g, tr) { g.beginPath(); tr.pts.forEach((p, i) => { if (!i) g.moveTo(p[0], p[1]); else if (i % 3 === 0 || i === tr.pts.length - 1) g.lineTo(p[0], p[1]); }); }
  function mapa(g, id) {
    const M = MAPAS[id], T = TEMA[id], tr = raiz.BalaoMotor.trilhasDe(id), rnd = semente(id.length * 977 + 13);
    g.fillStyle = T.chao; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 240; i++) { g.fillStyle = T.chao2; g.beginPath(); g.ellipse(rnd() * W, rnd() * H, 6 + rnd() * 26, 3 + rnd() * 12, 0, 0, TAU); g.fill(); }
    const agua = M.obst.filter(o => o.t === 'agua');
    for (const [d, cor] of [[8, '#f3e0a8'], [0, '#0a6a9a'], [-14, '#0c84bc']]) { g.fillStyle = cor; for (const o of agua) { g.beginPath(); g.arc(o.x, o.y, Math.max(4, o.r + d), 0, TAU); g.fill(); } }
    g.lineJoin = 'round'; g.lineCap = 'butt';
    for (const [w, cor] of [[LARGURA + 12, 'rgba(0,0,0,.3)'], [LARGURA + 6, T.borda], [LARGURA, T.trilha]]) for (const t of tr) { linha(g, t); g.lineWidth = w; g.strokeStyle = cor; g.stroke(); }
    g.save(); g.globalAlpha = 0.25; g.fillStyle = T.borda;
    for (const t of tr) for (let i = 10; i < t.pts.length; i += 7) { const p = t.pts[i]; g.beginPath(); g.arc(p[0] + (rnd() - 0.5) * 30, p[1] + (rnd() - 0.5) * 30, 1 + rnd() * 2, 0, TAU); g.fill(); }
    g.restore();
    // setas de direção perto da entrada
    for (const t of tr) for (const d of [70, 110, 150]) {
      const p = t.pts[d], q = t.pts[d + 3];
      g.save(); g.translate(p[0], p[1]); g.rotate(Math.atan2(q[1] - p[1], q[0] - p[0])); g.globalAlpha = 0.5; forma(g, 'M-6-8L5 0L-6 8', null, 5, T.borda); g.restore();
    }
    for (const o of M.obst) if (o.t !== 'agua') { g.save(); g.translate(o.x, o.y); OBST[o.t](g, o.r); g.restore(); }
    // bandeirinhas nas bordas
    const cores = ['#ff2bd6', '#ffd400', '#00e5ff', '#39ff14', '#ff8a00'];
    for (const [x0, y0, x1, y1] of [[0, 8, 270, 6], [270, 6, 540, 6], [540, 6, 800, 8]]) {
      const cx = (x0 + x1) / 2, cy = Math.max(y0, y1) + 26;
      g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(cx, cy, x1, y1); g.stroke();
      for (let i = 1; i < 12; i++) {
        const t = i / 12, u = 1 - t, x = u * u * x0 + 2 * u * t * cx + t * t * x1, y = u * u * y0 + 2 * u * t * cy + t * t * y1;
        g.fillStyle = cores[i % 5]; g.globalAlpha = 0.9; g.beginPath(); g.moveTo(x - 6, y); g.lineTo(x + 6, y); g.lineTo(x + 6, y + 14); g.lineTo(x, y + 9); g.lineTo(x - 6, y + 14); g.fill();
      }
      g.globalAlpha = 1;
    }
  }

  raiz.BalaoArte = { balao, bicho, espinho, pamonha, mapa, TEMA };
})(window);
