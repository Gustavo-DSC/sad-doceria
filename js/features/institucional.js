/* Páginas informativas da aplicação. */
(() => {
  function renderInstitucional() {
    const sobre = document.getElementById('sobre-app');
    const contato = document.getElementById('contato-app');
    if (sobre) sobre.innerHTML = `
      <section class="sobre-hero card"><div class="sobre-selo">SADoceria</div><h3>Decisões melhores para uma doceria mais organizada.</h3><p>O SADoceria reúne ferramentas simples para ajudar pequenos empreendedores a planejar a produção, compreender os custos e avaliar a viabilidade das entregas.</p></section>
      <div class="sobre-cards">
        <article class="card sobre-card"><div class="sobre-icone">01</div><h3>Planejar produção</h3><p>Calcula uma combinação de receitas considerando orçamento, tempo, quantidade mínima, procura estimada e preferência dos clientes. Você escolhe o objetivo: lucro total, equilíbrio entre lucro e procura, lucro por hora, volume ou preferência. Também pode importar os dados de uma receita já cadastrada em Precificar.</p><b>O que você decide?</b><span>O que priorizar e quanto produzir de cada produto.</span></article>
        <article class="card sobre-card"><div class="sobre-icone">02</div><h3>Precificar</h3><p>Organiza os custos da receita, estima preço de venda e lucro, registra alterações nos preços dos ingredientes e permite simular aumentos.</p><b>O que você decide?</b><span>Quanto cobrar e quando rever o preço.</span></article>
        <article class="card sobre-card"><div class="sobre-icone">03</div><h3>Entregar</h3><p>Organiza os endereços no mapa, calcula rotas e estima os custos de deslocamento para ajudar a definir taxas e condições de entrega.</p><b>O que você decide?</b><span>Quanto cobrar pelo frete e quando oferecer gratuidade.</span></article>
      </div>
      <section class="card sobre-como"><h3 class="card-t">Como utilizar a aplicação</h3><ol><li>Cadastre informações reais dos produtos, ingredientes e recursos disponíveis.</li><li>Confira os resultados e as comparações apresentadas por cada módulo.</li><li>Use as recomendações como apoio: revise os dados e considere fatores do negócio que não foram cadastrados.</li></ol><div class="nota info"><b>Sobre seus dados:</b> as informações de receitas, ingredientes, produtos e entregas ficam armazenadas localmente no navegador deste dispositivo. Faça backup periódico e evite limpar os dados do navegador sem exportá-los. Os mapas e o cálculo de rotas dependem de conexão com a internet e de serviços externos.</div></section>`;
    if (contato) contato.innerHTML = `
      <section class="contato-simples"><h3>Vamos conversar?</h3><p>Tem alguma dúvida, sugestão ou comentário? Pode me encontrar por aqui:</p>
        <div class="contato-lista"><a href="mailto:gustavodouglas646@gmail.com"><span class="contato-marca">E-mail</span><b>gustavodouglas646@gmail.com</b><span class="contato-seta" aria-hidden="true">↗</span></a>
        <a href="https://github.com/gustavo-dsc" target="_blank" rel="noopener noreferrer"><span class="contato-marca">GitHub</span><b>github.com/gustavo-dsc</b><span class="contato-seta" aria-hidden="true">↗</span></a></div></section>`;
  }
  window.renderInstitucional = renderInstitucional;
})();
