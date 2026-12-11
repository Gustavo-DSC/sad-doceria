/* ===== UTILITÁRIOS COMPARTILHADOS ===== */

// Formata número como moeda brasileira (ou "—" se não for número)
const brl = v => isFinite(v) ? v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) : '—';

// Identificador curto e único o bastante para itens da interface
const uid = () => Math.random().toString(36).slice(2, 9);

// Escapa texto digitado pelo usuário antes de colocá-lo em innerHTML
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Mensagem rápida no rodapé da tela
function toast(txt) {
  const el = document.getElementById('toast');
  document.getElementById('toast-txt').textContent = txt;
  el.classList.add('mostrar');
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.remove('mostrar'), 1800);
}

/* Diálogos próprios da aplicação: substituem alert/confirm nativos do navegador. */
function showAppDialog({ title = 'SADoceria', message = '', confirmText = 'Entendi', cancelText = '', danger = false } = {}) {
  let root = document.getElementById('app-dialog-root');
  if (!root) {
    root = document.createElement('div');
    root.id = 'app-dialog-root';
    root.className = 'app-dialog-root';
    root.innerHTML = `<div class="app-dialog-backdrop" data-dialog-backdrop><section class="app-dialog" role="dialog" aria-modal="true" aria-labelledby="app-dialog-title" aria-describedby="app-dialog-message"><div class="app-dialog-icon">i</div><h3 id="app-dialog-title"></h3><p id="app-dialog-message"></p><div class="app-dialog-actions"><button type="button" class="btn ghost" data-dialog-cancel hidden></button><button type="button" class="btn" data-dialog-confirm></button></div></section></div>`;
    document.body.appendChild(root);
  }
  const titleEl = root.querySelector('#app-dialog-title');
  const messageEl = root.querySelector('#app-dialog-message');
  const confirm = root.querySelector('[data-dialog-confirm]');
  const cancel = root.querySelector('[data-dialog-cancel]');
  titleEl.textContent = title;
  messageEl.textContent = message;
  confirm.textContent = confirmText;
  confirm.classList.toggle('danger', danger);
  cancel.hidden = !cancelText;
  cancel.textContent = cancelText;
  root.classList.add('mostrar');
  document.body.classList.add('dialog-aberto');
  return new Promise(resolve => {
    let encerrado = false;
    const finish = value => {
      if (encerrado) return;
      encerrado = true;
      root.classList.remove('mostrar');
      document.body.classList.remove('dialog-aberto');
      confirm.removeEventListener('click', onConfirm);
      cancel.removeEventListener('click', onCancel);
      root.removeEventListener('click', onBackdrop);
      document.removeEventListener('keydown', onKey);
      resolve(value);
    };
    const onConfirm = () => finish(true);
    const onCancel = () => finish(false);
    const onBackdrop = e => { if (e.target.matches('[data-dialog-backdrop]')) finish(false); };
    const onKey = e => { if (e.key === 'Escape') finish(false); };
    confirm.addEventListener('click', onConfirm);
    cancel.addEventListener('click', onCancel);
    root.addEventListener('click', onBackdrop);
    document.addEventListener('keydown', onKey);
    confirm.focus();
  });
}

function helpIcon(texto) {
  return `<button type="button" class="ajuda-btn" data-help="${esc(texto)}" aria-label="Ajuda" title="Ver explicação">?</button>`;
}

document.addEventListener('click', e => {
  const botao = e.target.closest('[data-help]');
  if (botao) showAppDialog({ title: 'Ajuda', message: botao.dataset.help, confirmText: 'Entendi' });
});
