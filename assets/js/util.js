/* Tiện ích dùng chung: ngày tháng theo NĐ 30, lưu trữ cục bộ, tìm kiếm không dấu. */
(function () {
  'use strict';

  const U = {};

  /* ---------- Ngày tháng ---------- */
  // Nhận 'yyyy-mm-dd' (giá trị của <input type="date">), trả về Date hoặc null.
  U.parseISO = function (iso) {
    if (!iso || typeof iso !== 'string') return null;
    const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return null;
    const d = new Date(+m[1], +m[2] - 1, +m[3]);
    if (d.getFullYear() !== +m[1] || d.getMonth() !== +m[2] - 1 || d.getDate() !== +m[3]) return null;
    return d;
  };

  U.todayISO = function () {
    const d = new Date();
    return U.toISO(d);
  };

  U.toISO = function (d) {
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  };

  // dd/mm/yyyy
  U.fmtShort = function (iso) {
    const d = U.parseISO(iso);
    if (!d) return '';
    return String(d.getDate()).padStart(2, '0') + '/' + String(d.getMonth() + 1).padStart(2, '0') + '/' + d.getFullYear();
  };

  // NĐ 30/2020: ngày < 10 và tháng 1, 2 ghi thêm số 0 phía trước.
  U.dayStr = function (d) { return String(d.getDate()).padStart(2, '0'); };
  U.monthStr = function (d) { const m = d.getMonth() + 1; return m < 3 ? '0' + m : String(m); };

  // 'ngày 05 tháng 3 năm 2026'
  U.fmtLong = function (iso) {
    const d = U.parseISO(iso);
    if (!d) return '';
    return 'ngày ' + U.dayStr(d) + ' tháng ' + U.monthStr(d) + ' năm ' + d.getFullYear();
  };

  U.year = function (iso) {
    const d = U.parseISO(iso);
    return d ? d.getFullYear() : null;
  };

  // Số ngày (tính cả ngày đầu và ngày cuối)
  U.daysInclusive = function (fromISO, toISO) {
    const a = U.parseISO(fromISO), b = U.parseISO(toISO);
    if (!a || !b) return null;
    return Math.round((b - a) / 86400000) + 1;
  };

  U.weekdayName = function (iso) {
    const d = U.parseISO(iso);
    if (!d) return '';
    return ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'][d.getDay()];
  };

  U.nowStamp = function () {
    const d = new Date();
    return U.fmtShort(U.toISO(d)) + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  };

  U.pad2 = function (n) { return String(n).padStart(2, '0'); };

  /* ---------- Chuỗi ---------- */
  U.esc = function (s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  };

  // Bỏ dấu tiếng Việt để tìm kiếm
  U.fold = function (s) {
    return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().trim();
  };

  U.upper = function (s) { return String(s || '').toLocaleUpperCase('vi-VN'); };

  U.trimEnd = function (s, chars) {
    s = String(s || '').trim();
    while (s && chars.indexOf(s[s.length - 1]) >= 0) s = s.slice(0, -1).trim();
    return s;
  };

  // Viết số có 2 chữ số: 2 -> '02'
  U.num2 = function (n) { return n < 10 ? '0' + n : String(n); };

  U.slug = function (s) {
    return U.fold(s).replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 60) || 'van_ban';
  };

  U.uid = function (prefix) {
    return (prefix || 'id') + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  };

  U.clone = function (o) { return JSON.parse(JSON.stringify(o == null ? null : o)); };

  /* ---------- Lưu trữ (localStorage an toàn) ---------- */
  const NS = window.QLHL_NS || 'qlhl.v2.'; // bản HLV dùng kho riêng (hlv.v1.)
  U.store = {
    get(key, fallback) {
      try {
        const raw = localStorage.getItem(NS + key);
        return raw == null ? fallback : JSON.parse(raw);
      } catch (e) { return fallback; }
    },
    set(key, val) {
      try { localStorage.setItem(NS + key, JSON.stringify(val)); return true; }
      catch (e) { return false; }
    },
    remove(key) { try { localStorage.removeItem(NS + key); } catch (e) { /* bỏ qua */ } },
    keys() {
      const out = [];
      try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.indexOf(NS) === 0) out.push(k.slice(NS.length)); } }
      catch (e) { /* bỏ qua */ }
      return out;
    }
  };

  /* ---------- IndexedDB cho file biểu mẫu tải lên ---------- */
  let dbPromise = null;
  function openDB() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise(function (resolve, reject) {
      if (!window.indexedDB) { reject(new Error('Trình duyệt không hỗ trợ IndexedDB')); return; }
      const req = indexedDB.open(window.QLHL_DB || 'qlhl-docs', 1);
      req.onupgradeneeded = function () { req.result.createObjectStore('files'); };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error); };
    });
    return dbPromise;
  }
  U.files = {
    async put(key, blob) {
      const db = await openDB();
      return new Promise(function (res, rej) {
        const tx = db.transaction('files', 'readwrite');
        tx.objectStore('files').put(blob, key);
        tx.oncomplete = function () { res(true); };
        tx.onerror = function () { rej(tx.error); };
      });
    },
    async get(key) {
      const db = await openDB();
      return new Promise(function (res, rej) {
        const tx = db.transaction('files', 'readonly');
        const r = tx.objectStore('files').get(key);
        r.onsuccess = function () { res(r.result || null); };
        r.onerror = function () { rej(r.error); };
      });
    },
    async del(key) {
      const db = await openDB();
      return new Promise(function (res, rej) {
        const tx = db.transaction('files', 'readwrite');
        tx.objectStore('files').delete(key);
        tx.oncomplete = function () { res(true); };
        tx.onerror = function () { rej(tx.error); };
      });
    }
  };

  /* ---------- Tải file về máy ---------- */
  U.download = function (blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 1500);
  };

  U.readFileAsArrayBuffer = function (file) {
    return new Promise(function (res, rej) {
      const r = new FileReader();
      r.onload = function () { res(r.result); };
      r.onerror = function () { rej(r.error); };
      r.readAsArrayBuffer(file);
    });
  };

  U.readFileAsText = function (file) {
    return new Promise(function (res, rej) {
      const r = new FileReader();
      r.onload = function () { res(r.result); };
      r.onerror = function () { rej(r.error); };
      r.readAsText(file, 'utf-8');
    });
  };

  U.copyText = async function (text) {
    try { await navigator.clipboard.writeText(text); return true; }
    catch (e) {
      const ta = document.createElement('textarea');
      ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (e2) { ok = false; }
      ta.remove();
      return ok;
    }
  };

  window.U = U;
})();
