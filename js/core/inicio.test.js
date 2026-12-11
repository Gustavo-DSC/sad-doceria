const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

function executarComEstado(estado) {
  const root = { innerHTML: '' };
  const context = {
    state: estado,
    brl: valor => `R$ ${Number(valor || 0).toFixed(2)}`,
    document: { getElementById: id => id === 'inicio-app' ? root : null },
    window: {},
    Date,
    Number,
    String
  };
  vm.runInNewContext(fs.readFileSync('js/features/inicio.js', 'utf8'), context);
  context.window.renderInicio();
  return root.innerHTML;
}

test('mostra estado vazio sem inventar indicadores', () => {
  const html = executarComEstado({ ultimoPlanejamento: null });
  assert.match(html, /Seu primeiro planejamento aparecerá aqui/);
  assert.match(html, /Criar primeiro planejamento/);
  assert.doesNotMatch(html, /R\$\s*\d/);
});

test('mostra o resumo salvo do último planejamento', () => {
  const html = executarComEstado({ ultimoPlanejamento: {
    calculadoEm: '2026-12-11T12:00:00.000Z', lucro: 125.5, unidades: 40,
    custo: 74.5, venda: 200, tempo: 120, orcamento: 300,
    tempoDisponivel: 360, objetivo: 'Maior lucro total',
    produtos: [{ nome: 'Brigadeiro', unidades: 40, lucro: 125.5 }], avisos: []
  }});
  assert.match(html, /Resultado mais recente/);
  assert.match(html, /Brigadeiro/);
  assert.match(html, /Maior lucro total/);
  assert.match(html, /Abrir planejamento/);
  assert.match(html, /R\$ 125\.50/);
});

test('escapa nomes e avisos armazenados antes de inserir no painel', () => {
  const html = executarComEstado({ ultimoPlanejamento: {
    calculadoEm: '2026-12-11T12:00:00.000Z', lucro: 0, unidades: 0,
    custo: 0, venda: 0, tempo: 0, orcamento: 10,
    tempoDisponivel: 60, objetivo: '<script>alert(1)</script>',
    produtos: [{ nome: '<img src=x onerror=alert(1)>', unidades: 1, lucro: 0 }],
    avisos: ['<script>não executar</script>']
  }});
  assert.doesNotMatch(html, /<script>/);
  assert.doesNotMatch(html, /<img src=x/);
  assert.match(html, /&lt;script&gt;/);
});
