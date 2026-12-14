// Daftar PWA, butang "Pasang app" dan label versi
(function () {
  var VERSI_APP = 'Versi 3 (14 Dis 2026)';
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () { navigator.serviceWorker.register('./sw.js').catch(function () {}); });
  }
  var btn = document.getElementById('install');
  var standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  var ua = navigator.userAgent;
  var ios = /iphone|ipad|ipod/i.test(ua);
  var ev = null;

  if (btn && !standalone) btn.classList.remove('hide');
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); ev = e; });
  window.addEventListener('appinstalled', function () { if (btn) btn.classList.add('hide'); });

  function bantuan() {
    var t;
    if (ios) t = '<b>Di iPhone / iPad:</b><ol><li>Buka pautan ini dalam <b>Safari</b>.</li><li>Tekan butang <b>Kongsi</b> (petak dengan anak panah ke atas) di bawah skrin.</li><li>Pilih <b>Add to Home Screen</b>, kemudian <b>Add</b>.</li></ol>';
    else if (/FBAN|FBAV|Instagram|WhatsApp|Line\//i.test(ua)) t = '<b>Anda sedang buka dalam WhatsApp / Facebook.</b><ol><li>Tekan menu <b>⋮</b> di atas kanan.</li><li>Pilih <b>Buka dalam Chrome</b>.</li><li>Kemudian tekan <b>Pasang app</b> sekali lagi.</li></ol>';
    else t = '<b>Di telefon Android (Chrome):</b><ol><li>Tekan menu <b>⋮</b> di atas kanan Chrome.</li><li>Pilih <b>Pasang app</b> atau <b>Tambah ke skrin utama</b>.</li><li>Tekan <b>Pasang</b>.</li></ol><p style="margin:8px 0 0">Jika pilihan itu tiada, tutup Chrome sepenuhnya, buka semula pautan ini dan tunggu 30 saat.</p>';
    var m = document.createElement('div');
    m.setAttribute('style', 'position:fixed;inset:0;z-index:99;background:rgba(3,6,16,.82);display:grid;place-items:center;padding:16px');
    m.innerHTML = '<div style="max-width:420px;width:100%;background:#0f1738;border:1px solid #3a4c93;border-radius:22px;padding:18px;color:#eef3ff;font:15px/1.6 inherit;box-shadow:0 0 40px rgba(29,255,176,.25)"><h3 style="margin:0 0 10px;font-size:19px">Cara pasang app</h3>' + t +
      '<button style="width:100%;margin-top:12px;min-height:46px;border:0;border-radius:14px;font-weight:800;background:#1dffb0;color:#04211a">Faham</button></div>';
    m.querySelector('button').onclick = function () { m.remove(); };
    m.onclick = function (e) { if (e.target === m) m.remove(); };
    document.body.appendChild(m);
  }

  if (btn) btn.addEventListener('click', function () {
    if (!ev) { bantuan(); return; }
    ev.prompt();
    ev.userChoice.then(function (r) { if (r && r.outcome === 'accepted') btn.classList.add('hide'); ev = null; }).catch(function () {});
  });

  window.addEventListener('load', function () {
    var w = document.querySelector('.wrap');
    if (!w) return;
    var p = document.createElement('p');
    p.textContent = VERSI_APP;
    p.setAttribute('style', 'text-align:center;font-size:12px;color:#6f80b0;margin:24px 0 0');
    w.appendChild(p);
  });
})();
