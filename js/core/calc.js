// Modelos de decisão (funções puras, testáveis em Node). Todos os parâmetros vêm do usuário.
const Calc = (() => {
  const n = v => +v || 0;
  // Custeio por absorção (+ rateio de indiretos) com perdas, e custeio variável (margem de contribuição / ponto de equilíbrio)
  function precificar(c) {
    const ing = c.itens.reduce((s, i) => s + n(i.qtd) * n(i.preco), 0);
    const mao = n(c.horas) * n(c.hora);
    const gas = n(c.botKg) > 0 ? n(c.gasKgH) * n(c.gasHoras) * n(c.botPreco) / n(c.botKg) : 0;
    const energia = n(c.potW) / 1000 * n(c.enHoras) * n(c.tarifa);
    const indireto = n(c.horasMes) > 0 ? n(c.fixosMes) / n(c.horasMes) * n(c.horas) : 0;
    const total = ing + mao + gas + energia + indireto;
    const vend = n(c.rend) * (1 - n(c.perda) / 100);          // unidades realmente vendáveis
    if (vend <= 0) return null;
    const custoUn = total / vend, preco = custoUn * (1 + n(c.margem) / 100);
    const mc = preco - (ing + mao + gas + energia) / vend;    // margem de contribuição unitária
    return { ing, mao, gas, energia, indireto, total, vend, custoUn, preco, lucroUn: preco - custoUn, mc,
             pe: mc > 0 && n(c.fixosMes) > 0 ? Math.ceil(n(c.fixosMes) / mc) : null };
  }
  const custoKm = v => (n(v.kmL) > 0 ? n(v.comb) / n(v.kmL) : 0) + n(v.manut) + n(v.pneus) + n(v.deprec) + n(v.outros);
  function custoRota(km, min, nEnt, v, taxa) {
    const ckm = custoKm(v), op = km * ckm, mao = min / 60 * n(v.horaEnt), minimo = op + mao, rec = minimo * (1 + n(v.margem) / 100);
    return { ckm, op, mao, minimo, rec, lucro: rec - minimo, porEntrega: nEnt > 0 ? rec / nEnt + n(taxa) : rec };
  }
  const cenarios = (minimo, nEnt, taxa, ms) => ms.map(m => { const t = minimo * (1 + m / 100); return { m, total: t, lucro: t - minimo, porEntrega: t / nEnt + n(taxa) }; });

  // ---- Ordem das entregas: mantém a ordem dos pedidos e só troca vizinhos quando há ganho real ----
  // D = matriz de tempos pelas ruas (segundos); índice 0 = saída, 1..m = pedidos na ordem original.
  // Regras (simples e previsíveis):
  //  1. A referência é a ordem original dos pedidos.
  //  2. Só trocamos dois pedidos vizinhos (e cada pedido anda no máximo `maxDesloc` posições da origem).
  //  3. A troca é avaliada pelo custo do percurso inteiro (ida, desvios e volta), não pela distância até o ponto.
  //  4. Só vale se economizar pelo menos `limiarRel` do trajeto E `limiarAbs` segundos; senão a ordem fica como está.
  // Como cada troca exige economia, o percurso nunca piora em relação à ordem original.
  function ordenarRota(D, voltar, { maxDesloc = 1, limiarRel = 0.05, limiarAbs = 60 } = {}) {
    const m = D.length - 1, orig = Array.from({ length: m }, (_, i) => i + 1), ordem = orig.slice();
    const custo = o => o.length === 0 ? 0 : o.reduce((s, p, i) => s + D[i ? o[i - 1] : 0][p], 0) + (voltar ? D[o[o.length - 1]][0] : 0);
    const custoOriginal = custo(ordem); let atual = custoOriginal, trocas = 0;
    for (;;) {
      let melhor = null;
      for (let i = 0; i < m - 1; i++) {
        const t = ordem.slice(); [t[i], t[i + 1]] = [t[i + 1], t[i]];
        if (t.some((p, pos) => Math.abs(pos - orig.indexOf(p)) > maxDesloc)) continue;   // não afasta ninguém demais da posição original
        const ganho = atual - custo(t);
        if (ganho >= Math.max(limiarAbs, limiarRel * atual) && (!melhor || ganho > melhor.ganho)) melhor = { t, ganho };
      }
      if (!melhor) break;
      ordem.splice(0, m, ...melhor.t); atual -= melhor.ganho; trocas++;
    }
    return { ordem, trocas, custo: atual, custoOriginal };
  }
  // ---- Geometria da rota (setas): pontos igualmente espaçados ao longo de uma polilinha [[lng,lat],...] ----
  const rad = d => d * Math.PI / 180;
  const dist = (a, b) => { const h = Math.sin(rad(b[1] - a[1]) / 2) ** 2 + Math.cos(rad(a[1])) * Math.cos(rad(b[1])) * Math.sin(rad(b[0] - a[0]) / 2) ** 2; return 12742000 * Math.asin(Math.sqrt(h)); };
  const rumo = (a, b) => { const dl = rad(b[0] - a[0]), y = Math.sin(dl) * Math.cos(rad(b[1])), x = Math.cos(rad(a[1])) * Math.sin(rad(b[1])) - Math.sin(rad(a[1])) * Math.cos(rad(b[1])) * Math.cos(dl); return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360; };
  const comprimento = c => c.reduce((s, p, i) => i ? s + dist(c[i - 1], p) : 0, 0);
  function pontosAoLongo(c, m) {
    if (c.length < 2 || m < 1) return [];
    const cum = [0]; for (let i = 1; i < c.length; i++) cum.push(cum[i - 1] + dist(c[i - 1], c[i]));
    const tot = cum[cum.length - 1]; if (!tot) return [];
    const out = []; let s = 1;
    for (let k = 0; k < m; k++) {
      const alvo = tot * (k + .5) / m; while (s < c.length - 1 && cum[s] < alvo) s++;
      const t = (alvo - cum[s - 1]) / ((cum[s] - cum[s - 1]) || 1);
      out.push({ lng: c[s - 1][0] + (c[s][0] - c[s - 1][0]) * t, lat: c[s - 1][1] + (c[s][1] - c[s - 1][1]) * t, ang: rumo(c[s - 1], c[s]) });
    }
    return out;
  }
  return { precificar, custoKm, custoRota, cenarios, ordenarRota, comprimento, pontosAoLongo };
})();
if (typeof module !== 'undefined') module.exports = Calc;
