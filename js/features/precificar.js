const $ = id => document.getElementById(id);
const insumo = id => state.catalogo.find(i => i.id === id);
const custoLinha = it => (+it.qtd || 0) * (insumo(it.insumo)?.preco || 0);
const fld = (k, label, { step = 'any', pre, suf, dica } = {}) => `<div class="campo"><label for="pk-${k}">${label} ${dica ? helpIcon(dica) : ''}</label>
  <div class="in ${suf ? 'suf' : ''}">${pre ? `<span class="pre">${pre}</span>` : ''}<input id="pk-${k}" data-pk="${k}" type="number" min="0" step="${step}" value="${state.prec[k]}" inputmode="decimal">${suf ? `<span class="sf">${suf}</span>` : ''}</div></div>`;
const sec = (k, t, corpo, aberto = false) => `<details class="sec" ${aberto ? 'open' : ''}><summary><span>${t}</span><span class="chip calc" data-sub="${k}" title="Calculado automaticamente">R$ 0,00</span></summary><div class="sec-corpo">${corpo}</div></details>`;

function renderPrec() {
  const p = state.prec;
  $('prec-app').innerHTML = `<div class="prec-grid"><div>
    <section class="card"><h3 class="card-t">Receita</h3>
      <div class="campo"><label for="p-nome">Qual doce?</label><input id="p-nome" data-pk="nome" list="lista-produtos" value="${esc(p.nome)}" placeholder="Escolha ou digite"></div>
      <div class="duas" style="margin-top:.75rem">${fld('rend', 'Unidades que rende', { step: 1, suf: 'un' })}${fld('perda', 'Perdas na produção', { step: 1, suf: '%', dica: 'Sobras, massa que gruda…' })}</div></section>
    <section class="card"><div class="card-cab"><h3 class="card-t">Ingredientes</h3><span class="chip calc" data-sub="ing" title="Calculado automaticamente">R$ 0,00</span>
      <button class="btn soft sm" id="p-gerir"><svg class="ico"><use href="#i-edit"/></svg>Preços</button></div><div id="p-lista"></div></section>
    ${sec('mao', 'Mão de obra', `<div class="duas">${fld('horas', 'Tempo total da receita', { step: 0.5, suf: 'h', dica: 'Tempo total para preparar a receita inteira. Esse valor também é aproveitado no planejamento da produção.' })}${fld('hora', 'Valor da sua hora', { step: 0.5, pre: 'R$' })}</div>`)}
    ${sec('gas', 'Gás', `<div class="duas">${fld('botPreco', 'Preço do botijão', { step: 0.5, pre: 'R$' })}${fld('botKg', 'Peso do botijão', { step: 1, suf: 'kg' })}${fld('gasKgH', 'Consumo do fogão', { step: 0.01, suf: 'kg/h', dica: 'Pese o botijão antes e depois.' })}${fld('gasHoras', 'Horas de fogão/forno', { step: 0.25, suf: 'h' })}</div>`)}
    ${sec('energia', 'Energia elétrica', `<div class="duas">${fld('potW', 'Potência dos aparelhos', { step: 10, suf: 'W', dica: 'Está na etiqueta.' })}${fld('enHoras', 'Horas de uso', { step: 0.25, suf: 'h' })}${fld('tarifa', 'Tarifa da conta de luz', { step: 0.01, pre: 'R$', dica: 'Por kWh.' })}</div>`)}
    ${sec('indireto', 'Custos indiretos', `<div class="duas">${fld('fixosMes', 'Custos fixos por mês', { step: 1, pre: 'R$', dica: 'Aluguel, internet, taxas…' })}${fld('horasMes', 'Horas produzidas no mês', { step: 1, suf: 'h', dica: 'Rateio proporcional às horas.' })}</div>`)}
  </div>
  <aside class="card resumo" aria-live="polite">
    <div class="hero"><span>Preço de venda por unidade</span><strong id="r-preco">—</strong><small id="r-nome"></small></div>
    <div class="resumo-corpo">
      <div><div class="slide-cab"><span>Lucro desejado</span><b id="p-margem-v">${p.margem}%</b></div>
        <input id="p-margem" class="fill-range" type="range" min="0" max="200" step="5" value="${p.margem}" style="--pct:${p.margem / 2}%" aria-label="Lucro desejado em porcentagem sobre o custo"></div>
      <div id="prec-res"></div></div></aside></div><section class="card decisao-preco"><h3 class="card-t">Simular mudança de preço</h3><div class="duas"><div class="campo"><label for="sim-insumo">Ingrediente para simular</label><select id="sim-insumo">${state.catalogo.map(i => `<option value="${i.id}">${esc(i.nome)}</option>`).join('')}</select></div><div class="campo"><label for="sim-aumento">Aumento simulado (%)</label><input id="sim-aumento" type="number" min="0" step="1" value="15"></div></div><div id="sim-resultado" class="nota info">Escolha um ingrediente e informe um aumento para simular.</div><details class="historico-recolhido" id="preco-historico-details"><summary><span><b>Ver evolução dos preços</b><small>Histórico e gráfico dos ingredientes</small></span><span class="historico-abrir">Abrir</span></summary><div class="campo historico-seletor"><label for="historico-insumo">Qual ingrediente deseja acompanhar?</label><select id="historico-insumo">${state.catalogo.map(i => `<option value="${i.id}">${esc(i.nome)}</option>`).join('')}</select></div><div class="historico-grafico"><canvas id="preco-chart" aria-label="Histórico de preços dos ingredientes"></canvas></div><div id="preco-historico"></div></details></section>`;
  renderLista(); resPrec(); renderHistoricoPrec();
  const historicoDetalhes = $('preco-historico-details');
  historicoDetalhes?.addEventListener('toggle', () => { if (historicoDetalhes.open) renderHistoricoPrec(); });
}
function renderLista() {
  const opts = sel => state.catalogo.map(i => `<option value="${i.id}" ${i.id === sel ? 'selected' : ''}>${esc(i.nome)}</option>`).join('');
  $('p-lista').innerHTML = (state.prec.itens.length ? state.prec.itens.map(it => `<div class="ing-row" data-id="${it.id}">
    <select data-k="insumo" aria-label="Ingrediente">${opts(it.insumo)}</select>
    <label class="qtd"><input type="number" data-k="qtd" min="0" step="any" value="${it.qtd}" aria-label="Quantidade" placeholder="Qtd" inputmode="decimal"><span>${esc(insumo(it.insumo)?.un || '')}</span></label>
    <span class="custo-linha">${brl(custoLinha(it))}</span>
    <button class="ib perigo" data-rm="${it.id}" aria-label="Remover ingrediente"><svg class="ico"><use href="#i-x"/></svg></button></div>`).join('')
    : '<div class="vazio"><b>Nenhum ingrediente</b>Toque em “Adicionar ingrediente”.</div>')
    + '<button class="btn ghost sm" id="p-add" style="margin-top:.4rem"><svg class="ico"><use href="#i-plus"/></svg>Adicionar ingrediente</button>';
}
function resPrec() {
  const p = state.prec, falta = [], mk = rend => Calc.precificar({ ...p, rend, itens: p.itens.map(i => ({ qtd: i.qtd, preco: insumo(i.insumo)?.preco })) });
  const sub = mk(+p.rend > 0 ? +p.rend : 1);
  [['ing', sub.ing], ['mao', sub.mao], ['gas', sub.gas], ['energia', sub.energia], ['indireto', sub.indireto]].forEach(([k, v]) => document.querySelectorAll(`[data-sub=${k}]`).forEach(e => e.textContent = brl(v)));
  if (!p.itens.length) falta.push('adicione ao menos um ingrediente');
  if (!(+p.rend > 0)) falta.push('informe quantas unidades a receita rende');
  $('r-nome').textContent = p.nome ? 'para ' + p.nome : '';
  const el = $('prec-res');
  if (falta.length) { $('r-preco').textContent = '—'; el.innerHTML = `<div class="nota aviso">Para calcular: ${falta.join(' e ')}.</div>`; return; }
  const r = mk(+p.rend); $('r-preco').textContent = brl(r.preco);
  const partes = [['Ingredientes', r.ing, '#b0345a'], ['Mão de obra', r.mao, '#d98a3d'], ['Gás', r.gas, '#c9b037'], ['Energia', r.energia, '#3f7cac'], ['Indiretos', r.indireto, '#7b5ea7']];
  el.innerHTML = `<div class="stats"><div class="stat"><small>Custo por unidade</small><b>${brl(r.custoUn)}</b></div><div class="stat"><small>Lucro por unidade</small><b>${brl(r.lucroUn)}</b></div><div class="stat"><small>Unid. vendáveis</small><b>${r.vend.toFixed(1).replace('.', ',')}</b></div></div>
  <div style="margin-top:.9rem"><div class="stack" role="img" aria-label="Composição do custo">${partes.map(([n, v, c]) => `<span style="width:${r.total ? v / r.total * 100 : 0}%;background:${c}"></span>`).join('')}</div>
  <div style="margin-top:.5rem">${partes.filter(x => x[1] > 0).map(([n, v, c]) => `<div class="linha-m"><span><i class="dot" style="background:${c}"></i>${n}</span><b>${brl(v)} <small>${(v / r.total * 100).toFixed(0)}%</small></b></div>`).join('')}
  <div class="linha-m"><span>Custo total da receita</span><b>${brl(r.total)}</b></div>
  <div class="linha-m"><span>Lucro da receita toda</span><b>${brl(r.lucroUn * r.vend)}</b></div></div></div>
  ${r.pe ? `<div class="nota ok" style="margin-top:.8rem">Para cobrir os custos fixos, venda cerca de <b>${r.pe} unidades por mês</b> deste doce.</div>` : ''}`;
}
// ---- gerenciar ingredientes (diálogo) ----
const UNIDADES = ['kg', 'g', 'L', 'ml', 'un', 'dúzia', 'lata', 'caixa', 'pacote'];
const selUn = (v, attrs) => `<select ${attrs} aria-label="Unidade">${[...new Set([...UNIDADES, v])].map(u => `<option ${u === v ? 'selected' : ''}>${esc(u)}</option>`).join('')}</select>`;
function abrirCat() {
  let d = $('dlg-cat');
  if (!d) { d = document.createElement('dialog'); d.id = 'dlg-cat'; document.body.appendChild(d); ligarCat(d); }
  desenharCat(d); d.showModal();
}
function desenharCat(d) {
  d.innerHTML = `<div class="dlg-h"><h3>Ingredientes e preços</h3><p>Mudou o preço no mercado? Altere aqui: todas as receitas se atualizam na hora.</p></div>
  <div class="dlg-b"><div class="cat-head"><span>Ingrediente</span><span>Unidade</span><span>Preço</span><span></span></div>
  ${state.catalogo.map(i => `<div class="cat-row" data-cat="${i.id}"><input class="nome" data-cn value="${esc(i.nome)}" aria-label="Nome">${selUn(i.un, 'data-cu')}
    <div class="preco-in"><span>R$</span><input type="number" min="0" step="0.01" data-cp data-old="${i.preco}" value="${i.preco}" aria-label="Preço" inputmode="decimal"></div>
    <button class="ib perigo" data-del="${i.id}" aria-label="Excluir ${esc(i.nome)}"><svg class="ico"><use href="#i-x"/></svg></button></div>`).join('')}</div>
  <div class="dlg-f"><b>Novo ingrediente</b><div class="cat-row"><input id="cn-nome" class="nome" placeholder="Nome" aria-label="Nome do novo ingrediente">${selUn('un', 'id="cn-un"')}
    <div class="preco-in"><span>R$</span><input id="cn-preco" type="number" min="0" step="0.01" placeholder="0,00" aria-label="Preço do novo ingrediente" inputmode="decimal"></div><span></span></div>
    <div class="dlg-acoes"><button class="btn ghost" id="cn-add">+ Adicionar</button><button class="btn" id="cn-fim">Pronto</button></div></div>`;
}
function ligarCat(d) {
  d.addEventListener('input', e => {
    const row = e.target.closest('[data-cat]'); if (!row) return; const i = insumo(row.dataset.cat), t = e.target;
    if ('cn' in t.dataset) i.nome = t.value; else if ('cu' in t.dataset) i.un = t.value; else if ('cp' in t.dataset) i.preco = +t.value || 0;
    save(); renderLista(); resPrec();
  });
  d.addEventListener('change', e => {
    if (!e.target.matches('[data-cp]')) return;
    const row = e.target.closest('[data-cat]'), item = insumo(row.dataset.cat), anterior = +(e.target.dataset.old || 0), atual = +e.target.value || 0;
    if (item && anterior !== atual) {
      state.historicoPrecos ||= [];
      state.historicoPrecos.push({ id: item.id, nome: item.nome, anterior, atual, data: new Date().toISOString() });
      e.target.dataset.old = atual;
      save(); renderHistoricoPrec(); toast('Alteração de preço registrada');
    }
  });
  d.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'cn-fim') return d.close();
    if (b.dataset.del) { const item = insumo(b.dataset.del); const ok = await showAppDialog({ title: 'Excluir ingrediente?', message: `Deseja excluir ${item?.nome || 'este ingrediente'}? Ele também será retirado da receita atual.`, confirmText: 'Excluir', cancelText: 'Cancelar', danger: true }); if (!ok) return; state.catalogo = state.catalogo.filter(i => i.id !== b.dataset.del); state.prec.itens = state.prec.itens.filter(i => i.insumo !== b.dataset.del); }
    else if (b.id === 'cn-add') {
      const nome = $('cn-nome').value.trim(); if (!nome) return toast('Digite o nome do ingrediente');
      state.catalogo.push({ id: uid(), nome, un: $('cn-un').value, preco: +$('cn-preco').value || 0 });
    } else return;
    save(); desenharCat(d); renderLista(); resPrec();
  });
}

let precoChart;
function renderHistoricoPrec() {
  const hist = (state.historicoPrecos || []).slice().sort((a,b) => new Date(a.data)-new Date(b.data));
  const box = $('preco-historico'); if (!box) return;
  box.innerHTML = hist.length ? `<h4 style="margin:.8rem 0 .4rem">Alterações registradas</h4><div class="historico-lista">${hist.slice().reverse().slice(0,12).map(h => `<div class="linha-m"><span>${esc(h.nome)} <small>${new Date(h.data).toLocaleDateString('pt-BR')}</small></span><b>${brl(h.anterior)} → ${brl(h.atual)}</b></div>`).join('')}</div>` : '<div class="vazio"><b>Nenhuma alteração registrada</b>Quando você mudar o preço de um ingrediente, a alteração aparecerá aqui.</div>';
  const detalhes = $('preco-historico-details');
  const canvas = $('preco-chart');
  if (!canvas || !detalhes?.open) return;
  if (precoChart) { precoChart.destroy(); precoChart = null; }
  const selected = $('historico-insumo')?.value;
  const item = state.catalogo.find(i => i.id === selected);
  const dados = hist.filter(h => h.id === selected);
  let vazio = canvas.parentElement.querySelector('.chart-empty');
  if (dados.length && window.Chart) {
    canvas.style.display = 'block'; if (vazio) vazio.remove();
    precoChart = new Chart(canvas, { type:'line', data:{ labels:dados.map(h=>new Date(h.data).toLocaleDateString('pt-BR')), datasets:[{label:`Preço de ${item?.nome || 'ingrediente'}`,data:dados.map(h=>h.atual),tension:.25,borderWidth:2}]}, options:{responsive:true,maintainAspectRatio:false,plugins:{legend:{display:true}},scales:{y:{beginAtZero:false}}} });
  } else {
    canvas.style.display = 'none';
    if (!vazio) { vazio = document.createElement('div'); vazio.className='dica chart-empty'; canvas.parentElement.appendChild(vazio); }
    vazio.textContent = item ? `Ainda não há alterações registradas para ${item.nome}.` : 'O gráfico aparecerá depois que houver alterações de preços registradas.';
  }
}

function simularPreco() {
  const box = $('sim-resultado'); if (!box) return;
  const id = $('sim-insumo')?.value, aumento = Math.max(0, +$('sim-aumento')?.value || 0), item = state.catalogo.find(i=>i.id===id), p = state.prec;
  if (!item || !p.itens.length || !(+p.rend > 0)) { box.className='nota aviso'; box.textContent='Para simular, cadastre uma receita com ingredientes e informe quantas unidades ela rende.'; return; }
  const atual = Calc.precificar({...p, rend:+p.rend, itens:p.itens.map(i=>({qtd:i.qtd,preco:state.catalogo.find(x=>x.id===i.insumo)?.preco||0}))});
  const qtd = p.itens.filter(i=>i.insumo===id).reduce((s,i)=>s+(+i.qtd||0),0);
  if (!atual || !qtd) { box.className='nota aviso'; box.textContent='Este ingrediente não está sendo usado na receita atual.'; return; }
  const acrescimo = qtd * item.preco * aumento/100 / atual.vend, novoCusto = atual.custoUn + acrescimo, precoNecessario = novoCusto * (1 + (+p.margem||0)/100), margemAtual = atual.preco > 0 ? (atual.preco-novoCusto)/atual.preco*100 : 0, lucroAbsorvido = acrescimo;
  box.className='nota info';
  box.innerHTML = `<b>Se ${esc(item.nome)} subir ${fmtPct(aumento)}:</b><div class="linha-m"><span>Novo custo por unidade</span><b>${brl(novoCusto)}</b></div><div class="linha-m"><span>Novo preço para manter o acréscimo de ${p.margem}% sobre o custo</span><b>${brl(precoNecessario)}</b></div><div class="linha-m"><span>Lucro perdido por unidade se mantiver o preço atual</span><b>${brl(lucroAbsorvido)}</b></div><div class="linha-m"><span>Margem sobre a venda, mantendo o preço</span><b>${margemAtual.toFixed(1).replace('.',',')}%</b></div>`;
}
const fmtPct = n => `${Number(n).toLocaleString('pt-BR',{maximumFractionDigits:1})}%`;

(() => {
  const r = $('prec-app');
  r.addEventListener('input', e => {
    const t = e.target, row = t.closest('[data-id]');
    if (t.id === 'sim-aumento' || t.id === 'sim-insumo') { simularPreco(); return; }
    if (t.id === 'p-margem') { state.prec.margem = +t.value; t.style.setProperty('--pct', t.value / 2 + '%'); $('p-margem-v').textContent = t.value + '%'; }
    else if (t.dataset.pk) state.prec[t.dataset.pk] = t.value;
    else if (row && t.dataset.k === 'qtd') { const it = state.prec.itens.find(i => i.id === row.dataset.id); it.qtd = t.value; row.querySelector('.custo-linha').textContent = brl(custoLinha(it)); }
    else return;
    save(); resPrec();
  });
  r.addEventListener('change', e => {
    if (e.target.id === 'sim-insumo') { simularPreco(); return; }
    if (e.target.id === 'historico-insumo') { renderHistoricoPrec(); return; }
    const row = e.target.closest('[data-id]');
    if (row && e.target.dataset.k === 'insumo') { state.prec.itens.find(i => i.id === row.dataset.id).insumo = e.target.value; save(); renderLista(); resPrec(); }
  });
  r.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'p-gerir') return abrirCat();
    if (b.id === 'p-add') state.prec.itens.push({ id: uid(), insumo: state.catalogo[0]?.id, qtd: '' });
    else if (b.dataset.rm) state.prec.itens = state.prec.itens.filter(i => i.id !== b.dataset.rm);
    else return;
    save(); renderLista(); resPrec();
  });
})();
