/* Đọc Quyết định tập huấn (PDF hoặc ảnh) NGAY TRÊN MÁY — không gửi file ra ngoài.
   - PDF có chữ: lấy chữ bằng pdf.js.
   - PDF scan / ảnh chụp: nhận dạng chữ tiếng Việt (OCR) bằng Tesseract.
   Sau đó tách: số QĐ, ngày QĐ, đội tuyển, thời gian, địa điểm, danh sách HLV/VĐV.
   Người dùng luôn được xem và sửa kết quả trước khi điền vào mẫu. */
(function () {
  'use strict';
  const U = window.U;
  const BASE = (function () { const a = document.createElement('a'); a.href = 'vendor/'; return a.href; })();

  let pdfjsP = null;
  function loadPdfjs() {
    if (!pdfjsP) {
      pdfjsP = import(BASE + 'pdfjs/pdf.min.mjs').then(function (m) {
        m.GlobalWorkerOptions.workerSrc = BASE + 'pdfjs/pdf.worker.min.mjs';
        return m;
      });
    }
    return pdfjsP;
  }
  let tessP = null;
  function loadTesseract() {
    if (window.Tesseract) return Promise.resolve(window.Tesseract);
    if (!tessP) {
      tessP = new Promise(function (res, rej) {
        const s = document.createElement('script');
        s.src = BASE + 'tesseract/tesseract.min.js';
        s.onload = function () { res(window.Tesseract); };
        s.onerror = function () { rej(new Error('Không tải được bộ nhận dạng chữ.')); };
        document.head.appendChild(s);
      });
    }
    return tessP;
  }

  // Nhận diện cột theo tiêu đề bảng
  const COLMAP = [
    [/^(tt|stt|so tt)$/, 'tt'], [/ho va ten|ho ten/, 'ho_ten'], [/nam|nam sinh/, 'nam_sinh'], [/gioi|gioi tinh/, 'gioi_tinh'],
    [/don vi|dia phuong|noi cu/, 'don_vi'], [/chuc vu|chuc danh|nhiem vu|vi tri/, 'chuc_danh'], [/ghi chu/, 'ghi_chu']
  ];
  function colKey(t) {
    const f = U.fold(t).replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim();
    for (const c of COLMAP) if (c[0].test(f)) return c[1];
    return null;
  }
  // rows: [{yd, parts:[{x, w, s}]}] — yd tăng dần từ trên xuống, parts đã gộp thành cụm
  function rowsToText(rows) {
    rows.sort(function (a, b) { return a.yd - b.yd; });
    rows.forEach(function (r) { r.parts.sort(function (a, b) { return a.x - b.x; }); });
    const lines = [];
    // tìm dòng tiêu đề bảng
    const hi = rows.findIndex(function (r) { return r.parts.some(function (p) { return /ho va ten|ho ten/.test(U.fold(p.s)); }); });
    if (hi >= 0) {
      // cột = các cụm của dòng tiêu đề (+ dòng tiêu đề thứ 2 sát dưới, VD "sinh", "tính")
      const cols = [];
      rows[hi].parts.forEach(function (p) { cols.push({ x: p.x, cx: p.x + p.w / 2, t: p.s }); });
      const h = rows[hi];
      [rows[hi - 1], rows[hi + 1]].forEach(function (r2) {
        if (!r2 || Math.abs(r2.yd - h.yd) > 25 || r2.parts.some(function (p) { return /^\d{1,3}[.)]?(\s|$)/.test(p.s); })) return;
        r2.parts.forEach(function (p) {
          const c = cols.reduce(function (best, c) { return !best || Math.abs(c.cx - (p.x + p.w / 2)) < Math.abs(best.cx - (p.x + p.w / 2)) ? c : best; }, null);
          if (c && Math.abs(c.cx - (p.x + p.w / 2)) < 40) c.t += ' ' + p.s; else cols.push({ x: p.x, cx: p.x + p.w / 2, t: p.s });
        });
        r2._hdr = true;
      });
      cols.sort(function (a, b) { return a.cx - b.cx; });
      cols.forEach(function (c) { c.key = colKey(c.t); });
      const nameCol = cols.find(function (c) { return c.key === 'ho_ten'; });
      const nearest = function (x) { return cols.reduce(function (best, c) { return !best || Math.abs(c.cx - x) < Math.abs(best.cx - x) ? c : best; }, null); };
      // các dòng phía dưới tiêu đề
      const recs = []; const loose = [];
      let i = hi + 1;
      for (; i < rows.length; i++) {
        const r = rows[i];
        if (r._hdr) continue;
        const txt = r.parts.map(function (p) { return p.s; }).join(' ');
        if (/^\s*(nơi nhận|kt\.|tm\.|người lập|cục trưởng)/i.test(txt) && recs.length) break;
        const first = r.parts[0];
        const m = first && first.s.match(/^(\d{1,3})\s*[.)]?\s*(.*)$/);
        const cells = {};
        r.parts.forEach(function (p, k) {
          let str = p.s, x = p.x + p.w / 2;
          if (k === 0 && m) {
            if (!m[2]) return;              // chỉ có số thứ tự
            str = m[2]; x = nameCol ? nameCol.cx : x;
          }
          let c = nearest(x);
          if (c && c.key === 'tt' && !/^\d{1,3}[.)]?$/.test(str.trim())) c = cols[cols.indexOf(c) + 1] || c;
          if (!c || !c.key || c.key === 'tt') return;
          cells[c.key] = (cells[c.key] ? cells[c.key] + ' ' : '') + str;
        });
        if (m) recs.push({ yd: r.yd, n: +m[1], cells: cells });
        else if (Object.keys(cells).length) loose.push({ yd: r.yd, cells: cells });
      }
      // gắn chữ của dòng phụ (ô nhiều dòng) vào dòng có số thứ tự gần nhất; dòng phía trên đặt trước
      loose.forEach(function (l) {
        let best = null;
        recs.forEach(function (rc) { if (!best || Math.abs(rc.yd - l.yd) < Math.abs(best.yd - l.yd)) best = rc; });
        if (!best || Math.abs(best.yd - l.yd) > 40) return;
        Object.keys(l.cells).forEach(function (k) {
          best.cells[k] = l.yd < best.yd ? l.cells[k] + (best.cells[k] ? ' ' + best.cells[k] : '') : (best.cells[k] ? best.cells[k] + ' ' : '') + l.cells[k];
        });
      });
      rows.slice(0, hi).forEach(function (r) { lines.push(r.parts.map(function (p) { return p.s; }).join(' ')); });
      recs.forEach(function (rc) { lines.push('§ROW§' + JSON.stringify(rc.cells)); });
      rows.slice(i).forEach(function (r) { lines.push(r.parts.map(function (p) { return p.s; }).join(' ')); });
      return lines.join('\n');
    }
    return rows.map(function (r) { return r.parts.map(function (p) { return p.s.replace(/\s+/g, ' ').trim(); }).filter(Boolean).join(' | '); }).join('\n');
  }
  // Gom các mảnh chữ của pdf.js thành dòng theo toạ độ
  function itemsToLines(items) {
    const rows = [];
    items.forEach(function (it) {
      if (!it.str || !it.str.trim()) return;
      const y = Math.round(it.transform[5]), x = it.transform[4];
      let row = rows.find(function (r) { return Math.abs(r.y - y) <= 4; });
      if (!row) { row = { y: y, yd: -y, parts: [] }; rows.push(row); }
      row.parts.push({ x: x, s: it.str, w: it.width || 0 });
    });
    rows.sort(function (a, b) { return b.y - a.y; });
    // gộp mảnh sát nhau thành cụm (khoảng cách nhỏ = cùng ô)
    rows.forEach(function (r) {
      r.parts.sort(function (a, b) { return a.x - b.x; });
      const merged = [];
      r.parts.forEach(function (p) {
        const last = merged[merged.length - 1];
        if (last && p.x - (last.x + last.w) <= 6) { last.s += (p.x - (last.x + last.w) > 1.5 ? ' ' : '') + p.s; last.w = p.x + p.w - last.x; }
        else merged.push({ x: p.x, w: p.w, s: p.s });
      });
      r.parts = merged;
    });
    return rowsToText(rows);
  }
  // Kết quả OCR -> dòng có toạ độ (gộp từ gần nhau thành cụm)
  function ocrToText(data) {
    const lines = [];
    (data.blocks || []).forEach(function (bl) { (bl.paragraphs || []).forEach(function (pa) { (pa.lines || []).forEach(function (ln) { lines.push(ln); }); }); });
    if (!lines.length) return data.text || '';
    // dòng OCR có thể tách theo cột -> gom theo toạ độ y
    const rows = [];
    lines.forEach(function (ln) {
      const yc = (ln.bbox.y0 + ln.bbox.y1) / 2, h = ln.bbox.y1 - ln.bbox.y0;
      let row = rows.find(function (r) { return Math.abs(r.yc - yc) < Math.max(6, h * 0.5); });
      if (!row) { row = { yc: yc, yd: yc, parts: [] }; rows.push(row); }
      const words = ln.words || [];
      let cur = null;
      words.forEach(function (w) {
        if (cur && w.bbox.x0 - cur.end <= Math.max(18, (w.bbox.y1 - w.bbox.y0) * 0.9)) { cur.s += ' ' + w.text; cur.end = w.bbox.x1; cur.w = cur.end - cur.x; }
        else { cur = { x: w.bbox.x0, end: w.bbox.x1, w: w.bbox.x1 - w.bbox.x0, s: w.text }; row.parts.push(cur); }
      });
    });
    rows.sort(function (a, b) { return a.yc - b.yc; });
    return rowsToText(rows);
  }

  async function ocr(images, progress) {
    const T = await loadTesseract();
    progress('Đang khởi động bộ nhận dạng chữ tiếng Việt (lần đầu mất khoảng 10–20 giây)…');
    const worker = await T.createWorker('vie', 1, {
      workerPath: BASE + 'tesseract/worker.min.js',
      corePath: BASE + 'tesseract/core',
      langPath: BASE + 'tesseract/lang',
      gzip: true,
      logger: function (m) { if (m.status === 'recognizing text') progress('Đang nhận dạng chữ… ' + Math.round((m.progress || 0) * 100) + '%'); }
    });
    try {
      let text = '';
      for (let i = 0; i < images.length; i++) {
        progress('Đang nhận dạng trang ' + (i + 1) + '/' + images.length + '…');
        const r = await worker.recognize(images[i], {}, { text: true, blocks: true });
        text += (r.data ? ocrToText(r.data) : '') + '\n';
      }
      return text;
    } finally { await worker.terminate(); }
  }

  // Đọc chữ trong các ô ký số / ô nhập trên trang (số, ngày văn bản được chèn khi ký số)
  async function sigFieldItems(page, progress) {
    const ann = await page.getAnnotations();
    const sigs = ann.filter(function (a) { return a.subtype === 'Widget' && a.rect && (a.fieldType === 'Sig' || !a.fieldValue) && (a.rect[2] - a.rect[0]) < 200 && (a.rect[3] - a.rect[1]) < 60; });
    if (!sigs.length) return [];
    progress('Đang đọc số, ngày trong ô ký số…');
    const vp = page.getViewport({ scale: 4 });
    const c = document.createElement('canvas');
    c.width = Math.round(vp.width); c.height = Math.round(vp.height);
    await page.render({ canvasContext: c.getContext('2d'), viewport: vp, canvas: c }).promise;
    const T = await loadTesseract();
    const worker = await T.createWorker('vie', 1, { workerPath: BASE + 'tesseract/worker.min.js', corePath: BASE + 'tesseract/core', langPath: BASE + 'tesseract/lang', gzip: true });
    const out = [];
    try {
      await worker.setParameters({ tessedit_char_whitelist: '0123456789', tessedit_pageseg_mode: '7' });
      for (const a of sigs) {
        const p1 = vp.convertToViewportPoint(a.rect[0], a.rect[1]), p2 = vp.convertToViewportPoint(a.rect[2], a.rect[3]);
        const r = [p1[0], p1[1], p2[0], p2[1]];
        const x0 = Math.max(0, Math.min(r[0], r[2]) - 6), y0 = Math.max(0, Math.min(r[1], r[3]) - 6);
        const w = Math.abs(r[2] - r[0]) + 12, h = Math.abs(r[3] - r[1]) + 12;
        const crop = document.createElement('canvas'); crop.width = w; crop.height = h;
        const cx = crop.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, w, h);
        cx.drawImage(c, x0, y0, w, h, 0, 0, w, h);
        const res = await worker.recognize(crop);
        const t = (res.data.text || '').replace(/\D/g, '');
        if (t && t.length <= 6) out.push({ str: t, transform: [1, 0, 0, 1, a.rect[0], (a.rect[1] + a.rect[3]) / 2 - 4], width: a.rect[2] - a.rect[0] });
      }
    } finally { await worker.terminate(); }
    return out;
  }

  async function readFile(file, progress) {
    progress = progress || function () {};
    const isPdf = /pdf$/i.test(file.type) || /\.pdf$/i.test(file.name);
    if (isPdf) {
      progress('Đang đọc PDF…');
      const pdfjs = await loadPdfjs();
      const doc = await pdfjs.getDocument({ data: new Uint8Array(await U.readFileAsArrayBuffer(file)) }).promise;
      const n = Math.min(doc.numPages, 8);
      let text = '';
      for (let i = 1; i <= n; i++) {
        const page = await doc.getPage(i);
        const tc = await page.getTextContent();
        let items = tc.items;
        try { items = items.concat(await sigFieldItems(page, progress)); } catch (e) { console.warn('Không đọc được ô ký số:', e); }
        text += itemsToLines(items) + '\n';
      }
      if (text.replace(/\s/g, '').length > 80) return { text: text, method: 'PDF có sẵn chữ' };
      // PDF scan: vẽ từng trang thành ảnh rồi OCR
      const imgs = [];
      for (let i = 1; i <= n; i++) {
        progress('Đang chuẩn bị trang ' + i + '/' + n + ' để nhận dạng…');
        const page = await doc.getPage(i);
        const vp = page.getViewport({ scale: 2.2 });
        const c = document.createElement('canvas');
        c.width = Math.round(vp.width); c.height = Math.round(vp.height);
        await page.render({ canvasContext: c.getContext('2d'), viewport: vp, canvas: c }).promise;
        imgs.push(c);
      }
      return { text: await ocr(imgs, progress), method: 'PDF bản scan (nhận dạng chữ)' };
    }
    if (/^image\//.test(file.type) || /\.(png|jpe?g|webp|bmp)$/i.test(file.name)) {
      return { text: await ocr([file], progress), method: 'Ảnh (nhận dạng chữ)' };
    }
    throw new Error('Chỉ nhận file PDF hoặc ảnh (JPG, PNG).');
  }

  /* ---------- Tách thông tin ---------- */
  function iso(d, m, y) {
    const s = y + '-' + U.pad2(+m) + '-' + U.pad2(+d);
    return U.parseISO(s) ? s : '';
  }
  const ROLE = /(Huấn luyện viên trưởng|HLV\s*trưởng|Huấn luyện viên|HLV|Vận động viên|VĐV|VDV|V\.Đ\.V|Chuyên gia|Bác sĩ|Săn sóc viên|Phiên dịch)/i;
  function normRole(r) {
    const f = U.fold(r);
    if (/truong/.test(f)) return 'HLV trưởng';
    if (/huan luyen|hlv/.test(f)) return 'HLV';
    if (/van dong|vdv/.test(f)) return 'VĐV';
    return r.charAt(0).toUpperCase() + r.slice(1).toLowerCase();
  }
  function isNameWord(w) { return /^[A-ZÀ-ỸĐ][a-zà-ỹđ]*$/.test(w) || /^[A-ZÀ-ỸĐ]{2,}$/.test(w); }

  function parse(raw) {
    const text = String(raw || '').normalize('NFC').replace(/\r/g, '').replace(/[ \t]+/g, ' ');
    const flat = text.replace(/\s*\|\s*/g, ' ').replace(/\s*\n\s*/g, ' ');
    const out = { people: [] };
    let m = flat.match(/Số\s*[:.]?\s*(\d{1,5})\s*\/\s*Q[ĐD]\s*[-–]\s*TDTT/);  // chỉ lấy ở dòng “Số …” đầu văn bản; không lấy số QĐ trong phần căn cứ
    if (m) out.so_qd = m[1];
    m = flat.match(/(?:Hà Nội|Thành phố [^,]{2,20}|TP\.?\s*[^,]{2,20}|Tp\.?\s*[^,]{2,20})\s*,\s*ngày\s*(\d{1,2})\s*tháng\s*(\d{1,2})\s*năm\s*(\d{4})/i) || flat.slice(0, 400).match(/ngày\s*(\d{1,2})\s*tháng\s*(\d{1,2})\s*năm\s*(20\d\d)/i);
    if (m) out.ngay_qd = iso(m[1], m[2], m[3]);
    m = flat.match(/tập huấn\s+(?:các\s+)?đội tuyển\s+(.{2,50}?)\s+quốc gia/i);
    if (m) {
      out.doi_tuyen = m[1].replace(/^trẻ\s+/i, '').replace(/\s+trẻ$/i, '').trim();
      out.tre = /trẻ/i.test(m[1]);
    }
    m = flat.match(/từ\s*ngày\s*(\d{1,2})\s*[\/.-]\s*(\d{1,2})\s*[\/.-]\s*(\d{4})\s*(?:đến|-|–)\s*(?:hết\s*)?(?:ngày\s*)?(\d{1,2})\s*[\/.-]\s*(\d{1,2})\s*[\/.-]\s*(\d{4})/i);
    if (m) { out.tu_ngay = iso(m[1], m[2], m[3]); out.den_ngay = iso(m[4], m[5], m[6]); }
    else {
      m = flat.match(/từ\s*ngày\s*(\d{1,2})\s*tháng\s*(\d{1,2})(?:\s*năm\s*(\d{4}))?\s*(?:đến|-|–)\s*(?:hết\s*)?(?:ngày\s*)?(\d{1,2})\s*tháng\s*(\d{1,2})\s*năm\s*(\d{4})/i);
      if (m) { out.tu_ngay = iso(m[1], m[2], m[3] || m[6]); out.den_ngay = iso(m[4], m[5], m[6]); }
    }
    m = flat.match(/tại\s+(Trung tâm [^,.;()]{5,80})/i);
    if (m) out.dia_diem = m[1].trim();

    // Danh sách: dòng bắt đầu bằng số thứ tự; tiêu đề mục "Huấn luyện viên"/"Vận động viên" đặt vai trò mặc định
    let curRole = '';
    text.split('\n').forEach(function (line) {
      if (line.indexOf('§ROW§') === 0) {
        let c = {}; try { c = JSON.parse(line.slice(5)); } catch (e) { return; }
        if (!c.ho_ten) return;
        const y = String(c.nam_sinh || '').match(/(19|20)\d\d/);
        const role = c.chuc_danh ? (String(c.chuc_danh).match(ROLE) ? normRole(String(c.chuc_danh).match(ROLE)[0] + (/trưởng/i.test(c.chuc_danh) ? ' trưởng' : '')) : String(c.chuc_danh).trim()) : curRole;
        out.people.push({ ho_ten: String(c.ho_ten).replace(/\s+/g, ' ').trim(), nam_sinh: y ? y[0] : '', gioi_tinh: /n[ữu]/i.test(c.gioi_tinh || '') ? 'Nữ' : (/nam/i.test(c.gioi_tinh || '') ? 'Nam' : ''), don_vi: String(c.don_vi || '').trim(), chuc_danh: role });
        return;
      }
      const l = line.replace(/\|/g, ' ').replace(/\s+/g, ' ').trim();
      if (!l) return;
      const head = l.match(/^(?:[IVX]+|[A-D])[.)]?\s*(Huấn luyện viên|Vận động viên|HLV|VĐV)\b/i) || (l.length < 40 && l.match(/^(Huấn luyện viên|Vận động viên)\s*:?\s*$/i));
      if (head) { curRole = normRole(head[1]); return; }
      const r = l.match(/^(\d{1,3})\s*[.)]?\s+(.+)$/);
      if (!r || +r[1] > 300) return;
      const words = r[2].split(' ');
      const name = [];
      let i = 0;
      while (i < words.length && name.length < 6 && isNameWord(words[i].replace(/[,;.]$/, ''))) { name.push(words[i].replace(/[,;.]$/, '')); i++; }
      if (name.length < 2) return;
      const rest = words.slice(i).join(' ');
      const y = rest.match(/\b(19[4-9]\d|20[0-2]\d)\b/);
      const role = rest.match(ROLE);
      let unit = rest.replace(y ? y[0] : '', ' ').replace(role ? role[0] : '', ' ').replace(/\b(Nam|Nữ)\b/g, ' ').replace(/\s+/g, ' ').replace(/^[-–,;:\s]+|[-–,;:\s]+$/g, '').trim();
      if (unit.length > 60) unit = unit.slice(0, 60).trim();
      out.people.push({ ho_ten: name.join(' '), nam_sinh: y ? y[1] : '', don_vi: unit, chuc_danh: role ? normRole(role[0]) : curRole });
    });
    return out;
  }

  /* ---------- Hộp thoại ---------- */
  const LABELS = { so_qd: 'Số QĐ tập huấn (phần số)', ngay_qd: 'Ngày QĐ', doi_tuyen: 'Đội tuyển', tu_ngay: 'Tập huấn từ ngày', den_ngay: 'Đến ngày', dia_diem: 'Địa điểm' };

  async function open(A) {
    const t = A.getTpl(A.st.tplId);
    const cfg = t.qdImport;
    const r = await A.dialog('<h3>Đọc thông tin từ Quyết định tập huấn</h3>' +
      '<p class="muted">Chọn file <b>PDF</b> hoặc <b>ảnh chụp</b> Quyết định. File được đọc ngay trên máy này, không gửi lên mạng. Bản scan/ảnh cần nhận dạng chữ nên mất khoảng 20–60 giây.</p>' +
      '<input type="file" id="qd-file" accept=".pdf,image/*">',
      [{ label: 'Huỷ', value: 'cancel' }, { label: 'Đọc file', value: 'ok', primary: true }]);
    if (r !== 'ok') return;
    const file = document.getElementById('qd-file').files[0];
    if (!file) { A.toast('Chưa chọn file.', true); return; }

    // hộp thoại tiến trình (không có nút)
    const dlg = document.getElementById('dlg'), body = document.getElementById('dlg-body');
    body.innerHTML = '<h3>Đang đọc Quyết định…</h3><p id="qd-prog" class="muted">Đang chuẩn bị…</p>';
    dlg.showModal();
    let res;
    try {
      res = await readFile(file, function (m) { const el = document.getElementById('qd-prog'); if (el) el.textContent = m; });
    } catch (e) {
      dlg.close(); await new Promise(function (r2) { setTimeout(r2, 60); }); A.toast('Không đọc được file: ' + e.message, true); return;
    }
    dlg.close();
    await new Promise(function (r) { setTimeout(r, 60); });
    const info = parse(res.text);
    const fields = cfg.fields;
    const found = fields.filter(function (k) { return info[k]; }).length;
    const peopleTxt = info.people.map(function (p) { return [p.ho_ten, p.nam_sinh, p.don_vi, p.chuc_danh].join(' | '); }).join('\n');
    const html = '<h3>Kiểm tra thông tin đọc được</h3>' +
      '<p class="muted">Cách đọc: ' + U.esc(res.method) + '. Tìm thấy ' + found + '/' + fields.length + ' mục' + (cfg.people ? ', ' + info.people.length + ' người trong danh sách' : '') + '. <b>Kiểm tra, sửa nếu sai</b>; ô để trống sẽ không điền.</p>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">' + fields.map(function (k) {
        const isDate = /ngay|tu_ngay|den_ngay/.test(k);
        return '<div' + (k === 'dia_diem' ? ' style="grid-column:1/-1"' : '') + '><label class="lbl" for="qd-' + k + '">' + U.esc(LABELS[k] || k) + '</label><input type="' + (isDate ? 'date' : 'text') + '" id="qd-' + k + '" value="' + U.esc(info[k] || '') + '"' + (info[k] ? '' : ' style="background:var(--warn-soft)" placeholder="Không tìm thấy — nhập tay"') + '></div>';
      }).join('') + '</div>' +
      (cfg.people ? '<label class="check" style="margin-top:4px"><input type="checkbox" id="qd-usepeople"' + (cfg.peopleDefault && info.people.length ? ' checked' : '') + '><span>Điền danh sách HLV, VĐV vào mẫu (mỗi dòng: Họ tên | Năm sinh | Đơn vị | Chức danh)</span></label>' +
        '<textarea id="qd-people" rows="7" style="font-family:ui-monospace,Consolas,monospace;font-size:12.5px">' + U.esc(peopleTxt) + '</textarea>' : '') +
      '<label class="check"><input type="checkbox" id="qd-overwrite"><span>Ghi đè cả những ô đã nhập trước đó</span></label>' +
      '<details><summary class="muted" style="cursor:pointer">Xem toàn bộ chữ đọc được</summary><textarea rows="8" readonly style="font-size:12px">' + U.esc(res.text) + '</textarea></details>';
    const r2 = await A.dialog(html, [{ label: 'Huỷ', value: 'cancel' }, { label: 'Điền vào mẫu', value: 'ok', primary: true }]);
    if (r2 !== 'ok') return;
    const over = document.getElementById('qd-overwrite').checked;
    const d = A.data();
    let n = 0;
    fields.forEach(function (k) {
      const v = (document.getElementById('qd-' + k) || {}).value;
      if (v && (over || !d[k] || (Array.isArray(d[k]) && !d[k].length))) { d[k] = v.trim(); n++; }
    });
    if (cfg.people && document.getElementById('qd-usepeople').checked) {
      const cols = (t.fields.find(function (f) { return f.key === cfg.people; }) || {}).columns || [];
      const keys = cols.map(function (c) { return c.key; });
      const rows = document.getElementById('qd-people').value.split('\n').map(function (l) { return l.split('|').map(function (x) { return x.trim(); }); })
        .filter(function (p) { return p[0]; }).map(function (p) {
          const o = {};
          if (keys.indexOf('ho_ten') >= 0) o.ho_ten = p[0];
          if (keys.indexOf('nam_sinh') >= 0) o.nam_sinh = p[1] || '';
          if (keys.indexOf('don_vi') >= 0) o.don_vi = p[2] || '';
          if (keys.indexOf('chuc_danh') >= 0) o.chuc_danh = p[3] || '';
          if (keys.indexOf('vai_tro') >= 0) o.vai_tro = /hlv|huấn/i.test(p[3] || '') ? 'HLV' : 'VĐV';
          return o;
        });
      if (rows.length && (over || !(d[cfg.people] || []).length)) { d[cfg.people] = rows; n++; }
      else if (rows.length) { d[cfg.people] = (d[cfg.people] || []).concat(rows); n++; }
    }
    A.afterImport();
    A.toast(n ? 'Đã điền ' + n + ' mục từ Quyết định. Kiểm tra lại trước khi xuất.' : 'Không có mục nào được điền (các ô đã có dữ liệu — chọn “Ghi đè” nếu cần).', !n);
  }

  window.QLHL_QD = { open: open, readFile: readFile, parse: parse };
})();
