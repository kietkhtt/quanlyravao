/* Tải file Word (.docx), Excel (.xlsx) hoặc PDF/ảnh lên -> tự lấy thông tin và điền vào biểu mẫu (hiện dùng cho M28).
   Đọc ngay trên máy, không gửi file ra ngoài. */
(function () {
  'use strict';
  const U = window.U;
  const fold = function (s) { return U.fold(String(s == null ? '' : s)).replace(/\s+/g, ' ').trim(); };
  const clean = function (s) { return String(s == null ? '' : s).replace(/ /g, ' ').replace(/[ \t]+/g, ' ').trim(); };
  // ô/dòng chỉ có dấu chấm, gạch… (chỗ trống của mẫu)
  const isFiller = function (s) { return !/[0-9A-Za-zÀ-ỹĐđ]/.test(String(s || '')); };

  /* ---------- 1) Lấy chữ và bảng từ file ---------- */
  function docxExtract(buf) {
    const zip = new window.PizZip(buf);
    const f = zip.file('word/document.xml');
    if (!f) throw new Error('File Word không hợp lệ (chỉ nhận .docx; file .doc cũ: mở bằng Word rồi “Lưu thành” .docx).');
    const xml = new DOMParser().parseFromString(f.asText(), 'application/xml');
    const W = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
    const body = xml.getElementsByTagNameNS(W, 'body')[0];
    const lines = [], tables = [];
    const ptext = function (p) {
      let s = '';
      const walk = function (n) {
        for (let c = n.firstChild; c; c = c.nextSibling) {
          if (c.nodeType !== 1) continue;
          const ln = c.localName;
          if (ln === 't') s += c.textContent;
          else if (ln === 'tab') s += ' ';
          else if (ln === 'br' || ln === 'cr') s += '\n';
          else if (ln !== 'pPr' && ln !== 'rPr' && ln !== 'del' && ln !== 'instrText') walk(c);
        }
      };
      walk(p);
      return s;
    };
    const walkBody = function (node) {
      for (let el = node.firstChild; el; el = el.nextSibling) {
        if (el.nodeType !== 1) continue;
        if (el.localName === 'p') { const t = clean(ptext(el)); if (t) lines.push(t); }
        else if (el.localName === 'tbl') {
          const rows = [];
          Array.prototype.forEach.call(el.childNodes, function (tr) {
            if (tr.localName !== 'tr') return;
            const row = [];
            Array.prototype.forEach.call(tr.childNodes, function (tc) {
              if (tc.localName !== 'tc') return;
              const ps = Array.prototype.filter.call(tc.getElementsByTagNameNS(W, 'p'), function () { return true; });
              const txt = ps.map(function (p) { return clean(ptext(p)); }).filter(Boolean).join('\n');
              const gs = tc.getElementsByTagNameNS(W, 'gridSpan')[0];
              const span = gs ? (+gs.getAttributeNS(W, 'val') || +gs.getAttribute('w:val') || 1) : 1;
              row.push(txt);
              for (let k = 1; k < span; k++) row.push(txt);
            });
            rows.push(row);
          });
          tables.push({ ctx: lines.slice(-3).join(' | '), ctxLast: lines[lines.length - 1] || '', rows: rows, at: lines.length });
        } else if (el.localName === 'sdt' || el.localName === 'sdtContent') walkBody(el);
      }
    };
    walkBody(body);
    return { lines: lines, tables: tables, method: 'Word (.docx)' };
  }
  function xlsxExtract(buf) {
    const sheets = window.XLSX_LITE.readAll(buf);
    const lines = [], tables = [], kv = {};
    const cs = function (v) { return v && typeof v === 'object' && v.date ? U.fmtShort(U.toISO(v.date)) : clean(v); };
    sheets.forEach(function (sh) {
      const rows = sh.rows.map(function (r) { return (r || []).map(cs); }).filter(function (r) { return r.some(Boolean); });
      if (!rows.length) return;
      const nonEmptyCols = Math.max.apply(null, rows.map(function (r) { return r.filter(Boolean).length; }));
      if (/thong tin chung|noi dung chung/.test(fold(sh.name)) || nonEmptyCols <= 2) {
        rows.forEach(function (r) {
          if (/^[a-z][a-z0-9_]*$/.test(r[2] || '')) { if (r[1] && !isFiller(r[1])) kv[r[2]] = String(r[1]); return; } // mã trường ở cột C
          const a = r.filter(Boolean); if (a.length >= 2) lines.push(a[0] + ': ' + a.slice(1).join(' ')); else if (a.length) lines.push(a[0]);
        });
      } else tables.push({ ctx: sh.name, sheet: sh.name, rows: rows, at: lines.length });
    });
    return { lines: lines, tables: tables, kv: kv, method: 'Excel (.xlsx)' };
  }
  async function pdfExtract(file, progress) {
    const res = await window.QLHL_QD.readFile(file, progress, { raw: true, maxPages: 60 });
    const lines = String(res.text || '').split('\n').map(function (l) { return clean(l.replace(/\s*\|\s*/g, ' ')); }).filter(Boolean);
    return { lines: lines.filter(function (l) { return l.indexOf('§ROW§') !== 0; }), tables: [], rowsText: res.text, method: res.method, thumb: res.thumb };
  }
  async function extract(file, progress) {
    const name = (file.name || '').toLowerCase();
    if (/\.docx$/.test(name)) return docxExtract(await U.readFileAsArrayBuffer(file));
    if (/\.xlsx$/.test(name)) return xlsxExtract(await U.readFileAsArrayBuffer(file));
    if (/\.doc$/.test(name)) throw new Error('File .doc (Word 97–2003) chưa đọc được: mở bằng Word rồi “Lưu thành” .docx.');
    if (/\.xls$/.test(name)) throw new Error('File .xls cũ chưa đọc được: mở bằng Excel rồi “Lưu thành” .xlsx.');
    if (/\.pdf$/.test(name) || /^image\//.test(file.type) || /\.(png|jpe?g)$/.test(name)) return pdfExtract(file, progress);
    throw new Error('Chỉ nhận file Word (.docx), Excel (.xlsx), PDF hoặc ảnh.');
  }

  /* ---------- 2) Bảng -> danh sách theo tiêu đề cột ---------- */
  // Số dòng tiêu đề: đến dòng đầu tiên có ô đầu là số thứ tự
  function headerRows(rows) {
    for (let i = 0; i < Math.min(rows.length, 4); i++) if (/^(\d+|[ivx]+)\.?$/i.test(clean(rows[i][0]))) return Math.max(1, i);
    return rows.length > 2 && /^(nam|nu|tu|den|hcv|hlv)/.test(fold(rows[1][2] || rows[1][1] || '')) ? 2 : 1;
  }
  function colLabels(rows, nh) {
    const n = Math.max.apply(null, rows.slice(0, nh + 1).map(function (r) { return r.length; }));
    const out = [];
    for (let c = 0; c < n; c++) {
      const parts = [];
      for (let r = 0; r < nh; r++) { const v = clean((rows[r] || [])[c]); if (v && parts.indexOf(v) < 0) parts.push(v); }
      out.push(fold(parts.join(' ')));
    }
    return out;
  }
  // rules: [[regex trên nhãn cột, khóa]] — cột đầu tiên khớp được dùng
  function mapTable(t, rules, opt) {
    opt = opt || {};
    const nh = headerRows(t.rows), labels = colLabels(t.rows, nh);
    const idx = {};
    rules.forEach(function (r) { if (idx[r[1]] != null) return; const i = labels.findIndex(function (l, k) { return r[0].test(l) && Object.keys(idx).every(function (q) { return idx[q] !== k; }); }); if (i >= 0) idx[r[1]] = i; });
    const out = [];
    t.rows.slice(nh).forEach(function (row) {
      const o = {};
      Object.keys(idx).forEach(function (k) { const v = clean(row[idx[k]]); if (v && !isFiller(v)) o[k] = v; });
      if (opt.post) opt.post(o, row, labels);
      const keys = Object.keys(o).filter(function (k) { return k !== 'gioi_tinh'; });
      if (!keys.length) return;
      if (/^(tong cong|cong|tong)/.test(fold(row[1] || row[0]))) return;
      out.push(o);
    });
    return { list: out, labels: labels };
  }
  const NAM_NU = function (o, row, labels) {
    // cột "Năm sinh" chia Nam / Nữ
    const iNam = labels.findIndex(function (l) { return /nam sinh nam$|^nam$/.test(l); }), iNu = labels.findIndex(function (l) { return /nam sinh nu$|^nu$/.test(l); });
    if (iNam >= 0 && clean(row[iNam]) && /^\d{4}$/.test(clean(row[iNam]))) { o.nam_sinh = clean(row[iNam]); o.gioi_tinh = 'Nam'; }
    if (iNu >= 0 && clean(row[iNu]) && /^\d{4}$/.test(clean(row[iNu]))) { o.nam_sinh = clean(row[iNu]); o.gioi_tinh = 'Nữ'; }
    if (o.gioi_tinh && !/^(Nam|Nữ)$/.test(o.gioi_tinh)) o.gioi_tinh = /n[ữu]/i.test(o.gioi_tinh) ? 'Nữ' : 'Nam';
  };

  /* ---------- 3) Ánh xạ cho M28 ---------- */
  const M28_TEXT = [
    ['muc_dich', /^1\.?\s*muc dich/], ['', /^2\.?\s*nhiem vu\s*$/], ['', /^a\.?\)?\s*nhiem vu chung/],
    ['nv_bhl', /^-?\s*nhiem vu cua (bhl|ban huan luyen)/], ['nv_vdv', /^-?\s*nhiem vu cua (vdv|van dong vien)/], ['', /^b\.?\)?\s*nhiem vu chuyen mon/],
    ['hl_the_luc', /^-?\s*huan luyen the luc/], ['hl_ky_thuat', /^-?\s*huan luyen ky thuat/], ['hl_chien_thuat', /^-?\s*huan luyen chien thuat/], ['hl_tam_ly', /^-?\s*huan luyen tam ly/], ['kiem_tra', /^-?\s*kiem tra,? danh gia/],
    ['', /^ii\.?\s*danh gia thuc trang/], ['', /^4\.?\s*phan tich/], ['dt_tg', /^a\)\s*the gioi/], ['dt_ca', /^b\)\s*(khu vuc )?chau a/], ['dt_dna', /^c\)\s*(khu vuc )?dong nam a/], ['', /^bang phan tich/],
    ['', /^iii\.?\s*muc tieu/], ['muc_tieu', /^1\.?\s*muc tieu/], ['', /^2\.?\s*chi tieu/], ['chi_tieu', /^-?\s*thanh tich thi dau ca doi/], ['kpi', /^-?\s*chi so hieu suat/], ['', /^bang chi tieu/],
    ['', /^iv\.?\s*lich/], ['', /^(v|vi)\.?\s*dieu kien dam bao/],
    ['dk1', /^1\.?\s*co so san bai/], ['dk2', /^2\.?\s*dung cu/], ['dk3', /^3\.?\s*kiem tra suc khoe/], ['dk4', /^4\.?\s*che do dinh duong/], ['dk5', /^5\.?\s*cac dieu kien khac/],
    ['', /^(phong qlhl|phu trach bo mon|ban huan luyen)\b/], ['', /^phan ii\b/], ['__ck', /^i\.?\s*chu ky huan luyen/],
    ['', /^ii\.?\s*de xuat/], ['dx1', /^1\.?\s*co so san bai/], ['dx2', /^2\.?\s*kiem tra suc khoe/], ['dx3', /^3\.?\s*tap huan/], ['dx4', /^4\.?\s*che do dinh duong/], ['dx5', /^5\.?\s*cac dieu kien khac/],
    ['', /^phu luc\b/], ['pl_khac', /^phu luc cac bieu mau/]
  ];
  // Word đánh số tự động: số mục (1., II., a)…) không nằm trong chữ -> so thêm mẫu bỏ số, chỉ với dòng ngắn dạng tiêu đề
  const NUMHEAD = /^(\(?[ivx]+|\d+|[a-d])[.)]\s/;
  const looseCache = new Map();
  function loose(re) {
    if (!looseCache.has(re)) {
      const src = re.source.replace(/^\^(\(v\|vi\)|\(i\|1\)|\(ii\|2\)|[ivx]+|\d+|[a-d])(\\\.\?\\\)\?|\\\.\?|\\\)|\\\.)\\s\*/, '^');
      looseCache.set(re, src === re.source ? null : new RegExp(src));
    }
    return looseCache.get(re);
  }
  function headTest(re, f) {
    if (re.test(f)) return true;
    const lr = f.length <= 90 && !NUMHEAD.test(f) ? loose(re) : null;
    return !!(lr && lr.test(f));
  }
  const GUIDE = /^\(?(phan cong nhiem vu cu the|theo dac thu|mau |phan phu luc)/;
  function sectionTexts(lines, out) {
    let cur = -1, key = '';
    const buf = {}, ckLines = [];
    lines.forEach(function (raw, li) {
      const l = clean(raw), f = fold(l);
      if (!l || /^\d{1,2}$/.test(l)) return; // số trang
      // tìm mốc tiếp theo (không quay lại mốc trước)
      for (let k = cur + 1; k < M28_TEXT.length; k++) {
        if (headTest(M28_TEXT[k][1], f)) {
          cur = k; key = M28_TEXT[k][0];
          const after = l.replace(/^[^:]*:\s*/, l.indexOf(':') >= 0 ? '' : l);
          if (key && key !== '__ck' && l.indexOf(':') >= 0 && after && !isFiller(after)) (buf[key] = buf[key] || []).push(after);
          return;
        }
      }
      if (!key) return;
      if (key === '__ck') { ckLines.push({ l: l, i: li }); return; }
      if (isFiller(l) || GUIDE.test(f)) return;
      (buf[key] = buf[key] || []).push(l);
    });
    Object.keys(buf).forEach(function (k) { if (buf[k].length) out[k] = buf[k].join('\n'); });
    return ckLines;
  }
  // Phần II: từng chu kỳ -> thời kỳ, giai đoạn, nhiệm vụ, chương trình; ghi lại vị trí để gắn bảng tỷ trọng / tuần
  function parseChuKy(lines, marks) {
    const list = [];
    let c = null, st = '', sub = '', key = '';
    const add = function (k, v) { v = clean(v); if (!v || isFiller(v)) return; c[k] = c[k] ? c[k] + '\n' + v : v; };
    const time = function (l) { const x = l.replace(/^[^:]*:\s*/, '').replace(/\s*Mục tiêu\s*:?\s*$/i, ''); return isFiller(x) || !/\d/.test(x) ? '' : clean(x); };
    const STAGE = { cbc: ['nv_cbc', 'ct_cbc_tl', 'ct_cbc_kct', 'ct_cbc_tlg'], cbcm: ['nv_cbcm', 'ct_cbcm_tl', 'ct_cbcm_kct', 'ct_cbcm_tlg'], cbtd: ['nv_cbtd', 'ct_cbtd', 'ct_cbtd', 'ct_cbtd'] };
    const GDN = { cbc: 'Chuẩn bị chung', cbcm: 'Chuẩn bị chuyên môn', cbtd: 'Chuẩn bị thi đấu' };
    lines.forEach(function (o) {
      const l = o.l.replace(/^[-–+•]\s*/, ''), f = fold(l);
      const m = f.match(/^(?:\d+\.?\s*)?chu ky\s*(\d+)\b\s*:?\s*(.*)$/);
      if (m) {
        if (/tuong tu/.test(m[2]) && !/\d{1,2}[\/.]\d/.test(m[2])) { c = null; return; }
        c = { _n: +m[1] }; st = ''; sub = ''; key = '';
        const r = l.match(/[Tt]ừ\s*(.+?)\s*(?:đến|Đến|-|–)\s*([^()]+?)\s*(?:\((\d+)\s*tuần\))?\s*$/);
        if (r) { if (!isFiller(r[1])) c.tu = clean(r[1]); if (!isFiller(r[2])) c.den = clean(r[2]); if (r[3]) c.so_tuan = r[3]; }
        list.push(c); marks.push({ i: o.i, ck: c._n, gd: '' }); return;
      }
      if (!c) return;
      const mark = function (g) { st = g; sub = ''; key = ''; marks.push({ i: o.i, ck: c._n, gd: GDN[g] || '' }); };
      let mm;
      if (/^muc tieu\s*:/.test(f) && !st && !c.muc_tieu) { mm = l.match(/:\s*(?:Chuẩn bị cho\s*)?(.*)$/i); if (mm && !isFiller(mm[1].replace(/^giải\s*/i, ''))) c.muc_tieu = clean(mm[1]); return; }
      if (/^(\d+(\.\d+)*\.?\s*)?thoi ky chuan bi\b/.test(f)) { mark('cb'); if (time(l)) c.tk_cb = time(l); key = 'mt_cb'; return; }
      if (/^(\d+(\.\d+)*\.?\s*)?giai doan chuan bi chung\b/.test(f)) { mark('cbc'); if (time(l)) c.gd_cbc = time(l); return; }
      if (/^(\d+(\.\d+)*\.?\s*)?giai doan chuan bi chuyen mon\b/.test(f)) { mark('cbcm'); if (time(l)) c.gd_cbcm = time(l); return; }
      if (/^(\d+(\.\d+)*\.?\s*)?thoi ky thi dau\b/.test(f)) { mark('td'); if (time(l)) c.tk_td = time(l); key = 'mt_td'; return; }
      if (/^(\d+(\.\d+)*\.?\s*)?giai doan chuan bi thi dau\b/.test(f)) { mark('cbtd'); if (time(l)) c.gd_cbtd = time(l); return; }
      if (/^(\d+(\.\d+)*\.?\s*)?giai doan thi dau\b/.test(f)) { mark('gdtd'); if (time(l)) c.tg_td = time(l); key = 'dc_td'; return; }
      if (/^(\d+(\.\d+)*\.?\s*)?thoi ky chuyen tiep\b/.test(f)) { mark('ct'); if (time(l)) c.tk_ct = time(l); key = 'nd_ct'; return; }
      if (/^muc tieu\s*:?\s*$/.test(f)) return;
      if (/^(\(?mau |dac diem chung\b)/.test(f) && !/^dac diem\s*:/.test(f)) return;
      const S = STAGE[st];
      if (S) {
        if (/^([a-d][).]\s*)?nhiem vu/.test(f)) { sub = 'nv'; key = S[0]; return; }
        if (/^([a-d][).]\s*)?(ty trong|ty le)/.test(f)) { sub = 'tt'; key = ''; return; }
        if (/^([a-d][).]\s*)?xay dung cac chuong trinh/.test(f)) { sub = 'ct'; key = S[1]; return; }
        if (/^([a-d][).]\s*)?ke hoach (huan luyen )?tuan/.test(f)) { sub = 'tuan'; key = ''; return; }
        if (sub === 'ct' && st !== 'cbtd') {
          if ((mm = l.match(/^Thể lực\s*:?\s*(.*)$/i))) { key = S[1]; add(key, mm[1]); return; }
          if ((mm = l.match(/^Kỹ[\s-]*chiến thuật\s*:?\s*(.*)$/i))) { key = S[2]; add(key, mm[1]); return; }
          if ((mm = l.match(/^Tâm lý\s*:?\s*(.*)$/i))) { key = S[3]; add(key, mm[1]); return; }
        }
      }
      if (S && (sub === 'tt' || sub === 'tuan')) return; // dòng của bảng (PDF) -> bảng nhập từ Word/Excel
      if (st === 'gdtd' && /^thi dau giai/.test(f)) { add('gd_td', l.indexOf(':') >= 0 ? l.slice(l.indexOf(':') + 1) : l.replace(/^Thi đấu giải\s*/i, '')); return; }
      if (/^\.{3,}|^…/.test(l) || isFiller(l)) return;
      if (key) add(key, l); else add('noi_dung', l);
    });
    list.forEach(function (x) { delete x._n; ['gd_td'].forEach(function (k) { if (x[k] && /^lịch thi đấu:?$/i.test(x[k])) delete x[k]; }); });
    return list.filter(function (x) { return Object.keys(x).length; });
  }
  function m28Tables(src, out) {
    src.tables.forEach(function (t) {
      if (!t.rows.length) return;
      const nh = headerRows(t.rows), head = colLabels(t.rows, nh).join(' | '), ctx = fold(t.ctxLast || t.ctx || '');
      const sheet = fold(t.sheet || '');
      const put = function (key, list) { if (list.length) out[key] = (out[key] || []).concat(list); };
      const HT = [/ho (va|&) ten|^ho ten/, 'ho_ten'];
      // vị trí bảng trong Phần II -> chu kỳ, giai đoạn
      const where = function () { let w = null; (out.__marks || []).forEach(function (mk) { if (mk.i < t.at) w = mk; }); return w || {}; };
      if (!t.sheet && /ty (le|trong)/.test(head) && /phan loai/.test(head)) {
        const w = where(), o = { ck: String(w.ck || 1), gd: w.gd || 'Chuẩn bị chung' };
        const val = function (x) { x = clean(x); return x && !isFiller(x) ? x : ''; };
        t.rows.slice(nh).forEach(function (row) {
          const a = fold(row[0]), b = fold(row[2]);
          const setv = function (k, v) { v = val(v); if (v) o[k] = v; };
          if (/the luc chung/.test(b)) { setv('tl', row[1]); setv('tlc', row[3]); setv('tlc_h', row[4]); }
          else if (/chuyen mon/.test(b)) { setv('cm', row[3]); setv('cm_h', row[4]); }
          else if (/ky thuat/.test(b)) { setv('kct', row[1]); setv('kt', row[3]); setv('kt_h', row[4]); }
          else if (/chien thuat/.test(b)) { setv('ct', row[3]); setv('ct_h', row[4]); }
          else if (/tam ly|thi dau kiem tra/.test(a)) { setv('tly', row[1]); setv('tly_h', row[4]); }
        });
        if (Object.keys(o).length > 2) put('ds_tt', [o]);
        return;
      }
      if (!t.sheet && /thu 2/.test(head) && /thu (6|7)/.test(head)) {
        const w = where(), labs = colLabels(t.rows, nh);
        const col = function (k) { return labs.findIndex(function (x) { return x === 'thu ' + k; }); };
        const cj = function (x) { return clean(x).split('\n').map(clean).filter(function (q) { return q && !isFiller(q); }).reduce(function (a, q) { if (a.length && /^\(/.test(q)) a[a.length - 1] += ' ' + q; else a.push(q); return a; }, []).join('; '); };
        const list = [];
        t.rows.slice(nh).forEach(function (row) {
          const o = { ck: String(w.ck || 1), gd: w.gd || 'Chuẩn bị chung', buoi: cj(row[0]) };
          [2, 3, 4, 5, 6, 7].forEach(function (k) { const i = col(k); if (i >= 0 && cj(row[i])) o['t' + k] = cj(row[i]); });
          if (Object.keys(o).length > 3) list.push(o); else if (o.buoi && list.length) list[list.length - 1].buoi += '; ' + o.buoi;
        });
        put('ds_tuan', list);
        return;
      }
      if (/thong tin co ban/.test(head) || /thuc trang vdv/.test(sheet)) {
        put('ds_vdv', mapTable(t, [HT, [/thong tin co ban/, '_info'], [/uu diem/, 'uu_diem'], [/khuyet diem/, 'khuyet_diem'], [/bien phap/, 'bien_phap'], [/thanh tich/, 'thanh_tich'], [/du bao/, 'du_bao'], [/tiem nang/, 'tiem_nang'],
          [/don vi/, 'don_vi'], [/nam sinh/, 'nam_sinh'], [/gioi tinh/, 'gioi_tinh'], [/chieu cao/, 'chieu_cao'], [/hang can|noi dung/, 'hang_can'], [/tham nien/, 'tham_nien'], [/hoc van/, 'hoc_van'], [/tien su/, 'tien_su']], {
          post: function (o) {
            if (o._info) {
              o._info.split('\n').forEach(function (l) {
                const m = l.match(/^\s*\d+\.?\s*([^:]+):\s*(.*)$/); if (!m || isFiller(m[2])) return;
                const k = fold(m[1]), v = clean(m[2]);
                if (/don vi/.test(k)) o.don_vi = v; else if (/nam sinh/.test(k)) o.nam_sinh = v; else if (/gioi tinh/.test(k)) o.gioi_tinh = /n[ữu]/i.test(v) ? 'Nữ' : 'Nam';
                else if (/chieu cao/.test(k)) o.chieu_cao = v; else if (/hang can|noi dung/.test(k)) o.hang_can = v; else if (/tham nien/.test(k)) o.tham_nien = v;
                else if (/hoc van/.test(k)) o.hoc_van = v; else if (/tien su|chan thuong/.test(k)) o.tien_su = v;
              });
              delete o._info;
            }
          } }).list);
      } else if (/doi thu/.test(head) || /doi thu/.test(sheet)) {
        put('ds_dt', mapTable(t, [[/vdv viet nam|^vdv/, 'vdv'], [/hang can|noi dung/, 'noi_dung'], [/thanh tich hien tai/, 'thanh_tich'], [/doi thu tranh chap|^doi thu/, 'doi_thu'], [/quoc gia/, 'quoc_gia'], [/thanh tich doi thu/, 'thanh_tich_dt'], [/giai/, 'giai']], {
          post: function (o) { if (o.doi_thu) o.doi_thu = o.doi_thu.split('\n').map(function (x) { return x.replace(/^\s*\d+\.\s*/, '').trim(); }).filter(function (x) { return x && !isFiller(x); }).join('\n'); if (!o.doi_thu) delete o.doi_thu; } }).list);
      } else if (/quoc tich/.test(head) || /chuyen gia/.test(sheet)) {
        put('ds_cg', mapTable(t, [HT, [/quoc tich/, 'quoc_tich'], [/chuyen mon/, 'chuyen_mon'], [/thanh tich/, 'thanh_tich'], [/kinh phi/, 'kinh_phi'], [/thoi gian/, 'thoi_gian'], [/nam sinh/, 'nam_sinh'], [/gioi tinh/, 'gioi_tinh']], { post: NAM_NU }).list);
      } else if (/(chuc vu|chuc danh).*(trinh do|tham nien)|trinh do chuyen mon/.test(head) || /ban huan luyen/.test(sheet)) {
        put('ds_bhl', mapTable(t, [HT, [/chuc vu|chuc danh/, 'chuc_danh'], [/don vi/, 'don_vi'], [/nam sinh/, 'nam_sinh'], [/gioi tinh/, 'gioi_tinh'], [/trinh do/, 'trinh_do'], [/tham nien/, 'tham_nien'], [/thanh tich/, 'thanh_tich']], { post: NAM_NU }).list);
      } else if (/du kien thanh tich|hcv/.test(head) && /ho (va|&) ten|ho ten/.test(head) || /chi tieu thanh tich/.test(sheet)) {
        put('ds_ct', mapTable(t, [HT, [/noi dung|hang can/, 'noi_dung'], [/hcv/, 'hcv'], [/hcb/, 'hcb'], [/hcd/, 'hcd'], [/giai/, 'giai'], [/nam sinh/, 'nam_sinh'], [/gioi tinh/, 'gioi_tinh']], { post: NAM_NU }).list);
      } else if (/ten giai/.test(head) || /thi dau (quoc te|trong nuoc)/.test(sheet)) {
        const key = /trong nuoc/.test(ctx + ' ' + sheet) ? 'ds_tdtn' : 'ds_tdqt';
        put(key, mapTable(t, [[/ten giai/, 'ten'], [/tu$|thoi gian tu/, 'tu'], [/den$|thoi gian den/, 'den'], [/dia diem/, 'dia_diem'], [/hlv/, 'hlv'], [/vdv/, 'vdv'], [/chi tieu/, 'chi_tieu'], [/kinh phi/, 'kinh_phi']]).list);
      } else if (/noi dung tap huan/.test(head) || /tap huan (ngoai|trong) nuoc/.test(sheet)) {
        const key = /trong nuoc/.test(ctx + ' ' + sheet) ? 'ds_thtn' : 'ds_thnn';
        put(key, mapTable(t, [[/noi dung tap huan/, 'ten'], [/tu$|thoi gian tu/, 'tu'], [/den$|thoi gian den/, 'den'], [/dia diem/, 'dia_diem'], [/hlv/, 'hlv'], [/vdv/, 'vdv'], [/kinh phi/, 'kinh_phi']]).list);
      } else if (/danh muc/.test(head) && /don gia|so luong/.test(head) || /thiet bi/.test(sheet)) {
        put('ds_tb', mapTable(t, [[/danh muc/, 'ten'], [/don vi tinh|dvt/, 'dvt'], [/nhan hieu|xuat xu/, 'nhan_hieu'], [/ky ma hieu/, 'ky_ma_hieu'], [/so luong/, 'so_luong'], [/don gia/, 'don_gia']]).list);
      } else if (/chu ky/.test(sheet) && /tu/.test(head)) {
        put('ds_ck', mapTable(t, [[/^tu/, 'tu'], [/^den/, 'den'], [/so tuan/, 'so_tuan'], [/muc tieu.*giai/, 'muc_tieu'], [/^thoi ky chuan bi/, 'tk_cb'], [/^giai doan chuan bi chung/, 'gd_cbc'], [/^giai doan chuan bi chuyen mon/, 'gd_cbcm'], [/^thoi ky thi dau/, 'tk_td'], [/^giai doan thi dau/, 'tg_td'], [/^thi dau giai/, 'gd_td'], [/^thoi ky chuyen tiep/, 'tk_ct'], [/^noi dung khac/, 'noi_dung']]).list);
      }
    });
  }
  function m28Parse(src, t) {
    const out = {};
    const all = src.lines.join('\n');
    let m = all.match(/KẾ HOẠCH HUẤN LUYỆN NĂM\s*(\d{4})/i); if (m) out.nam = m[1];
    m = all.match(/ĐỘI TUYỂN( TRẺ)?\s+([A-ZÀ-ỸĐa-zà-ỹđ][^\n|…]{1,40})/); if (m && !/^\/?TRẺ\s*…/.test(m[2])) { out.doi_tuyen = clean(m[2]).replace(/\s+QUỐC GIA.*$/i, ''); out.doi_tuyen = out.doi_tuyen.charAt(0) + out.doi_tuyen.slice(1).toLowerCase(); if (m[1]) out.cap = 'Đội tuyển trẻ'; }
    m = all.match(/Quyết định số\s*(\d{1,5})\s*\/\s*QĐ/i); if (m) out.so_qd = m[1];
    m = all.match(/Quyết định số[^\n]{0,30}?ngày\s*(\d{1,2})\s*[\/.-]\s*(\d{1,2})\s*[\/.-]\s*(\d{4})/i) || all.match(/Quyết định số[^\n]{0,30}?ngày\s*(\d{1,2})\s*tháng\s*(\d{1,2})\s*năm\s*(\d{4})/i);
    if (m) { const iso = m[3] + '-' + U.pad2(+m[2]) + '-' + U.pad2(+m[1]); if (U.parseISO(iso)) out.ngay_qd = iso; }
    // Excel “Thông tin chung”: dòng “Nhãn: nội dung” khớp nhãn trường
    const byLabel = {};
    (t.fields || []).forEach(function (f) { if (f.key && f.label && f.type !== 'people') byLabel[fold(f.label).replace(/^\d+[a-c]?\.\s*/, '')] = f.key; });
    src.lines.forEach(function (l) {
      const i = l.indexOf(':'); if (i < 1) return;
      const k = byLabel[fold(l.slice(0, i)).replace(/^\d+[a-c]?\.\s*/, '')]; const v = clean(l.slice(i + 1));
      if (k && v && !isFiller(v) && out[k] == null && src.method.indexOf('Excel') === 0) out[k] = v;
    });
    // Excel: nội dung lấy theo nhãn ở trang “Thông tin chung”; Word/PDF: theo các mục của mẫu
    if (src.kv) (t.fields || []).forEach(function (f) { if (f.key && src.kv[f.key] != null) out[f.key] = src.kv[f.key]; });
    const ck = src.method.indexOf('Excel') === 0 ? [] : sectionTexts(src.lines, out);
    out.__marks = [];
    const cks = parseChuKy(ck, out.__marks);
    if (cks.length) out.ds_ck = cks;
    m28Tables(src, out);
    delete out.__marks;
    // PDF: danh sách có cột “Họ và tên” (đọc bằng bộ đọc Quyết định)
    // PDF/ảnh: bảng mất cấu trúc khi chuyển PDF -> chỉ lấy các mục văn bản; bảng nên nhập từ Word/Excel
    // Bỏ dòng ví dụ có sẵn trong mẫu (Nguyễn Văn A, B…)
    Object.keys(out).forEach(function (k) {
      if (!Array.isArray(out[k])) return;
      out[k] = out[k].filter(function (o) { return !(/^Nguyễn Văn [A-E]$/.test(o.ho_ten || o.vdv || '') && Object.keys(o).filter(function (q) { return !/^(ho_ten|vdv|gioi_tinh)$/.test(q); }).length === 0); });
      if (!out[k].length) delete out[k];
    });
    return out;
  }
  const PARSERS = { m28: m28Parse };

  /* ---------- 4) File Excel mẫu nhiều trang (mỗi bảng 1 trang) ---------- */
  function excelTemplate(t, d) {
    const X = window.XLSX_LITE;
    const info = [['Mục', 'Nội dung', 'Mã (không sửa)']];
    (t.fields || []).forEach(function (f) { if (f.key && !f.group && f.type !== 'people' && f.type !== 'check') info.push([f.label, d[f.key] == null ? '' : String(d[f.key]), f.key]); });
    const sheets = [{ name: 'Thông tin chung', rows: info, widths: [46, 90, 14], header: true, freeze: true, grid: true }];
    (t.fields || []).forEach(function (f) {
      if (f.type !== 'people') return;
      const name = f.label.replace(/^\d+[a-c]?\.\s*/, '').replace(/[\\/?*[\]:]/g, ' ').slice(0, 31);
      const rows = [['STT'].concat(f.columns.map(function (c) { return c.label; }))].concat((d[f.key] || []).map(function (r, i) { return [String(i + 1)].concat(f.columns.map(function (c) { return r[c.key] == null ? '' : String(r[c.key]); })); }));
      sheets.push({ name: name, rows: rows, widths: [6].concat(f.columns.map(function () { return 20; })), header: true, freeze: true, grid: true, blankRows: 15 });
    });
    U.download(X.write(sheets), window.QLHL_APP.safeName(t.code + ' - ' + t.title) + ' (mau nhap).xlsx');
  }
  // Excel mẫu của chính phần mềm: trang tính đặt tên theo danh sách -> khớp thẳng nhãn cột
  function ownSheets(src, t, out) {
    src.tables.forEach(function (tb) {
      if (!tb.sheet) return;
      const f = (t.fields || []).find(function (x) { return x.type === 'people' && fold(x.label.replace(/^\d+[a-c]?\.\s*/, '')).slice(0, 31) === fold(tb.sheet); });
      if (!f) return;
      const head = tb.rows[0].map(fold);
      const list = tb.rows.slice(1).map(function (row) {
        const o = {};
        f.columns.forEach(function (c) { const i = head.indexOf(fold(c.label)); if (i >= 0 && clean(row[i]) && !isFiller(row[i])) o[c.key] = clean(row[i]); });
        return o;
      }).filter(function (o) { return Object.keys(o).length; });
      if (list.length) out[f.key] = list;
      tb.done = true;
    });
    src.tables = src.tables.filter(function (x) { return !x.done; });
  }

  /* ---------- 5) Hộp thoại ---------- */
  async function open(A) {
    const t = A.getTpl(A.st.tplId);
    const cfg = t.fileImport || {};
    const r = await A.dialog('<h3>Tải file lên để tự điền ' + U.esc(t.code) + '</h3>' +
      '<p class="muted">Chọn file <b>Word (.docx)</b>, <b>Excel (.xlsx)</b> hoặc <b>PDF/ảnh</b> của kế hoạch đã có. Phần mềm đọc ngay trên máy (không gửi ra ngoài), tự nhận các mục (mục đích, nhiệm vụ, mục tiêu, điều kiện…) và các bảng (chuyên gia, BHL, VĐV, đối thủ, chỉ tiêu, lịch thi đấu, tập huấn, chu kỳ, tỷ trọng, kế hoạch tuần, thiết bị).</p>' +
      '<input type="file" id="fi-file" accept=".docx,.xlsx,.pdf,image/*">' +
      '<p class="muted" style="margin-top:8px">Chưa có file? <button type="button" class="btn sm" id="fi-tpl">Tải Excel mẫu (mỗi bảng 1 trang tính)</button> — điền rồi tải lên lại.</p>',
      [{ label: 'Huỷ', value: 'cancel' }, { label: 'Đọc file', value: 'ok', primary: true }],
      function (body) { body.querySelector('#fi-tpl').addEventListener('click', function () { excelTemplate(t, A.filled(t, A.data())); }); });
    if (r !== 'ok') return;
    const file = (document.getElementById('fi-file') || {}).files && document.getElementById('fi-file').files[0];
    if (!file) { A.toast('Chưa chọn file.', true); return; }
    const dlg = document.getElementById('dlg'), body = document.getElementById('dlg-body');
    body.innerHTML = '<h3>Đang đọc file…</h3><p id="fi-prog" class="muted">Đang chuẩn bị…</p>';
    dlg.showModal();
    let src, info;
    try {
      src = await extract(file, function (m) { const el = document.getElementById('fi-prog'); if (el) el.textContent = m; });
      info = {};
      if (src.method.indexOf('Excel') === 0) ownSheets(src, t, info);
      Object.assign(info, Object.assign((PARSERS[cfg.kind] || m28Parse)(src, t), info));
    } catch (e) {
      dlg.close(); await new Promise(function (r2) { setTimeout(r2, 60); }); A.toast('Không đọc được file: ' + e.message, true); return;
    }
    dlg.close();
    await new Promise(function (r2) { setTimeout(r2, 60); });
    const labelOf = function (k) { const f = (t.fields || []).find(function (x) { return x.key === k; }); return f ? f.label : k; };
    const keys = Object.keys(info).filter(function (k) { return k !== 'khung_mau' && info[k] != null && info[k] !== ''; });
    if (!keys.length) { A.toast('Không nhận ra được mục nào trong file. Kiểm tra file có đúng mẫu ' + t.code + ' không, hoặc dùng “Tải Excel mẫu”.', true); return; }
    const rows = keys.map(function (k) {
      const v = info[k];
      const show = Array.isArray(v) ? v.length + ' dòng' + (v[0] ? ' — ' + Object.keys(v[0]).slice(0, 3).map(function (q) { return v[0][q]; }).join(', ') : '') : String(v).replace(/\n/g, ' / ');
      return '<tr><td><input type="checkbox" data-fk="' + U.esc(k) + '" checked></td><td>' + U.esc(labelOf(k)) + '</td><td>' + U.esc(show.length > 90 ? show.slice(0, 90) + '…' : show) + '</td></tr>';
    }).join('');
    const r2 = await A.dialog('<h3>Thông tin đọc được (' + keys.length + ' mục)</h3><p class="muted">Cách đọc: ' + U.esc(src.method) + '. Bỏ chọn mục không muốn điền.</p>' +
      '<div class="tbl-wrap" style="max-height:360px;overflow:auto"><table class="list"><thead><tr><th></th><th>Mục</th><th>Nội dung</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
      '<label class="check"><input type="checkbox" id="fi-over" checked><span>Ghi đè những ô đã nhập trước đó</span></label>',
      [{ label: 'Huỷ', value: 'cancel' }, { label: 'Điền vào mẫu', value: 'ok', primary: true }]);
    if (r2 !== 'ok') return;
    const over = document.getElementById('fi-over').checked;
    const pick = {};
    document.querySelectorAll('#dlg [data-fk]').forEach(function (c) { if (c.checked) pick[c.dataset.fk] = true; });
    const d = A.data();
    let n = 0;
    Object.keys(pick).forEach(function (k) {
      const v = info[k];
      if (Array.isArray(v)) { if (over || !(d[k] || []).length) d[k] = v; else d[k] = (d[k] || []).concat(v); n++; }
      else if (over || !String(d[k] || '').trim()) { d[k] = v; n++; }
    });
    A.afterImport();
    A.toast('Đã điền ' + n + ' mục từ file. Kiểm tra lại trước khi xuất.');
  }

  window.QLHL_FILEIMPORT = { open: open, extract: extract, parse: function (kind, src, t) { return (PARSERS[kind] || m28Parse)(src, t); }, excelTemplate: excelTemplate };
})();
