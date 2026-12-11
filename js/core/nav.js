/* Navegação simples entre as áreas da aplicação. */
document.querySelectorAll('nav button').forEach(botao => {
  botao.addEventListener('click', () => {
    document.querySelectorAll('nav button').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.modulo').forEach(m => m.classList.remove('ativo'));
    botao.classList.add('active');
    document.getElementById(botao.dataset.tab).classList.add('ativo');
    if (botao.dataset.tab === 'entrega' && window.mapaEntrega) setTimeout(() => window.mapaEntrega.invalidateSize(), 80);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });
});
