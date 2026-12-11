/* ===== INICIALIZAÇÃO, EXEMPLOS E "LIMPAR" ===== */

// Dados de demonstração de cada módulo (botão "Exemplo")
const EXEMPLOS = {
  prec: () => {
    const idDe = nome => state.catalogo.find(i => i.nome === nome).id;
    const receita = [['Farinha de trigo', 0.5], ['Açúcar', 0.4], ['Ovos', 4], ['Manteiga', 0.2], ['Chocolate em pó', 0.15], ['Leite condensado', 1]];
    state.prec = {
      ...estadoInicial().prec,
      nome: 'Bolo de chocolate', rend: 20, perda: 5, horas: 3, hora: 15,
      botPreco: 110, gasKgH: 0.2, gasHoras: 1.5, potW: 1500, enHoras: 1, tarifa: 0.9, fixosMes: 400, horasMes: 120,
      itens: receita.map(([nome, qtd]) => ({ id: uid(), insumo: idDe(nome), qtd }))
    };
  },
  ent: () => {
    const clientes = [
      ['Maria Souza', 'Rua das Flores, 120', 'Portão azul', -6.0480, -37.0260],
      ['João Lima', 'Av. Central, 45', '', -6.0290, -37.0300],
      ['Ana Paula', 'Rua do Comércio, 300', 'Ligar ao chegar', -6.0200, -37.0050]
    ];
    state.ent = {
      ...estadoInicial().ent,
      origem: { lat: -6.0345, lng: -37.0092, endereco: 'Doceria — Centro' },
      paradas: clientes.map(([cliente, endereco, obs, lat, lng]) => ({ id: uid(), cliente, endereco, obs, lat, lng })),
      veic: { kmL: 10, comb: 6.2, outros: 0.4, horaEnt: 15, margem: 30 }
    };
  }
};

function renderTudo() {
  // Cada módulo é inicializado isoladamente: uma falha em Precificar ou Entregar
  // não pode impedir que Planejar produção seja renderizado e receba seus eventos.
  try { renderPrec(); }
  catch (e) {
    console.error('Falha ao inicializar Precificar:', e);
    const alvo = document.getElementById('prec-app');
    if (alvo) alvo.innerHTML = '<div class="nota erro">Não foi possível abrir Precificar. Os outros módulos continuarão disponíveis.</div>';
  }
  try { renderEnt(); }
  catch (e) {
    console.error('Módulo de entregas indisponível:', e);
    const alvo = document.getElementById('ent-app');
    if (alvo) alvo.innerHTML = '<div class="nota aviso">O mapa não pôde ser carregado. Confira sua conexão com a internet e recarregue a página. Os outros módulos continuam disponíveis.</div>';
  }
  try { window.renderProducao?.(); }
  catch (e) {
    console.error('Falha ao inicializar Planejar produção:', e);
    const alvo = document.getElementById('producao-app');
    if (alvo) alvo.innerHTML = `<div class="nota erro"><b>Não foi possível iniciar o planejamento.</b><br>${String(e?.message || 'Ocorreu um erro ao preparar os campos.').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;'}[c]))}</div>`;
  }
  try { window.renderInstitucional?.(); }
  catch (e) { console.error('Falha ao inicializar conteúdo institucional:', e); }
  try { window.renderInicio?.(); }
  catch (e) { console.error('Falha ao inicializar a tela inicial:', e); }
}

document.getElementById('lista-produtos').innerHTML = PRODUTOS_SUGERIDOS.map(p => `<option value="${p}">`).join('');

document.querySelectorAll('[data-exemplo]').forEach(botao => botao.onclick = async () => {
  const ok = await showAppDialog({ title: 'Carregar exemplo?', message: 'Os dados atuais deste módulo serão substituídos pelos dados de demonstração. Deseja continuar?', confirmText: 'Carregar exemplo', cancelText: 'Voltar' });
  if (!ok) return;
  EXEMPLOS[botao.dataset.exemplo]();
  save(); renderTudo(); toast('Exemplo carregado');
});

document.querySelectorAll('[data-limpar]').forEach(botao => botao.onclick = async () => {
  const modulo = botao.dataset.limpar;
  const nomes = { prec: 'precificação', ent: 'entregas' };
  const ok = await showAppDialog({ title: 'Limpar informações?', message: `Deseja apagar os dados de ${nomes[modulo] || 'este módulo'}? Essa ação não pode ser desfeita.`, confirmText: 'Limpar dados', cancelText: 'Cancelar', danger: true });
  if (!ok) return;
  const novo = estadoInicial()[modulo];
  if (modulo === 'ent') novo.veic = state.ent.veic;   // mantém os custos do veículo já preenchidos
  state[modulo] = novo;
  save(); renderTudo(); toast('Informações limpas');
});

renderTudo();

