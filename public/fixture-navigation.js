// Static review only: local aliases and exact public mints for the labeled examples.
const examples = new Map([
  ['sol','./sol.html'], ['So11111111111111111111111111111111111111112','./sol.html'],
  ['usdc','./usdc.html'], ['EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v','./usdc.html'],
]);
for (const form of document.querySelectorAll('form[data-demo]')) {
  const field=form.querySelector('input'), status=form.querySelector('.operation-status');
  field.addEventListener('input', () => { field.removeAttribute('aria-invalid'); status.textContent=''; });
  form.addEventListener('submit', event => {
    event.preventDefault();
    const value=field.value.trim(), alias=value.toLowerCase();
    const path=form.dataset.demo==='lookup' ? examples.get(value) ?? examples.get(alias)
      : alias==='demo-wallet' ? './wallet.html' : null;
    if (path) { window.location.assign(path); return; }
    field.setAttribute('aria-invalid','true');
    status.textContent=form.dataset.demo==='lookup'
      ? 'Only the SOL and USDC fixtures are available in this preview.'
      : 'Only demo-wallet is supported. No wallet address was sent.';
  });
}
