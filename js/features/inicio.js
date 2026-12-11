/* Painel inicial: apresenta apenas resultados reais do último planejamento calculado. */
(() => {
  const $ = id => document.getElementById(id);
  const dinheiro = valor => brl(Number(valor || 0));
  const numero = valor => Number(valor || 0).toLocaleString('pt-BR', { maximumFractionDigits: 2 });
  const dataHora = valor => {
    const data = new Date(valor);
    if (Number.isNaN(data.getTime())) return 'Data não disponível';
    return data.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
  };
  const escapar = valor => String(valor ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));

  function renderInicio() {
    const root = $('inicio-app');
    if (!root) return;
    const plano = state.ultimoPlanejamento;
    const saudacao = new Date().getHours() < 12 ? 'Bom dia' : new Date().getHours() < 18 ? 'Boa tarde' : 'Boa noite';

    if (!plano) {
      root.innerHTML = `
        <section class="inicio-boas-vindas">
          <div class="inicio-kicker">SADoceria · Apoio à decisão</div>
          <h2 id="inicio-titulo">${saudacao}!</h2>
          <p>Organize a produção, calcule preços e planeje entregas em um só lugar.</p>
          <span class="inicio-status"><i></i> Seus dados ficam salvos neste navegador</span>
        </section>
        <section class="inicio-vazio card">
          <div class="inicio-vazio-icone" aria-hidden="true"><svg class="ico"><use href="#i-chef"/></svg></div>
          <div><span class="inicio-etiqueta">Seu espaço de planejamento</span><h3>Seu primeiro planejamento aparecerá aqui</h3><p>Quando você calcular o mix de produção, o resumo com lucro estimado, quantidade, orçamento e tempo utilizados ficará disponível nesta tela.</p></div>
          <button class="btn" type="button" data-tab="priorizar">Criar primeiro planejamento</button>
        </section>
        ${atalhosHTML()}`;
      return;
    }

    const avisos = Array.isArray(plano.avisos) ? plano.avisos : [];
    const produtos = Array.isArray(plano.produtos) ? plano.produtos : [];
    root.innerHTML = `
      <section class="inicio-boas-vindas inicio-com-plano">
        <div><div class="inicio-kicker">SADoceria · Painel de acompanhamento</div><h2 id="inicio-titulo">${saudacao}!</h2><p>Aqui está o resumo do último planejamento calculado.</p></div>
        <div class="inicio-atualizacao"><span>Última atualização</span><b>${dataHora(plano.calculadoEm)}</b><small>Salvo neste navegador</small></div>
      </section>
      <section class="inicio-resumo">
        <div class="inicio-resumo-cab"><div><span class="inicio-etiqueta">Visão geral</span><h3>Resultado mais recente</h3></div><span class="inicio-objetivo">${escapar(plano.objetivo || 'Planejamento de produção')}</span></div>
        <div class="inicio-indicadores">
          <article class="inicio-indicador inicio-indicador-lucro"><span>Lucro estimado</span><strong>${dinheiro(plano.lucro)}</strong><small>Vendas menos custos</small></article>
          <article class="inicio-indicador"><span>Produção planejada</span><strong>${numero(plano.unidades)} <small>un.</small></strong><small>${numero(produtos.length)} produto(s) no plano</small></article>
          <article class="inicio-indicador"><span>Orçamento utilizado</span><strong>${dinheiro(plano.custo)}</strong><small>De ${dinheiro(plano.orcamento)} disponíveis</small></article>
          <article class="inicio-indicador"><span>Tempo utilizado</span><strong>${numero(Number(plano.tempo || 0) / 60)} <small>h</small></strong><small>De ${numero(Number(plano.tempoDisponivel || 0) / 60)} h disponíveis</small></article>
        </div>
        ${produtos.length ? `<div class="inicio-produtos"><div class="inicio-lista-cab"><b>Produtos incluídos</b><span>Último cálculo</span></div>${produtos.slice(0,4).map(p=>`<div class="inicio-produto"><span>${escapar(p.nome)}</span><b>${numero(p.unidades)} un.</b><small>${dinheiro(p.lucro)} de lucro</small></div>`).join('')}${produtos.length>4?`<p class="inicio-mais-produtos">E mais ${produtos.length-4} produto(s) no planejamento.</p>`:''}</div>` : '<p class="inicio-sem-producao">O cálculo foi concluído, mas não recomendou a produção de unidades com os limites informados.</p>'}
        ${avisos.length ? `<div class="inicio-avisos"><b>Itens para revisar</b><ul>${avisos.map(a=>`<li>${escapar(a)}</li>`).join('')}</ul></div>` : '<p class="inicio-sem-avisos">Nenhum aviso foi registrado no último cálculo.</p>'}
        <div class="inicio-acoes"><button class="btn" type="button" data-tab="priorizar">Abrir planejamento</button><span>Você pode ajustar os dados e calcular um novo plano a qualquer momento.</span></div>
      </section>
      ${atalhosHTML()}`;
  }

  function atalhosHTML() {
    return `<section class="inicio-atalhos"><div class="inicio-secao-cab"><div><span class="inicio-etiqueta">Ferramentas</span><h3>O que deseja fazer?</h3></div></div><div class="inicio-atalhos-grid">
      <button class="inicio-atalho" type="button" data-tab="priorizar"><span class="inicio-atalho-icone"><svg class="ico"><use href="#i-chef"/></svg></span><span><b>Planejar produção</b><small>Defina produtos, recursos e o objetivo do planejamento.</small></span><span class="inicio-seta" aria-hidden="true">›</span></button>
      <button class="inicio-atalho" type="button" data-tab="preco"><span class="inicio-atalho-icone"><svg class="ico"><use href="#i-tag"/></svg></span><span><b>Precificar</b><small>Calcule custos e encontre um preço de venda.</small></span><span class="inicio-seta" aria-hidden="true">›</span></button>
      <button class="inicio-atalho" type="button" data-tab="entrega"><span class="inicio-atalho-icone"><svg class="ico"><use href="#i-truck"/></svg></span><span><b>Entregar</b><small>Organize clientes e visualize uma rota de entregas.</small></span><span class="inicio-seta" aria-hidden="true">›</span></button>
    </div></section>`;
  }

  window.renderInicio = renderInicio;
})();
