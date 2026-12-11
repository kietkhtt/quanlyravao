/* Thống kê văn bản đã soạn (lưu trên Vercel Blob, mỗi lượt là 1 bản ghi nhỏ).
   POST {action:'log', rec}                 -> ghi 1 lượt (ai cũng ghi được; không chứa dữ liệu cá nhân VĐV)
   POST {action:'recent'}                   -> lịch sử chung (ai có link cũng xem được; không có mã xoá)
   POST {action:'list'}            [admin]  -> toàn bộ bản ghi
   POST {action:'delete', ids:[]}  [admin]  -> xoá bản ghi
   Mật khẩu quản trị: biến môi trường ADMIN_PASSWORD (giống /api/settings).
   Bản ghi được mã hoá ngay trong tên file (không cần tải từng file khi thống kê). */
const crypto = require('crypto');
const { put, list, del } = require('@vercel/blob');

const PREFIX = 'stats/';
const MAX_BYTES = 16 * 1024;
const fails = new Map();   // chống dò mật khẩu
const hits = new Map();    // giới hạn số lượt ghi theo IP

function send(res, code, obj) {
  res.statusCode = code;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(obj));
}
function sameSecret(a, b) {
  const x = crypto.createHash('sha256').update(String(a)).digest();
  const y = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(x, y);
}
async function listAll() {
  const out = []; let cursor;
  for (let i = 0; i < 50; i++) {
    const r = await list({ prefix: PREFIX, limit: 1000, cursor: cursor });
    r.blobs.forEach(function (b) { const x = decode(b); if (x) out.push(x); });
    if (!r.hasMore) break;
    cursor = r.cursor;
  }
  out.sort(function (a, b) { return a.t < b.t ? 1 : -1; });
  return out;
}
async function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') return JSON.parse(req.body || '{}');
  const chunks = []; let size = 0;
  for await (const c of req) { size += c.length; if (size > MAX_BYTES) throw new Error('too_large'); chunks.push(c); }
  return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
}
function clip(v, n) { return String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n); }
function b64u(s) { return Buffer.from(s, 'utf8').toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
function unb64u(s) { return Buffer.from(s.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'); }

function cleanRec(r) {
  r = r && typeof r === 'object' ? r : {};
  return {
    t: clip(r.t, 30) || new Date().toISOString(),
    m: clip(r.m, 12),          // mã biểu mẫu
    ti: clip(r.ti, 40),        // tên biểu mẫu (rút gọn)
    s: clip(r.s, 40),          // người soạn
    d: clip(r.d, 40),          // đội / đơn vị
    nd: clip(r.nd, 150),       // nội dung soạn (VD: Đơn xin nghỉ phép cho VĐV …, đội tuyển …)
    f: clip(r.f, 100),         // tên file đã xuất
    a: clip(r.a, 10),          // word | in | loat
    n: Math.max(1, Math.min(500, parseInt(r.n, 10) || 1))
  };
}
function decode(b) {
  // tên file: stats/YYYY-MM/<thời điểm>_<bản ghi mã hoá>.r[-hậu tố ngẫu nhiên].txt
  const m = b.pathname.match(/^stats\/\d{4}-\d{2}\/[^_]+_([A-Za-z0-9_-]+)\.r/);
  if (!m) return null;
  try { return Object.assign(JSON.parse(unb64u(m[1])), { id: b.url }); } catch (e) { return null; }
}

module.exports = async function handler(req, res) {
  try {
    if (req.method !== 'POST') return send(res, 405, { ok: false, error: 'Phương thức không hỗ trợ.' });
    const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
    let body;
    try { body = await readBody(req); } catch (e) { return send(res, 400, { ok: false, error: 'Dữ liệu gửi lên không hợp lệ.' }); }

    if (body.action === 'log') {
      const h = hits.get(ip) || { n: 0, from: Date.now() };
      if (Date.now() - h.from > 3600 * 1000) { h.n = 0; h.from = Date.now(); }
      if (++h.n > 300) return send(res, 429, { ok: false, error: 'Quá nhiều lượt ghi.' });
      hits.set(ip, h);
      const recs = (Array.isArray(body.recs) ? body.recs : [body.rec]).slice(0, 20).map(cleanRec).filter(function (r) { return r.s && r.m; });
      for (const r of recs) {
        const month = /^\d{4}-\d{2}/.test(r.t) ? r.t.slice(0, 7) : new Date().toISOString().slice(0, 7);
        // tên tệp có giới hạn độ dài: rút gọn tên file / nội dung nếu quá dài
        for (let k = 0; k < 40 && b64u(JSON.stringify(r)).length > 780; k++) { if (r.f.length > 30) r.f = r.f.slice(0, -10); else if (r.nd.length > 20) r.nd = r.nd.slice(0, -10); else { r.f = ''; r.nd = r.nd.slice(0, 20); } }
        await put(PREFIX + month + '/' + Date.now().toString(36) + '_' + b64u(JSON.stringify(r)) + '.r.txt', '1',
          { access: 'public', addRandomSuffix: true, contentType: 'text/plain' });
      }
      return send(res, 200, { ok: true, n: recs.length });
    }

    if (body.action === 'recent') {
      const all = await listAll();
      // Tổng hợp toàn bộ (người soạn × biểu mẫu × tháng) để lọc, đếm chính xác dù danh sách chỉ trả 300 lượt gần nhất
      const am = {};
      all.forEach(function (r) { const k = [r.s || '', r.m || '', r.ti || '', String(r.t || '').slice(0, 7)].join('\u0001'); am[k] = (am[k] || 0) + (r.n || 1); });
      const agg = Object.keys(am).map(function (k) { return k.split('\u0001').concat([am[k]]); });
      return send(res, 200, { ok: true, total: all.length, agg: agg, recs: all.slice(0, 300).map(function (r) { const x = Object.assign({}, r); delete x.id; delete x.nd; delete x.f; return x; }) }); // nội dung soạn, tên file (có tên VĐV): chỉ quản trị viên xem
    }

    // Các thao tác còn lại cần quyền quản trị
    const f = fails.get(ip);
    if (f && f.until > Date.now()) return send(res, 429, { ok: false, error: 'Nhập sai quá nhiều lần. Thử lại sau ít phút.' });
    const admin = process.env.ADMIN_PASSWORD;
    if (!admin) return send(res, 503, { ok: false, error: 'Chưa đặt mật khẩu quản trị (ADMIN_PASSWORD) trên Vercel.' });
    const pw = req.headers['x-admin-password'] || '';
    if (!pw || !sameSecret(pw, admin)) {
      const n = (f ? f.n : 0) + 1;
      fails.set(ip, { n: n, until: n >= 5 ? Date.now() + 5 * 60 * 1000 : 0 });
      await new Promise(function (r) { setTimeout(r, 600); });
      return send(res, 401, { ok: false, error: 'Sai mật khẩu quản trị.' });
    }
    fails.delete(ip);

    if (body.action === 'list') return send(res, 200, { ok: true, recs: await listAll() });
    if (body.action === 'delete') {
      const ids = (Array.isArray(body.ids) ? body.ids : []).filter(function (u) { return typeof u === 'string' && /^https:\/\/[^/]+\.blob\.vercel-storage\.com\/stats\//.test(u); }).slice(0, 1000);
      if (ids.length) await del(ids);
      return send(res, 200, { ok: true, n: ids.length });
    }
    return send(res, 400, { ok: false, error: 'Thao tác không hợp lệ.' });
  } catch (e) {
    return send(res, 500, { ok: false, error: 'Lỗi máy chủ: ' + (e && e.message ? e.message : 'không rõ') });
  }
};
