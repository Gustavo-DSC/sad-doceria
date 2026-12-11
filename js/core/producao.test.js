// Teste do planejamento de produção (js/features/producao.js) contra força bruta.
// Rodar: npm install javascript-lp-solver && node js/core/producao.test.js
// O arquivo da interface é carregado num ambiente simulado e duas funções internas são expostas só para o teste.
const fs = require('fs'), vm = require('vm'), path = require('path'), assert = require('assert');
const solver = require('javascript-lp-solver'), raiz = path.join(__dirname, '..', '..');
const ctx = { console, solver, document: { addEventListener() {}, getElementById: () => null, querySelectorAll: () => [] }, localStorage: { getItem: () => null, setItem() {} }, setTimeout, clearTimeout, Math, JSON, Number, Promise };
ctx.window = ctx; vm.createContext(ctx);
for (const f of ['js/core/utils.js', 'js/core/state.js', 'js/core/calc.js']) vm.runInContext(fs.readFileSync(path.join(raiz, f), 'utf8') + (f.endsWith('state.js') ? ';this.state=state;' : ''), ctx);
vm.runInContext(fs.readFileSync(path.join(raiz, 'js/features/producao.js'), 'utf8').replace('window.renderProducao=renderProducao;', 'window.renderProducao=renderProducao;window.__prep=prepararModelo;window.__flex=planoComMinimosFlexiveis;'), ctx);

let sd = 29; const rd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, ri = (a, b) => a + Math.floor(rd() * (b - a + 1)), rf = (a, b) => +(a + rd() * (b - a)).toFixed(2);
const objetivos = ['lucro', 'equilibrado', 'eficiencia', 'volume', 'preferencia'];
let comPlanoRigido = 0, comPlanoFlexivel = 0, checados = 0;
for (let it = 0; it < 1500; it++) {
  const k = ri(2, 4), obj = objetivos[ri(0, 4)], peso = ri(0, 100), orc = rf(100, 600), tempo = ri(120, 720);
  ctx.state.producao = { orcamento: orc, minutos: tempo, objetivo: obj, pesoProcura: peso, estoques: {}, produtos: Array.from({ length: k }, (_, i) => ({ id: 'p' + i, nome: 'P' + i, preco: rf(2, 40), custoReceita: rf(10, 120), rendimento: ri(1, 30), tempoReceita: ri(30, 220), minimo: rd() < .7 ? 1 : ri(0, 40), demanda: rd() < .5 ? ri(10, 150) : '', preferencia: ri(1, 5), consumos: [] })) };
  const P = ctx.state.producao.produtos, prep = ctx.__prep(); if (prep.erro) continue;
  // plano do app: com mínimos rígidos; se não couber, segunda tentativa flexível
  let r = solver.Solve(JSON.parse(JSON.stringify(prep.model))), flex = false;
  if (!r.feasible) { r = ctx.__flex(solver, prep.model, prep.validos); flex = true; }
  assert(r && r.feasible, 'sempre deve existir um plano (nada impede produzir zero)');
  const x = P.map((_, j) => Math.round(r['receita_' + j] || 0));
  // especificação independente
  const y = P.map(p => Math.max(1, Math.floor(p.rendimento))), lu = P.map((p, i) => p.preco - p.custoReceita / y[i]), esc = Math.max(1, ...lu.map(Math.abs)), w = peso / 100;
  const score = (p, i) => { const lr = p.preco * y[i] - p.custoReceita; return obj === 'lucro' ? lr : obj === 'eficiencia' ? lr / (p.tempoReceita / 60) : obj === 'volume' ? y[i] : obj === 'preferencia' ? p.preferencia * y[i] : ((1 - w) * lu[i] / esc + w * (p.preferencia - 1) / 4) * y[i]; };
  const dentro = v => { let c = 0, t = 0; return P.every((p, j) => { c += p.custoReceita * v[j]; t += p.tempoReceita * v[j]; return p.demanda === '' || y[j] * v[j] <= p.demanda; }) && c <= orc + 1e-9 && t <= tempo + 1e-9; };
  const deficit = v => P.reduce((s, p, j) => s + (p.minimo > 0 ? Math.max(0, p.minimo - y[j] * v[j]) / p.minimo : 0), 0);
  const valor = v => v.reduce((s, q, j) => s + score(P[j], j) * q, 0);
  assert(dentro(x), 'plano respeita dinheiro, tempo e demanda');
  let menorDef = Infinity, melhor = -Infinity;
  const rec = (i, v, cb) => { if (i === P.length) { if (dentro(v)) cb(v); return; } for (let q = 0; q <= 12; q++) rec(i + 1, [...v, q], cb); };
  rec(0, [], v => { menorDef = Math.min(menorDef, deficit(v)); });
  rec(0, [], v => { if (deficit(v) <= menorDef + 1e-9) melhor = Math.max(melhor, valor(v)); });
  if (x.some(q => q >= 12)) continue;   // a força bruta só enumera até 12 receitas por produto
  checados++; flex ? comPlanoFlexivel++ : comPlanoRigido++;
  assert(Math.abs(deficit(x) - menorDef) < 1e-6, `déficit de mínimos deve ser o menor possível (${deficit(x)} vs ${menorDef})`);
  assert(Math.abs(valor(x) - melhor) < 1e-5 * Math.max(1, Math.abs(melhor)), `objetivo ${obj} deve ser o melhor entre os planos de menor déficit (${valor(x)} vs ${melhor})`);
}
console.log(`Planejamento OK: ${checados} cenários conferidos (${comPlanoRigido} com mínimos atendidos, ${comPlanoFlexivel} com mínimos reduzidos).`);
