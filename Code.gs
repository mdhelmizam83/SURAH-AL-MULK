/**
 * Hafaz Al-Mulk — backend Google Apps Script
 * Google Sheet ini menyimpan kemajuan hafazan anak supaya ibu bapa boleh pantau dari peranti lain.
 * Langkah: tampal kod ini, simpan, jalankan setup() sekali, kemudian Deploy sebagai Web app.
 */
const TZ = 'Asia/Kuala_Lumpur';
const SH = {
  kemajuan: ['kod_anak', 'nama', 'ayat', 'lulus', 'markah_terbaik', 'cubaan', 'kali_akhir'],
  log: ['masa', 'kod_anak', 'nama', 'jenis', 'ayat', 'markah', 'lulus', 'cara', 'bacaan'],
  tetapan: ['kunci', 'nilai']
};
const NAMA = { kemajuan: 'Kemajuan', log: 'Log', tetapan: 'Tetapan' };

function setup() {
  const ss = SpreadsheetApp.getActive();
  ss.setSpreadsheetTimeZone(TZ);
  Object.keys(SH).forEach(k => {
    let sh = ss.getSheetByName(NAMA[k]);
    if (!sh) sh = ss.insertSheet(NAMA[k]);
    sh.getRange(1, 1, 1, SH[k].length).setValues([SH[k]]).setFontWeight('bold');
    sh.setFrozenRows(1);
  });
  const t = ss.getSheetByName(NAMA.tetapan);
  if (t.getLastRow() < 2) {
    t.getRange(2, 1, 1, 2).setValues([['pin_pantau', '1234']]);
    t.getRange(3, 1, 1, 2).setValues([['nota', 'Tukar pin_pantau kepada 4 nombor baharu. Ia akan disulitkan secara automatik.']]);
  }
  const s1 = ss.getSheetByName('Sheet1') || ss.getSheetByName('Helaian1');
  if (s1 && ss.getSheets().length > 3 && s1.getLastRow() === 0) ss.deleteSheet(s1);
}

/* ---------------- pintu masuk ---------------- */
function doGet(e) {
  return run(() => {
    const p = (e && e.parameter) || {};
    if (p.action === 'ping') return { ok: true, data: 'sedia' };
    if (p.action === 'pantau') return pantau(p);
    return { ok: false, error: 'Tindakan tidak dikenali' };
  });
}

function doPost(e) {
  return run(() => {
    const b = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (b.action === 'log') return simpanLog(b);
    if (b.action === 'reset') return resetAnak(b);
    return { ok: false, error: 'Tindakan tidak dikenali' };
  });
}

function run(fn) {
  let out;
  try { out = fn(); } catch (err) { out = { ok: false, error: 'Ralat pelayan: ' + err.message }; }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

/* ---------------- bantuan ---------------- */
const sheet = k => SpreadsheetApp.getActive().getSheetByName(NAMA[k]);
const now = () => Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm');
const safe = (v, max) => {
  let s = String(v == null ? '' : v).slice(0, max || 60);
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return s;
};
const kodSah = k => /^[a-z0-9_-]{2,30}$/.test(String(k || ''));
const hash = s => Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(s))
  .map(b => ('0' + (b & 255).toString(16)).slice(-2)).join('');

function rows(k) {
  const v = sheet(k).getDataRange().getValues();
  const h = v.shift();
  return { h, list: v.map((r, i) => { const o = { _row: i + 2 }; h.forEach((c, j) => o[c] = r[j]); return o; }) };
}

function withLock(fn) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try { return fn(); } finally { lock.releaseLock(); }
}

/* PIN pantau: jika ibu bapa tulis PIN biasa dalam Tetapan, ia ditukar ke bentuk sulit */
function pinHash() {
  const t = rows('tetapan');
  const r = t.list.find(o => o.kunci === 'pin_pantau');
  if (!r) return hash('1234');
  let v = String(r.nilai).trim();
  if (!/^[0-9a-f]{64}$/.test(v)) {
    v = hash(v);
    sheet('tetapan').getRange(r._row, 2).setValue(v);
  }
  return v;
}

/* ---------------- tindakan ---------------- */
function simpanLog(b) {
  if (!kodSah(b.kod)) return { ok: false, error: 'Kod anak tidak sah' };
  const jenis = b.jenis === 'ayat' ? 'ayat' : null;
  const ayat = parseInt(b.ayat, 10);
  if (!jenis || !(ayat >= 1 && ayat <= 30)) return { ok: false, error: 'Data ayat tidak sah' };
  const markah = Math.max(0, Math.min(100, parseInt(b.markah, 10) || 0));
  const lulus = b.lulus === true;
  const cara = b.cara === 'ibubapa' ? 'ibubapa' : 'suara';
  const nama = safe(b.nama, 40);
  const masa = now();

  return withLock(() => {
    sheet('log').appendRow([masa, b.kod, nama, jenis, ayat, markah, lulus ? 'YA' : 'TIDAK', cara, safe(b.bacaan, 500)]);
    const k = rows('kemajuan');
    const r = k.list.find(o => o.kod_anak === b.kod && Number(o.ayat) === ayat);
    if (r) {
      const sudah = r.lulus === 'YA' || lulus;
      sheet('kemajuan').getRange(r._row, 2, 1, 6).setValues([[
        nama || r.nama, ayat, sudah ? 'YA' : 'TIDAK',
        Math.max(Number(r.markah_terbaik) || 0, markah), (Number(r.cubaan) || 0) + 1, masa
      ]]);
    } else {
      sheet('kemajuan').appendRow([b.kod, nama, ayat, lulus ? 'YA' : 'TIDAK', markah, 1, masa]);
    }
    return { ok: true, data: 'disimpan' };
  });
}

function resetAnak(b) {
  if (!kodSah(b.kod)) return { ok: false, error: 'Kod anak tidak sah' };
  return withLock(() => {
    const sh = sheet('kemajuan');
    const k = rows('kemajuan');
    const keep = k.list.filter(o => o.kod_anak !== b.kod).map(o => k.h.map(c => o[c]));
    if (sh.getLastRow() > 1) sh.getRange(2, 1, sh.getLastRow() - 1, k.h.length).clearContent();
    if (keep.length) sh.getRange(2, 1, keep.length, k.h.length).setValues(keep);
    sheet('log').appendRow([now(), b.kod, safe(b.nama, 40), 'reset', '', '', '', 'ibubapa', 'Kemajuan dipadam pada peranti anak']);
    return { ok: true, data: 'dipadam' };
  });
}

function pantau(p) {
  if (!kodSah(p.kod)) return { ok: false, error: 'Kod anak tidak sah' };
  if (hash(String(p.pin || '').trim()) !== pinHash()) return { ok: false, error: 'PIN pantau salah' };
  const fmt = v => v instanceof Date ? Utilities.formatDate(v, TZ, 'yyyy-MM-dd HH:mm') : String(v);
  const kem = rows('kemajuan').list.filter(o => o.kod_anak === p.kod).map(o => ({
    ayat: Number(o.ayat), lulus: o.lulus === 'YA', markah: Number(o.markah_terbaik) || 0,
    cubaan: Number(o.cubaan) || 0, kali_akhir: fmt(o.kali_akhir)
  }));
  const lg = rows('log').list.filter(o => o.kod_anak === p.kod);
  const nama = (lg.length && lg[lg.length - 1].nama) || (kem.length ? '' : '');
  if (!kem.length && !lg.length) return { ok: false, error: 'Tiada rekod untuk kod ini lagi. Pastikan kod sama seperti dalam app anak.' };
  const today = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd');
  return {
    ok: true,
    data: {
      nama: String(nama),
      kemajuan: kem,
      jumlah_cubaan: lg.filter(o => o.jenis === 'ayat').length,
      cubaan_hari_ini: lg.filter(o => o.jenis === 'ayat' && fmt(o.masa).slice(0, 10) === today).length,
      log: lg.slice(-40).reverse().map(o => ({
        masa: fmt(o.masa), jenis: String(o.jenis), ayat: o.ayat === '' ? '' : Number(o.ayat),
        markah: o.markah === '' ? '' : Number(o.markah), lulus: o.lulus === 'YA', cara: String(o.cara), bacaan: String(o.bacaan)
      }))
    }
  };
}
