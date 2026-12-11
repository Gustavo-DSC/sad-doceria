/* Navegação entre as áreas da aplicação. */
function ativarModulo(id, origem) {
  const modulo = document.getElementById(id);
  if (!modulo) return;
  document.querySelectorAll('.modulo').forEach(m => m.classList.remove('ativo'));
  modulo.classList.add('ativo');
  document.querySelectorAll('nav [data-tab]').forEach(b => b.classList.toggle('active', b.dataset.tab === id));
  if (id === 'entrega' && window.mapaEntrega) setTimeout(() => window.mapaEntrega.invalidateSize(), 80);
  if (origem !== 'sem-scroll') window.scrollTo({ top: 0, behavior: 'smooth' });
}

document.addEventListener('click', e => {
  const botao = e.target.closest('[data-tab]');
  if (!botao) return;
  e.preventDefault();
  ativarModulo(botao.dataset.tab, botao.closest('nav') ? 'menu' : 'atalho');
});
window.ativarModulo = ativarModulo;
