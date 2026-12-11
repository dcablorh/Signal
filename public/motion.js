// Progressive feedback: native form navigation and downloads still work without JS.
const forms = [...document.querySelectorAll('form[data-operation]')];
for (const form of forms) {
  const status = form.querySelector('.operation-status');
  form.addEventListener('submit', event => {
    if (event.defaultPrevented) return;
    if (form.dataset.pending === 'true') { event.preventDefault(); return; }
    const lookup = form.dataset.operation === 'lookup';
    const ticker = form.querySelector('input').value.trim().toLowerCase();
    form.dataset.pending = 'true';
    form.querySelector('button').setAttribute('aria-disabled','true');
    status.textContent = lookup && !['sol','usdc'].includes(ticker)
      ? 'Checking whether market data is available…' : 'Opening the requested report…';
  });
}
window.addEventListener('pageshow', () => {
  for (const form of forms) {
    delete form.dataset.pending;
    form.querySelector('button').removeAttribute('aria-disabled');
    form.querySelector('.operation-status').textContent = '';
  }
});
for (const link of document.querySelectorAll('[data-export]')) {
  link.addEventListener('click', () => {
    const status=link.closest('section')?.querySelector('.operation-status');
    if (status) status.textContent='Download requested. Check your browser’s downloads.';
  });
}
