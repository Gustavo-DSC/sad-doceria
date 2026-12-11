// Testes isolados da política de resolução do Planejar produção.
// Rodar: node --test js/core/producao.resolver.test.js
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const test = require('node:test');
const assert = require('node:assert/strict');

const root = path.join(__dirname, '..', '..');
const context = {
  console,
  document: { addEventListener() {}, getElementById: () => null },
  window: null,
  Math, JSON, Number, Promise,
  setTimeout, clearTimeout
};
context.window = context;
vm.createContext(context);
vm.runInContext(fs.readFileSync(path.join(root, 'js/features/producao.js'), 'utf8')
  .replace('window.renderProducao=renderProducao;', 'window.renderProducao=renderProducao;window.__resolver=resolverModelo;'), context);

const model = {
  optimize: 'objetivo', opType: 'max',
  constraints: { orcamento: { max: 100 }, tempo: { max: 120 }, minimo_0: { min: 20 } },
  variables: { receita_0: { objetivo: 10, orcamento: 40, tempo: 30, minimo_0: 20 } },
  ints: { receita_0: 1 }
};
const products = [{ id: 'p1', nome: 'Brigadeiro', minimo: 20, rendimento: 20 }];

test('mantém o resultado rígido quando os mínimos são atendidos', () => {
  const solver = { Solve: () => ({ feasible: true, receita_0: 1 }) };
  const result = context.__resolver(solver, model, products);
  assert.equal(result.receita_0, 1);
});

test('repete a flexibilização quando o modelo rígido é inviável', () => {
  let calls = 0;
  const solver = { Solve: () => {
    calls++;
    if (calls === 1) return { feasible: false };
    if (calls === 2) return { feasible: true, result: -0.5 };
    return { feasible: true, receita_0: 0, falta_0: 1 };
  } };
  const result = context.__resolver(solver, model, products);
  assert.equal(calls, 3);
  assert.equal(result.feasible, true);
  assert.equal(result.falta_0, 1);
});

test('retorna null quando nem a solução flexível é viável', () => {
  const solver = { Solve: () => ({ feasible: false }) };
  assert.equal(context.__resolver(solver, model, products), null);
});
