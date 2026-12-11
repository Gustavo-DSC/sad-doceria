/* Mix de produção com receitas completas e otimização inteira via javascript-lp-solver. */
(() => {
  const $ = id => document.getElementById(id), P = () => state.producao, catalogo = () => state.catalogo || [];
  const fmt = n => Number(n || 0).toLocaleString('pt-BR', { maximumFractionDigits: 2 });
  const money = n => brl(Number(n || 0)), num = v => Number(v || 0);
  const objetivos = {
    lucro: { nome: 'Maior lucro total', ajuda: 'Maximiza o lucro financeiro total estimado, respeitando os mínimos, a demanda e os recursos disponíveis.' },
    equilibrado: { nome: 'Equilibrar lucro e procura', ajuda: 'Combina a rentabilidade de cada receita com a procura que você avaliou. Você escolhe quanto a procura pesa no cálculo.' },
    eficiencia: { nome: 'Favorecer produtos com maior lucro por hora', ajuda: 'Atribui maior pontuação às receitas com mais lucro estimado por hora de preparo. Isso não é a divisão do lucro total do plano pelo tempo total; o lucro financeiro total do plano também é apresentado.' },
    volume: { nome: 'Maior quantidade de unidades', ajuda: 'Favorece produzir mais unidades, respeitando orçamento, tempo, estoque e demanda.' },
    preferencia: { nome: 'Preferência dos clientes', ajuda: 'Favorece os doces que você avaliar como mais procurados, usando sua nota de 1 a 5.' }
  };
  const novoProduto = () => ({ id: uid(), nome: '', preco: '', custoReceita: '', rendimento: '', tempoReceita: '', minimo: 1, demanda: '', preferencia: 3, consumos: [], origem: 'manual' });

  function normalizar() {
    P().produtos ||= []; P().estoques ||= {};
    if (!objetivos[P().objetivo]) P().objetivo = 'lucro';
    if (P().pesoProcura == null) P().pesoProcura = 40;
    P().produtos.forEach(x => {
      if (x.custoReceita == null) { x.rendimento = num(x.rendimento) || 1; x.custoReceita = num(x.custo) * x.rendimento; }
      if (x.tempoReceita == null) x.tempoReceita = num(x.minutos) * (num(x.rendimento) || 1);
      if (!(num(x.rendimento) > 0)) x.rendimento = 1;
      if (x.minimo == null) x.minimo = 1;
      if (x.preferencia == null) x.preferencia = 3;
      x.consumos ||= [];
    });
  }
  const help = t => `<button type="button" class="ajuda-btn" data-help="${esc(t)}" aria-label="Ajuda" title="Ver explicação">?</button>`;
  function stepper(label, key, value, step, placeholder, unit = '', tip = '', min = 0) {
    return `<div class="campo prod-campo"><label>${label} ${tip ? help(tip) : ''}</label><div class="prod-stepper"><button type="button" data-prod-step="${key}" data-dir="-1" data-step="${step}" aria-label="Diminuir ${label}">−</button><input type="number" min="${min}" step="${step}" data-prod-campo="${key}" value="${value ?? ''}" placeholder="${placeholder}" inputmode="decimal" aria-label="${label}"><button type="button" data-prod-step="${key}" data-dir="1" data-step="${step}" aria-label="Aumentar ${label}">+</button>${unit ? `<span class="prod-unidade">${unit}</span>` : ''}</div></div>`;
  }
  function globalStepper(label, id, value, step, unit, tip) {
    return `<div class="campo"><label for="${id}">${label} ${help(tip)}</label><div class="prod-stepper"><button type="button" data-global-step="${id}" data-dir="-1" data-step="${step}" aria-label="Diminuir ${label}">−</button><input id="${id}" type="number" min="0" step="${step}" value="${value}" inputmode="decimal" data-config="${id}"><button type="button" data-global-step="${id}" data-dir="1" data-step="${step}" aria-label="Aumentar ${label}">+</button><span class="prod-unidade">${unit}</span></div></div>`;
  }
  function receitaAtual() {
    const p = state.prec || {};
    if (!p.nome?.trim() || !(num(p.rend) > 0) || !p.itens?.length || !p.itens.some(i => num(i.qtd) > 0 && catalogo().some(c => c.id === i.insumo))) return { ok: false };
    const r = Calc.precificar({ ...p, rend: num(p.rend), itens: p.itens.map(i => ({ qtd: i.qtd, preco: catalogo().find(c => c.id === i.insumo)?.preco || 0 })) });
    if (!r || !(r.vend > 0)) return { ok: false };
    const rendimento = Math.max(1, Math.floor(r.vend));
    return { ok: true, nome: p.nome.trim(), custoReceita: r.total, rendimento, tempoReceita: num(p.horas) * 60, preco: (r.total / rendimento) * (1 + num(p.margem) / 100), consumos: p.itens.filter(i => num(i.qtd) > 0).map(i => ({ insumo: i.insumo, qtd: num(i.qtd) / rendimento })) };
  }
  function renderProducao() {
    const root = $('producao-app'); if (!root) return; normalizar(); const p = P();
    root.innerHTML = `<div class="prod-topline"><span class="prod-etapa">Planejamento do dia</span><span class="prod-topline-ajuda">Use os <b>?</b> para entender cada escolha.</span></div><div class="producao-grid"><div class="pilha prod-coluna">
      <section class="card prod-card"><div class="card-cab"><h3 class="card-t">Seus recursos</h3></div><div class="duas prod-recursos">${globalStepper('Dinheiro disponível','prod-orcamento',p.orcamento,10,'R$','Quanto você pode gastar para preparar as receitas? Cada toque altera R$ 10.')}${globalStepper('Tempo disponível','prod-horas',(num(p.minutos)/60).toFixed(1),.5,'horas','Quanto tempo você tem para preparar as receitas? Cada toque altera meia hora.')}</div>
      <div class="prod-objetivo campo"><label for="prod-objetivo">O que você quer priorizar? ${help('Você escolhe o objetivo do cálculo. O sistema sempre mostra também o lucro financeiro estimado para comparar.')}</label><select id="prod-objetivo">${Object.entries(objetivos).map(([k,v])=>`<option value="${k}" ${p.objetivo===k?'selected':''}>${v.nome}</option>`).join('')}</select><small id="prod-objetivo-ajuda">${objetivos[p.objetivo].ajuda}</small><div class="prod-peso-procura" id="prod-peso-wrap" style="display:${p.objetivo==='equilibrado'?'block':'none'}"><label for="prod-peso-procura">Importância da procura: <b id="prod-peso-valor">${num(p.pesoProcura)}%</b></label><input id="prod-peso-procura" type="range" min="0" max="100" step="5" value="${num(p.pesoProcura)}"><small>O restante peso fica com a rentabilidade.</small></div></div></section>
      <section class="card prod-card"><div class="card-cab prod-card-cab"><div><h3 class="card-t">Produtos que pretende fazer</h3><p class="prod-subtitulo">Defina o mínimo que deseja produzir e quanto acredita que consegue vender.</p></div><div class="prod-acoes"><button class="btn soft sm" id="prod-importar" title="Usar os dados da receita atual em Precificar">＋ Importar receita</button><button class="btn ghost sm" id="prod-add">＋ Novo doce</button></div></div><div id="prod-lista">${p.produtos.length?p.produtos.map(produtoHTML).join(''):'<div class="prod-vazio"><span class="prod-vazio-icone">＋</span><b>Nenhum produto adicionado</b><span>Importe sua receita de Precificar ou cadastre um doce.</span></div>'}</div></section>
      <details class="card prod-avancado"><summary><b>Limites de ingredientes (opcional)</b><span>Configurar estoque</span></summary><div class="prod-estoques" id="prod-estoques">${renderEstoques()}</div></details><button type="button" class="btn block prod-calcular" id="prod-calcular">Calcular meu plano</button></div>
      <aside class="card resumo prod-resultado" id="prod-resultado" aria-live="polite"><div class="prod-resultado-vazio"><span class="prod-vazio-icone">✦</span><b>Seu plano aparecerá aqui</b><span>Adicione os produtos e escolha o que deseja priorizar.</span></div></aside></div>`;
    bind();
  }
  function produtoHTML(x) {
    const y = Math.max(1,num(x.rendimento)), custoU = num(x.custoReceita)/y, tempoU = num(x.tempoReceita)/y, lucroU = num(x.preco)-custoU, imported=x.origem==='precificar';
    const ingredientes=(x.consumos||[]).map(c=>{const i=catalogo().find(z=>z.id===c.insumo);return i?`${esc(i.nome)}: ${fmt(c.qtd*y)} ${esc(i.un)}`:''}).filter(Boolean);
    return `<article class="produto-planejamento" data-produto="${x.id}"><div class="produto-cabecalho"><div class="produto-identidade"><span class="produto-mini-icone">${esc((x.nome||'D').trim().charAt(0).toUpperCase())}</span><div class="produto-titulo"><h4>${esc(x.nome||'Novo doce')}</h4><span class="produto-origem ${imported?'importado':''}">${imported?'Importado de Precificar':'Cadastro manual'}</span></div></div><button class="ib perigo" data-prod-remover="${x.id}" title="Remover produto" aria-label="Remover ${esc(x.nome||'produto')}">×</button></div>
      <div class="campo prod-nome"><label>Nome do doce</label><input data-prod-campo="nome" value="${esc(x.nome)}" placeholder="Ex.: Brigadeiro" aria-label="Nome do doce"></div>
      <div class="prod-form-grid">${stepper('Custo total da receita','custoReceita',x.custoReceita,1,'0,00','R$','Quanto custa preparar a receita inteira.')}${stepper('Unidades por receita','rendimento',x.rendimento,1,'Ex.: 20','un','Quantas unidades prontas uma receita produz.')}${stepper('Tempo total da receita','tempoHoras',(num(x.tempoReceita)/60)||'',.25,'Ex.: 1,5','horas','Tempo para preparar a receita inteira. O sistema considera receitas completas.')}${stepper('Preço de venda por unidade','preco',x.preco,.5,'0,00','R$','Por quanto você vende uma unidade?')}</div>
      <div class="prod-demanda-grid">${stepper('Mínimo que quero produzir','minimo',x.minimo??1,1,'Ex.: 20','un','Quantidade mínima desejada. Como a produção é feita em receitas completas, uma receita que rende 20 unidades exige produzir 20 mesmo que o mínimo informado seja 1.',0)}${stepper('Máximo que espero vender','demanda',x.demanda,1,'Sem limite','un','Estimativa de quantas unidades acredita que consegue vender. Preencha para evitar recomendações acima da procura esperada.')}<div class="campo prod-campo"><label>Procura dos clientes ${help("Avalie de 1 a 5 com base nas vendas anteriores, encomendas ou no que seus clientes costumam pedir. Essa nota influencia os modos Preferência dos clientes e Equilibrar lucro e procura.")}</label><select data-prod-campo="preferencia" aria-label="Preferência dos clientes"><option value="1" ${num(x.preferencia)===1?'selected':''}>1 — Baixa</option><option value="2" ${num(x.preferencia)===2?'selected':''}>2 — Abaixo da média</option><option value="3" ${num(x.preferencia)===3?'selected':''}>3 — Média</option><option value="4" ${num(x.preferencia)===4?'selected':''}>4 — Alta</option><option value="5" ${num(x.preferencia)===5?'selected':''}>5 — Muito alta</option></select></div></div>
      <div class="produto-indicadores"><div><span>Custo por unidade</span><b>${money(custoU)}</b></div><div><span>Tempo por unidade</span><b>${fmt(tempoU)} min</b></div><div class="${lucroU>0?'positivo':'negativo'}"><span>Lucro por unidade</span><b>${money(lucroU)}</b></div></div>${ingredientes.length?`<details class="prod-ingredientes"><summary>Ingredientes desta receita</summary><p>${ingredientes.join(' · ')}</p></details>`:''}</article>`;
  }
  function renderEstoques() {
    const usados=new Set(P().produtos.flatMap(p=>(p.consumos||[]).map(c=>c.insumo).filter(Boolean))), lista=catalogo().filter(i=>usados.has(i.id));
    if(!lista.length)return '<p class="prod-estoque-vazio">Os ingredientes importados das receitas aparecerão aqui automaticamente.</p>';
    return `<div class="prod-estoque-lista">${lista.map(i=>`<label class="campo estoque-item"><span>${esc(i.nome)} <small>(${esc(i.un)})</small></span><div class="prod-stepper"><button type="button" data-stock-step="${i.id}" data-dir="-1" aria-label="Diminuir ${esc(i.nome)}">−</button><input type="number" min="0" step="100" data-estoque="${i.id}" value="${P().estoques[i.id]??''}" placeholder="Sem limite" aria-label="Estoque de ${esc(i.nome)}"><button type="button" data-stock-step="${i.id}" data-dir="1" aria-label="Aumentar ${esc(i.nome)}">+</button></div></label>`).join('')}</div>`;
  }
  function bind() {
    const root=$('producao-app');
    root.oninput=e=>{const t=e.target,card=t.closest('[data-produto]');
      if(t.id==='prod-peso-procura'){P().pesoProcura=num(t.value);$('prod-peso-valor').textContent=`${num(t.value)}%`;save();return}
      if(t.dataset.config){if(t.dataset.config==='prod-orcamento')P().orcamento=Math.max(0,num(t.value));if(t.dataset.config==='prod-horas')P().minutos=Math.max(0,num(t.value)*60)}
      else if(t.dataset.estoque)P().estoques[t.dataset.estoque]=t.value===''?'':Math.max(0,num(t.value));
      else if(card&&t.dataset.prodCampo){const prod=P().produtos.find(x=>x.id===card.dataset.produto),key=t.dataset.prodCampo;if(key==='nome')prod.nome=t.value;else if(key==='tempoHoras')prod.tempoReceita=t.value===''?'':Math.max(0,num(t.value)*60);else if(key==='preferencia')prod.preferencia=Math.min(5,Math.max(1,num(t.value)||3));else prod[key]=t.value===''?'':Math.max(0,num(t.value));atualizarIndicadores(card,prod);if(key==='nome')card.querySelector('.produto-titulo h4').textContent=t.value||'Novo doce'}save()};
    root.onchange=e=>{if(e.target.id==='prod-objetivo'){P().objetivo=objetivos[e.target.value]?e.target.value:'lucro';$('prod-objetivo-ajuda').textContent=objetivos[P().objetivo].ajuda;$('prod-peso-wrap').style.display=P().objetivo==='equilibrado'?'block':'none';save()}else if(e.target.dataset.prodCampo==='preferencia'){const card=e.target.closest('[data-produto]'),prod=P().produtos.find(x=>x.id===card?.dataset.produto);if(prod){prod.preferencia=Math.min(5,Math.max(1,num(e.target.value)||3));save()}}};
    root.onclick=async e=>{const b=e.target.closest('button');if(!b)return;
      if(b.dataset.prodStep){const card=b.closest('[data-produto]'),input=card?.querySelector(`[data-prod-campo="${b.dataset.prodStep}"]`);if(!input)return;const step=num(b.dataset.step)||1;input.value=Math.max(num(input.min),num(input.value)+num(b.dataset.dir)*step);input.dispatchEvent(new Event('input',{bubbles:true}))}
      else if(b.dataset.globalStep){const input=$(b.dataset.globalStep);if(!input)return;input.value=Math.max(0,num(input.value)+num(b.dataset.dir)*num(b.dataset.step));input.dispatchEvent(new Event('input',{bubbles:true}))}
      else if(b.dataset.stockStep){const input=root.querySelector(`[data-estoque="${b.dataset.stockStep}"]`);if(!input)return;input.value=Math.max(0,num(input.value)+num(b.dataset.dir)*100);input.dispatchEvent(new Event('input',{bubbles:true}))}
      else if(b.id==='prod-add'){P().produtos.push(novoProduto());save();renderProducao();root.querySelector('.produto-planejamento:last-child input')?.focus()}
      else if(b.id==='prod-importar')importarReceita();
      else if(b.dataset.prodRemover){const produto=P().produtos.find(x=>x.id===b.dataset.prodRemover);if(await showAppDialog({title:'Remover produto?',message:`Deseja retirar ${produto?.nome||'este produto'} do planejamento?`,confirmText:'Remover',cancelText:'Manter',danger:true})){P().produtos=P().produtos.filter(x=>x.id!==b.dataset.prodRemover);save();renderProducao();toast('Produto removido')}}
    };
    // O cálculo é tratado em um listener global de captura, registrado uma única vez.
    // Assim, a ação não depende do onclick do contêiner nem de listeners recriados no render.
  }
  function atualizarIndicadores(card,x){const y=Math.max(1,num(x.rendimento)),c=num(x.custoReceita)/y,t=num(x.tempoReceita)/y,l=num(x.preco)-c,itens=card.querySelectorAll('.produto-indicadores>div');if(itens[0])itens[0].querySelector('b').textContent=money(c);if(itens[1])itens[1].querySelector('b').textContent=`${fmt(t)} min`;if(itens[2]){itens[2].classList.toggle('positivo',l>0);itens[2].classList.toggle('negativo',l<=0);itens[2].querySelector('b').textContent=money(l)}}
  async function importarReceita(){const r=receitaAtual();if(!r.ok){await showAppDialog({title:'Receita ainda não está pronta',message:'Abra Precificar e preencha o nome do doce, os ingredientes e o rendimento. Depois volte aqui para importar os custos automaticamente.',confirmText:'Entendi'});return}const existente=P().produtos.find(x=>x.nome.toLocaleLowerCase('pt-BR')===r.nome.toLocaleLowerCase('pt-BR'));if(existente){const substituir=await showAppDialog({title:'Esse doce já está no planejamento',message:'Deseja atualizar os dados com os valores atuais da receita de Precificar?',confirmText:'Atualizar receita',cancelText:'Cancelar'});if(!substituir)return;Object.assign(existente,{custoReceita:+r.custoReceita.toFixed(2),rendimento:r.rendimento,...(r.tempoReceita>0?{tempoReceita:r.tempoReceita}:{}),preco:+r.preco.toFixed(2),consumos:r.consumos,origem:'precificar'})}else P().produtos.push({...novoProduto(),nome:r.nome,custoReceita:+r.custoReceita.toFixed(2),rendimento:r.rendimento,tempoReceita:r.tempoReceita||'',preco:+r.preco.toFixed(2),consumos:r.consumos,origem:'precificar'});save();renderProducao();toast(r.tempoReceita>0?'Receita importada com o tempo de preparo.':'Receita importada. Informe o tempo total do preparo.')}

  function prepararModelo(){
    const cadastrados=P().produtos.filter(x=>x.nome?.trim());
    const incompletos=cadastrados.filter(x=>!(num(x.preco)>0)||!(num(x.custoReceita)>=0)||!(num(x.rendimento)>0)||!(num(x.tempoReceita)>0));
    if(incompletos.length)return{erro:`Complete custo, rendimento, tempo e preço de venda de: ${incompletos.map(x=>x.nome).join(', ')}.`};
    const validos=cadastrados;
    if(!validos.length)return{erro:'Adicione pelo menos um produto e informe seus dados de receita.'};
    const objetivo=objetivos[P().objetivo]?P().objetivo:'lucro';
    const model={optimize:'objetivo',opType:'max',constraints:{orcamento:{max:num(P().orcamento)},tempo:{max:num(P().minutos)}},variables:{},ints:{}};
    const lucrosUnitarios=validos.map(x=>num(x.preco)-num(x.custoReceita)/Math.max(1,num(x.rendimento)));
    const escalaLucro=Math.max(1,...lucrosUnitarios.map(v=>Math.abs(v))),pesoProcura=Math.max(0,Math.min(100,num(P().pesoProcura)))/100;
    validos.forEach((x,i)=>{const key=`receita_${i}`,y=Math.max(1,Math.floor(num(x.rendimento))),c=num(x.custoReceita),t=num(x.tempoReceita),lucroReceita=num(x.preco)*y-c;
      let score=lucroReceita;if(objetivo==='eficiencia')score=t>0?lucroReceita/(t/60):0;else if(objetivo==='volume')score=y;else if(objetivo==='preferencia')score=Math.max(1,Math.min(5,num(x.preferencia)||3))*y;else if(objetivo==='equilibrado'){const lucroNorm=lucrosUnitarios[i]/escalaLucro;const procuraNorm=(Math.max(1,Math.min(5,num(x.preferencia)||3))-1)/4;score=((1-pesoProcura)*lucroNorm+pesoProcura*procuraNorm)*y}
      const v={objetivo:score,orcamento:c,tempo:t};const minKey=`minimo_${i}`;model.constraints[minKey]={min:Math.max(0,Math.floor(num(x.minimo)))};v[minKey]=y;
      if(x.demanda!==''&&x.demanda!=null){const maxKey=`demanda_${i}`;model.constraints[maxKey]={max:Math.max(0,num(x.demanda))};v[maxKey]=y}
      (x.consumos||[]).forEach(cons=>{if(!cons.insumo||!(num(cons.qtd)>0)||P().estoques[cons.insumo]===''||P().estoques[cons.insumo]==null)return;const ck=`estoque_${cons.insumo}`;model.constraints[ck]||={max:num(P().estoques[cons.insumo])};v[ck]=(v[ck]||0)+num(cons.qtd)*y});
      model.variables[key]=v;model.ints[key]=1;
    });return{model,validos,objetivo};
  }
  function totaisPlano(validos,result){const rows=validos.map((x,i)=>{const receitas=Math.max(0,Math.round(result[`receita_${i}`]||0)),y=Math.max(1,Math.floor(num(x.rendimento))),unidades=receitas*y,custo=receitas*num(x.custoReceita),venda=unidades*num(x.preco);return{id:x.id,nome:x.nome,receitas,unidades,custo,venda,lucro:venda-custo,lucroUnit:num(x.preco)-num(x.custoReceita)/y,tempo:receitas*num(x.tempoReceita)}}).filter(x=>x.receitas>0);
    const total=rows.reduce((a,x)=>({unidades:a.unidades+x.unidades,custo:a.custo+x.custo,venda:a.venda+x.venda,lucro:a.lucro+x.lucro,tempo:a.tempo+x.tempo}),{unidades:0,custo:0,venda:0,lucro:0,tempo:0}),estoques={};rows.forEach(row=>{const p=validos.find(x=>x.id===row.id);(p?.consumos||[]).forEach(c=>{if(c.insumo&&num(c.qtd)>0)estoques[c.insumo]=(estoques[c.insumo]||0)+row.unidades*num(c.qtd)})});return{rows,total,estoques}}
  // Segunda tentativa quando os mínimos não cabem: (1) descobre o menor déficit possível em relação aos mínimos;
  // (2) dentro desse déficit, maximiza o objetivo escolhido. Assim sempre existe um plano e o objetivo continua valendo.
  function planoComMinimosFlexiveis(ferramenta,modelo,validos){
    const m1=JSON.parse(JSON.stringify(modelo));m1.optimize='deficit';
    Object.values(m1.variables).forEach(v=>{v.deficit=0});
    validos.forEach((x,i)=>{const minimo=Math.max(0,Math.floor(num(x.minimo)));if(minimo>0)m1.variables[`falta_${i}`]={deficit:-1/minimo,[`minimo_${i}`]:1}});
    const r1=ferramenta.Solve(m1);if(!r1||r1.feasible!==true)return null;
    const m2=JSON.parse(JSON.stringify(m1));m2.optimize='objetivo';m2.constraints.deficit_total={max:Math.max(0,-r1.result)+1e-6};
    Object.keys(m2.variables).forEach(k=>{if(!k.startsWith('falta_'))return;const i=+k.split('_')[1],minimo=Math.max(1,Math.floor(num(validos[i].minimo)));m2.variables[k]={objetivo:0,deficit_total:1/minimo,[`minimo_${i}`]:1}});
    return ferramenta.Solve(m2);
  }
  // Mantém a mesma política de mínimos no cálculo principal e nas simulações.
  function resolverModelo(ferramenta, modelo, validos){
    const base=JSON.parse(JSON.stringify(modelo));
    let resultado=ferramenta.Solve(base);
    if(!resultado || resultado.feasible!==true) resultado=planoComMinimosFlexiveis(ferramenta,modelo,validos);
    return resultado && resultado.feasible===true ? resultado : null;
  }
  function obterSolver(){
    if(window.solver && typeof window.solver.Solve==='function') return window.solver;
    try { if(typeof solver!=='undefined' && typeof solver.Solve==='function') return solver; } catch (_) {}
    return null;
  }
  function mostrarResultado(out, html) {
    out.innerHTML = html;
    // Em telas estreitas o resultado fica abaixo do formulário; trazemos a resposta à vista.
    if (window.matchMedia && window.matchMedia('(max-width: 900px)').matches) {
      out.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }
  function calcular(){
    const out=$('prod-resultado'), botao=$('prod-calcular');
    if(!out) return;
    const textoOriginal=botao?.textContent || 'Calcular meu plano';
    if(botao){botao.disabled=true;botao.textContent='Calculando...';}
    out.innerHTML='<div class="prod-resultado-vazio"><b>Calculando seu plano...</b><span>Estamos verificando os recursos e as quantidades informadas.</span></div>';
    try{
      const ferramenta=obterSolver();
      if(!ferramenta) throw new Error('A ferramenta de otimização não foi carregada. Confira sua conexão com a internet e recarregue a página.');
      const prep=prepararModelo();
      if(prep.erro){mostrarResultado(out,`<div class="prod-resultado-vazio"><b>Faltam algumas informações</b><span>${esc(prep.erro)}</span></div>`);return;}
      const{model,validos,objetivo}=prep;
      // Os mínimos são desejos, não impedimentos: se não couberem no dinheiro/tempo, calcula o melhor plano possível e avisa.
      const result=resolverModelo(ferramenta,model,validos);
      if(!result || result.feasible!==true){
        mostrarResultado(out,'<div class="prod-resultado-vazio"><b>Não encontramos um plano possível</b><span>Confira o dinheiro e o tempo disponíveis e os dados dos produtos.</span></div>');
        return;
      }
      const{rows,total,estoques}=totaisPlano(validos,result),budget=num(P().orcamento),time=num(P().minutos),semDemanda=validos.filter(x=>x.demanda===''||x.demanda==null).map(x=>x.nome),nomes=objetivos[objetivo];
      const faltas=validos.map(x=>{const feito=rows.find(r=>r.id===x.id)?.unidades||0;return{nome:x.nome,falta:Math.max(0,Math.floor(num(x.minimo))-feito)}}).filter(f=>f.falta>0),conflitosDemanda=validos.filter(x=>x.demanda!==''&&x.demanda!=null&&num(x.demanda)<num(x.minimo));
      const avisos=[];
      if(faltas.length) avisos.push(`Alguns mínimos não foram atingidos: ${faltas.map(f=>`${f.nome} (faltam ${fmt(f.falta)} un.)`).join(', ')}.`);
      if(semDemanda.length) avisos.push(`Sem estimativa de demanda máxima: ${semDemanda.join(', ')}.`);
      if(conflitosDemanda.length) avisos.push(`A demanda máxima é menor que o mínimo desejado para: ${conflitosDemanda.map(x=>x.nome).join(', ')}.`);
      if(total.lucro<0) avisos.push('O plano apresenta prejuízo estimado.');
      else if(rows.some(x=>x.lucroUnit<0)) avisos.push('Há produto planejado com margem negativa.');
      state.ultimoPlanejamento={calculadoEm:new Date().toISOString(),lucro:total.lucro,unidades:total.unidades,custo:total.custo,venda:total.venda,tempo:total.tempo,orcamento:budget,tempoDisponivel:time,objetivo:nomes.nome,produtos:rows.map(x=>({nome:x.nome,unidades:x.unidades,lucro:x.lucro})),avisos};
      const ingredientes=Object.entries(estoques).map(([id,q])=>{const i=catalogo().find(z=>z.id===id);return i?`<div class="linha-m"><span>${esc(i.nome)}</span><b>${fmt(q)} ${esc(i.un)}</b></div>`:''}).join('');
      mostrarResultado(out,`<div class="prod-resultado-cab"><div><span class="prod-etapa">Resultado do planejamento</span><h3>Plano calculado</h3></div><span class="produto-origem importado">${esc(nomes.nome)}</span></div>
      <div class="prod-lucro-total ${total.lucro<0?'negativo':''}"><span>Lucro estimado do plano</span><strong>${money(total.lucro)}</strong><small>Vendas: ${money(total.venda)} · Custos: ${money(total.custo)}</small></div>
      ${rows.length?`<div class="prod-resultados-lista">${rows.map(x=>`<div class="prod-resultado-item"><div><b>${esc(x.nome)}</b><span>${x.receitas} receita(s) completa(s) · ${money(x.lucroUnit)} de lucro por unidade</span></div><strong>${fmt(x.unidades)} <small>un.</small></strong><span class="prod-resultados-total">Lucro do produto: ${money(x.lucro)}</span></div>`).join('')}</div>`:'<div class="nota aviso">Nenhuma receita será produzida com os mínimos atuais. Se deseja produzir todos os itens, aumente o mínimo de cada produto.</div>'}
      <div class="prod-uso-recursos"><div><span>Orçamento utilizado</span><b>${money(total.custo)} / ${money(budget)}</b><i><em style="width:${budget?Math.min(100,total.custo/budget*100):0}%"></em></i></div><div><span>Tempo utilizado</span><b>${fmt(total.tempo/60)} h / ${fmt(time/60)} h</b><i><em style="width:${time?Math.min(100,total.tempo/time*100):0}%"></em></i></div></div>
      <div class="prod-sobras"><div class="linha-m"><span>Dinheiro restante</span><b>${money(Math.max(0,budget-total.custo))}</b></div><div class="linha-m"><span>Tempo restante</span><b>${fmt(Math.max(0,time-total.tempo)/60)} h</b></div><div class="linha-m"><span>Total de unidades planejadas</span><b>${fmt(total.unidades)} un.</b></div></div>
      ${conflitosDemanda.length?`<div class="nota aviso prod-alerta-demanda"><b>Revise os limites:</b> a demanda máxima informada é menor que o mínimo desejado para ${conflitosDemanda.map(x=>esc(x.nome)).join(', ')}. O sistema respeita a demanda máxima e informa a diferença em relação ao mínimo.</div>`:''}${semDemanda.length?`<div class="nota aviso prod-alerta-demanda"><div><b>Atenção à procura:</b> não foi informado um limite máximo de venda para ${semDemanda.map(esc).join(', ')}. O sistema não sabe sozinho quanto seus clientes comprarão. Informe uma estimativa para evitar produzir além da procura.</div></div>`:''}${total.lucro<0?'<div class="nota erro"><b>Atenção: este plano apresenta prejuízo.</b> O objetivo escolhido pode favorecer volume ou procura mesmo quando o resultado financeiro é negativo. Considere mudar para Maior lucro total ou revisar os preços.</div>':rows.some(x=>x.lucroUnit<0)?'<div class="nota aviso"><b>Atenção: há produto com margem negativa.</b> Pelo menos um doce do plano custa mais para produzir do que rende em vendas. Confira o preço ou os custos antes de seguir.</div>':''}
      <div class="nota info prod-explicacao-objetivo">${esc(nomes.ajuda)} A nota de procura é uma avaliação sua, não uma previsão automática de vendas.${objetivo==='equilibrado'?` Peso escolhido para a procura: ${fmt(P().pesoProcura)}%.`:''}</div>${ingredientes?`<details class="prod-ingredientes"><summary>Ingredientes utilizados</summary>${ingredientes}</details>`:''}<button class="btn ghost block" id="prod-cenario">E se eu tivesse mais R$ 10?</button><div id="prod-cenario-res" class="prod-cenario-res"></div>`);
      if(faltas.length)out.querySelector('.prod-lucro-total')?.insertAdjacentHTML('afterend',`<div class="nota aviso prod-alerta-demanda"><div><b>Nem todos os mínimos couberam.</b><br>Com o dinheiro e o tempo que você tem, não dá para fazer o mínimo de todos os produtos. Este é o melhor plano possível. Ficaram abaixo do mínimo: ${faltas.map(f=>`${esc(f.nome)} (faltam ${fmt(f.falta)} un.)`).join(', ')}.</div></div>`);
      $('prod-cenario').onclick=()=>compararCenario(model,validos,total.lucro);
      save();
      window.renderInicio?.();
    }catch(err){
      console.error('Erro ao calcular o plano de produção:',err);
      mostrarResultado(out,`<div class="nota erro"><b>O cálculo não pôde ser concluído.</b><br>${esc(err?.message||'Confira os valores informados e tente novamente.')}</div>`);
    }finally{
      if(botao){botao.disabled=false;botao.textContent=textoOriginal;}
    }
  }
  function compararCenario(modelo,validos,lucroAtual){
    const ferramenta=obterSolver(),alvo=$('prod-cenario-res');
    if(!ferramenta){alvo.innerHTML='<div class="nota erro">A ferramenta de cálculo não está disponível.</div>';return}
    const model=JSON.parse(JSON.stringify(modelo));
    model.constraints.orcamento.max+=10;
    // Reaplica a mesma tentativa flexível de mínimos usada no cálculo original.
    const resultado=resolverModelo(ferramenta,model,validos);
    if(!resultado){alvo.innerHTML='<div class="nota aviso">Mesmo com R$ 10 adicionais, não foi possível encontrar um plano. Confira os limites de tempo e estoque.</div>';return}
    const novo=totaisPlano(validos,resultado).total.lucro,ganho=novo-lucroAtual;
    alvo.innerHTML=`<div class="nota ${ganho>0?'ok':'info'}"><b>Com mais R$ 10:</b> o lucro estimado seria ${money(novo)}, uma diferença de ${ganho>=0?'+':''}${money(ganho)} em relação ao plano atual. A simulação também considera a flexibilização dos mínimos, se necessária.</div>`;
  }
  // Exposto para diagnóstico e para a ação do botão. O listener em captura continua
  // funcionando mesmo quando outros módulos substituem handlers de contêiner.
  window.calcularPlanoProducao = calcular;
  if (!window.__sadoceriaProducaoClickBound) {
    window.__sadoceriaProducaoClickBound = true;
    document.addEventListener('click', e => {
      const botao = e.target?.closest?.('#prod-calcular');
      if (!botao) return;
      e.preventDefault();
      try { calcular(); }
      catch (err) {
        console.error('Falha inesperada no clique de calcular:', err);
        const out = $('prod-resultado');
        if (out) out.innerHTML = '<div class="nota erro"><b>O botão foi acionado, mas ocorreu um erro inesperado.</b><br>Abra o Console do navegador (F12) para ver o detalhe.</div>';
      }
    }, true);
  }
  window.renderProducao=renderProducao;window.__sadoceriaResolverModelo=resolverModelo;
})();
