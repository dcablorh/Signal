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

// Shareable card: rasterize the server-rendered SVG card to a 2x PNG in the browser.
// Without JS (or if rasterizing fails) the link still opens the SVG card itself.
for (const link of document.querySelectorAll('a[data-card]')) {
  link.addEventListener('click', async event => {
    event.preventDefault();
    const status = link.closest('section')?.querySelector('.operation-status');
    if (status) status.textContent = 'Rendering shareable card…';
    try {
      const image = new Image();
      await new Promise((resolve, reject) => { image.onload = resolve; image.onerror = reject; image.src = link.href; });
      const canvas = document.createElement('canvas');
      canvas.width = 2400; canvas.height = 1260;
      canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
      if (!blob) throw new Error('empty');
      const save = document.createElement('a');
      save.href = URL.createObjectURL(blob);
      save.download = link.dataset.filename || 'signal-ledger-card.png';
      document.body.append(save);
      save.click();
      save.remove();
      setTimeout(() => URL.revokeObjectURL(save.href), 5000);
      if (status) status.textContent = 'Card saved as PNG. Check your browser’s downloads.';
    } catch {
      window.location.assign(link.href);
    }
  });
}
