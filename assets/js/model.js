/* Mô hình văn bản dùng chung cho XEM TRƯỚC và XUẤT WORD.
   Cùng một mô tả văn bản -> hai bộ dựng (HTML và DOCX) => bản xem trước và file Word luôn khớp nhau. */
(function () {
  'use strict';
  const U = window.U;

  /* ===== Thông số trang theo NĐ 30/2020 (đơn vị twip: 1 cm = 567) ===== */
  const PAGE = { w: 11906, h: 16838, top: 1134, bottom: 1134, left: 1701, right: 1134 };
  const CONTENT_W = PAGE.w - PAGE.left - PAGE.right; // 9071
  const LAND_M = 1134, LAND_W = PAGE.h - 2 * LAND_M;   // trang ngang: lề 2 cm, vùng chữ 14570
  const RULE_ORG = 1350, RULE_QH = 3250, RULE_TITLE = 2471; // độ dài đường kẻ (twip), giống nhau ở trang dọc và ngang
  const FONT = 'Times New Roman';
  const BODY_PT = 14;
  // Chiều cao 1 dòng đơn của Times New Roman = 1,149 × cỡ chữ (Word, LibreOffice và trình duyệt dùng cùng số đo này)
  const LHF = 1.149;
  const KG_BEFORE = 18, KG_AFTER = 15; // khoảng cách trên, dưới dòng "Kính gửi" (pt)
  function lhPt(size, line) { return (size || BODY_PT) * LHF * (line || 276) / 240; }
  // Mức co giãn để văn bản vừa trang (0 = chuẩn; 1, 2 = giảm nhẹ khoảng cách đoạn, giãn dòng; vẫn trong giới hạn NĐ 30)
  const FIT = [{ af: 1, line: 276 }, { af: 0.67, line: 264 }, { af: 0.5, line: 252 }];

  /* ===== Bộ dựng khối (dùng trong định nghĩa biểu mẫu) ===== */
  const M = {};
  M.PAGE = PAGE;
  M.lhPt = lhPt;
  M.FIT_LEVELS = FIT.length;

  // Run: đoạn chữ. Chuỗi thường tự chuyển thành run.
  M.run = function (text, o) { return Object.assign({ text: String(text == null ? '' : text) }, o || {}); };
  // Trường dữ liệu: nếu trống -> hiển thị chỗ chấm và tô vàng
  M.F = function (value, placeholder) {
    const v = value == null ? '' : String(value).trim();
    if (v) return { text: v, field: true };
    return { text: placeholder || '……………', miss: true };
  };
  // Số chỉ dẫn (1), (2)... chỉ hiện ở bản hướng dẫn
  M.N = function (n) { return { text: '(' + n + ')', note: true, sup: true }; };
  M.B = function (text) { return { text: String(text), b: true }; };
  M.I = function (text) { return { text: String(text), i: true }; };

  function normRuns(runs) {
    if (runs == null) return [];
    if (!Array.isArray(runs)) runs = [runs];
    const out = [];
    runs.forEach(function (r) {
      if (r == null || r === false) return;
      if (Array.isArray(r)) { normRuns(r).forEach(function (x) { out.push(x); }); return; }
      if (typeof r === 'string' || typeof r === 'number') out.push({ text: String(r) });
      else out.push(r);
    });
    return out;
  }
  M.normRuns = normRuns;

  // Đoạn văn: mặc định căn đều, thụt đầu dòng 1,27 cm, cỡ 14
  M.P = function (runs, o) { return Object.assign({ t: 'p', runs: normRuns(runs), align: 'both', indent: true }, o || {}); };
  // Gạch đầu dòng "- ..."
  M.D = function (runs, o) { return M.P(['- '].concat(normRuns(runs)), o); };
  M.center = function (runs, o) { return M.P(runs, Object.assign({ align: 'center', indent: false }, o || {})); };
  M.gap = function (h) { return { t: 'gap', h: h || 6 }; };
  // Ngắt trang; {landscape: true/false} = các trang sau xoay ngang/dọc (tạo section mới trong Word)
  M.pageBreak = function (o) { return Object.assign({ t: 'pb' }, o || {}); };
  // Lặp lại phần đầu văn bản (tên cơ quan, Quốc hiệu…) ở giữa văn bản, VD mỗi tờ khai 1 trang
  M.head = function (h) { return { t: 'head', header: h }; };

  M.title = function (main, subs, o) {
    return Object.assign({ t: 'title', main: main, subs: (subs || []).map(normRuns) }, o || {});
  };

  // Kính gửi: 1 nơi -> 1 dòng căn giữa; nhiều nơi -> danh sách gạch đầu dòng
  M.kinhGui = function (items) {
    items = (items || []).map(normRuns).filter(function (x) { return x.length; });
    return { t: 'kinhgui', items: items };
  };

  // Danh sách căn cột không kẻ khung (VD: "Vận động viên:  Nguyễn Văn A   Đội tuyển"). widths: % bề rộng vùng chữ
  M.grid = function (o) { return Object.assign({ t: 'grid', size: 14, after: 3 }, o); };

  // Bảng danh sách. head: mảng các hàng tiêu đề [{text, colSpan, rowSpan}], rows: mảng hàng (mỗi ô là runs)
  M.table = function (o) {
    const t = Object.assign({ t: 'table', size: 13 }, o);
    // Gán độ rộng (%) cho từng ô tiêu đề, có tính gộp hàng/gộp cột
    const occ = [], leaf = [];
    t.head = t.head.map(function (row, r) {
      occ[r] = occ[r] || [];
      let c = 0;
      return row.map(function (cell) {
        while (occ[r][c]) c++;
        const span = cell.colSpan || 1, rs = cell.rowSpan || 1;
        let w = 0;
        for (let k = 0; k < span; k++) w += (t.widths[c + k] || 0);
        for (let rr = r; rr < r + rs; rr++) { occ[rr] = occ[rr] || []; for (let k = 0; k < span; k++) occ[rr][c + k] = true; }
        for (let k = 0; k < span; k++) leaf[c + k] = cell.text; // tiêu đề sâu nhất của từng cột
        c += span;
        return Object.assign({}, cell, { w: w });
      });
    });
    // Cột Đơn vị, Chức danh, Nhiệm vụ, Năm sinh… luôn căn giữa
    const CENTER = /^(stt|tt|đơn vị|chức danh|chức vụ|nhiệm vụ|vai trò|năm sinh|giới tính|nam|nữ|ngày sinh)$/i;
    t.align = (t.widths || []).map(function (w, i) { return CENTER.test(String(leaf[i] || '').trim()) ? 'center' : ((t.align && t.align[i]) || 'left'); });
    return t;
  };

  // Khối chữ ký: rows = [[cell, cell], [cell]]; cell = {pre, lines[], sub, name, nameMiss}
  // Dòng "địa danh, ngày tháng năm" của khối ký được tách ra thành 1 dòng riêng (không bị ngắt dòng)
  M.sign = function (rows, o) {
    let date = null, dateAt = null;
    rows = rows.map(function (row) {
      return row.map(function (c, i) {
        if (c && c.pre) { if (!date) { date = c.pre; dateAt = { i: i, n: row.length }; } c = Object.assign({}, c); delete c.pre; }
        return c;
      });
    });
    return Object.assign({ t: 'sign', rows: rows, date: date ? normRuns(date) : null, dateAt: dateAt }, o || {});
  };

  // Nơi nhận + người ký (công văn, tờ trình của Trung tâm)
  M.closing = function (noiNhan, signer) { return { t: 'closing', noiNhan: noiNhan, signer: signer }; };

  M.notes = function (items) { return { t: 'notes', items: items || [] }; };

  // Tiêu đề phụ lục / danh sách kèm theo
  M.appendixTitle = function (lines, sub) { return { t: 'apptitle', lines: lines.map(normRuns), sub: normRuns(sub) }; };

  /* ===== Tiện ích tính toán ===== */
  function visibleRuns(runs, clean) {
    return runs.filter(function (r) { return !(clean && r.note); });
  }

  function runsText(runs, clean) {
    return visibleRuns(runs, clean).map(function (r) { return r.text; }).join('');
  }
  M.runsText = runsText;

  /* =========================================================
     0) CHIA DÒNG CÂN ĐỐI cho tiêu đề, khối ký, trích yếu
        (đo độ rộng chữ thật; tránh 1–2 chữ rơi xuống dòng riêng)
     ========================================================= */
  let ctx2d = null;
  function measure(text, pt, bold, italic) {
    if (!ctx2d) { try { ctx2d = document.createElement('canvas').getContext('2d'); } catch (e) { ctx2d = null; } }
    if (!ctx2d) return text.length * pt * (bold ? 0.56 : 0.5);
    ctx2d.font = (italic ? 'italic ' : '') + (bold ? 'bold ' : '') + pt + 'pt "Times New Roman", Times, "Liberation Serif", serif';
    return ctx2d.measureText(text).width * 0.75; // px -> pt
  }
  // Trả về danh sách vị trí ký tự (trong chuỗi gộp) cần xuống dòng
  function balancedBreaks(text, maxW, pt, bold, italic) {
    const words = text.split(' ');
    if (words.length < 2) return [];
    const sp = measure(' ', pt, bold, italic);
    const ws = words.map(function (w) { return measure(w, pt, bold, italic); });
    const total = ws.reduce(function (a, b) { return a + b; }, 0) + sp * (words.length - 1);
    if (total <= maxW) return [];
    const k = Math.ceil(total / maxW);
    function pack(target) {
      const lines = [[0]]; let cur = ws[0];
      for (let i = 1; i < words.length; i++) {
        if (cur + sp + ws[i] <= target) { cur += sp + ws[i]; lines[lines.length - 1].push(i); }
        else { lines.push([i]); cur = ws[i]; }
      }
      return lines;
    }
    let best = null;
    for (let target = total / k; target <= maxW + 0.01; target += 2) {
      const L = pack(target);
      if (L.length <= k) { best = L; break; }
    }
    if (!best) best = pack(maxW);
    // chuyển chỉ số từ -> vị trí ký tự (khoảng trắng trước từ đầu mỗi dòng)
    const starts = []; let pos = 0;
    words.forEach(function (w, i) { starts[i] = pos; pos += w.length + 1; });
    return best.slice(1).map(function (line) { return starts[line[0]] - 1; });
  }
  // Áp dụng chỗ xuống dòng lên mảng run (thay khoảng trắng tại vị trí đó bằng "\n")
  function applyBreaks(runs, maxW, pt, bold, italic, clean) {
    runs = normRuns(runs);
    if (runs.some(function (r) { return /\n/.test(r.text); })) return runs; // đã ngắt thủ công
    const vis = runs.filter(function (r) { return !(clean && r.note); });
    const text = vis.map(function (r) { return r.text; }).join('');
    const brk = balancedBreaks(text, maxW, pt, bold, italic);
    if (!brk.length) return runs;
    let off = 0;
    return runs.map(function (r) {
      if (clean && r.note) return r;
      const start = off; off += r.text.length;
      let t = r.text;
      brk.forEach(function (b) { if (b >= start && b < start + t.length && t[b - start] === ' ') t = t.slice(0, b - start) + '\n' + t.slice(b - start + 1); });
      return t === r.text ? r : Object.assign({}, r, { text: t });
    });
  }
  const CONTENT_PT0 = (PAGE.w - PAGE.left - PAGE.right) / 20; // 453,5 pt (trang dọc)
  M.fit = function (doc, level) {
    level = Math.max(0, Math.min(FIT.length - 1, level || 0));
    const f = FIT[level];
    const d = Object.assign({}, doc, { fit: level });
    d.blocks = doc.blocks.map(function (b) {
      if (b.t === 'p') return Object.assign({}, b, { after: Math.round((b.after == null ? 6 : b.after) * f.af * 2) / 2, line: (b.line == null || b.line === 276) ? f.line : b.line });
      if (b.t === 'kinhgui' || b.t === 'grid') return Object.assign({}, b, { af: f.af, line: f.line });
      if (b.t === 'title') return Object.assign({}, b, { before: Math.round((b.before == null ? 18 : b.before) * f.af) });
      if (b.t === 'sign' || b.t === 'closing') return level ? Object.assign({}, b, { compact: true }) : b;
      return b;
    });
    return d;
  };
  // Đoạn "Trân trọng" và đoạn nội dung liền trước phải đi cùng trang với khối ký
  function markKeep(blocks) {
    const out = blocks.slice();
    out.forEach(function (b, i) {
      if (b.t !== 'closing' && b.t !== 'sign') return;
      let k = i - 1, n = 0;
      while (k >= 0 && n < 2 && out[k].t === 'p') { out[k] = Object.assign({}, out[k], n === 0 ? { kn: true } : { kn2: true }); k--; n++; }
      if (n === 0 && k >= 0 && out[k].t === 'table') out[k] = Object.assign({}, out[k], { knLast: true });
    });
    return out;
  }
  // Thay các run {fill:true} bằng dấu chấm vừa đủ hết dòng (giống kẻ chấm tay trong Word)
  function fillDots(runs, availPt, size, b, i) {
    if (!runs || !runs.some(function (r) { return r && r.fill; })) return runs;
    const vis = runs.filter(function (r) { return r && !r.fill && !r.note; });
    let used = 0;
    vis.forEach(function (r) { used += measure(String(r.text || ''), size, r.b != null ? r.b : b, r.i != null ? r.i : i); });
    if (used > availPt) used = used % availPt;
    const k = runs.filter(function (r) { return r && r.fill; }).length;
    const dot = measure('.', size, false, false) || size * 0.25;
    const per = Math.max(0, (availPt - used) * 0.93 / k);
    const n = Math.max(3, Math.floor(per / dot));
    return runs.map(function (r) { return r && r.fill ? Object.assign({}, r, { text: '.'.repeat(n), fill: false }) : r; });
  }
  // Tên cơ quan ở phần đầu: chia dòng cân đối theo bề rộng cột (không để 1–2 chữ rơi xuống dòng)
  function orgBreaks(lines, land, clean) {
    const w = (land ? 7000 : 4250) / 20 - 8;
    return (lines || []).map(function (l) {
      if (!l || !l.text || /\n/.test(l.text)) return l;
      const t = String(l.text), bold = !!l.b;
      if (measure(t, 12, bold, false) > w) {
        // ưu tiên ngắt trước cụm có nghĩa: THỂ THAO / THỂ DỤC / TỈNH / THÀNH PHỐ / QUỐC GIA
        const words = t.split(' ');
        let best = null;
        for (let i = 1; i < words.length; i++) {
          if (!/^(THỂ|TỈNH|THÀNH|QUỐC|Thể|Tỉnh|Thành|Quốc)$/.test(words[i])) continue;
          const a1 = words.slice(0, i).join(' '), a2 = words.slice(i).join(' ');
          const m = Math.max(measure(a1, 12, bold, false), measure(a2, 12, bold, false));
          if (m <= w && (!best || m < best.m)) best = { m: m, text: a1 + '\n' + a2 };
        }
        if (best) return Object.assign({}, l, { text: best.text });
      }
      const r = applyBreaks([{ text: l.text }], w, 12, !!l.b, false, clean);
      return Object.assign({}, l, { text: r.map(function (x) { return x.text; }).join('') });
    });
  }
  M.layout = function (doc, clean) {
    const d = Object.assign({}, doc);
    if (doc.header) {
      const h = Object.assign({}, doc.header);
      h.left = orgBreaks(h.left, !!doc.landscape, clean);
      if (h.leftAfter) h.leftAfter = orgBreaks(h.leftAfter, !!doc.landscape, clean);
      if (h.vv) h.vv = applyBreaks(h.vv, 4250 / 20 - 6, 13, false, false, clean);
      if (h.date) h.date = applyBreaks(h.date, 5250 / 20 - 6, 13, false, true, clean);
      d.header = h;
    }
    let land = !!doc.landscape;
    d.blocks = markKeep(doc.blocks).map(function (b) {
      if (b.t === 'pb' && b.landscape != null) land = !!b.landscape;
      const CONTENT_PT = land ? LAND_W / 20 : CONTENT_PT0;
      if (b.t === 'head' && b.header) {
        const h = Object.assign({}, b.header);
        h.left = orgBreaks(h.left, land, clean);
        if (h.vv) h.vv = applyBreaks(h.vv, 4250 / 20 - 6, 13, false, false, clean);
        if (h.date) h.date = applyBreaks(h.date, 5250 / 20 - 6, 13, false, true, clean);
        return Object.assign({}, b, { header: h });
      }
      if (b.t === 'p' && b.runs && b.runs.some(function (r) { return r && r.fill; })) {
        const avail = CONTENT_PT - (typeof b.indentLeft === 'number' ? b.indentLeft / 20 : 0) - (b.indent === true ? 36 : 0);
        return Object.assign({}, b, { runs: fillDots(normRuns(b.runs), avail, b.size || BODY_PT, b.b, b.i) });
      }
      if (b.t === 'grid') {
        const busy = {}; // ô gộp hàng chiếm cột ở các hàng dưới
        return Object.assign({}, b, { rows: b.rows.map(function (row, ri) {
          let col = 0;
          return row.map(function (c) {
            while (busy[ri] && busy[ri][col]) col++;
            if (c && !Array.isArray(c) && typeof c === 'object' && (c.box || c.rowSpan || c.runs != null)) {
              for (let k = 1; k < (c.rowSpan || 1); k++) { busy[ri + k] = busy[ri + k] || {}; busy[ri + k][col] = true; }
              col++; return c;
            }
            const w = (b.widths[col] || 0) / 100 * CONTENT_PT - 4;
            col++;
            return Array.isArray(c) ? fillDots(normRuns(c), w, b.size || BODY_PT) : c;
          });
        }) });
      }
      if (b.t === 'title') return Object.assign({}, b, { subs: b.subs.map(function (s) { return applyBreaks(s, CONTENT_PT - 30, 14, true, false, clean); }) });
      if (b.t === 'apptitle') return Object.assign({}, b, { lines: b.lines.map(function (s) { return applyBreaks(s, CONTENT_PT - 30, 14, true, false, clean); }), sub: applyBreaks(b.sub, CONTENT_PT - 30, 13, false, true, clean) });
      if (b.t === 'sign') {
        let dateIndent = null;
        if (b.date && b.dateAt) {
          const cw = CONTENT_PT / b.dateAt.n, dw = measure(runsText(normRuns(b.date), clean), 13, false, true) + 2;
          dateIndent = Math.max(0, Math.min(CONTENT_PT - dw - 4, cw * (b.dateAt.i + 0.5) - dw / 2));
        }
        return Object.assign({}, b, { dateIndent: dateIndent, rows: b.rows.map(function (row) {
          const w = CONTENT_PT / row.length - 8;
          const fs = row.length >= 4 ? 11.5 : 13; // 4 người ký: thu nhỏ chữ chức danh
          return row.map(function (c) {
            if (!c) return c;
            return Object.assign({}, c, {
              fs: fs,
              lines: (c.lines || []).map(function (l) { return applyBreaks(l, w, fs, true, false, clean); }),
              sub: c.sub ? applyBreaks(c.sub, w, fs - 1, false, true, clean) : c.sub,
              name: c.name ? applyBreaks(c.name, w, 14, true, false, clean) : c.name
            });
          });
        }) });
      }
      if (b.t === 'closing') {
        const sg = b.signer;
        return Object.assign({}, b, { signer: Object.assign({}, sg, { lines: (sg.lines || []).map(function (l) { return applyBreaks(l, (9071 - 4300) / 20 - 8, 13, true, false, clean); }) }) });
      }
      return b;
    });
    return d;
  };

  /* =========================================================
     1) BỘ DỰNG HTML (xem trước / in)
     ========================================================= */
  function runsHTML(runs, clean) {
    return visibleRuns(normRuns(runs), clean).map(function (r) {
      let s = U.esc(r.text).replace(/\n/g, '<br>');
      if (r.sup) s = '<sup>' + s + '</sup>';
      if (r.b) s = '<b>' + s + '</b>';
      else if (r.b === false) s = '<span style="font-weight:400">' + s + '</span>';
      if (r.i) s = '<i>' + s + '</i>';
      else if (r.i === false) s = '<span style="font-style:normal">' + s + '</span>';
      if (r.u) s = '<u>' + s + '</u>';
      if (r.note) s = '<span class="d-note">' + s + '</span>';
      if (r.miss) s = '<mark class="d-miss" title="Chưa nhập dữ liệu">' + s + '</mark>';
      return s;
    }).join('');
  }

  function pStyle(p) {
    const st = [];
    st.push('text-align:' + ({ both: 'justify', left: 'left', center: 'center', right: 'right' }[p.align] || 'justify'));
    if (p.indent === true) st.push('text-indent:1.27cm');
    if (typeof p.indentLeft === 'number') st.push('padding-left:' + (p.indentLeft / 567).toFixed(2) + 'cm');
    st.push('font-size:' + (p.size || BODY_PT) + 'pt');
    st.push('line-height:' + lhPt(p.size, p.line).toFixed(2) + 'pt');
    if (p.b) st.push('font-weight:700');
    if (p.i) st.push('font-style:italic');
    st.push('margin:' + (p.before || 0) + 'pt 0 ' + (p.after == null ? 6 : p.after) + 'pt 0');
    return st.join(';');
  }

  function headerHTML(h, clean) {
    const left = h.left.map(function (l) {
      return '<div class="d-org' + (l.b ? ' b' : '') + '">' + U.esc(l.text).replace(/\n/g, '<br>') + '</div>';
    }).join('');
    let numberRow = '';
    if (h.number || h.vv) {
      numberRow = '<div class="d-num">' + runsHTML(h.number || [], clean) + '</div>' +
        (h.vv ? '<div class="d-vv">' + runsHTML(h.vv, clean) + '</div>' : '');
    }
    return '<table class="d-head"><tr>' +
      '<td class="l">' + left + '<div class="d-rule s"></div>' + (h.leftAfter || []).map(function (l) { return '<div class="d-org' + (l.b ? ' b' : '') + '">' + U.esc(l.text) + '</div>'; }).join('') + '</td>' +
      '<td class="r"><div class="d-qh">CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</div><div class="d-tn">Độc lập - Tự do - Hạnh phúc</div><div class="d-rule m"></div></td>' +
      '</tr>' + ((numberRow || h.date) ? '<tr><td class="l">' + numberRow + '</td><td class="r">' + (h.date ? '<div class="d-date">' + runsHTML(h.date, clean) + '</div>' : '') + '</td></tr>' : '') +
      '</table>';
  }

  function gridCell(c) { return !!(c && !Array.isArray(c) && typeof c === 'object' && (c.box || c.rowSpan || c.runs != null)); }
  function signCellHTML(c, clean) {
    if (!c) return '<td></td>';
    let s = '';
    if (c.pre) s += '<div class="d-pre">' + runsHTML(c.pre, clean) + '</div>';
    (c.lines || []).forEach(function (l) { s += '<div class="d-st">' + runsHTML(l, clean) + '</div>'; });
    if (c.sub) s += '<div class="d-sub">' + runsHTML(c.sub, clean) + '</div>';
    s += '<div class="d-space" style="height:' + (lhPt(14, 276) * (c.compact ? 3 : 4)).toFixed(1) + 'pt"></div>';
    if (c.name) s += '<div class="d-name">' + runsHTML(c.name, clean) + '</div>';
    return '<td>' + s + '</td>';
  }

  // Hàng bảng: mảng ô (runs) hoặc {group: runs} (dòng nhóm gộp cả hàng) hoặc {cells: [...], b: true} (dòng cộng)
  // Ô có thể là {runs, span, align, b}
  function normRow(row, n) {
    if (row && !Array.isArray(row) && row.group != null) return { cells: [{ runs: normRuns(row.group), span: n, align: row.align || 'left', b: true, i: !!row.i }] };
    const cells = (row && !Array.isArray(row) && row.cells) ? row.cells : row;
    const allB = !!(row && !Array.isArray(row) && row.b);
    return { cells: cells.map(function (c) {
      if (c && !Array.isArray(c) && typeof c === 'object' && (c.runs != null || c.span)) return { runs: normRuns(c.runs || ''), span: c.span || 1, align: c.align, b: c.b != null ? c.b : allB };
      return { runs: normRuns(c), span: 1, b: allB };
    }) };
  }
  function boldRuns(runs, b) { return b ? runs.map(function (r) { return r.b == null ? Object.assign({}, r, { b: true }) : r; }) : runs; }
  M.normRow = normRow;
  function tableHTML(t, clean) {
    let s = '<table class="d-table' + (t.knLast ? ' kn-last' : '') + '" style="font-size:' + t.size + 'pt">';
    if (t.widths) s += '<colgroup>' + t.widths.map(function (w) { return '<col style="width:' + w + '%">'; }).join('') + '</colgroup>';
    s += '<thead>' + t.head.map(function (row) {
      return '<tr>' + row.map(function (c) {
        return '<th' + (c.colSpan > 1 ? ' colspan="' + c.colSpan + '"' : '') + (c.rowSpan > 1 ? ' rowspan="' + c.rowSpan + '"' : '') + '>' + U.esc(c.text) + '</th>';
      }).join('') + '</tr>';
    }).join('') + '</thead><tbody>';
    const ncol = (t.widths || []).length;
    t.rows.forEach(function (row) {
      let ci = 0;
      s += '<tr>' + normRow(row, ncol).cells.map(function (c) {
        const al = c.align || (t.align && t.align[ci]) || 'left';
        ci += c.span;
        return '<td' + (c.span > 1 ? ' colspan="' + c.span + '"' : '') + ' style="text-align:' + al + '">' + runsHTML(boldRuns(c.runs, c.b), clean) + '</td>';
      }).join('') + '</tr>';
    });
    s += '</tbody></table>';
    return s;
  }

  M.toHTML = function (doc, opts) {
    const clean = !!opts.clean;
    doc = M.layout(M.fit(doc, opts.fit), clean);
    const pages = [[]];
    pages[0].land = !!doc.landscape;
    if (doc.formLabel) pages[0].push('<div class="d-label">' + U.esc(doc.formLabel) + '</div>');
    else if (!clean && doc.formCode) pages[0].push('<div class="d-code">' + U.esc(doc.formCode) + '<sup>(1)</sup></div>');
    if (doc.header) pages[0].push(headerHTML(doc.header, clean));
    const blocks = doc.blocks.slice();
    if (!clean && doc.notes && doc.notes.length) { blocks.push(M.pageBreak()); blocks.push(M.notes(doc.notes)); }
    blocks.forEach(function (b) {
      const cur = pages[pages.length - 1];
      switch (b.t) {
        case 'pb': { const np = []; np.land = b.landscape != null ? !!b.landscape : !!cur.land; pages.push(np); break; }
        case 'head': cur.push(headerHTML(b.header, clean)); break;
        case 'p': cur.push('<p class="d-p' + (b.kn || b.keepNext ? ' kn' : '') + (b.kn2 ? ' kn2' : '') + '" style="' + pStyle(b) + '">' + runsHTML(b.runs, clean) + '</p>'); break;
        case 'gap': cur.push('<div style="height:' + b.h + 'pt"></div>'); break;
        case 'title':
          cur.push('<div class="d-title kn" style="margin-top:' + (b.before == null ? 18 : b.before) + 'pt' + (b.tight ? ';margin-bottom:8pt' : '') + '"><div class="m">' + U.esc(b.main) + '</div>' +
            b.subs.map(function (s) { return '<div class="s">' + runsHTML(s, clean) + '</div>'; }).join('') +
            (b.rule ? '<div class="d-rule t"></div>' : '') + '</div>');
          break;
        case 'apptitle':
          cur.push('<div class="d-title app kn">' + b.lines.map(function (l) { return '<div class="m">' + runsHTML(l, clean) + '</div>'; }).join('') +
            (b.sub && b.sub.length ? '<div class="i">' + runsHTML(b.sub, clean) + '</div>' : '') + '</div>');
          break;
        case 'kinhgui':
          {
            const af = Math.max(0.8, b.af || 1), kst = 'margin:' + (KG_BEFORE * af) + 'pt 0 ' + (KG_AFTER * af) + 'pt;line-height:' + lhPt(14, b.line).toFixed(2) + 'pt';
            if (b.items.length <= 1) {
              cur.push('<p class="d-kg one" style="' + kst + '">Kính gửi: ' + runsHTML(b.items[0] || [M.F('', '……………')], clean) + '</p>');
            } else {
              cur.push('<div class="d-kg many" style="' + kst + '"><div class="kgl">Kính gửi:</div><div class="items">' +
                b.items.map(function (it) { return '<div>' + runsHTML(it, clean) + '</div>'; }).join('') + '</div></div>');
            }
          }
          break;
        case 'table': cur.push(tableHTML(b, clean)); break;
        case 'grid':
          cur.push('<table class="d-grid" style="font-size:' + b.size + 'pt;line-height:' + lhPt(b.size, b.line).toFixed(2) + 'pt"><colgroup>' + b.widths.map(function (w) { return '<col style="width:' + w + '%">'; }).join('') + '</colgroup><tbody>' +
            b.rows.map(function (row) {
              return '<tr>' + row.map(function (c) {
                if (gridCell(c)) {
                  // ô có khung (VD ô dán ảnh 3x4), có thể gộp nhiều hàng
                  return '<td' + (c.rowSpan > 1 ? ' rowspan="' + c.rowSpan + '"' : '') + ' class="' + (c.box ? 'gbox' : '') + '" style="text-align:' + (c.align || 'left') + ';padding-bottom:' + (b.after * (b.af || 1)) + 'pt">' + runsHTML(c.runs || [], clean) + '</td>';
                }
                return '<td style="padding-bottom:' + (b.after * (b.af || 1)) + 'pt">' + runsHTML(c || [], clean) + '</td>';
              }).join('') + '</tr>';
            }).join('') + '</tbody></table>');
          break;
        case 'sign':
          if (b.date) cur.push('<p class="d-signdate kn" style="' + (b.tight ? 'margin-top:4pt;' : '') + (b.dateIndent != null ? 'text-align:left;padding-left:' + b.dateIndent.toFixed(1) + 'pt' : '') + '">' + runsHTML(b.date, clean) + '</p>');
          b.rows.forEach(function (row, ri) {
            const n = row.length, w = 'style="width:' + (100 / n).toFixed(2) + '%"';
            const mt = ri > 0 ? 0 : (b.date ? 3 : (b.tight ? 4 : lhPt(14, 240) + 6));
            cur.push('<table class="d-sign" style="margin-top:' + mt.toFixed(1) + 'pt"><tr>' + row.map(function (c) {
              let s = '';
              if (c) {
                if (c.pre) s += '<div class="d-pre">' + runsHTML(c.pre, clean) + '</div>';
                const fz = c.fs && c.fs !== 13 ? ' style="font-size:' + c.fs + 'pt"' : '';
                (c.lines || []).forEach(function (l) { s += '<div class="d-st"' + fz + '>' + runsHTML(l, clean) + '</div>'; });
                if (c.sub) s += '<div class="d-sub"' + (c.fs ? ' style="font-size:' + (c.fs - 1) + 'pt"' : '') + '>' + runsHTML(c.sub, clean) + '</div>';
              }
              return '<td ' + w + '>' + s + '</td>';
            }).join('') + '</tr><tr>' + row.map(function (c) {
              return '<td ' + w + '><div class="d-space" style="height:' + (lhPt(14, 276) * (b.compact ? 3 : 4)).toFixed(1) + 'pt"></div>' + (c && c.name ? '<div class="d-name">' + runsHTML(c.name, clean) + '</div>' : '') + '</td>';
            }).join('') + '</tr></table>');
          });
          break;
        case 'closing':
          cur.push('<table class="d-close"><tr><td class="nn"><div class="nnl">Nơi nhận:</div>' +
            b.noiNhan.map(function (l) { return '<div>' + runsHTML(l, clean) + '</div>'; }).join('') + '</td>' +
            signCellHTML(Object.assign({}, b.signer, { compact: b.compact }), clean).replace('<td>', '<td class="sg">') + '</tr></table>');
          break;
        case 'notes':
          cur.push('<div class="d-notes"><div class="h">LƯU Ý:</div>' + b.items.map(function (it) {
            return '<p>' + U.esc(it) + '</p>';
          }).join('') + '</div>');
          break;
      }
    });
    return pages.map(function (p) { return '<div class="page' + (p.land ? ' land' : '') + '">' + p.join('') + '</div>'; }).join('');
  };

  /* =========================================================
     2) BỘ DỰNG DOCX (thư viện docx)
     ========================================================= */
  M.toDocx = function (doc, opts) {
    const D = window.docx;
    if (!D) throw new Error('Chưa tải được thư viện xuất Word (vendor/docx.iife.js).');
    const clean = !!opts.clean;
    doc = M.layout(M.fit(doc, opts.fit), clean);
    const NONE = { style: D.BorderStyle.NONE, size: 0, color: 'FFFFFF' };
    const NOB = { top: NONE, bottom: NONE, left: NONE, right: NONE, insideHorizontal: NONE, insideVertical: NONE };
    const LINE = { style: D.BorderStyle.SINGLE, size: 4, color: '000000' };
    const ALL = { top: LINE, bottom: LINE, left: LINE, right: LINE, insideHorizontal: LINE, insideVertical: LINE };
    const AUTO = D.LineRuleType ? D.LineRuleType.AUTO : 'auto';
    const AL = { both: D.AlignmentType.JUSTIFIED, left: D.AlignmentType.LEFT, center: D.AlignmentType.CENTER, right: D.AlignmentType.RIGHT };

    function tr(r, base) {
      base = base || {};
      return new D.TextRun({
        text: r.text,
        font: FONT,
        size: Math.round((r.size || base.size || BODY_PT) * 2),
        bold: r.b != null ? !!r.b : !!base.b,
        italics: r.i != null ? !!r.i : !!base.i,
        underline: r.u ? {} : undefined,
        superScript: !!r.sup,
        highlight: r.miss ? 'yellow' : undefined
      });
    }
    function runs(list, base) {
      const out = [];
      visibleRuns(normRuns(list), clean).forEach(function (r) {
        const parts = String(r.text).split('\n');
        parts.forEach(function (part, i) {
          if (i > 0) out.push(new D.TextRun({ break: 1, font: FONT }));
          out.push(tr(Object.assign({}, r, { text: part }), base));
        });
      });
      return out;
    }
    function para(list, o) {
      o = o || {};
      return new D.Paragraph({
        children: runs(list, { size: o.size, b: o.b, i: o.i }),
        alignment: AL[o.align || 'both'],
        indent: o.indent === true ? { firstLine: 720 } : (typeof o.indentLeft === 'number' ? { left: o.indentLeft } : undefined),
        spacing: { before: Math.round((o.before || 0) * 20), after: Math.round((o.after == null ? 6 : o.after) * 20), line: o.line || 276, lineRule: AUTO },
        keepNext: !!o.keepNext,
        pageBreakBefore: !!o.pageBreakBefore
      });
    }
    function cpara(list, o) { return para(list, Object.assign({ align: 'center', after: 0, line: 240 }, o || {})); }
    // Đường kẻ dưới tên cơ quan, Quốc hiệu-Tiêu ngữ, tên loại văn bản: dùng SHAPE đường thẳng (không dùng viền đoạn văn
    // vì một số phiên bản Word cắt mất viền của đoạn có chiều cao nhỏ). Đoạn giữ chỗ được thay bằng shape sau khi tạo file.
    let ruleCount = 0;
    function rule(widthTw) {
      if (!(widthTw > 200)) throw new Error('Quy tắc đường kẻ: độ dài đường kẻ không hợp lệ.');
      ruleCount++;
      return new D.Paragraph({
        children: [new D.TextRun({ text: LINE_MARK_A + Math.round(widthTw) + LINE_MARK_B, size: 2 })],
        alignment: D.AlignmentType.CENTER,
        // đường kẻ cách dòng chữ phía trên khoảng 3pt (giống kẻ tay trong Word)
        spacing: { before: 60, after: 0, line: 120, lineRule: D.LineRuleType ? D.LineRuleType.EXACT : undefined }
      });
    }
    function cell(children, w, o) {
      o = o || {};
      return new D.TableCell({
        children: children.length ? children : [new D.Paragraph('')],
        width: { size: w, type: D.WidthType.DXA },
        borders: o.borders || NOB,
        columnSpan: o.colSpan,
        rowSpan: o.rowSpan,
        verticalAlign: o.vAlign || D.VerticalAlign.TOP,
        margins: o.margins
      });
    }
    function table(rows, widths, borders) {
      return new D.Table({
        rows: rows,
        width: { size: widths.reduce(function (a, b) { return a + b; }, 0), type: D.WidthType.DXA },
        columnWidths: widths,
        borders: borders || NOB,
        layout: D.TableLayoutType.FIXED
      });
    }

    const sections = [];
    let sec = { land: !!doc.landscape, children: [] };
    let pending = sec.children; // các phần tử của section hiện tại
    function CW() { return sec.land ? LAND_W : CONTENT_W; }
    function newSection(land) {
      sections.push(sec);
      sec = { land: !!land, children: [] };
      pending = sec.children;
      nextBreak = false;
    }
    let nextBreak = false;
    function push(el) {
      if (nextBreak) {
        // chèn ngắt trang trước phần tử kế tiếp
        pending.push(new D.Paragraph({ children: [new D.PageBreak()], spacing: { before: 0, after: 0, line: 20, lineRule: D.LineRuleType ? D.LineRuleType.EXACT : undefined } }));
        nextBreak = false;
      }
      pending.push(el);
    }

    // Ô mã biểu mẫu (chỉ bản hướng dẫn)
    if (doc.formLabel) {
      push(para([{ text: doc.formLabel, i: true }], { align: 'right', indent: false, size: 11, after: 4 }));
    } else if (!clean && doc.formCode) {
      push(new D.Table({
        rows: [new D.TableRow({ children: [cell([cpara([{ text: doc.formCode, b: true }, { text: '(1)', sup: true, b: true }], { size: 11, before: 2, after: 2 })], 2000, { borders: ALL })] })],
        width: { size: 2000, type: D.WidthType.DXA }, columnWidths: [2000], alignment: D.AlignmentType.RIGHT, borders: ALL
      }));
      push(new D.Paragraph({ children: [], spacing: { before: 0, after: 80, line: 240, lineRule: AUTO } }));
    }

    // Phần đầu văn bản (Quốc hiệu, tên cơ quan, số, ký hiệu, địa danh)
    function headerDocx(h) {
      // Bảng tiêu đề rộng hơn vùng chữ 0,76 cm (lấn đều 2 lề) để Quốc hiệu nằm trên 1 dòng
      const LW = sec.land ? 7000 : 4250, RW = sec.land ? 6500 : 5250, Z = { top: 0, bottom: 0, left: 0, right: 0 };
      const leftKids = h.left.map(function (l) { return cpara([{ text: l.text, b: !!l.b }], { size: 12 }); });
      leftKids.push(rule(RULE_ORG));
      (h.leftAfter || []).forEach(function (l) { leftKids.push(cpara([{ text: l.text, b: !!l.b }], { size: 12, before: 2 })); });
      const rightKids = [
        cpara([{ text: 'CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM', b: true }], { size: 12 }),
        cpara([{ text: 'Độc lập - Tự do - Hạnh phúc', b: true }], { size: 13 }),
        rule(RULE_QH)
      ];
      const rows = [new D.TableRow({ children: [cell(leftKids, LW, { margins: Z }), cell(rightKids, RW, { margins: Z })] })];
      if (h.number || h.vv || h.date) {
        const l2 = [];
        if (h.number) l2.push(cpara(h.number, { size: 13, before: 4 }));
        if (h.vv) l2.push(cpara(h.vv, { size: 13, before: 2 }));
        const r2 = h.date ? [cpara(h.date, { size: 13, i: true, before: 4 })] : [];
        rows.push(new D.TableRow({ children: [cell(l2, LW, { margins: Z }), cell(r2, RW, { margins: Z })] }));
      }
      push(new D.Table({ rows: rows, width: { size: LW + RW, type: D.WidthType.DXA }, columnWidths: [LW, RW], borders: NOB, layout: D.TableLayoutType.FIXED, indent: { size: -215, type: D.WidthType.DXA } }));
    }
    if (doc.header) headerDocx(doc.header);

    const blocks = doc.blocks.slice();
    if (!clean && doc.notes && doc.notes.length) { blocks.push(M.pageBreak()); blocks.push(M.notes(doc.notes)); }

    blocks.forEach(function (b) {
      switch (b.t) {
        case 'pb':
          if (b.section || (b.landscape != null && !!b.landscape !== sec.land)) newSection(b.landscape != null ? b.landscape : sec.land); // section mới luôn bắt đầu trang mới
          else nextBreak = true;
          break;
        case 'head': headerDocx(b.header); break;
        case 'gap': push(new D.Paragraph({ children: [], spacing: { before: 0, after: Math.round(b.h * 20), line: 240, lineRule: AUTO } })); break;
        case 'p': push(para(b.runs, Object.assign({}, b, { keepNext: !!(b.keepNext || b.kn || b.kn2) }))); break;
        case 'title':
          push(cpara([{ text: b.main, b: true }], { size: 14, before: b.before == null ? 18 : b.before, keepNext: true }));
          b.subs.forEach(function (s) { push(cpara(s, { size: 14, b: true, keepNext: true })); });
          if (b.rule) push(rule(RULE_TITLE));
          push(b.tight ? new D.Paragraph({ children: [], spacing: { before: 0, after: 140, line: 20, lineRule: D.LineRuleType ? D.LineRuleType.EXACT : undefined } })
            : new D.Paragraph({ children: [], spacing: { before: 0, after: 120, line: 240, lineRule: AUTO } }));
          break;
        case 'apptitle':
          b.lines.forEach(function (l, i) { push(cpara(l, { size: 14, b: true, before: i === 0 ? 0 : 0, keepNext: true })); });
          if (b.sub && b.sub.length) push(cpara(b.sub, { size: 13, i: true, before: 2, keepNext: true }));
          push(new D.Paragraph({ children: [], spacing: { before: 0, after: 120, line: 240, lineRule: AUTO } }));
          break;
        case 'kinhgui':
          {
            const af = Math.max(0.8, b.af || 1);
            if (b.items.length <= 1) {
              push(para(['Kính gửi: '].concat(b.items[0] || [M.F('', '……………')]), { align: 'center', indent: false, before: KG_BEFORE * af, after: KG_AFTER * af, line: b.line }));
            } else {
              push(para(['Kính gửi:'], { align: 'left', indent: false, indentLeft: 1134, before: KG_BEFORE * af, after: 0, keepNext: true, line: b.line }));
              b.items.forEach(function (it, i) {
                push(para(it, { align: 'left', indent: false, indentLeft: 2268, after: i === b.items.length - 1 ? KG_AFTER * af : 0, line: b.line }));
              });
            }
          }
          break;
        case 'grid': {
          const gw = b.widths.map(function (p) { return Math.round(CW() * p / 100); });
          const NM = { top: 0, bottom: 0, left: 0, right: 0 }, BM = { top: 60, bottom: 60, left: 60, right: 60 };
          const busy = {}; // cột bị ô gộp hàng chiếm: rowIndex -> {col: true}
          push(table(b.rows.map(function (row, ri) {
            let col = 0;
            const kids = [];
            row.forEach(function (c) {
              while (busy[ri] && busy[ri][col]) col++;
              const w = gw[col] || 1000;
              if (gridCell(c)) {
                const rs = c.rowSpan || 1;
                for (let k = 1; k < rs; k++) { busy[ri + k] = busy[ri + k] || {}; busy[ri + k][col] = true; }
                kids.push(cell([para(c.runs || [], { align: c.align || 'left', indent: false, size: b.size, before: 0, after: 0, line: b.line })], w, { margins: c.box ? BM : NM, borders: c.box ? ALL : undefined, rowSpan: rs > 1 ? rs : undefined, vAlign: c.box ? D.VerticalAlign.CENTER : undefined }));
              } else {
                kids.push(cell([para(c || [], { align: 'left', indent: false, size: b.size, before: 0, after: b.after * (b.af || 1), line: b.line })], w, { margins: NM }));
              }
              col++;
            });
            return new D.TableRow({ cantSplit: true, children: kids });
          }), gw));
          push(new D.Paragraph({ children: [], spacing: { before: 0, after: 0, line: 120, lineRule: AUTO } }));
          break;
        }
        case 'table': {
          const total = CW();
          const widths = (b.widths || []).map(function (p) { return Math.round(total * p / 100); });
          const rows = [];
          b.head.forEach(function (hr) {
            rows.push(new D.TableRow({
              tableHeader: true,
              children: hr.map(function (c) {
                let w = 0;
                // tính độ rộng theo vị trí cột (đơn giản: lấy theo colWidths tương ứng)
                w = c.w ? Math.round(total * c.w / 100) : 1000;
                return cell([cpara([{ text: c.text, b: true }], { size: b.size, before: 2, after: 2 })], w, { borders: ALL, colSpan: c.colSpan, rowSpan: c.rowSpan, vAlign: D.VerticalAlign.CENTER });
              })
            }));
          });
          b.rows.forEach(function (row, ri) {
            let ci = 0;
            const keepLast = b.knLast && ri === b.rows.length - 1;
            rows.push(new D.TableRow({
              cantSplit: true,
              children: normRow(row, widths.length).cells.map(function (c) {
                let w = 0;
                for (let k = 0; k < c.span; k++) w += widths[ci + k] || 0;
                const al = c.align || (b.align && b.align[ci]) || 'left';
                ci += c.span;
                return cell([para(boldRuns(c.runs, c.b), { align: al, indent: false, size: b.size, before: 2, after: 2, line: 252, keepNext: keepLast })], w || 1000, { borders: ALL, vAlign: D.VerticalAlign.CENTER, colSpan: c.span > 1 ? c.span : undefined });
              })
            }));
          });
          push(table(rows, widths, ALL));
          push(new D.Paragraph({ children: [], keepNext: !!b.knLast, spacing: { before: 0, after: 120, line: 240, lineRule: AUTO } }));
          break;
        }
        case 'sign': {
          // Gộp mọi hàng chữ ký vào 1 bảng lưới 6 cột, giữ liền khối (không tách trang)
          const G = 6, cw = Math.floor(CW() / G), widths6 = [cw, cw, cw, cw, cw, CW() - cw * 5];
          push(b.tight ? new D.Paragraph({ children: [], spacing: { before: 0, after: 60, line: 20, lineRule: D.LineRuleType ? D.LineRuleType.EXACT : undefined }, keepNext: true })
            : new D.Paragraph({ children: [], spacing: { before: 0, after: b.date ? 60 : 120, line: 240, lineRule: AUTO }, keepNext: true }));
          if (b.date) push(para(b.date, b.dateIndent != null
            ? { align: 'left', indent: false, indentLeft: Math.round(b.dateIndent * 20), size: 13, i: true, after: 0, keepNext: true }
            : { align: 'right', indent: false, size: 13, i: true, after: 0, keepNext: true }));
          const trs = [];
          b.rows.forEach(function (row) {
            const n = row.length, span = G / n;
            // Hàng 1: chức danh; hàng 2: khoảng ký + họ tên (để họ tên luôn thẳng hàng)
            trs.push(new D.TableRow({ cantSplit: true, children: row.map(function (c) { return cell(signHeadDocx(c), cw * span, { colSpan: span }); }) }));
            trs.push(new D.TableRow({ cantSplit: true, children: row.map(function (c) { return cell(signFootDocx(c, b.compact), cw * span, { colSpan: span }); }) }));
          });
          push(table(trs, widths6));
          break;
        }
        case 'closing': {
          const LW = 4300, RW = CW() - LW;
          const left = [para([{ text: 'Nơi nhận:', b: true, i: true }], { size: 12, align: 'left', indent: false, after: 0, line: 240 })]
            .concat(b.noiNhan.map(function (l) { return para(l, { size: 11, align: 'left', indent: false, after: 0, line: 240 }); }));
          push(new D.Paragraph({ children: [], spacing: { before: 0, after: 120, line: 240, lineRule: AUTO } }));
          push(table([new D.TableRow({ cantSplit: true, children: [cell(left, LW), cell(signCellDocx(b.signer, b.compact), RW)] })], [LW, RW]));
          break;
        }
        case 'notes':
          push(para([{ text: 'LƯU Ý:', b: true }], { align: 'left', indent: false, size: 13, after: 6 }));
          b.items.forEach(function (it) { push(para([it], { size: 13, indent: false, after: 4 })); });
          break;
      }
    });

    function signHeadDocx(c) {
      if (!c) return [new D.Paragraph({ children: [], keepNext: true })];
      const out = [];
      if (c.pre) out.push(cpara(c.pre, { size: 13, i: true, keepNext: true }));
      (c.lines || []).forEach(function (l) { out.push(cpara(normRuns(l), { size: c.fs || 13, b: true, keepNext: true })); });
      if (c.sub) out.push(cpara(c.sub, { size: c.fs ? c.fs - 1 : 13, i: true, keepNext: true }));
      return out;
    }
    function signFootDocx(c, compact) {
      const out = [];
      const space = compact ? 3 : 4;
      for (let i = 0; i < space; i++) out.push(new D.Paragraph({ children: [], keepNext: i < space - 1 || !!(c && c.name), spacing: { before: 0, after: 0, line: 276, lineRule: AUTO } }));
      if (c && c.name) out.push(cpara(c.name, { size: 14, b: true, after: 10 }));
      return out;
    }
    function signCellDocx(c, compact) {
      return signHeadDocx(c).concat(signFootDocx(c, !!compact));
    }

    const document_ = new D.Document({
      creator: 'Phòng QLHL&CTCT',
      title: doc.fileTitle || 'Văn bản',
      styles: { default: { document: { run: { font: FONT, size: BODY_PT * 2 } } } },
      sections: sections.concat([sec]).map(function (x) {
        return {
          properties: {
            page: x.land
              ? { size: { width: PAGE.w, height: PAGE.h, orientation: D.PageOrientation ? D.PageOrientation.LANDSCAPE : 'landscape' }, margin: { top: LAND_M, bottom: LAND_M, left: LAND_M, right: LAND_M, header: 567, footer: 567 } }
              : { size: { width: PAGE.w, height: PAGE.h }, margin: { top: PAGE.top, bottom: PAGE.bottom, left: PAGE.left, right: PAGE.right, header: 567, footer: 567 } }
          },
          children: x.children
        };
      })
    });
    const expected = M.expectedRules(doc);
    if (ruleCount !== expected) return Promise.reject(new Error('Quy tắc đường kẻ: văn bản cần ' + expected + ' đường kẻ nhưng chỉ dựng được ' + ruleCount + '. Không xuất file.'));
    return D.Packer.toBlob(document_).then(function (b) { return linesToShapes(b, expected); });
  };

  /* =========================================================
     QUY TẮC ĐƯỜNG KẺ (bắt buộc với mọi bản Word, bản in / PDF)
     R1. Văn bản có phần đầu (tên cơ quan, Quốc hiệu): 1 đường kẻ dưới tên cơ quan ban hành, 1 đường kẻ dưới Tiêu ngữ.
     R2. Văn bản có tên loại kèm đường kẻ (tờ trình, báo cáo, biên bản, hợp đồng…): 1 đường kẻ dưới trích yếu.
     R3. Word: đường kẻ là SHAPE đường thẳng (DrawingML, kèm VML dự phòng), nét 0,75 pt, màu đen, căn giữa.
     R4. Bản in / PDF: đường kẻ nét 0,75 pt, màu đen, in được cả khi tắt "in nền/đồ hoạ".
     R5. Trước khi tải file Word và trước khi mở hộp thoại in: đếm, đối chiếu số đường kẻ; thiếu 1 đường là CHẶN xuất.
     ========================================================= */
  M.expectedRules = function (doc) {
    let n = doc && doc.header && doc.header.left ? 2 : 0;
    ((doc && doc.blocks) || []).forEach(function (b) { if (b && b.t === 'title' && b.rule) n++; if (b && b.t === 'head' && b.header && b.header.left) n += 2; });
    return n;
  };
  // Kiểm tra bản xem trước / bản in (HTML): đủ số đường kẻ, mỗi đường có độ dài và nét kẻ thấy được
  M.checkRulesHTML = function (rootEl, doc) {
    const exp = M.expectedRules(doc);
    const els = Array.prototype.slice.call(rootEl.querySelectorAll('.d-rule'));
    const bad = els.filter(function (el) {
      const cs = getComputedStyle(el);
      return el.offsetWidth < 20 || cs.borderTopStyle === 'none' || parseFloat(cs.borderTopWidth) <= 0 || cs.visibility === 'hidden' || cs.display === 'none';
    });
    if (els.length !== exp) return 'Quy tắc đường kẻ: bản in cần ' + exp + ' đường kẻ nhưng có ' + els.length + '.';
    if (bad.length) return 'Quy tắc đường kẻ: ' + bad.length + ' đường kẻ không hiển thị được.';
    return '';
  };

  // R6 (bản HLV). Bảng, ô có khung: mọi ô đủ 4 cạnh nét liền đen 0,75 pt; nét nào thiếu/mảnh hơn thì vẽ lại trước khi in
  M.enforceLines = function (root) {
    if (!root || !window.getComputedStyle) return 0;
    let fixed = 0;
    root.querySelectorAll('.d-table th, .d-table td, .d-grid td.gbox, .d-code').forEach(function (el) {
      const cs = getComputedStyle(el);
      ['Top', 'Right', 'Bottom', 'Left'].forEach(function (s) {
        if (cs['border' + s + 'Style'] !== 'solid' || parseFloat(cs['border' + s + 'Width']) < 0.5) { el.style['border' + s] = '0.75pt solid #000'; fixed++; }
      });
    });
    return fixed;
  };
  /* Thay đoạn giữ chỗ bằng shape đường thẳng (DrawingML, kèm VML dự phòng cho Word đời cũ) */
  const LINE_MARK_A = '\u27E6LINE:', LINE_MARK_B = '\u27E7';
  function lineShapeXML(widthTw, id) {
    const emu = widthTw * 635, pt = (widthTw / 20).toFixed(1);
    return '<w:r><w:rPr><w:noProof/><w:sz w:val="2"/><w:szCs w:val="2"/></w:rPr><mc:AlternateContent><mc:Choice Requires="wps"><w:drawing>' +
      '<wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="' + emu + '" cy="0"/><wp:effectExtent l="0" t="4763" r="0" b="4763"/>' +
      '<wp:docPr id="' + id + '" name="Đường kẻ ' + id + '"/><wp:cNvGraphicFramePr/>' +
      '<a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.microsoft.com/office/word/2010/wordprocessingShape">' +
      '<wps:wsp><wps:cNvCnPr/><wps:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="' + emu + '" cy="0"/></a:xfrm><a:prstGeom prst="line"><a:avLst/></a:prstGeom>' +
      '<a:ln w="9525"><a:solidFill><a:srgbClr val="000000"/></a:solidFill></a:ln></wps:spPr><wps:bodyPr/></wps:wsp>' +
      '</a:graphicData></a:graphic></wp:inline></w:drawing></mc:Choice>' +
      '<mc:Fallback><w:pict><v:line id="_x0000_s' + id + '" from="0,0" to="' + pt + 'pt,0" strokeweight=".75pt" strokecolor="black"/></w:pict></mc:Fallback>' +
      '</mc:AlternateContent></w:r>';
  }
  async function linesToShapes(blob, expected) {
    if (!window.PizZip) throw new Error('Quy tắc đường kẻ: thiếu thư viện PizZip để kẻ đường. Không xuất file.');
    const zip = new window.PizZip(await blob.arrayBuffer());
    const f = zip.file('word/document.xml');
    if (!f) throw new Error('Quy tắc đường kẻ: file Word không hợp lệ.');
    let id = 900, n = 0;
    const re = new RegExp('<w:r>(?:(?!<w:r>)[\\s\\S])*?' + LINE_MARK_A + '(\\d+)' + LINE_MARK_B + '[\\s\\S]*?</w:r>', 'g');
    const xml = f.asText().replace(re, function (m, w) { n++; return lineShapeXML(+w, ++id); });
    // Kiểm tra lại trong file thật: đủ số shape, không còn đoạn giữ chỗ, mỗi shape có độ dài > 0
    const shapes = (xml.match(/<a:prstGeom prst="line">/g) || []).length;
    const zeroLen = /<wp:extent cx="0"/.test(xml);
    if (expected != null && (n !== expected || shapes !== expected || xml.indexOf(LINE_MARK_A) >= 0 || zeroLen)) {
      throw new Error('Quy tắc đường kẻ: file Word cần ' + expected + ' đường kẻ nhưng chỉ có ' + shapes + '. Không xuất file.');
    }
    zip.file('word/document.xml', xml);
    return zip.generate({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', compression: 'DEFLATE' });
  }
  M._linesToShapes = linesToShapes;

  window.DocModel = M;
})();
