// Daftar PWA dan butang "Pasang app"
(function () {
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
  }
  const btn = document.getElementById('install');
  const tip = document.getElementById('iosTip');
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  let ev = null;
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault(); ev = e;
    if (btn && !standalone) btn.classList.remove('hide');
  });
  if (btn) btn.addEventListener('click', async () => {
    if (!ev) return;
    ev.prompt();
    try { await ev.userChoice; } catch (e) {}
    ev = null; btn.classList.add('hide');
  });
  window.addEventListener('appinstalled', () => { if (btn) btn.classList.add('hide'); });
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  if (tip && ios && !standalone) {
    tip.textContent = 'Untuk pasang di iPhone: tekan butang Kongsi di Safari, kemudian pilih "Add to Home Screen".';
    tip.classList.remove('hide');
  }
})();
