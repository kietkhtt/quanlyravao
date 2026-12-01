/* Cài đặt chung của phần mềm (lưu trên Vercel Blob).
   GET  /api/settings                      -> { ok, settings, updatedAt }   (ai cũng đọc được)
   POST /api/settings  {action:'login'}    -> kiểm tra mật khẩu quản trị
   POST /api/settings  {action:'save', settings} -> lưu (chỉ khi đúng mật khẩu)
   Mật khẩu: biến môi trường ADMIN_PASSWORD trên Vercel (không lưu trong mã nguồn). */
const crypto = require('crypto');
const { put, list } = require('@vercel/blob');

const PATH = 'settings/current.json';
const MAX_BYTES = 200 * 1024;
const fails = new Map(); // chống dò mật khẩu: ip -> {n, until}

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

async function readBody(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') return JSON.parse(req.body || '{}');
  const chunks = []; let size = 0;
  for await (const c of req) { size += c.length; if (size > MAX_BYTES) throw new Error('too_large'); chunks.push(c); }
  return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
}

async function readCurrent() {
  const { blobs } = await list({ prefix: PATH, limit: 5 });
  const b = blobs.find(function (x) { return x.pathname === PATH; });
  if (!b) return { settings: null, updatedAt: null };
  const r = await fetch(b.url + '?v=' + new Date(b.uploadedAt).getTime(), { cache: 'no-store' });
  if (!r.ok) throw new Error('read_failed');
  return { settings: await r.json(), updatedAt: b.uploadedAt };
}

module.exports = async function handler(req, res) {
  try {
    if (req.method === 'GET') {
      const cur = await readCurrent();
      return send(res, 200, { ok: true, settings: cur.settings, updatedAt: cur.updatedAt });
    }
    if (req.method !== 'POST') return send(res, 405, { ok: false, error: 'Phương thức không hỗ trợ.' });

    const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
    const f = fails.get(ip);
    if (f && f.until > Date.now()) return send(res, 429, { ok: false, error: 'Nhập sai quá nhiều lần. Thử lại sau ít phút.' });

    const admin = process.env.ADMIN_PASSWORD;
    if (!admin) return send(res, 503, { ok: false, error: 'Chưa đặt mật khẩu quản trị (ADMIN_PASSWORD) trên Vercel.' });

    let body;
    try { body = await readBody(req); } catch (e) { return send(res, 400, { ok: false, error: 'Dữ liệu gửi lên không hợp lệ.' }); }
    const pw = req.headers['x-admin-password'] || body.password || '';
    if (!pw || !sameSecret(pw, admin)) {
      const n = (f ? f.n : 0) + 1;
      fails.set(ip, { n: n, until: n >= 5 ? Date.now() + 5 * 60 * 1000 : 0 });
      await new Promise(function (r) { setTimeout(r, 600); });
      return send(res, 401, { ok: false, error: 'Sai mật khẩu quản trị.' });
    }
    fails.delete(ip);

    if (body.action === 'login') return send(res, 200, { ok: true });

    if (body.action === 'save') {
      const s = body.settings;
      if (!s || typeof s !== 'object' || Array.isArray(s)) return send(res, 400, { ok: false, error: 'Thiếu nội dung cài đặt.' });
      const json = JSON.stringify(s);
      if (json.length > MAX_BYTES) return send(res, 413, { ok: false, error: 'Cài đặt quá lớn.' });
      const opts = { access: 'public', addRandomSuffix: false, allowOverwrite: true, contentType: 'application/json', cacheControlMaxAge: 60 };
      await put(PATH, json, opts);
      // giữ bản lưu cũ để khôi phục khi cần
      await put('settings/history/' + new Date().toISOString().replace(/[:.]/g, '-') + '.json', json, opts);
      return send(res, 200, { ok: true, updatedAt: new Date().toISOString() });
    }
    return send(res, 400, { ok: false, error: 'Thao tác không hợp lệ.' });
  } catch (e) {
    return send(res, 500, { ok: false, error: 'Lỗi máy chủ: ' + (e && e.message ? e.message : 'không rõ') });
  }
};
