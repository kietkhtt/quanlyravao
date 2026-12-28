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
  // Vẽ trang giống khi mở bằng ứng dụng đọc PDF: hiện cả ô nhập liệu, ô ký số (chế độ in, kèm giá trị biểu mẫu)
  async function renderPage(page, scale) {
    const pdfjs = await loadPdfjs();
    const vp = page.getViewport({ scale: scale });
    const c = document.createElement('canvas');
    c.width = Math.round(vp.width); c.height = Math.round(vp.height);
    const AM = pdfjs.AnnotationMode || {};
    try {
      await page.render({ canvasContext: c.getContext('2d'), viewport: vp, canvas: c, intent: 'print', annotationMode: AM.ENABLE_STORAGE != null ? AM.ENABLE_STORAGE : 3 }).promise;
    } catch (e) {
      await page.render({ canvasContext: c.getContext('2d'), viewport: vp, canvas: c }).promise;
    }
    return { canvas: c, vp: vp };
  }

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
  function itemsToLines(items, raw) {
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
    // raw: giữ nguyên từng dòng (không gom thành bảng) — dùng khi đọc văn bản dài như kế hoạch
    if (raw) return rows.slice().sort(function (a, b) { return a.yd - b.yd; }).map(function (r) { return r.parts.map(function (q) { return q.s; }).join(' '); }).join('\n');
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
    const ann = await page.getAnnotations({ intent: 'print' }).catch(function () { return page.getAnnotations(); });
    const small = function (a) { return a.rect && (a.rect[2] - a.rect[0]) < 220 && (a.rect[3] - a.rect[1]) < 60; };
    const out = [];
    const item = function (a, str) { out.push({ str: String(str).trim(), transform: [1, 0, 0, 1, a.rect[0], (a.rect[1] + a.rect[3]) / 2 - 4], width: a.rect[2] - a.rect[0] }); };
    const sigs = [];
    ann.forEach(function (a) {
      if (!small(a)) return;
      const v = Array.isArray(a.fieldValue) ? a.fieldValue.join(' ') : a.fieldValue;
      if (a.subtype === 'Widget' && typeof v === 'string' && v.trim() && a.fieldType !== 'Sig') { item(a, v); return; }
      const txt = (a.contentsObj && a.contentsObj.str) || (Array.isArray(a.textContent) ? a.textContent.join(' ') : '');
      if (a.subtype === 'FreeText' && txt && txt.trim()) { item(a, txt); return; }
      if (a.subtype === 'Widget' && (a.fieldType === 'Sig' || !v)) sigs.push(a);
    });
    if (!sigs.length) return out;
    progress('Đang đọc số, ngày trong ô ký số…');
    const rp = await renderPage(page, 4), vp = rp.vp, c = rp.canvas;
    const T = await loadTesseract();
    const worker = await T.createWorker('vie', 1, { workerPath: BASE + 'tesseract/worker.min.js', corePath: BASE + 'tesseract/core', langPath: BASE + 'tesseract/lang', gzip: true });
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

  function cropTop(canvas, frac) {
    const h = Math.round(canvas.height * frac);
    const c = document.createElement('canvas'); c.width = canvas.width; c.height = h;
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, h); x.drawImage(canvas, 0, 0);
    return c.toDataURL('image/jpeg', 0.85);
  }

  async function readFile(file, progress, opt) {
    opt = opt || {};
    progress = progress || function () {};
    const isPdf = /pdf$/i.test(file.type) || /\.pdf$/i.test(file.name);
    if (isPdf) {
      progress('Đang đọc PDF…');
      const pdfjs = await loadPdfjs();
      // wasmUrl: giải mã ảnh JBIG2/JPEG2000 (số, ngày do hệ thống ký số chèn vào thường là ảnh JBIG2)
      const doc = await pdfjs.getDocument({ data: new Uint8Array(await U.readFileAsArrayBuffer(file)), wasmUrl: BASE + 'pdfjs/wasm/', standardFontDataUrl: BASE + 'pdfjs/standard_fonts/' }).promise;
      const n = Math.min(doc.numPages, opt.maxPages || 8);
      let text = '', thumb = '';
      try {
        const p1 = await doc.getPage(1);
        thumb = cropTop((await renderPage(p1, 1.6)).canvas, 0.3);
      } catch (e) { thumb = ''; }
      for (let i = 1; i <= n; i++) {
        const page = await doc.getPage(i);
        const tc = await page.getTextContent();
        let items = tc.items;
        try { items = items.concat(await sigFieldItems(page, progress)); } catch (e) { console.warn('Không đọc được ô ký số:', e); }
        text += itemsToLines(items, !!opt.raw) + '\n';
      }
      if (text.replace(/\s/g, '').length > 80) {
        // Số, ngày văn bản là ảnh (không phải chữ): nhận dạng chữ riêng phần đầu trang 1
        const headTxt = text.slice(0, Math.max(200, text.search(/Căn cứ|Kính gửi|QUYẾT ĐỊNH/)));
        const flatHead = headTxt.replace(/\s+/g, ' ');
        if (!opt.raw && (!/Số\s*[:.]?\s*\d/.test(flatHead) || !/ngày\s*\d{1,2}\s*[.,]?\s*tháng\s*\d{1,2}/i.test(flatHead))) {
          try {
            const p1 = await doc.getPage(1);
            const rp = await renderPage(p1, 3);
            const h = Math.round(rp.canvas.height * 0.3);
            const crop = document.createElement('canvas'); crop.width = rp.canvas.width; crop.height = h;
            crop.getContext('2d').drawImage(rp.canvas, 0, 0);
            const hd = await ocr([crop], progress);
            return { text: hd + '\n' + text, method: 'PDF có sẵn chữ; số, ngày văn bản dạng ảnh được nhận dạng', thumb: thumb };
          } catch (e) { console.warn('Không nhận dạng được phần đầu văn bản:', e); }
        }
        return { text: text, method: 'PDF có sẵn chữ', thumb: thumb };
      }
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
      return { text: await ocr(imgs, progress), method: 'PDF bản scan (nhận dạng chữ)', thumb: thumb || (imgs[0] ? cropTop(imgs[0], 0.3) : '') };
    }
    if (/^image\//.test(file.type) || /\.(png|jpe?g|webp|bmp)$/i.test(file.name)) {
      let thumb = '';
      try { const bmp = await createImageBitmap(file); const c = document.createElement('canvas'); const sc = Math.min(1, 1000 / bmp.width); c.width = bmp.width * sc; c.height = bmp.height * sc; c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height); thumb = cropTop(c, 0.35); } catch (e) { thumb = ''; }
      return { text: await ocr([file], progress), method: 'Ảnh (nhận dạng chữ)', thumb: thumb };
    }
    throw new Error('Chỉ nhận file PDF hoặc ảnh (JPG, PNG).');
  }

  /* ---------- Tách thông tin ---------- */
  // Nhận dạng ảnh hay đọc nhầm số 1 thành I, l, Ï, |; số 0 thành O
  function ocrDigits(x) { return String(x).replace(/[IlÏÍÌî|!]/g, '1').replace(/[Oo]/g, '0'); }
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
    const head = flat.slice(0, Math.max(120, flat.search(/Căn cứ|QUYẾT ĐỊNH|Về việc/) > 0 ? flat.search(/Căn cứ|QUYẾT ĐỊNH|Về việc/) : 400));
    m = head.match(/(?:Hà Nội|Thành phố [^,]{2,20}|TP\.?\s*[^,]{2,20}|Tp\.?\s*[^,]{2,20})\s*,\s*ngày\s*([0-9IlÏÍÌî|!Oo]{1,2})[.,]?\s*tháng\s*([0-9IlÏÍÌî|!Oo]{1,2})[.,]?\s*năm\s*(\d{4})/i) || head.match(/,\s*ngày\s*([0-9IlÏÍÌî|!Oo]{1,2})[.,]?\s*tháng\s*([0-9IlÏÍÌî|!Oo]{1,2})[.,]?\s*năm\s*(20\d\d)/i);
    if (m) out.ngay_qd = iso(ocrDigits(m[1]), ocrDigits(m[2]), m[3]);
    m = flat.match(/tập huấn\s+(?:đợt\s+\d+\s+)?(?:các\s+)?đội tuyển\s+(.{2,50}?)\s+quốc gia/i);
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

  /* ---------- Công văn đề nghị của địa phương (mẫu M05) ---------- */
  function titleCase(w) { return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase(); }
  function orgFromHeader(lines) {
    // Dòng chữ in hoa phía trên "Số": cơ quan chủ quản + đơn vị ban hành
    const RIGHT = /CỘNG HO[ÀA] X[ÃA] HỘI CHỦ NGHĨA VIỆT NAM|Độc lập\s*-\s*Tự do\s*-\s*Hạnh phúc/gi;
    const up = [];
    for (const l of lines.slice(0, 10)) {
      if (/^\s*Số\b/.test(l)) break;
      const t = l.replace(RIGHT, ' ').replace(/\s+/g, ' ').trim();
      if (t && t === t.toUpperCase() && /[A-ZĐ]/.test(t)) up.push(t);
    }
    if (!up.length) return '';
    const loc = (up.join(' ').match(/(THÀNH PHỐ|TỈNH)\s+([A-ZÀ-ỸĐ\s]+?)(?=\s*(TRUNG TÂM|$|SỞ|BAN|CÂU LẠC BỘ))/) || []);
    const idx = up.findIndex(function (x) { return /^(TRUNG TÂM|CÂU LẠC BỘ|TRƯỜNG)/.test(x); });
    if (idx < 0) return '';
    const unit = up.slice(idx).join(' ').replace(/\s+/g, ' ').trim();
    let name = unit.charAt(0) + unit.slice(1).toLowerCase();
    if (loc[2] && U.fold(name).indexOf(U.fold(loc[2])) < 0) name += ' ' + loc[1].toLowerCase() + ' ' + loc[2].trim().split(/\s+/).map(titleCase).join(' ');
    return name;
  }
  function sportFrom(flat) {
    const list = ((window.QLHL_DATA || {}).doiTuyen || []).slice().sort(function (a, b) { return b.length - a.length; });
    const f = U.fold(flat);
    let best = null;
    list.forEach(function (name) {
      const k = U.fold(name);
      let i = f.indexOf(k);
      while (i >= 0) {
        const before = f.slice(Math.max(0, i - 16), i);
        const score = /(mon|doi tuyen|doi)\s*$/.test(before) ? 0 : 1;
        if (!best || score < best.score || (score === best.score && i < best.i)) best = { name: name, i: i, score: score };
        i = f.indexOf(k, i + k.length);
      }
    });
    return best ? best.name : '';
  }
  function namesAfterRoles(flat) {
    const out = [];
    const re = /(vận động viên|huấn luyện viên|VĐV|HLV)\s*:?\s*/gi;
    let m;
    while ((m = re.exec(flat))) {
      const role = /huấn|hlv/i.test(m[1]) ? 'HLV' : 'VĐV';
      let rest = flat.slice(m.index + m[0].length, m.index + m[0].length + 300);
      for (let guard = 0; guard < 20; guard++) {
        const words = rest.split(/\s+/);
        const name = [];
        let i = 0;
        while (i < words.length && name.length < 6) {
          const w = words[i].replace(/[,;.:)]+$/, '');
          if (!isNameWord(w)) break;
          name.push(w);
          if (w !== words[i]) { i++; break; }
          i++;
        }
        if (name.length < 2 || /^(Trung|Sở|Ban|Đội|Liên|Câu|Phòng|Thành|Tỉnh|Cục|Bộ)$/.test(name[0])) break;
        if (!out.some(function (p) { return p.ho_ten === name.join(' '); })) out.push({ ho_ten: name.join(' '), nam_sinh: '', don_vi: '', chuc_danh: role });
        rest = words.slice(i).join(' ');
        const sep = rest.match(/^\s*(,|và|;)\s*/i);
        if (!sep) break;
        rest = rest.slice(sep[0].length);
      }
    }
    return out;
  }
  // Sửa dấu tiếng Việt bị nhận dạng sai trong tên cơ quan (VD "Huân luyện", "thê thao", "thành phô")
  let DICT = null;
  function fixWords(str) {
    if (!str) return str;
    if (!DICT) {
      DICT = {};
      const D = window.QLHL_DATA || {};
      const src = [].concat(D.trungTamTDTT || [], (D.tinhThanh || []).map(function (t) { return t.ten + ' ' + t.so; }), D.doiTuyen || [],
        ['Trung tâm Huấn luyện và Thi đấu thể thao Thể dục thành phố tỉnh Sở Văn hóa Du lịch Câu lạc bộ Trường Đại học Liên đoàn Quân đội Công an nhân dân']).join(' ');
      src.split(/[\s,()]+/).forEach(function (w) { if (!w) return; const k = U.fold(w.toLowerCase()); if (!DICT[k]) DICT[k] = w.toLowerCase(); });
    }
    return str.split(' ').map(function (w) {
      const k = U.fold(w.toLowerCase()), r = DICT[k];
      if (!r || r === w.toLowerCase()) return w;
      return w.charAt(0) === w.charAt(0).toUpperCase() && w.charAt(0) !== w.charAt(0).toLowerCase() ? r.charAt(0).toUpperCase() + r.slice(1) : r;
    }).join(' ');
  }
  function parseCV(raw) {
    const text = String(raw || '').normalize('NFC').replace(/\r/g, '').replace(/[ \t]+/g, ' ');
    const flat = text.replace(/\s*\|\s*/g, ' ').replace(/\s*\n\s*/g, ' ');
    const base = parse(raw);
    const out = { people: [] };
    let m = flat.match(/Số\s*[:.]?\s*(\d{1,5}\s*\/\s*[A-ZĐ0-9][A-ZĐ0-9\-–.&]*)/);
    if (m) out.so_cv_den = m[1].replace(/\s+/g, '');
    // nhận dạng ảnh hay đọc nhầm số 1 thành I, l; số 0 thành O
    const nd = function (x) { return String(x).replace(/[Il|]/g, '1').replace(/[Oo]/g, '0'); };
    m = flat.slice(0, 700).match(/([A-ZĐ][^,|]{1,30}),\s*ngày\s*([0-9IlO|]{1,2})[.,]?\s*tháng\s*([0-9IlO|]{1,2})[.,]?\s*năm\s*(\d{4})/);
    if (m) out.ngay_cv_den = iso(nd(m[2]), nd(m[3]), m[4]);
    // Đơn vị đề nghị: câu "… kính đề nghị / trân trọng đề nghị" trong nội dung, nếu không có thì lấy ở phần đầu
    const reOrg = /((?:Trung tâm|Sở|Câu lạc bộ|Trường|Liên đoàn|Ban)\s[^.;:]{5,140}?)\s+(?:kính|trân trọng|xin)\s+(?:đề nghị|đề xuất|báo cáo)/g;
    let om, org = '';
    while ((om = reOrg.exec(flat))) { if (!/quốc gia\s*$/i.test(om[1]) && !/Huấn luyện thể thao quốc gia/i.test(om[1])) org = om[1].replace(/^.*\b(Trung tâm|Sở|Câu lạc bộ|Trường|Liên đoàn)\b/, '$1'); }
    out.don_vi_gui = out.kinh_gui = fixWords((org || orgFromHeader(text.split('\n'))).replace(/\s+/g, ' ').trim());
    out.doi_tuyen = sportFrom(flat);
    out.tu_ngay = base.tu_ngay || ''; out.den_ngay = base.den_ngay || '';
    // Nội dung xin về: tham dự giải … hoặc nội dung khác (chỉ tìm trong phần nội dung, sau "Kính gửi")
    const body = flat.slice(Math.max(0, flat.search(/Kính gửi/i)));
    m = body.match(/(?:tham\s+(?:gia|dự)(?:\s+thi\s+đấu)?|thi\s+đấu(?:\s+tại)?)\s+((?:giải|Giải|Đại hội|đại hội)\s[^.;:]{4,160}?)(?=\s*[.;:,]|\s+(?:tại|từ ngày|cụ thể|thời gian)\b)/);
    if (m) out.ten_giai = m[1].trim();
    else {
      m = body.match(/trở\s+về\s+địa\s+phương\s+((?:để\s+)?[a-zà-ỹđ][^.;:]{5,200}?)(?=\s*[.;:]|\s*,\s*cụ thể)/) || body.match(/về\s+địa\s+phương\s+(để\s+[^.;:]{5,200}?)(?=\s*[.;:]|\s*,\s*cụ thể)/);
      if (m && !/^(cụ thể|gồm|như sau)/i.test(m[1])) out.noi_dung_ve = (/^(để|tham)/i.test(m[1]) ? '' : 'để ') + m[1].trim();
    }
    const ppl = base.people.length ? base.people : namesAfterRoles(flat);
    out.people = ppl.map(function (p) { return Object.assign({}, p, { don_vi: p.don_vi || '' }); });
    return out;
  }

  /* ---------- Hộp thoại ---------- */
  const LABELS = { so_qd: 'Số QĐ tập huấn (phần số)', ngay_qd: 'Ngày QĐ', doi_tuyen: 'Đội tuyển', tu_ngay: 'Tập huấn từ ngày', den_ngay: 'Đến ngày', dia_diem: 'Địa điểm',
    kinh_gui: 'Đơn vị đề nghị (Kính gửi)', don_vi_gui: 'Đơn vị gửi công văn', so_cv_den: 'Số công văn đến', ngay_cv_den: 'Ngày công văn đến', ten_giai: 'Tên giải (nếu xin về thi đấu)', noi_dung_ve: 'Nội dung xin về (nếu không phải giải)' };
  const WIDE = { kinh_gui: 1, don_vi_gui: 1, dia_diem: 1, ten_giai: 1, noi_dung_ve: 1 };

  async function open(A) {
    const t = A.getTpl(A.st.tplId);
    const cfg = t.qdImport;
    const isCV = cfg.mode === 'cv';
    const docName = isCV ? 'công văn đề nghị của địa phương' : 'Quyết định';
    const r = await A.dialog('<h3>Đọc thông tin từ ' + (isCV ? 'công văn đề nghị của địa phương' : 'Quyết định tập huấn') + '</h3>' +
      '<p class="muted">Chọn file <b>PDF</b> hoặc <b>ảnh chụp</b> ' + docName + '. File được đọc ngay trên máy này, không gửi lên mạng. Bản scan/ảnh cần nhận dạng chữ nên mất khoảng 20–60 giây.</p>' +
      '<input type="file" id="qd-file" accept=".pdf,image/*">',
      [{ label: 'Huỷ', value: 'cancel' }, { label: 'Đọc file', value: 'ok', primary: true }]);
    if (r !== 'ok') return;
    const file = document.getElementById('qd-file').files[0];
    if (!file) { A.toast('Chưa chọn file.', true); return; }

    // hộp thoại tiến trình (không có nút)
    const dlg = document.getElementById('dlg'), body = document.getElementById('dlg-body');
    body.innerHTML = '<h3>Đang đọc ' + docName + '…</h3><p id="qd-prog" class="muted">Đang chuẩn bị…</p>';
    dlg.showModal();
    let res;
    try {
      res = await readFile(file, function (m) { const el = document.getElementById('qd-prog'); if (el) el.textContent = m; });
    } catch (e) {
      dlg.close(); await new Promise(function (r2) { setTimeout(r2, 60); }); A.toast('Không đọc được file: ' + e.message, true); return;
    }
    dlg.close();
    await new Promise(function (r) { setTimeout(r, 60); });
    const info = isCV ? parseCV(res.text) : parse(res.text);
    const fields = cfg.fields;
    const found = fields.filter(function (k) { return info[k]; }).length;
    const peopleTxt = info.people.map(function (p) { return [p.ho_ten, p.nam_sinh, p.don_vi, p.chuc_danh, p.gioi_tinh || ''].join(' | '); }).join('\n');
    const keyMiss = isCV ? !info.so_cv_den || !info.ngay_cv_den : !info.so_qd || !info.ngay_qd;
    const fileUrl = URL.createObjectURL(file);
    setTimeout(function () { URL.revokeObjectURL(fileUrl); }, 30 * 60 * 1000);
    const html = '<h3>Kiểm tra thông tin đọc được</h3>' +
      (res.thumb ? '<details' + (keyMiss ? ' open' : '') + ' style="margin-bottom:8px"><summary style="cursor:pointer">' + (keyMiss ? '<b style="color:var(--warn)">Chưa đọc được số/ngày văn bản — xem phần đầu văn bản bên dưới và nhập tay</b>' : 'Phần đầu văn bản (đối chiếu số, ngày)') + '</summary>' +
        '<img src="' + res.thumb + '" alt="Phần đầu văn bản" style="width:100%;border:1px solid var(--line);border-radius:6px;margin-top:6px;background:#fff">' +
        '<p style="margin:4px 0 0"><a href="' + fileUrl + '" target="_blank" rel="noopener">Mở file gốc trong thẻ mới</a></p></details>' : '') +
      '<p class="muted">Cách đọc: ' + U.esc(res.method) + '. Tìm thấy ' + found + '/' + fields.length + ' mục' + (cfg.people ? ', ' + info.people.length + ' người trong danh sách' : '') + '. <b>Kiểm tra, sửa nếu sai</b>; ô để trống sẽ không điền.</p>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">' + fields.map(function (k) {
        const isDate = /ngay|tu_ngay|den_ngay/.test(k);
        return '<div' + (WIDE[k] ? ' style="grid-column:1/-1"' : '') + '><label class="lbl" for="qd-' + k + '">' + U.esc(LABELS[k] || k) + '</label><input type="' + (isDate ? 'date' : 'text') + '" id="qd-' + k + '" value="' + U.esc(info[k] || '') + '"' + (info[k] ? '' : ' style="background:var(--warn-soft)" placeholder="Không tìm thấy — nhập tay"') + '></div>';
      }).join('') + '</div>' +
      (cfg.people ? '<label class="check" style="margin-top:4px"><input type="checkbox" id="qd-usepeople"' + (cfg.peopleDefault && info.people.length ? ' checked' : '') + '><span>Điền danh sách HLV, VĐV vào mẫu (mỗi dòng: Họ tên | Năm sinh | Đơn vị | Chức danh | Giới tính)</span></label>' +
        '<textarea id="qd-people" rows="7" style="font-family:ui-monospace,Consolas,monospace;font-size:12.5px">' + U.esc(peopleTxt) + '</textarea>' : '') +
      '<label class="check"><input type="checkbox" id="qd-overwrite"' + (isCV ? ' checked' : '') + '><span>Ghi đè cả những ô đã nhập trước đó</span></label>' +
      '<details><summary class="muted" style="cursor:pointer">Xem toàn bộ chữ đọc được</summary><textarea rows="8" readonly style="font-size:12px">' + U.esc(res.text) + '</textarea></details>';
    const r2 = await A.dialog(html, [{ label: 'Huỷ', value: 'cancel' }, { label: 'Điền vào mẫu', value: 'ok', primary: true }]);
    if (r2 !== 'ok') return;
    const over = document.getElementById('qd-overwrite').checked;
    const d = A.data();
    let n = 0;
    fields.forEach(function (k) {
      const v = (document.getElementById('qd-' + k) || {}).value;
      const dk = (cfg.map && cfg.map[k]) || k; // VD đơn nghỉ phép: ngày tập huấn của QĐ -> th_tu/th_den (không đè ngày nghỉ)
      if (v && (over || !d[dk] || (Array.isArray(d[dk]) && !d[dk].length))) { d[dk] = v.trim(); n++; }
    });
    if (isCV) {
      const g = (document.getElementById('qd-ten_giai') || {}).value, nd = (document.getElementById('qd-noi_dung_ve') || {}).value;
      if (nd && !g) d.ly_do = 'khac'; else if (g) d.ly_do = 'giai';
      if (d.kinh_gui && (over || !d.don_vi_gui)) d.don_vi_gui = '';
    }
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
          if (keys.indexOf('chuc_vu') >= 0) o.chuc_vu = p[3] || '';
          if (keys.indexOf('ngay_sinh') >= 0 && keys.indexOf('nam_sinh') < 0) o.ngay_sinh = p[1] || '';
          if (keys.indexOf('gioi_tinh') >= 0 && p[4]) o.gioi_tinh = /n[ữu]/i.test(p[4]) ? 'Nữ' : 'Nam';
          if (keys.indexOf('mon') >= 0) o.mon = (document.getElementById('qd-doi_tuyen') || {}).value || info.doi_tuyen || '';
          return o;
        });
      if (cfg.split) {
        // chia vào các mục HLV / y tế / VĐV theo chức danh
        const grp = { hlv: [], yte: [], vdv: [] };
        const raw = document.getElementById('qd-people').value.split('\n').map(function (l) { return l.split('|').map(function (x) { return x.trim(); }); }).filter(function (q) { return q[0]; });
        rows.forEach(function (o, k) {
          const cd = (raw[k] && raw[k][3]) || '';
          const g = /y tế|bác sĩ|y sĩ|săn sóc/i.test(cd) ? 'yte' : (/hlv|huấn luyện/i.test(cd) ? 'hlv' : 'vdv');
          const o2 = Object.assign({}, o);
          if (g === 'hlv') o2.chuc_danh = /trưởng/i.test(cd) ? 'HLV trưởng' : 'HLV';
          else if (g === 'yte') o2.chuc_danh = /bác sĩ/i.test(cd) ? 'Bác sĩ' : 'Nhân viên y tế';
          else delete o2.chuc_danh;
          grp[g].push(o2);
        });
        // gộp theo danh sách đích (nhiều nhóm có thể cùng đổ vào 1 danh sách)
        const byKey = {};
        Object.keys(grp).forEach(function (g) { const key = cfg.split[g]; if (key && grp[g].length) byKey[key] = (byKey[key] || []).concat(grp[g]); });
        Object.keys(byKey).forEach(function (key) {
          d[key] = (over || !(d[key] || []).length) ? byKey[key] : (d[key] || []).concat(byKey[key]); n++;
        });
      } else if (rows.length && (over || !(d[cfg.people] || []).length)) { d[cfg.people] = rows; n++; }
      else if (rows.length) { d[cfg.people] = (d[cfg.people] || []).concat(rows); n++; }
    }
    A.afterImport();
    A.toast(n ? 'Đã điền ' + n + ' mục từ ' + docName + '. Kiểm tra lại trước khi xuất.' : 'Không có mục nào được điền (các ô đã có dữ liệu — chọn “Ghi đè” nếu cần).', !n);
  }

  window.QLHL_QD = { open: open, readFile: readFile, parse: parse, parseCV: parseCV };
})();
