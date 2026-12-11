/* Kiểm tra thể thức Kế hoạch huấn luyện năm (KHHL) theo mẫu M28 — dùng chung cho bản Phòng và bản HLV.
   1) Tải file Word (.docx) hoặc PDF/ảnh lên — đọc ngay trên máy, không gửi file ra ngoài.
   2) Đối chiếu với mẫu M28: định dạng trang (Word), thể thức NĐ 30, bố cục Phần I – Phần II – Phụ lục, thông tin bắt buộc.
   3) Báo cáo "KHHL đã đúng mẫu" hoặc "Kế hoạch huấn luyện cần điều chỉnh" (nêu rõ thiếu gì).
   4) Tự động điều chỉnh: đưa nội dung vào mẫu M28 (phần mềm dựng lại đúng thể thức); thông tin còn thiếu
      thì nhắc nhập trực tiếp trên giao diện hoặc tải lên file khác để bổ sung. */
(function () {
  'use strict';
  const U = window.U;
  const fold = function (s) { return U.fold(String(s == null ? '' : s)).replace(/\s+/g, ' ').trim(); };

  /* ---------- 1) Tiêu chí bố cục, thể thức (so trên từng dòng chữ của file) ---------- */
  // Mỗi mục: [nhãn, [ [tên phần con, biểu thức], ... ] ] — đạt khi có đủ các phần con
  const STRUCT = [
    { g: 'B', title: 'Thể thức văn bản (Nghị định 30/2020/NĐ-CP)', items: [
      ['tt_cq', 'Tên cơ quan ban hành (Trung tâm Huấn luyện thể thao quốc gia)', [['', /trung tam huan luyen the thao/]]],
      ['tt_doi', 'Tên đội tuyển dưới tên cơ quan', [['', /^doi tuyen\b/]]],
      ['tt_qh', 'Quốc hiệu', [['', /cong hoa xa hoi chu nghia viet nam/]]],
      ['tt_tn', 'Tiêu ngữ', [['', /doc lap\s*[-–]\s*tu do\s*[-–]\s*hanh phuc/]]],
      ['tt_ng', 'Địa danh, ngày … tháng … năm …', [['', /ngay\s*[\d.…_ ]{0,8}\s*thang\s*[\d.…_ ]{0,8}\s*nam\s*(\d{4}|[.…_ ]{2,})/]]],
      ['tt_ten', 'Tên loại văn bản: KẾ HOẠCH HUẤN LUYỆN NĂM …', [['', /^ke hoach huan luyen nam\b/]]],
      ['tt_cc', 'Căn cứ ban hành (Quyết định tập huấn)', [['', /^[-–+•]?\s*can cu quyet dinh/]]],
      ['tt_ky', 'Khối ký: Phòng QLHL&CTCT, Phụ trách bộ môn, Ban huấn luyện', [['Phòng QLHL&CTCT', /PHÒNG (QLHL|QUẢN LÝ HUẤN LUYỆN)/, 1], ['Phụ trách bộ môn', /PHỤ TRÁCH BỘ MÔN/, 1], ['Ban huấn luyện', /BAN HUẤN LUYỆN/, 1]]]
    ] },
    { g: 'C', title: 'Bố cục Phần I — Kế hoạch chung', items: [
      ['p1', 'PHẦN I — KẾ HOẠCH CHUNG', [['PHẦN I', /^phan (i|1)(\s*$|\s*[.:–-]|\s+ke hoach chung)/], ['KẾ HOẠCH CHUNG', /ke hoach chung$/]]],
      ['p2', 'I. Mục đích, nhiệm vụ', [['I. Mục đích, nhiệm vụ', /^i\.?\s*muc dich,? nhiem vu/], ['1. Mục đích', /^1\.?\s*muc dich/], ['2. Nhiệm vụ', /^2\.?\s*nhiem vu/], ['a. Nhiệm vụ chung', /^a\.?\)?\s*nhiem vu chung/], ['b. Nhiệm vụ chuyên môn', /^b\.?\)?\s*nhiem vu chuyen mon/]]],
      ['p3', 'II. Đánh giá thực trạng', [['II. Đánh giá thực trạng', /^ii\.?\s*danh gia thuc trang/], ['1. Thực trạng về chuyên gia', /^1\.?\s*thuc trang (ve )?chuyen gia/], ['2. Thực trạng Ban huấn luyện', /^2\.?\s*thuc trang (ve )?ban huan luyen/], ['3. Thực trạng của đội', /^3\.?\s*thuc trang/], ['4. Phân tích, đánh giá VĐV đối thủ chính', /^4\.?\s*phan tich/]]],
      ['p4', 'III. Mục tiêu, chỉ tiêu', [['III. Mục tiêu, chỉ tiêu', /^iii\.?\s*muc tieu/], ['1. Mục tiêu', /^1\.?\s*muc tieu/], ['2. Chỉ tiêu', /^2\.?\s*chi tieu/]]],
      ['p5', 'IV. Lịch tập huấn và thi đấu (dự kiến)', [['IV. Lịch tập huấn và thi đấu', /^iv\.?\s*lich/], ['1. Lịch thi đấu', /^1\.?\s*lich thi dau/], ['2. Lịch tập huấn', /^2\.?\s*lich tap huan/]]],
      ['p6', 'V. Điều kiện đảm bảo', [['V. Điều kiện đảm bảo', /^(v|vi)\.?\s*dieu kien dam bao/], ['1. Cơ sở sân bãi', /^1\.?\s*co so san bai/], ['2. Dụng cụ, trang thiết bị', /^2\.?\s*dung cu/], ['3. Kiểm tra sức khoẻ', /^3\.?\s*kiem tra suc khoe/], ['4. Chế độ dinh dưỡng', /^4\.?\s*che do dinh duong/], ['5. Các điều kiện khác', /^5\.?\s*cac dieu kien khac/]]]
    ] },
    { g: 'D', title: 'Bố cục Phần II — Kế hoạch huấn luyện chuyên môn, Phụ lục', items: [
      ['q1', 'PHẦN II — KẾ HOẠCH HUẤN LUYỆN CHUYÊN MÔN', [['PHẦN II', /^phan (ii|2)\b/], ['KẾ HOẠCH HUẤN LUYỆN CHUYÊN MÔN', /ke hoach huan luyen chuyen mon/]]],
      ['q2', 'I. Chu kỳ huấn luyện năm', [['I. Chu kỳ huấn luyện năm', /^i\.?\s*chu ky huan luyen/], ['Chu kỳ 1', /^(\d+\.?\s*)?chu ky\s*1\b/]]],
      ['q3', 'Các thời kỳ: chuẩn bị, thi đấu, chuyển tiếp', [['Thời kỳ chuẩn bị', /thoi ky chuan bi/], ['Thời kỳ thi đấu', /thoi ky thi dau/], ['Thời kỳ chuyển tiếp', /thoi ky chuyen tiep/]]],
      ['q4', 'Các giai đoạn: chuẩn bị chung, chuẩn bị chuyên môn, chuẩn bị thi đấu', [['Giai đoạn chuẩn bị chung', /giai doan chuan bi chung/], ['Giai đoạn chuẩn bị chuyên môn', /giai doan chuan bi chuyen mon/], ['Giai đoạn chuẩn bị thi đấu', /giai doan chuan bi thi dau/]]],
      ['q5', 'Nhiệm vụ, chương trình, tỷ trọng, kế hoạch tuần của từng giai đoạn', [['Nhiệm vụ', /^(a\)\s*)?nhiem vu:?$/], ['Tỷ trọng / tỷ lệ nội dung huấn luyện', /ty (trong|le) (cac )?noi dung huan luyen/], ['Chương trình huấn luyện cụ thể', /chuong trinh (thi dau, )?huan luyen cu the/], ['Kế hoạch huấn luyện tuần', /ke hoach huan luyen tuan/]]],
      ['q6', 'II. Đề xuất, kiến nghị', [['', /^ii\.?\s*de xuat/]]],
      ['r1', 'Phụ lục: Danh mục thiết bị, dụng cụ đề nghị mua sắm', [['PHỤ LỤC', /^phu luc\b/], ['Danh mục thiết bị, dụng cụ', /danh muc thiet bi/]]]
    ] }
  ];
  // Thứ tự các phần chính phải đúng như mẫu
  const ORDER = [['PHẦN I', 'p1', 0], ['I. Mục đích, nhiệm vụ', 'p2', 0], ['II. Đánh giá thực trạng', 'p3', 0], ['III. Mục tiêu, chỉ tiêu', 'p4', 0], ['IV. Lịch tập huấn, thi đấu', 'p5', 0], ['V. Điều kiện đảm bảo', 'p6', 0],
    ['PHẦN II', 'q1', 0], ['I. Chu kỳ huấn luyện năm', 'q2', 0], ['II. Đề xuất, kiến nghị', 'q6', 0], ['Phụ lục', 'r1', 0]];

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

  /* ---------- 2) Thông tin bắt buộc (lấy từ nội dung đọc được) ---------- */
  // [nhãn, các trường (có 1 là đạt), bắt buộc?]
  const INFO = [
    ['Tên đội tuyển', ['doi_tuyen'], 1], ['Năm kế hoạch', ['nam'], 1], ['Số Quyết định tập huấn', ['so_qd'], 1], ['Ngày Quyết định tập huấn', ['ngay_qd'], 1],
    ['I.1. Mục đích', ['muc_dich'], 1], ['I.2a. Nhiệm vụ của Ban huấn luyện', ['nv_bhl'], 1], ['I.2a. Nhiệm vụ của VĐV', ['nv_vdv'], 1],
    ['I.2b. Huấn luyện thể lực', ['hl_the_luc'], 1], ['I.2b. Huấn luyện kỹ thuật', ['hl_ky_thuat'], 1], ['I.2b. Huấn luyện chiến thuật', ['hl_chien_thuat'], 1], ['I.2b. Huấn luyện tâm lý', ['hl_tam_ly'], 1], ['I.2b. Kiểm tra, đánh giá', ['kiem_tra'], 1],
    ['II.1. Thực trạng chuyên gia (nếu đội có chuyên gia)', ['ds_cg'], 0], ['II.2. Danh sách, thực trạng Ban huấn luyện', ['ds_bhl'], 1], ['II.3. Danh sách, thực trạng VĐV', ['ds_vdv'], 1],
    ['II.4. Phân tích, đánh giá VĐV đối thủ chính', ['dt_tg', 'dt_ca', 'dt_dna', 'ds_dt'], 1],
    ['III.1. Mục tiêu', ['muc_tieu'], 1], ['III.2. Chỉ tiêu thành tích', ['chi_tieu', 'ds_ct'], 1], ['III.2. Chỉ số hiệu suất KPI', ['kpi'], 0],
    ['IV.1. Lịch thi đấu (quốc tế / trong nước)', ['ds_tdqt', 'ds_tdtn'], 1], ['IV.2. Lịch tập huấn (ngoài nước / trong nước)', ['ds_thnn', 'ds_thtn'], 1],
    ['V.1. Cơ sở sân bãi, trang thiết bị', ['dk1'], 1], ['V.2. Dụng cụ, trang thiết bị tập luyện – thi đấu', ['dk2'], 1], ['V.3. Kiểm tra sức khoẻ, chuyên môn, y học', ['dk3'], 1], ['V.4. Chế độ dinh dưỡng, hồi phục', ['dk4'], 1], ['V.5. Các điều kiện khác', ['dk5'], 0],
    ['Phần II.I. Chu kỳ huấn luyện năm (thời gian, giải mục tiêu)', ['ds_ck'], 1], ['Phần II. Tỷ trọng nội dung huấn luyện', ['ds_tt'], 1], ['Phần II. Kế hoạch huấn luyện tuần', ['ds_tuan'], 0],
    ['Phần II.II. Đề xuất, kiến nghị', ['dx1', 'dx2', 'dx3', 'dx4', 'dx5'], 1],
    ['Phụ lục: danh mục thiết bị, dụng cụ đề nghị mua sắm', ['ds_tb'], 0],
    ['Họ tên Phụ trách bộ môn (khối ký)', ['pt_bo_mon'], 0], ['Họ tên đại diện Ban huấn luyện (khối ký)', ['ten_hlv'], 0]
  ];
  const has = function (v) { return Array.isArray(v) ? v.some(function (o) { return o && Object.keys(o).some(function (k) { return String(o[k] || '').trim(); }); }) : !!String(v == null ? '' : v).trim(); };
  // Chu kỳ phải có thời gian từ – đến
  function ckIssues(d) {
    return (Array.isArray(d.ds_ck) ? d.ds_ck : []).map(function (c, i) {
      const m = []; if (!String(c.tu || '').trim()) m.push('ngày bắt đầu'); if (!String(c.den || '').trim()) m.push('ngày kết thúc'); if (!String(c.muc_tieu || '').trim()) m.push('giải mục tiêu');
      return m.length ? 'Chu kỳ ' + (i + 1) + ': thiếu ' + m.join(', ') : '';
    }).filter(Boolean);
  }
  function infoCheck(d) {
    const rows = INFO.map(function (x) { return { label: x[0], keys: x[1], req: !!x[2], ok: x[1].some(function (k) { return has(d[k]); }) }; });
    ckIssues(d).forEach(function (s) { rows.push({ label: s, keys: ['ds_ck'], req: true, ok: false }); });
    return rows;
  }
  // Thông tin bắt buộc còn thiếu (dùng cho bảng nhắc trên giao diện soạn thảo)
  function missingInfo(d) { return infoCheck(d).filter(function (r) { return r.req && !r.ok; }); }

  /* ---------- 3) Định dạng trang, phông chữ (chỉ đọc được với file Word) ---------- */
  function attr(tag, name) { const m = tag.match(new RegExp('w:' + name + '="([^"]*)"')); return m ? m[1] : null; }
  function docxFormat(buf) {
    const zip = new window.PizZip(buf);
    const doc = zip.file('word/document.xml').asText();
    const sty = zip.file('word/styles.xml') ? zip.file('word/styles.xml').asText() : '';
    const out = [];
    // Khổ giấy, lề (twip: 1 mm = 56,7)
    const secs = doc.match(/<w:sectPr[\s\S]*?<\/w:sectPr>/g) || [];
    const mm = function (v) { return Math.round((+v || 0) / 56.7); };
    let a4 = secs.length > 0, marg = [], portrait = 0;
    secs.forEach(function (s) {
      const sz = (s.match(/<w:pgSz[^>]*>/) || [''])[0], mg = (s.match(/<w:pgMar[^>]*>/) || [''])[0];
      const w = +attr(sz, 'w'), h = +attr(sz, 'h');
      const lo = Math.min(w, h), hi = Math.max(w, h);
      if (!(Math.abs(lo - 11906) <= 80 && Math.abs(hi - 16838) <= 80)) a4 = false;
      if (w > h) return; // trang ngang (bảng): không xét lề theo chiều dọc
      portrait++;
      const T = mm(attr(mg, 'top')), B = mm(attr(mg, 'bottom')), L = mm(attr(mg, 'left')), R = mm(attr(mg, 'right'));
      if (T < 19 || T > 26 || B < 19 || B > 26 || L < 29 || L > 36 || R < 14 || R > 21) marg.push('trên ' + T + ', dưới ' + B + ', trái ' + L + ', phải ' + R + ' mm');
    });
    out.push({ id: 'f_a4', label: 'Khổ giấy A4 (210 × 297 mm)', ok: a4, note: a4 ? '' : 'Có trang không phải khổ A4.' });
    out.push({ id: 'f_le', label: 'Lề trang: trên, dưới 20–25 mm; trái 30–35 mm; phải 15–20 mm', ok: portrait > 0 && !marg.length, note: marg.length ? 'Lề hiện tại: ' + Array.from(new Set(marg)).slice(0, 2).join('; ') + '.' : '' });
    // Phông chữ: Times New Roman
    const defFont = (function () {
      const nm = sty.match(/<w:style [^>]*w:styleId="Normal"[\s\S]*?<\/w:style>/); const src = (nm ? nm[0] : '') + (sty.match(/<w:docDefaults>[\s\S]*?<\/w:docDefaults>/) || [''])[0];
      const f = src.match(/<w:rFonts[^>]*w:ascii="([^"]+)"/); if (f) return f[1];
      return /<w:rFonts[^>]*w:asciiTheme=/.test(src) ? '(phông theo giao diện Office)' : '';
    })();
    const runs = (doc.match(/<w:r[ >]/g) || []).length || 1;
    const fonts = {};
    (doc.match(/<w:r[ >][\s\S]*?<\/w:r>/g) || []).forEach(function (r) {
      if (!/<w:t[ >]/.test(r)) return;
      const f = r.match(/<w:rFonts[^>]*w:ascii="([^"]+)"/); const k = f ? f[1] : (defFont || '(mặc định)');
      fonts[k] = (fonts[k] || 0) + 1;
    });
    const tot = Object.keys(fonts).reduce(function (a, k) { return a + fonts[k]; }, 0) || runs;
    const tnr = Object.keys(fonts).filter(function (k) { return /times new roman/i.test(k); }).reduce(function (a, k) { return a + fonts[k]; }, 0);
    const other = Object.keys(fonts).filter(function (k) { return !/times new roman/i.test(k); }).sort(function (a, b) { return fonts[b] - fonts[a]; });
    out.push({ id: 'f_font', label: 'Phông chữ Times New Roman', ok: tnr / tot >= 0.95, note: tnr / tot >= 0.95 ? '' : 'Đang dùng: ' + other.slice(0, 3).join(', ') + ' (' + Math.round(100 - 100 * tnr / tot) + '% nội dung).' });
    // Cỡ chữ nội dung 13–14
    const defSz = (function () { const nm = sty.match(/<w:style [^>]*w:styleId="Normal"[\s\S]*?<\/w:style>/); const s = ((nm ? nm[0] : '') + (sty.match(/<w:docDefaults>[\s\S]*?<\/w:docDefaults>/) || [''])[0]).match(/<w:sz w:val="(\d+)"/); return s ? +s[1] : 22; })();
    const sizes = {};
    (doc.match(/<w:r[ >][\s\S]*?<\/w:r>/g) || []).forEach(function (r) {
      const t = r.match(/<w:t[^>]*>([^<]*)<\/w:t>/g); if (!t) return;
      const len = t.join('').replace(/<[^>]+>/g, '').length;
      const s = r.match(/<w:sz w:val="(\d+)"/); const k = s ? +s[1] : defSz;
      sizes[k] = (sizes[k] || 0) + len;
    });
    const top = Object.keys(sizes).sort(function (a, b) { return sizes[b] - sizes[a]; })[0];
    const ok = top && +top >= 26 && +top <= 28;
    out.push({ id: 'f_sz', label: 'Cỡ chữ phần nội dung 13–14', ok: !!ok, note: ok ? '' : 'Cỡ chữ chủ yếu: ' + (top ? (+top / 2) : '?') + '.' });
    return out;
  }

  /* ---------- 4) Kiểm tra ---------- */
  function corpus(src, keepCase) {
    const out = src.lines.slice();
    (src.tables || []).forEach(function (t) { (t.rows || []).forEach(function (r) { r.forEach(function (c) { String(c || '').split('\n').forEach(function (x) { if (x.trim()) out.push(x); }); }); }); });
    return keepCase ? out : out.map(fold);
  }
  function check(src, info, fmt) {
    const raw = corpus(src, true), lines = raw.map(fold);
    const first = {};
    const groups = [];
    if (fmt) groups.push({ title: 'Định dạng trang, phông chữ', rows: fmt.map(function (f) { return { label: f.label, ok: f.ok, note: f.note }; }) });
    else groups.push({ title: 'Định dạng trang, phông chữ', rows: [{ label: 'Khổ giấy, lề, phông chữ, cỡ chữ', ok: null, note: 'Chỉ kiểm tra được với file Word (.docx); file PDF/ảnh không đọc được định dạng gốc.' }] });
    STRUCT.forEach(function (G) {
      groups.push({ title: G.title, rows: G.items.map(function (it) {
        const miss = [];
        it[2].forEach(function (p, pi) {
          const idx = p[2] ? raw.findIndex(function (l) { return p[1].test(l); }) : lines.findIndex(function (l) { return headTest(p[1], l); });
          if (idx < 0) miss.push(p[0] || it[1]);
          else if (pi === 0) first[it[0]] = idx;
        });
        return { label: it[1], ok: !miss.length, note: miss.length ? 'Thiếu: ' + miss.join('; ') + '.' : '' };
      }) });
    });
    // Thứ tự
    let prev = -1; const wrong = [];
    ORDER.forEach(function (o) { const i = first[o[1]]; if (i == null) return; if (i < prev) wrong.push(o[0]); else prev = i; });
    groups[groups.length - 1].rows.push({ label: 'Thứ tự các phần đúng như mẫu (Phần I: I → V; Phần II: I → II; Phụ lục)', ok: !wrong.length, note: wrong.length ? 'Sai vị trí: ' + wrong.join(', ') + '.' : '' });
    // PDF/ảnh: bảng mất cấu trúc khi đọc -> các danh sách dạng bảng không xác định được (không tính là lỗi)
    const pdf = !/^Word|^Excel/.test(src.method || '');
    groups.push({ title: 'Thông tin cần có trong kế hoạch', info: true, rows: infoCheck(info).map(function (r) {
      if (!r.ok && pdf && r.keys.every(function (k) { return /^ds_/.test(k); }) && !/^Chu kỳ \d/.test(r.label)) return { label: r.label, ok: null, note: 'File PDF/ảnh: không đọc được bảng. Kiểm tra bằng file Word, hoặc nhập bảng sau khi tự động điều chỉnh.' };
      return { label: r.label + (r.req ? '' : ' (nên có)'), ok: r.ok ? true : (r.req ? false : null), note: r.ok ? '' : (r.req ? 'Chưa có thông tin.' : 'Chưa có (không bắt buộc).') };
    }) });
    const bad = groups.reduce(function (a, g) { return a + g.rows.filter(function (r) { return r.ok === false; }).length; }, 0);
    return { groups: groups, bad: bad, pass: bad === 0 };
  }

  /* ---------- 5) Giao diện ---------- */
  function reportHTML(res, fileName) {
    const banner = res.pass
      ? '<div class="kh-banner ok"><b>KHHL ĐÃ ĐÚNG MẪU</b><span>File “' + U.esc(fileName) + '” đạt đủ các tiêu chí của mẫu M28 Kế hoạch huấn luyện năm.</span></div>'
      : '<div class="kh-banner bad"><b>KẾ HOẠCH HUẤN LUYỆN CẦN ĐIỀU CHỈNH</b><span>File “' + U.esc(fileName) + '” có ' + res.bad + ' nội dung chưa đúng hoặc còn thiếu so với mẫu M28 (chi tiết bên dưới).</span></div>';
    let n = 0;
    const body = res.groups.map(function (g, gi) {
      const okN = g.rows.filter(function (r) { return r.ok === true; }).length;
      return '<h4 class="kh-g">' + String.fromCharCode(65 + gi) + '. ' + U.esc(g.title) + ' <span class="muted">(' + okN + '/' + g.rows.length + ' đạt)</span></h4>' +
        '<div class="tbl-wrap"><table class="list kh-tbl"><thead><tr><th>STT</th><th>Nội dung kiểm tra</th><th>Kết quả</th><th>Ghi chú</th></tr></thead><tbody>' +
        g.rows.map(function (r) {
          n++;
          const st = r.ok === true ? '<span class="kh-ok">Đạt</span>' : r.ok === false ? '<span class="kh-bad">Chưa đạt</span>' : '<span class="kh-na">—</span>';
          return '<tr class="' + (r.ok === false ? 'kh-row-bad' : '') + '"><td class="n">' + n + '</td><td>' + U.esc(r.label) + '</td><td>' + st + '</td><td>' + U.esc(r.note || '') + '</td></tr>';
        }).join('') + '</tbody></table></div>';
    }).join('');
    return banner + '<div class="kh-body">' + body + '</div>';
  }
  function reportXlsx(res, fileName) {
    const rows = [['STT', 'Nhóm', 'Nội dung kiểm tra', 'Kết quả', 'Ghi chú']];
    let n = 0;
    res.groups.forEach(function (g, gi) { g.rows.forEach(function (r) { n++; rows.push([String(n), String.fromCharCode(65 + gi) + '. ' + g.title, r.label, r.ok === true ? 'Đạt' : r.ok === false ? 'Chưa đạt' : '—', r.note || '']); }); });
    rows.push(['', '', 'KẾT LUẬN', res.pass ? 'KHHL đã đúng mẫu' : 'Kế hoạch huấn luyện cần điều chỉnh (' + res.bad + ' nội dung)', 'File: ' + fileName]);
    U.download(window.XLSX_LITE.write([{ name: 'Kiem tra the thuc', rows: rows, widths: [6, 34, 60, 14, 60], header: true, freeze: true, grid: true }]),
      'Kiem tra the thuc KHHL - ' + window.QLHL_APP.safeName(fileName.replace(/\.[^.]+$/, '')) + '.xlsx');
  }

  async function readSource(A, file) {
    const dlg = document.getElementById('dlg'), body = document.getElementById('dlg-body');
    body.innerHTML = '<h3>Đang kiểm tra file…</h3><p id="kh-prog" class="muted">Đang đọc “' + U.esc(file.name) + '”…</p>';
    if (!dlg.open) dlg.showModal();
    try {
      const name = (file.name || '').toLowerCase();
      if (/\.xlsx?$/.test(name)) throw new Error('Kiểm tra thể thức cần file Word (.docx) hoặc PDF của kế hoạch (file Excel không có thể thức văn bản).');
      const src = await window.QLHL_FILEIMPORT.extract(file, function (m) { const el = document.getElementById('kh-prog'); if (el) el.textContent = m; });
      const fmt = /\.docx$/.test(name) ? docxFormat(await U.readFileAsArrayBuffer(file)) : null;
      const t = A.getTpl('M28');
      const info = window.QLHL_FILEIMPORT.parse('m28', src, t);
      return { src: src, fmt: fmt, info: info, t: t };
    } finally { dlg.close(); await new Promise(function (r) { setTimeout(r, 60); }); }
  }
  function pickFile(accept) {
    return new Promise(function (resolve) {
      const inp = document.createElement('input'); inp.type = 'file'; inp.accept = accept;
      inp.addEventListener('change', function () { resolve(inp.files && inp.files[0]); });
      inp.click();
    });
  }

  // Bắt đầu: chọn file KHHL -> báo cáo
  async function open(A) {
    const r = await A.dialog('<h3>Kiểm tra thể thức Kế hoạch huấn luyện năm</h3>' +
      '<p class="muted">Chọn file <b>Word (.docx)</b> hoặc <b>PDF</b> (ảnh chụp cũng được) của bản KHHL. Phần mềm đọc ngay trên máy, <b>không gửi file ra ngoài</b>, rồi đối chiếu với mẫu <b>M28</b>: định dạng trang, thể thức (Nghị định 30), bố cục Phần I – Phần II – Phụ lục và các thông tin bắt buộc.</p>' +
      '<input type="file" id="kh-file" accept=".docx,.pdf,image/*">' +
      '<p class="muted" style="margin-top:8px">File .doc cũ: mở bằng Word, chọn “Lưu thành” .docx rồi tải lên.</p>',
      [{ label: 'Huỷ', value: 'cancel' }, { label: 'Kiểm tra', value: 'ok', primary: true }]);
    if (r !== 'ok') return;
    const file = document.getElementById('kh-file').files[0];
    if (!file) { A.toast('Chưa chọn file.', true); return; }
    let R;
    try { R = await readSource(A, file); } catch (e) { A.toast('Không kiểm tra được: ' + e.message, true); return; }
    const res = check(R.src, R.info, R.fmt);
    const btns = res.pass
      ? [{ label: 'Tải báo cáo (Excel)', value: 'xlsx' }, { label: 'Mở trong phần mềm (M28)', value: 'load' }, { label: 'Đóng', value: 'cancel', primary: true }]
      : [{ label: 'Tải báo cáo (Excel)', value: 'xlsx' }, { label: 'Để sau', value: 'cancel' }, { label: 'Tự động điều chỉnh đúng mẫu', value: 'fix', primary: true }];
    for (;;) {
      const r2 = await A.dialog('<div class="kh-report">' + reportHTML(res, file.name) + '</div>' +
        (res.pass ? '' : '<p class="muted"><b>Tự động điều chỉnh:</b> phần mềm đưa toàn bộ nội dung đọc được vào mẫu M28 và dựng lại văn bản đúng thể thức (khổ giấy, lề, phông chữ, bố cục, khối ký). Những thông tin file không có sẽ được liệt kê để Anh/Chị nhập trực tiếp hoặc tải lên file khác.</p>'), btns);
      if (r2 === 'xlsx') { reportXlsx(res, file.name); continue; }
      if (r2 === 'fix' || r2 === 'load') await applyFix(A, R, file.name);
      return;
    }
  }

  // Tự động điều chỉnh: đưa nội dung vào mẫu M28
  async function applyFix(A, R, fileName) {
    if (A.st.tplId !== 'M28') A.switchTemplate('M28');
    const d = A.data();
    const keep = { nguoi_soan: d.nguoi_soan, viet_tat: d.viet_tat, ngay_vb: d.ngay_vb };
    const used = Object.keys(d).some(function (k) { return !/^(nguoi_soan|viet_tat|ngay_vb|nam|cap|khung_mau)$/.test(k) && has(d[k]); });
    if (used) {
      const c = await A.dialog('<h3>Thay nội dung M28 đang soạn?</h3><p>Mẫu M28 trên máy này đang có nội dung soạn dở. Tự động điều chỉnh sẽ thay bằng nội dung của file “' + U.esc(fileName) + '”.</p>',
        [{ label: 'Huỷ', value: 'cancel' }, { label: 'Thay nội dung', value: 'ok', primary: true }]);
      if (c !== 'ok') return;
    }
    Object.keys(d).forEach(function (k) { delete d[k]; });
    Object.keys(R.info).forEach(function (k) { if (has(R.info[k])) d[k] = R.info[k]; });
    Object.keys(keep).forEach(function (k) { if (keep[k] && d[k] == null) d[k] = keep[k]; });
    A.ensureDefaults(R.t, d);
    A.st.khhl = { file: fileName };
    A.afterImport();
    A.selectTab('draft');
    await followUp(A, 'Đã điều chỉnh về đúng mẫu M28');
  }

  // Sau khi điều chỉnh: còn thiếu thông tin -> nhắc nhập trực tiếp hoặc tải file khác
  async function followUp(A, head) {
    const miss = missingInfo(A.data());
    if (!miss.length) {
      await A.dialog('<div class="kh-banner ok"><b>KHHL ĐÃ ĐÚNG MẪU</b><span>' + U.esc(head) + '; đã đủ thông tin bắt buộc. Kiểm tra lại bản xem trước rồi bấm <b>Xuất Word</b> hoặc <b>In / PDF</b>.</span></div>', [{ label: 'Đã hiểu', value: 'ok', primary: true }]);
      return;
    }
    const r = await A.dialog('<div class="kh-banner warn"><b>CÒN THIẾU ' + miss.length + ' THÔNG TIN</b><span>' + U.esc(head) + ' (thể thức, bố cục đã đúng). File chưa có các thông tin dưới đây — văn bản đang để dòng chấm “……” tô vàng ở các chỗ này.</span></div>' +
      '<ol class="kh-miss">' + miss.map(function (m) { return '<li>' + U.esc(m.label) + '</li>'; }).join('') + '</ol>' +
      '<p class="muted">Anh/Chị bổ sung bằng một trong hai cách: <b>nhập trực tiếp</b> vào các ô trên phần mềm (ô thiếu được đánh dấu, có nút “Đến mục thiếu”), hoặc <b>tải lên file khác</b> có đủ thông tin (phần mềm chỉ điền vào các mục còn trống).</p>',
      [{ label: 'Tải lên file khác', value: 'file' }, { label: 'Nhập trực tiếp', value: 'type', primary: true }]);
    if (r === 'file') return supplement(A);
    if (r === 'type') focusFirst(A, miss);
  }
  function focusFirst(A, miss) {
    const t = A.getTpl('M28');
    const f = miss.map(function (m) { return (t.fields || []).find(function (x) { return x.key === m.keys[0]; }); }).filter(Boolean);
    A.selectTab('draft');
    if (f.length) A.focusMissing(f);
  }
  // Tải file khác: chỉ điền các mục còn trống
  async function supplement(A) {
    const file = await pickFile('.docx,.pdf,.xlsx,image/*');
    if (!file) return;
    let R;
    try {
      const name = (file.name || '').toLowerCase();
      if (/\.xlsx$/.test(name)) {
        const src = await window.QLHL_FILEIMPORT.extract(file);
        R = { info: window.QLHL_FILEIMPORT.parse('m28', src, A.getTpl('M28')) };
      } else R = await readSource(A, file);
    } catch (e) { A.toast('Không đọc được file: ' + e.message, true); return; }
    const d = A.data();
    let n = 0;
    Object.keys(R.info).forEach(function (k) { if (has(R.info[k]) && !has(d[k])) { d[k] = R.info[k]; n++; } });
    // chu kỳ đã có nhưng thiếu ngày: lấy ngày từ file mới
    if (Array.isArray(d.ds_ck) && Array.isArray(R.info.ds_ck)) d.ds_ck.forEach(function (c, i) { const o = R.info.ds_ck[i]; if (!o) return; ['tu', 'den', 'so_tuan', 'muc_tieu'].forEach(function (k) { if (!String(c[k] || '').trim() && String(o[k] || '').trim()) { c[k] = o[k]; n++; } }); });
    A.afterImport();
    if (n && A.st.khhl && A.st.khhl.file.indexOf(file.name) < 0) A.st.khhl.file += '” + “' + file.name;
    A.toast(n ? 'Đã bổ sung ' + n + ' mục từ “' + file.name + '”.' : 'File “' + file.name + '” không có thêm thông tin cho các mục còn thiếu.', !n);
    await followUp(A, n ? 'Đã bổ sung từ file “' + file.name + '”' : 'Chưa bổ sung được từ file “' + file.name + '”');
  }

  window.QLHL_KHHL = { open: open, check: check, docxFormat: docxFormat, missingInfo: missingInfo, supplement: supplement, focusFirst: focusFirst };
})();
