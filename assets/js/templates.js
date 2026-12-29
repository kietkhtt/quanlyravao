/* Định nghĩa biểu mẫu SOP của Phòng QLHL&CTCT — bộ biểu mẫu cập nhật 01/12/2026
   (M01–M14 và Hợp đồng lao động M1–M8; giữ lại 2 mẫu cũ: Tờ trình thôi tập huấn gửi Cục, Biên bản nhắc nhở).
   Mỗi biểu mẫu gồm: thông tin, danh sách trường nhập, hàm dựng văn bản (build), hàm kiểm tra (check). */
(function () {
  'use strict';
  const U = window.U, M = window.DocModel;
  const F = M.F, N = M.N, P = M.P, D = M.D, B = M.B;

  /* ================= TIỆN ÍCH CHUNG ================= */
  const NOTE_1 = '(1) Mã biểu mẫu (M01, M02…) chỉ dùng để quản lý trong SOP; không phải số, ký hiệu văn bản. Khi ban hành chính thức, xoá mã này; số, ký hiệu văn bản do Văn thư cấp.';
  const NOTE_END = '* Phần đánh số trên văn bản mang tính chất hướng dẫn. Chọn "Bản chính thức" để phần mềm tự xoá các số chỉ dẫn và trang Lưu ý.';
  const NOTE_CV = '(2) Số, ký hiệu công văn: để trống phần số, Văn thư cấp khi ban hành; ký hiệu “HLTTQG-QLHL” = Trung tâm Huấn luyện thể thao quốc gia – Phòng Quản lý huấn luyện và Công tác chính trị.';

  function FD(iso, ph) { const s = U.fmtLong(iso); return s ? { text: s, field: true } : { text: ph || 'ngày … tháng … năm ……', miss: true }; }
  function FS(iso, ph) { const s = U.fmtShort(iso); return s ? { text: s, field: true } : { text: ph || '…/…/……', miss: true }; }
  function yr(d) { return U.year(d.ngay_qd) || U.year(d.ngay_vb) || new Date().getFullYear(); }
  function team(d) { return F(d.doi_tuyen, '……………'); }
  function TEAM(d) { return d.doi_tuyen ? U.upper(d.doi_tuyen) : '……………'; }
  function endDot(s) { s = String(s || '').trim(); return s ? U.trimEnd(s, '.;,') : s; }
  function Fd(v, ph) { return F(endDot(v), ph); }
  // Tên giải đặt sau chữ “giải”: bỏ chữ “Giải” ở đầu để không lặp (“giải Giải …”)
  function giai(v) { return String(v || '').trim().replace(/^giải\s+/i, ''); }

  // Số hiệu có ký hiệu sẵn: người dùng chỉ nhập phần số (VD 125) -> 125/QĐ-TDTTVN
  function docNo(v, suffix, ph) {
    v = String(v || '').trim();
    if (!v) return { text: ph || ('………' + suffix), miss: true };
    return { text: v.indexOf('/') >= 0 ? v : v + suffix, field: true };
  }
  function placeDate(d, S, key) { return [S.diaDanh + ', ', FD(d[key || 'ngay_vb'])]; }
  // Văn bản đi của Trung tâm (công văn, tờ trình Trung tâm): không ghi ngày, tháng — Văn thư điền khi phát hành
  function NVT() { return ['ngày ', { text: '…', miss: true }, ' tháng ', { text: '…', miss: true }, ' năm ' + new Date().getFullYear()]; }
  function placeDateVT(S) { return [S.diaDanh + ', '].concat(NVT()); }

  // Văn bản của Trung tâm: Cục (chủ quản) + Trung tâm (in đậm)
  function orgCenter(S) {
    return [{ text: S.capTren }].concat(S.donVi.split('\n').map(function (t) { return { text: t, b: true }; }));
  }
  // Văn bản của Ban huấn luyện đội: Trung tâm (chủ quản) + Đội tuyển (in đậm)
  function orgTeam(S, d) {
    return S.donVi.split('\n').map(function (t) { return { text: t }; }).concat([{ text: 'ĐỘI TUYỂN ' + TEAM(d), b: true }]);
  }
  // Văn bản của Phòng: Trung tâm (chủ quản) + Phòng (in đậm)
  function orgPhong(S) {
    return S.donVi.split('\n').map(function (t) { return { text: t }; })
      .concat([{ text: 'PHÒNG QUẢN LÝ HUẤN LUYỆN', b: true }, { text: 'VÀ CÔNG TÁC CHÍNH TRỊ', b: true }]);
  }
  // Chỗ trống số văn bản: đủ rộng để Văn thư ghi số từ 4 chữ số trở lên (VD 1250)
  const SO_PH = '…………';
  function number(d, kh, noteNo) { return ['Số: ', F(d.so_vb, SO_PH), '/' + kh].concat(noteNo ? [N(noteNo)] : []); }

  function range(d, a, b) { return ['Từ ngày ', FS(d[a || 'tu_ngay']), ' đến ngày ', FS(d[b || 'den_ngay'])]; }
  function rangeLong(d, a, b) {
    const x = U.parseISO(d[a]), y = U.parseISO(d[b]);
    if (x && y && x.getFullYear() === y.getFullYear()) {
      return ['Từ ngày ' + U.dayStr(x) + ' tháng ' + U.monthStr(x) + ' đến ngày ' + U.dayStr(y) + ' tháng ' + U.monthStr(y) + ' năm ' + y.getFullYear()];
    }
    return ['Từ ', FD(d[a]), ' đến ', FD(d[b])];
  }

  function qdTapHuan(d, opt) {
    opt = opt || {};
    return P(['Căn cứ Quyết định số ', docNo(d.so_qd, '/QĐ-TDTTVN'), ' ', FD(d.ngay_qd), ' của ' + (opt.cucTruong ? 'Cục trưởng ' : '') + 'Cục Thể dục thể thao Việt Nam về việc tập huấn đội tuyển ', team(d),
      opt.tre ? ' trẻ' : '', ' quốc gia', opt.taiTT ? ' tại Trung tâm Huấn luyện thể thao quốc gia' : '', ' năm ' + yr(d), opt.end || ';']);
  }

  // Danh sách người ký (Cài đặt): mỗi dòng "Quyền hạn | Chức vụ | Họ tên"
  function signerList(S) {
    return String(S.signers || '').split('\n').map(function (l) {
      const p = l.split('|').map(function (x) { return x.trim(); });
      return p.length >= 3 && p[2] ? { quyenHan: p[0], chucVu: p[1], hoTen: p[2] } : null;
    }).filter(Boolean);
  }
  function signer(S, d) {
    d = d || {};
    let k;
    if (d.nguoi_ky === '__other') k = { quyenHan: d.ky_quyen_han || '', chucVu: d.ky_chuc_vu || '', hoTen: d.ky_ho_ten || '' };
    else {
      const list = signerList(S);
      k = list.find(function (x) { return x.hoTen === (d.nguoi_ky || S.signerDefault); }) || list[0] || S.signer;
    }
    const lines = [k.quyenHan, k.chucVu].map(function (x) { return String(x || '').trim(); }).filter(Boolean);
    return { lines: lines.length ? lines : [{ text: '……………', miss: true }], name: [k.hoTen ? k.hoTen : { text: '……………', miss: true }] };
  }
  // Tên viết tắt người soạn: bỏ họ, lấy chữ cái đầu tên đệm + tên (Phạm Ngọc Thắng -> NT)
  function vietTat(name) {
    const w = String(name || '').trim().split(/\s+/).filter(Boolean);
    if (!w.length) return '';
    const parts = w.length > 1 ? w.slice(1) : w;
    return parts.map(function (x) { return x.charAt(0).toLocaleUpperCase('vi-VN'); }).join('');
  }
  function luu(S, d) {
    d = d || {};
    let s = '- Lưu: ' + S.luu;
    const vt = (d.viet_tat || '').trim() || vietTat(d.nguoi_soan) || S.nguoiSoan;
    if (vt) s += ', ' + vt;
    if (S.soBanLuu) s += ' (' + S.soBanLuu + ')';
    return [s + '.'];
  }
  function cell(title, name, o) { return Object.assign({ lines: Array.isArray(title) ? title : [title], name: name ? [name] : null }, o || {}); }
  function banName(d) { return d.ten_ban ? d.ten_ban.trim() : ''; }
  function banRun(d) { return F(banName(d), 'Ban Quản lý cơ sở ……'); }
  function BAN_UP(d) { return banName(d) ? U.upper(banName(d)) : 'BAN QUẢN LÝ CƠ SỞ …'; }

  function isHLV(p) { return /hlv|huấn luyện|huan luyen/i.test((p.vai_tro || p.chuc_danh || p.nhiem_vu || '')); }
  function people(d, key) { return (d[key || 'ds'] || []).filter(function (p) { return p && Object.keys(p).some(function (k) { return String(p[k] || '').trim(); }); }); }
  function countRoles(list) {
    let h = 0, v = 0;
    list.forEach(function (p) { if (isHLV(p)) h++; else v++; });
    return { hlv: h, vdv: v };
  }
  function doiTuong(list) {
    const c = countRoles(list);
    if (c.hlv && c.vdv) return { full: 'huấn luyện viên, vận động viên', short: 'HLV, VĐV' };
    if (c.hlv) return { full: 'huấn luyện viên', short: 'HLV' };
    if (c.vdv) return { full: 'vận động viên', short: 'VĐV' };
    return { full: 'huấn luyện viên, vận động viên', short: 'HLV, VĐV' };
  }
  function emptyRows(n, cols) {
    const rows = [];
    for (let i = 0; i < n; i++) { const r = [String(i + 1)]; for (let c = 1; c < cols; c++) r.push(''); rows.push(r); }
    return rows;
  }
  function datesText(list) {
    const ds = (list || []).filter(U.parseISO).sort();
    if (!ds.length) return [{ text: 'ngày …/…/……', miss: true }];
    const s = ds.map(U.fmtShort);
    if (s.length === 1) return ['ngày ' + s[0]];
    return ['các ngày ' + s.slice(0, -1).join(', ') + ' và ' + s[s.length - 1]];
  }
  function withNum(n) { return U.num2(n); }

  /* ---------- Trường dùng lại ---------- */
  const fSo = { key: 'so_vb', label: 'Số văn bản', type: 'text', placeholder: 'Để trống — Văn thư cấp số', help: 'Chỉ nhập khi đã được Văn thư cấp số.' };
  const fNgay = (label) => ({ key: 'ngay_vb', label: label || 'Ngày ký văn bản', type: 'date', required: true, defaultToday: true });
  // Văn bản đi của Trung tâm: không nhập ngày — Văn thư điền số và ngày khi phát hành
  const fSoVT = { key: 'so_vb', label: 'Số văn bản', type: 'text', placeholder: 'Để trống — Văn thư cấp số', help: 'Văn bản đi của Trung tâm: để trống số và ngày, tháng — Văn thư điền khi phát hành.' };
  const fTeam = { key: 'doi_tuyen', label: 'Đội tuyển', type: 'team', required: true, placeholder: 'Chọn hoặc nhập tên đội' };
  const fQd = [
    { key: 'so_qd', label: 'Số Quyết định tập huấn', type: 'docno', suffix: '/QĐ-TDTTVN', required: true, placeholder: 'VD: 125', half: true },
    { key: 'ngay_qd', label: 'Ngày Quyết định tập huấn', type: 'date', required: true, half: true }
  ];
  const fBan = { key: 'ten_ban', label: 'Ban quản lý cơ sở / địa điểm tập huấn', type: 'ban', required: true, placeholder: 'Nhập đơn vị tiếp nhận (VD: Trung tâm … Hải Phòng)', help: 'Ban: Đà Lạt, Cần Thơ, Mũi Né. Nơi khác chọn “Địa điểm khác” và tự điền.' };
  const fCoSo = { key: 'co_so', label: 'Nơi đội đang tập huấn', type: 'radio', options: [{ value: 'thuduc', label: 'Trụ sở Thủ Đức, TP.HCM' }, { value: 'ban', label: 'Tại các Ban / địa điểm khác' }], default: 'thuduc' };
  const fHlvKy = { key: 'ten_hlv', label: 'Họ tên HLV ký tờ trình', type: 'text', placeholder: 'Để trống nếu ký tay sau' };

  const T = [];

  /* ================= NGHỈ PHÉP: M01 – M04 ================= */
  function leave(o) {
    const isH = o.who === 'HLV';
    const pr = isH ? 'Tôi' : 'Em';
    const pl = pr.toLowerCase();
    const fields = [
      { group: 'Người viết đơn' },
      { key: 'ho_ten', label: 'Họ và tên ' + o.who, type: 'text', required: true, placeholder: 'VD: Nguyễn Văn A', half: true },
      Object.assign({}, fTeam, { half: true })
    ];
    if (o.bgd) {
      fields.push(fCoSo);
      fields.push(Object.assign({}, fBan, { showIf: function (d) { return d.co_so === 'ban'; } }));
    }
    fields.push(
      { group: 'Căn cứ Quyết định tập huấn' },
      fQd[0], fQd[1],
      { key: 'th_tu', label: 'Tập huấn từ ngày', type: 'date', required: true, half: true },
      { key: 'th_den', label: 'Tập huấn đến ngày', type: 'date', required: true, half: true },
      { group: 'Thời gian nghỉ' },
      { key: 'tu_ngay', label: 'Từ ngày', type: 'date', required: true, half: true },
      { key: 'den_ngay', label: 'Đến hết ngày', type: 'date', required: true, half: true },
      { key: 'ly_do', label: 'Lý do xin nghỉ', type: 'text', required: true, placeholder: 'VD: Giải quyết việc gia đình' }
    );
    if (o.cheDo) {
      fields.push(
        { key: 'giu_che_do', label: 'Đề nghị được giữ nguyên chế độ (nếu thuộc trường hợp được giữ)', type: 'check' },
        { key: 'noi_dung_che_do', label: 'Chế độ đề nghị giữ', type: 'text', placeholder: 'VD: tiền ăn, tiền công', required: true, showIf: function (d) { return !!d.giu_che_do; } }
      );
    }
    fields.push(fNgay('Ngày viết đơn'));
    T.push({
      id: o.id, code: o.code, category: 'Nghỉ phép',
      qdImport: { fields: ['so_qd', 'ngay_qd', 'doi_tuyen', 'tu_ngay', 'den_ngay'], map: { tu_ngay: 'th_tu', den_ngay: 'th_den' } }, target: isH ? 'Huấn luyện viên' : 'Vận động viên',
      title: o.title, approver: o.bgd ? 'Ban Giám đốc' : 'Trưởng phòng QLHL&CTCT',
      description: o.desc, fields: fields,
      sample: { ho_ten: isH ? 'Trần Văn B' : 'Nguyễn Văn A', doi_tuyen: isH ? 'Bơi lội' : 'Điền kinh', ly_do: 'Giải quyết việc gia đình', co_so: 'thuduc' },
      fileName: function (d) { return 'Don nghi phep ' + o.who + ' - ' + (d.ho_ten || ''); },
      build: function (d, S) {
        const nn = d.co_so === 'ban' ? banRun(d) : S.phongNN;
        const nnUp = d.co_so === 'ban' ? BAN_UP(d) : S.phongNNTat;
        const blocks = [M.title('ĐƠN XIN NGHỈ PHÉP', [[{ text: o.sub, b: false, i: true }]])];
        if (o.bgd) blocks.push(M.kinhGui([['- Ban Giám đốc ' + S.tenTrungTam + ';'], ['- ' + S.phongQLHL + ';'], ['- ', nn, '.', N(2)]]));
        else blocks.push(M.kinhGui([[S.phongQLHL + '.']]));
        blocks.push(
          P(['Căn cứ Quyết định số ', docNo(d.so_qd, '/QĐ-TDTTVN'), ' ', FD(d.ngay_qd), ' về việc tập huấn đội tuyển ', team(d), ' tại ' + S.tenTrungTam + ' từ ', FD(d.th_tu), ' đến ', FD(d.th_den), ';']),
          P([pr + ' tên: ', F(d.ho_ten)], { align: 'left' }),
          P(['Là ' + o.who + ' đội: ', team(d)], { align: 'left' }),
          P(['Hôm nay' + (isH ? ', ' : ' ') + pl + ' viết đơn này kính mong ' + (o.bgd ? 'Ban Giám đốc, ' + S.phongQLHL + ', ' : S.phongQLHL + ' '),
            o.bgd ? [nn, ' '] : '', (o.code === 'M03' ? 'cho ' : 'cho phép ') + pl + ' được nghỉ phép từ ngày ', FS(d.tu_ngay), ' đến hết ngày ', FS(d.den_ngay), '.']),
          P(['Lý do: ', Fd(d.ly_do), '.'], { align: 'left' })
        );
        if (o.cheDo && d.giu_che_do) blocks.push(P(['Đề nghị được giữ nguyên chế độ ', Fd(d.noi_dung_che_do, '……………………………'), ' và chuyển vào tài khoản cá nhân.', N(3)]));
        blocks.push(
          P([pr + ' xin hứa: thực hiện đúng thời gian nghỉ được duyệt, có mặt đúng ngày quy định; không vi phạm pháp luật và nội quy của Trung tâm, nếu vi phạm xin hoàn toàn chịu trách nhiệm.']),
          P(['Kính mong được sự chấp thuận của Quý lãnh đạo.']),
          P([pr + ' xin chân thành cảm ơn!'])
        );
        const writer = { pre: placeDate(d, S), lines: ['NGƯỜI VIẾT ĐƠN'], name: [d.ho_ten || ' '] };
        const QL = cell(S.phongQLHLTat), BHL = cell('BAN HUẤN LUYỆN'), NN = cell(nnUp), BGD = cell('BAN GIÁM ĐỐC');
        let rows;
        if (o.code === 'M01') rows = [[BHL, writer], [NN, QL], [BGD]];
        else if (o.code === 'M02') rows = [[QL, BHL, writer]];
        else if (o.code === 'M03') rows = [[QL, writer]];
        else rows = [[NN, QL, writer], [BGD]];
        blocks.push(M.sign(rows));
        return {
          formCode: o.code,
          header: { left: orgTeam(S, d) },
          blocks: blocks,
          notes: [NOTE_1,
            '(2) Nếu tập huấn tại Ban thì thay bằng kính gửi Ban, ở cả phần Kính gửi, nội dung đơn và khối ký duyệt (phần mềm tự đổi khi chọn “Tại các Ban”).',
            '(3) Chỉ ghi khi thuộc trường hợp được giữ chế độ (phần mềm tự xoá khi bỏ chọn).', NOTE_END]
        };
      },
      check: function (d) {
        const out = [];
        const n = U.daysInclusive(d.tu_ngay, d.den_ngay);
        if (n != null && n < 1) out.push({ level: 'error', msg: '“Đến hết ngày” phải sau hoặc bằng “Từ ngày”.' });
        if (n != null && n >= 1) {
          out.push({ level: 'info', msg: 'Tổng thời gian nghỉ: ' + n + ' ngày.' });
          const right = pickLeave(o.who, n);
          if (right && right !== o.id) {
            const t = T.find(function (x) { return x.id === right; });
            out.push({ level: 'warn', msg: 'Nghỉ ' + n + ' ngày thuộc mẫu ' + t.code + ' (' + t.title + ', ' + t.approver + ' duyệt).', action: { label: 'Chuyển sang ' + t.code, switchTo: right } });
          }
        }
        const th = U.daysInclusive(d.th_tu, d.th_den);
        if (th != null && th < 1) out.push({ level: 'error', msg: '“Tập huấn đến ngày” phải sau hoặc bằng “Tập huấn từ ngày” (kiểm tra lại theo Quyết định tập huấn).' });
        else if (th != null && n != null && n >= 1 && (U.daysInclusive(d.th_tu, d.tu_ngay) < 1 || U.daysInclusive(d.den_ngay, d.th_den) < 1)) out.push({ level: 'warn', msg: 'Thời gian nghỉ phép nằm ngoài thời gian tập huấn theo Quyết định — kiểm tra lại ngày.' });
        return out;
      }
    });
  }
  function pickLeave(who, n) {
    if (who === 'VĐV') return n > 3 ? 'M01' : 'M02';
    return n >= 3 ? 'M04' : 'M03';
  }
  leave({ id: 'M01', code: 'M01', who: 'VĐV', bgd: true, cheDo: true, title: 'Đơn xin nghỉ phép VĐV (hơn 03 ngày)', sub: '(áp dụng nghỉ phép hơn 3 ngày)', desc: 'VĐV xin nghỉ phép hơn 03 ngày — Ban Giám đốc phê duyệt; gửi Phòng QLHL&CTCT và Phòng QLND&YHTT (hoặc Ban).' });
  leave({ id: 'M02', code: 'M02', who: 'VĐV', bgd: false, cheDo: false, title: 'Đơn xin nghỉ phép VĐV (01 – 03 ngày)', sub: '(áp dụng nghỉ phép từ 01 – 03 ngày)', desc: 'VĐV xin nghỉ phép từ 01 đến 03 ngày — Trưởng phòng QLHL&CTCT phê duyệt.' });
  leave({ id: 'M03', code: 'M03', who: 'HLV', bgd: false, cheDo: false, title: 'Đơn xin nghỉ phép HLV (01 – 02 ngày)', sub: '(áp dụng cho HLV nghỉ phép từ 01 – 02 ngày)', desc: 'HLV xin nghỉ phép từ 01 đến 02 ngày — Trưởng phòng QLHL&CTCT phê duyệt.' });
  leave({ id: 'M04', code: 'M04', who: 'HLV', bgd: true, cheDo: true, title: 'Đơn xin nghỉ phép HLV (từ 03 ngày trở lên)', sub: '(áp dụng cho HLV nghỉ phép từ 03 ngày trở lên)', desc: 'HLV xin nghỉ phép từ 03 ngày trở lên — Ban Giám đốc phê duyệt.' });

  /* ================= M05 — Phúc đáp địa phương ================= */
  T.push({
    id: 'M05', code: 'M05', qdImport: { mode: 'cv', fields: ['kinh_gui', 'so_cv_den', 'ngay_cv_den', 'doi_tuyen', 'tu_ngay', 'den_ngay', 'ten_giai', 'noi_dung_ve'], people: 'ds', peopleDefault: true }, category: 'Công văn', target: 'Phòng QLHL&CTCT', approver: 'Ban Giám đốc ký',
    title: 'Công văn phúc đáp địa phương (đồng ý cho HLV, VĐV về địa phương)',
    description: 'Đồng ý giải quyết cho HLV, VĐV đang tập huấn về địa phương làm nhiệm vụ/tham dự giải theo công văn đề nghị của địa phương. Từ 03 người trở xuống: mẫu M05 (ghi tên trong công văn); trên 03 người: phần mềm tự chuyển sang mẫu M05b (có danh sách đính kèm).',
    codeAlt: 'M05b',
    codeFor: function (d) { return people(d).length > 3 ? 'M05b' : 'M05'; },
    fields: [
      { group: 'Công văn đến' },
      { key: 'kinh_gui', label: 'Kính gửi (đơn vị đề nghị)', type: 'so', required: true, placeholder: 'VD: Sở Văn hóa, Thể thao và Du lịch thành phố Đồng Nai' },
      { key: 'so_cv_den', label: 'Số công văn đến', type: 'text', required: true, placeholder: 'VD: 345/SVHTTDL-TDTT', half: true },
      { key: 'ngay_cv_den', label: 'Ngày công văn đến', type: 'date', required: true, half: true },
      { key: 'don_vi_gui', label: 'Cơ quan ban hành công văn đến', type: 'so', placeholder: 'Để trống nếu trùng “Kính gửi”', auto: function (d) { return d.kinh_gui; } },
      fTeam,
      { key: 'ly_do', label: 'Nội dung xin về địa phương', type: 'radio', default: 'giai', options: [{ value: 'giai', label: 'Tham dự giải' }, { value: 'khac', label: 'Nội dung khác (tự điền)' }] },
      { key: 'ten_giai', label: 'Tên giải', type: 'text', required: true, placeholder: 'VD: Vô địch quốc gia năm 2026', showIf: function (d) { return d.ly_do !== 'khac'; } },
      { key: 'noi_dung_ve', label: 'Nội dung (ghi tiếp sau “… về địa phương”)', type: 'textarea', rows: 2, required: true, placeholder: 'VD: để tiếp tục hoàn thành chương trình đại học chính quy và tập luyện tại địa phương', showIf: function (d) { return d.ly_do === 'khac'; } },
      { group: 'Danh sách được về địa phương' },
      { key: 'ds', label: 'HLV, VĐV', type: 'people', required: true, columns: [
        { key: 'vai_tro', label: 'Vai trò', type: 'select', options: ['VĐV', 'HLV'], w: 22 },
        { key: 'ho_ten', label: 'Họ và tên', type: 'text', w: 78 },
        { key: 'ghi_chu', label: 'Ghi chú (chỉ in ở danh sách đính kèm M05b)', type: 'text', w: 0, wide: true }
      ], help: 'Từ 03 người trở xuống: dùng mẫu M05 (ghi tên ngay trong công văn). Trên 03 người: phần mềm tự chuyển sang mẫu M05b – công văn ghi “(danh sách đính kèm)” và lập trang danh sách kèm theo.' },
      { key: 'tu_ngay', label: 'Từ ngày', type: 'date', required: true, half: true },
      { key: 'den_ngay', label: 'Đến ngày', type: 'date', required: true, half: true },
      { key: 'don_vi_quan_ly', label: 'Đơn vị quản lý, chi trả chế độ khi về địa phương', type: 'unit', required: true, placeholder: 'VD: Trung tâm Huấn luyện và Thi đấu TDTT thành phố Đồng Nai', auto: function (d) { return /^trung tâm/i.test(String(d.kinh_gui || '').trim()) ? String(d.kinh_gui).trim() : suggestCenter(d.kinh_gui); }, help: 'Tự gợi ý: chính đơn vị đề nghị (nếu là Trung tâm) hoặc Trung tâm HL&TĐ TDTT cùng tỉnh.' },
      { group: 'Ban hành' },
      fSoVT
    ],
    sample: { kinh_gui: 'Sở Văn hóa, Thể thao và Du lịch thành phố Đồng Nai', so_cv_den: '345/SVHTTDL-TDTT', doi_tuyen: 'Bắn súng', ten_giai: 'Vô địch Bắn súng các câu lạc bộ quốc gia', ds: [{ vai_tro: 'HLV', ho_ten: 'Trần Văn H' }, { vai_tro: 'VĐV', ho_ten: 'Lê Văn C' }, { vai_tro: 'VĐV', ho_ten: 'Phạm Thị D' }] },
    fileName: function (d) { return 'CV phuc dap - ' + (d.kinh_gui || ''); },
    build: function (d, S) {
      const list = people(d);
      const h = list.filter(isHLV), v = list.filter(function (p) { return !isHLV(p); });
      // Gọi đúng đối tượng: chỉ VĐV, chỉ HLV hay cả hai; 1 người thì không dùng "các"
      const who = h.length && !v.length ? 'huấn luyện viên' : (v.length && !h.length ? 'vận động viên' : 'huấn luyện viên, vận động viên');
      const cac = list.length === 1 ? '' : 'các ';
      const khac = d.ly_do === 'khac';
      const noiDung = String(d.noi_dung_ve || '').trim().replace(/[.;,]+$/, '');
      const purpose = khac ? [' về địa phương ', F(noiDung, '……………')] : [' về tham dự giải ', Fd(giai(d.ten_giai))];
      const many = list.length > 3; // M05b: trên 03 người thì kèm danh sách
      const hv = h.concat(v);
      const blocks = [
        M.kinhGui([[F(d.kinh_gui)]]),
        P(['Trung tâm Huấn luyện thể thao quốc gia nhận được Công văn số ', F(d.so_cv_den, '…/…'), ' ', FD(d.ngay_cv_den), ' của ', F(d.don_vi_gui), ' về việc xin phép cho ' + who + ' đang tập huấn đội tuyển ', team(d), ' quốc gia'].concat(purpose).concat(['. Trung tâm Huấn luyện thể thao quốc gia đồng ý giải quyết cho ' + cac + who + ' có tên sau được trở về địa phương' + (many ? ' ' : (list.length > 1 ? ' gồm:' : ':'))]).concat(many ? [{ text: '(danh sách đính kèm)', i: true }, '.'] : []))
      ];
      // Trình bày như mẫu chuẩn: nhãn – họ tên, căn thẳng cột, không gạch đầu dòng, không chấm phẩy
      const rows = [];
      if (!many) [['Huấn luyện viên:', h], ['Vận động viên:', v]].forEach(function (g) {
        g[1].forEach(function (p, k) {
          rows.push([[''], [k === 0 ? g[0] : ''], [p.ho_ten ? p.ho_ten : F('', '……………')]]);
        });
      });
      if (!many) {
        if (!rows.length) rows.push([[''], ['Vận động viên:'], [F('', '………………………')]]);
        blocks.push(M.grid({ widths: [8, 25, 67], rows: rows }));
      }
      blocks.push(
        P(['Thời gian: '].concat(range(d)), { align: 'left', indent: true }),
        P(['Trong thời gian ' + cac + who + ' trở về địa phương, ', F(d.don_vi_quan_ly), ' chịu trách nhiệm quản lý toàn diện, đồng thời chi trả các chế độ cho ' + cac + who + ' có tên nêu trên.']),
        P(['Trân trọng./.']),
        M.closing([['- Như trên;'], ['- Các phòng, ban liên quan;'], luu(S, d)], signer(S, d))
      );
      const whoTat = h.length && !v.length ? 'HLV' : (v.length && !h.length ? 'VĐV' : 'HLV, VĐV');
      if (many) {
        const dv = String(d.don_vi_gui || d.kinh_gui || '').trim();
        blocks.push(M.pageBreak());
        blocks.push(M.appendixTitle([['DANH SÁCH'], [whoTat + ' ' + TEAM(d) + ' CỦA ', { text: dv ? U.upper(dv) : '……………', miss: !dv }, ' VỀ ĐƠN VỊ']],
          ['(Đính kèm Công văn số ', F(d.so_vb, SO_PH), '/' + S.khCV + ' ', NVT(), ' của ' + S.tenTrungTam + ')']));
        blocks.push(M.table({ head: [[{ text: 'TT' }, { text: 'HỌ TÊN' }, { text: 'CHỨC DANH' }, { text: 'GHI CHÚ' }]], widths: [9, 45, 22, 24], align: ['center', 'left', 'center', 'left'],
          rows: hv.map(function (p, i) { return [String(i + 1), p.ho_ten || '', isHLV(p) ? 'HLV' : 'VĐV', p.ghi_chu || '']; }) }));
      }
      return {
        formCode: many ? 'M05b' : 'M05',
        header: { left: orgCenter(S), number: number(d, S.khCV, 2), vv: ['V/v đồng ý cho ' + whoTat + ' về địa phương'], date: placeDateVT(S) },
        blocks: blocks,
        notes: [NOTE_1, NOTE_CV, '(3) Từ 03 người trở xuống dùng mẫu M05 (ghi tên trong công văn); trên 03 người phần mềm tự chuyển sang mẫu M05b và lập danh sách đính kèm.', NOTE_END]
      };
    },
    check: function (d) {
      const n = U.daysInclusive(d.tu_ngay, d.den_ngay);
      return (n != null && n < 1) ? [{ level: 'error', msg: '“Đến ngày” phải sau hoặc bằng “Từ ngày” (kiểm tra lại năm trong công văn đề nghị).' }] : [];
    }
  });

  /* ================= M06 / M12 — Thi đấu giao hữu ================= */
  function friendly(o) {
    const fields = [
      { group: 'Thông tin chung' },
      fTeam,
      o.ban ? fBan : null,
      fQd[0], fQd[1],
      { key: 'giai', label: 'Căn cứ Kế hoạch chuẩn bị thi đấu các giải', type: 'text', required: true, placeholder: 'VD: Vô địch Đông Nam Á năm 2026' },
      { key: 'muc_dich', label: 'Mục đích', type: 'textarea', default: 'giúp cho vận động viên có điều kiện thi đấu cọ xát, tích lũy kinh nghiệm, nâng cao trình độ chuyên môn' },
      { group: 'Kế hoạch thi đấu giao hữu' },
      { key: 'doi_tuong', label: 'Đồng ý cho (đối tượng)', type: 'text', placeholder: 'Tự động theo danh sách', auto: function (d) { const c = countRoles(people(d)); return 'đội tuyển ' + (d.doi_tuyen || '…') + ' quốc gia' + (c.hlv + c.vdv ? ' (gồm ' + withNum(c.hlv) + ' HLV, ' + withNum(c.vdv) + ' VĐV)' : ''); } },
      { key: 'tu_ngay', label: 'Từ ngày', type: 'date', required: true, half: true },
      { key: 'den_ngay', label: 'Đến ngày', type: 'date', required: true, half: true },
      { key: 'dia_diem', label: 'Địa điểm', type: 'text', required: true, placeholder: 'VD: Nhà thi đấu Quân khu 7, TP. Hồ Chí Minh' },
      { key: 'phuong_tien', label: 'Phương tiện di chuyển', type: 'text', required: true, placeholder: 'VD: Xe của Trung tâm / tự túc' },
      { key: 'giu_che_do', label: 'Đề nghị giữ nguyên chế độ tiền lương, tiền ăn', type: 'check', default: true, help: 'Chỉ áp dụng khi thời gian tập huấn, thi đấu giao hữu không quá 06 ngày.' },
      { group: 'Danh sách tham gia (kèm theo)' },
      { key: 'ds', label: 'HLV, VĐV', type: 'people', required: true, columns: [
        { key: 'ho_ten', label: 'Họ và tên', type: 'text', w: 40 },
        { key: 'gioi_tinh', label: 'Giới tính', type: 'select', options: ['Nam', 'Nữ'], w: 16 },
        { key: 'nam_sinh', label: 'Năm sinh', type: 'year', w: 16 },
        { key: 'nhiem_vu', label: 'Nhiệm vụ', type: 'text', list: ['HLV', 'HLV trưởng', 'VĐV', 'Bác sĩ', 'Chuyên gia'], w: 28 },
        { key: 'ghi_chu', label: 'Ghi chú', type: 'text', w: 0, wide: true }
      ] },
      { group: 'Ký' },
      fHlvKy,
      { key: 'nguoi_lap', label: 'Người lập danh sách', type: 'text', placeholder: 'Mặc định: HLV ký tờ trình', auto: function (d) { return d.ten_hlv; } },
      fNgay()
    ].filter(Boolean);
    T.push({
      id: o.id, code: o.code, category: 'Tờ trình', target: 'Ban huấn luyện', approver: 'Ban Giám đốc',
      sibling: o.sibling, place: o.ban ? 'ban' : 'thuduc',
      title: 'Tờ trình thi đấu giao hữu (' + (o.ban ? 'đội tại các Ban' : 'đội tại Thủ Đức, Tp.HCM') + ')',
      description: 'Tờ trình xin chủ trương cho đội tuyển đi thi đấu giao hữu, kèm danh sách HLV, VĐV.',
      fields: fields,
      sample: { doi_tuyen: 'Taekwondo', so_qd: '125', giai: 'Vô địch Đông Nam Á năm 2026', dia_diem: 'Nhà thi đấu Quân khu 7, TP. Hồ Chí Minh', phuong_tien: 'Xe của Trung tâm', ds: [{ ho_ten: 'Lê Văn Q', gioi_tinh: 'Nam', nam_sinh: '1985', nhiem_vu: 'HLV trưởng' }, { ho_ten: 'Nguyễn Thị M', gioi_tinh: 'Nữ', nam_sinh: '2002', nhiem_vu: 'VĐV' }] },
      fileName: function (d) { return 'To trinh thi dau giao huu - ' + (d.doi_tuyen || ''); },
      build: function (d, S) {
        const list = people(d);
        const last = o.ban ? banRun(d) : S.phongNNNgan;
        const blocks = [
          M.title('TỜ TRÌNH', [['Về việc thi đấu giao hữu của đội ', team(d)]], { rule: true }),
          M.kinhGui([['- Ban Giám đốc ' + S.tenTrungTam + ';'], ['- ' + S.phongQLHL + ';'], ['- ' + S.phongHCTH + ';'], ['- ', last, '.']]),
          qdTapHuan(d),
          P(['Căn cứ Kế hoạch chuẩn bị thi đấu các giải ', Fd(giai(d.giai)), ';']),
          P(['Nhằm ', Fd(d.muc_dich), ';']),
          P(['Ban huấn luyện kính trình Ban Giám đốc Trung tâm, ' + S.phongQLHL + ', ' + S.phongHCTH + ', ', last, ' xem xét, đồng ý cho ', F(d.doi_tuong), ' đi thi đấu giao hữu với kế hoạch như sau:']),
          D(['Thời gian: '].concat(range(d)).concat([';'])),
          D(['Địa điểm: ', Fd(d.dia_diem), ';']),
          D(['Phương tiện di chuyển: ', Fd(d.phuong_tien), ';']),
          D(['Thành phần tham gia thi đấu giao hữu: theo danh sách đính kèm;']),
          D(['Ban huấn luyện chịu trách nhiệm quản lý và đảm bảo chuyên môn của VĐV.'])
        ];
        if (d.giu_che_do) blocks.push(P(['Về chế độ: đề nghị giữ nguyên chế độ tiền lương, tiền ăn và chuyển vào tài khoản cá nhân.', N(2)]));
        blocks.push(P(['Kính mong được sự chấp thuận của Quý lãnh đạo.']), P(['Trân trọng./.']));
        blocks.push(M.sign([
          [cell(o.ban ? BAN_UP(d) : S.phongNNTat), cell(S.phongQLHLTat), cell('HUẤN LUYỆN VIÊN', d.ten_hlv || ' ')],
          [cell(S.phongHCTHTat), cell('KẾ TOÁN TRƯỞNG')],
          [cell('BAN GIÁM ĐỐC')]
        ], { compact: true }));
        blocks.push(M.pageBreak());
        blocks.push(M.appendixTitle([['DANH SÁCH HLV, VĐV ĐỘI ' + TEAM(d)], ['THAM GIA THI ĐẤU GIAO HỮU']],
          ['(Kèm theo Tờ trình ', FD(d.ngay_vb), ' của Ban huấn luyện đội ', team(d), ')']));
        const rows = list.length ? list.map(function (p, i) {
          const nu = p.gioi_tinh === 'Nữ';
          return [String(i + 1), p.ho_ten || '', nu ? '' : (p.nam_sinh || ''), nu ? (p.nam_sinh || '') : '', p.nhiem_vu || '', p.ghi_chu || ''];
        }) : emptyRows(5, 6);
        blocks.push(M.table({
          head: [[{ text: 'TT', rowSpan: 2 }, { text: 'Họ và tên', rowSpan: 2 }, { text: 'Năm sinh', colSpan: 2 }, { text: 'Nhiệm vụ', rowSpan: 2 }, { text: 'Ghi chú', rowSpan: 2 }], [{ text: 'Nam' }, { text: 'Nữ' }]],
          widths: [8, 34, 11, 11, 18, 18], align: ['center', 'left', 'center', 'center', 'center', 'left'], rows: rows
        }));
        blocks.push(M.sign([[null, { lines: ['NGƯỜI LẬP DANH SÁCH'], name: [d.nguoi_lap || ' '] }]]));
        return {
          formCode: o.code,
          header: { left: orgTeam(S, d), date: placeDate(d, S) },
          blocks: blocks,
          notes: [NOTE_1, '(2) Giữ nguyên chế độ tiền lương, tiền ăn chỉ áp dụng khi thời gian tập huấn, thi đấu giao hữu không quá 06 ngày.', NOTE_END]
        };
      },
      check: function (d) {
        const out = [];
        const n = U.daysInclusive(d.tu_ngay, d.den_ngay);
        if (n != null && n < 1) out.push({ level: 'error', msg: '“Đến ngày” phải sau hoặc bằng “Từ ngày”.' });
        if (n != null && n > 6 && d.giu_che_do) out.push({ level: 'warn', msg: 'Thời gian ' + n + ' ngày (> 06 ngày): theo SOP không áp dụng đề nghị giữ nguyên chế độ.', action: { label: 'Bỏ đề nghị giữ chế độ', set: { giu_che_do: false } } });
        return out;
      }
    });
  }
  friendly({ id: 'M06', code: 'M06', ban: false, sibling: 'M12' });

  /* ================= M07 / M09 — HLV đi quan sát giải ================= */
  function observe(o) {
    T.push({
      id: o.id, code: o.code, category: 'Tờ trình', target: 'Ban huấn luyện', approver: 'Ban Giám đốc',
      sibling: o.sibling, place: o.ban ? 'ban' : 'thuduc',
      title: 'Tờ trình HLV đi quan sát giải (' + (o.ban ? 'đội tại các Ban' : 'đội tại Thủ Đức, Tp.HCM') + ')',
      description: 'Tờ trình cử HLV đi quan sát, đánh giá VĐV, phát hiện nhân tố mới tại giải thi đấu.',
      fields: [
        { group: 'Thông tin chung' },
        fTeam, o.ban ? fBan : null, fQd[0], fQd[1],
        { key: 'ten_giai', label: 'Tên giải đi quan sát', type: 'text', required: true, placeholder: 'VD: Vô địch Cử tạ thanh thiếu niên quốc gia năm 2026' },
        { key: 'dieu_le', label: 'Điều lệ số', type: 'text', required: true, placeholder: 'VD: 45/ĐL-TDTTVN ngày 10/10/2026' },
        { group: 'HLV đi quan sát' },
        { key: 'ds', label: 'Huấn luyện viên', type: 'people', required: true, columns: [
          { key: 'ho_ten', label: 'Họ và tên', type: 'text', w: 50 },
          { key: 'chuc_danh', label: 'Chức danh', type: 'text', list: ['HLV', 'HLV trưởng'], w: 25 },
          { key: 'ghi_chu', label: 'Ghi chú', type: 'text', w: 25 }
        ], help: 'Từ 02 HLV trở lên: phần mềm tự lập danh sách kèm theo.' },
        { key: 'tu_ngay', label: 'Từ ngày', type: 'date', required: true, half: true },
        { key: 'den_ngay', label: 'Đến ngày', type: 'date', required: true, half: true },
        { key: 'dia_diem', label: 'Địa điểm', type: 'text', required: true, placeholder: 'VD: Trung tâm HL&TĐ TDTT tỉnh Thanh Hóa' },
        { key: 'kinh_phi', label: 'Kinh phí di chuyển và tiền ở', type: 'text', default: 'tự túc' },
        { key: 'giu_che_do', label: 'Đề nghị giữ nguyên chế độ tiền lương, dinh dưỡng (tiền ăn)', type: 'check', default: true },
        { group: 'Ký' },
        Object.assign({}, fHlvKy, { auto: function (d) { const l = people(d); return l[0] ? l[0].ho_ten : ''; } }),
        fNgay()
      ].filter(Boolean),
      sample: { doi_tuyen: 'Cử tạ', so_qd: '118', ten_giai: 'Vô địch Cử tạ thanh thiếu niên quốc gia năm 2026', dieu_le: '45/ĐL-TDTTVN', dia_diem: 'Trung tâm Huấn luyện và Thi đấu TDTT tỉnh Thanh Hóa', ds: [{ ho_ten: 'Đỗ Văn P', chuc_danh: 'HLV' }] },
      fileName: function (d) { return 'To trinh HLV quan sat giai - ' + (d.doi_tuyen || ''); },
      build: function (d, S) {
        const list = people(d);
        const third = o.ban ? banRun(d) : S.phongNNNgan;
        const who = list.length > 1 ? [withNum(list.length) + ' HLV (có danh sách kèm theo)'] : ['HLV ', F(list[0] && list[0].ho_ten)];
        const blocks = [
          M.title('TỜ TRÌNH', [['Về việc huấn luyện viên đi quan sát giải ', Fd(giai(d.ten_giai))]], { rule: true }),
          M.kinhGui([['- Ban Giám đốc ' + S.tenTrungTam + ';'], ['- ' + S.phongQLHL + ';'], ['- ', third, '.']]),
          qdTapHuan(d),
          P(['Căn cứ Điều lệ số ', Fd(d.dieu_le), ';']),
          P(['Nhằm giúp cho huấn luyện viên được quan sát trực tiếp vận động viên thi đấu tại giải ', Fd(giai(d.ten_giai)), ', qua đó đánh giá hiệu quả của công tác huấn luyện, đồng thời phát hiện các nhân tố mới để xây dựng lực lượng kế cận chất lượng cao cho đội tuyển trong thời gian tới. Ban huấn luyện đội tuyển ', team(d), ' kính trình Ban Giám đốc Trung tâm, ' + S.phongQLHL + ', ', third, ' xem xét, đồng ý cho '].concat(who).concat([' được đi quan sát giải với kế hoạch cụ thể như sau:'])),
          D(['Thời gian: '].concat(range(d)).concat([';'])),
          D(['Địa điểm: ', Fd(d.dia_diem), ';']),
          D(['Kinh phí di chuyển và tiền ở: ', Fd(d.kinh_phi), d.giu_che_do ? ';' : '.'])
        ];
        if (d.giu_che_do) blocks.push(D(['Về chế độ: đề nghị giữ nguyên chế độ tiền lương, dinh dưỡng (tiền ăn) và chuyển vào tài khoản cá nhân.']));
        blocks.push(P(['Kính mong được sự chấp thuận của Quý lãnh đạo.']), P(['Trân trọng./.']));
        blocks.push(M.sign([[cell(o.ban ? BAN_UP(d) : S.phongNNTat), cell(S.phongQLHLTat), cell('HUẤN LUYỆN VIÊN', d.ten_hlv || ' ')], [cell('BAN GIÁM ĐỐC'), cell('KẾ TOÁN TRƯỞNG')]], { compact: true }));
        if (list.length > 1) {
          blocks.push(M.pageBreak());
          blocks.push(M.appendixTitle([['DANH SÁCH HLV ĐI QUAN SÁT GIẢI'], [U.upper(endDot(giai(d.ten_giai)) || '……')]],
            ['(Kèm theo Tờ trình ', FD(d.ngay_vb), ' của Ban huấn luyện đội ', team(d), ')']));
          blocks.push(M.table({ head: [[{ text: 'TT' }, { text: 'Họ và tên' }, { text: 'Chức danh' }, { text: 'Ghi chú' }]], widths: [10, 45, 22, 23], align: ['center', 'left', 'center', 'left'],
            rows: list.map(function (p, i) { return [String(i + 1), p.ho_ten || '', p.chuc_danh || '', p.ghi_chu || '']; }) }));
          blocks.push(M.sign([[null, { lines: ['NGƯỜI LẬP DANH SÁCH'], name: [d.ten_hlv || ' '] }]]));
        }
        return {
          formCode: o.code,
          header: { left: orgTeam(S, d), date: placeDate(d, S) },
          blocks: blocks,
          notes: [NOTE_1, '(2) Nếu chỉ có một HLV đi quan sát thì không lập trang danh sách (phần mềm tự xử lý).', NOTE_END]
        };
      },
      check: function (d) {
        const n = U.daysInclusive(d.tu_ngay, d.den_ngay);
        return (n != null && n < 1) ? [{ level: 'error', msg: '“Đến ngày” phải sau hoặc bằng “Từ ngày”.' }] : [];
      }
    });
  }
  observe({ id: 'M07', code: 'M07', ban: true, sibling: 'M09' });

  /* ================= M08 — Tập luyện ngày Lễ, Chủ nhật ================= */
  T.push({
    id: 'M08', code: 'M08', category: 'Tờ trình', target: 'Ban huấn luyện', approver: 'Ban Giám đốc',
    title: 'Tờ trình tập luyện ngày Lễ, Chủ nhật',
    description: 'Tờ trình xin tập luyện và hưởng chấm công ngày Lễ, Chủ nhật để chuẩn bị giải; kèm danh sách HLV, VĐV và giáo án.',
    fields: [
      { group: 'Thông tin chung' },
      fTeam, fQd[0], fQd[1],
      { key: 'loai_ngay', label: 'Tập luyện ngày', type: 'select', options: ['Chủ nhật', 'Lễ', 'Lễ, Chủ nhật'], default: 'Chủ nhật' },
      { group: 'Quyết định cử đội tham dự giải' },
      { key: 'so_qd_cu', label: 'Số QĐ cử đội tham dự giải', type: 'docno', suffix: '/QĐ-TDTTVN', required: true, half: true, placeholder: 'VD: 560' },
      { key: 'ngay_qd_cu', label: 'Ngày QĐ cử đội', type: 'date', required: true, half: true },
      { key: 'giai_tai', label: 'Tham dự giải … tại …', type: 'text', required: true, placeholder: 'VD: Vô địch Đông Nam Á năm 2026 tại Thái Lan' },
      { key: 'muc_tieu', label: 'Nội dung tập luyện (thay đổi tùy đội và mục tiêu)', type: 'textarea', default: 'tổ chức thi đấu kiểm tra, tập luyện tăng cường để đảm bảo khối lượng tập luyện, rút kinh nghiệm sau thi đấu' },
      { key: 'ngay_tap', label: 'Ngày tập luyện', type: 'dates', required: true },
      { group: 'Danh sách HLV, VĐV (kèm theo)' },
      { key: 'ds', label: 'HLV, VĐV', type: 'people', required: true, columns: [
        { key: 'ho_ten', label: 'Họ và tên', type: 'text', w: 46 },
        { key: 'chuc_danh', label: 'Chức danh', type: 'text', list: ['HLV', 'HLV trưởng', 'VĐV'], w: 24 },
        { key: 'ghi_chu', label: 'Ghi chú', type: 'text', w: 30 }
      ] },
      { group: 'Ký' }, fHlvKy,
      { key: 'nguoi_lap', label: 'Người lập danh sách', type: 'text', auto: function (d) { return d.ten_hlv; } },
      fNgay()
    ],
    sample: { doi_tuyen: 'Điền kinh', so_qd: '112', so_qd_cu: '560', giai_tai: 'Giải Điền kinh quốc tế TP. Hồ Chí Minh mở rộng năm 2026 tại TP. Hồ Chí Minh', ds: [{ ho_ten: 'Nguyễn Văn T', chuc_danh: 'HLV' }, { ho_ten: 'Lê Thị K', chuc_danh: 'VĐV' }] },
    fileName: function (d) { return 'To trinh tap Le CN - ' + (d.doi_tuyen || ''); },
    build: function (d, S) {
      const list = people(d), c = countRoles(list);
      const blocks = [
        M.title('TỜ TRÌNH', [['Về việc tập luyện ngày ' + (d.loai_ngay || 'Chủ nhật')]], { rule: true }),
        M.kinhGui([['- Ban Giám đốc Trung tâm;'], ['- ' + S.phongQLHL + '.']]),
        qdTapHuan(d),
        P(['Căn cứ Quyết định số ', docNo(d.so_qd_cu, '/QĐ-TDTTVN'), ' ', FD(d.ngay_qd_cu), ' của Cục Thể dục thể thao Việt Nam về việc cử đội tuyển ', team(d), ' quốc gia tham dự ', Fd(d.giai_tai, 'giải … tại …'), ';']),
        P(['Nhằm chuẩn bị thật tốt cho giải nêu trên, Ban huấn luyện đội tuyển ', team(d), ' ', Fd(d.muc_tieu), '.', N(2)]),
        P(['Ban huấn luyện kính trình Ban Giám đốc Trung tâm, ' + S.phongQLHL + ' chấp thuận cho đội tuyển ', team(d), ' quốc gia (gồm ', list.length ? withNum(c.hlv) : F('', '…'), ' HLV, ', list.length ? withNum(c.vdv) : F('', '…'), ' VĐV) được tập luyện và hưởng chấm công '].concat(datesText(d.ngay_tap)).concat([' (có danh sách HLV, VĐV và giáo án kèm theo).'])),
        P(['Rất mong được sự chấp thuận của Lãnh đạo Trung tâm.']),
        P(['Trân trọng./.']),
        M.sign([[cell(S.phongQLHLTat), cell('HUẤN LUYỆN VIÊN', d.ten_hlv || ' ')], [cell('BAN GIÁM ĐỐC'), cell('KẾ TOÁN TRƯỞNG')]], { compact: true }),
        M.pageBreak(),
        M.appendixTitle([['DANH SÁCH HLV, VĐV ĐỘI TUYỂN ' + TEAM(d)]], ['(Kèm theo Tờ trình ', FD(d.ngay_vb), ' của đội ', team(d), ')']),
        M.table({
          head: [[{ text: 'STT' }, { text: 'Họ và tên' }, { text: 'Chức danh' }, { text: 'Ghi chú' }]],
          widths: [10, 45, 22, 23], align: ['center', 'left', 'center', 'left'],
          rows: list.length ? list.map(function (p, i) { return [String(i + 1), p.ho_ten || '', p.chuc_danh || '', p.ghi_chu || '']; }) : emptyRows(5, 4)
        }),
        M.sign([[null, { lines: ['NGƯỜI LẬP DANH SÁCH'], name: [d.nguoi_lap || ' '] }]])
      ];
      return {
        formCode: 'M08',
        header: { left: orgTeam(S, d), date: placeDate(d, S) },
        blocks: blocks,
        notes: [NOTE_1, '(2) Phần nội dung tập luyện thay đổi tùy theo đội và mục tiêu tập luyện.', NOTE_END]
      };
    },
    check: function (d) {
      const out = [];
      if ((d.loai_ngay || 'Chủ nhật') === 'Chủ nhật') {
        (d.ngay_tap || []).filter(U.parseISO).forEach(function (x) {
          if (U.parseISO(x).getDay() !== 0) out.push({ level: 'warn', msg: 'Ngày ' + U.fmtShort(x) + ' là ' + U.weekdayName(x) + ', không phải Chủ nhật.' });
        });
      }
      return out;
    }
  });

  observe({ id: 'M09', code: 'M09', ban: false, sibling: 'M07' });

  /* ================= M10 — Thông báo tập trung HLV, VĐV ================= */
  T.push({
    id: 'M10', code: 'M10', qdImport: { fields: ['so_qd', 'ngay_qd', 'doi_tuyen', 'tu_ngay', 'den_ngay'], people: 'ds', peopleDefault: true }, category: 'Công văn', target: 'Trung tâm HLTTQG', approver: 'Ban Giám đốc ký',
    title: 'Công văn thông báo tập trung HLV, VĐV',
    description: 'Thông báo các đơn vị, cá nhân về việc tập trung HLV, VĐV lên tập huấn theo Quyết định của Cục TDTT, kèm danh sách.',
    fields: [
      { group: 'Thông tin chung' },
      fTeam, fQd[0], fQd[1],
      { key: 'tu_ngay', label: 'Tập trung từ ngày', type: 'date', required: true, half: true },
      { key: 'den_ngay', label: 'Đến ngày', type: 'date', required: true, half: true },
      { key: 'giay_to', label: 'Giấy tờ HLV, VĐV cần bổ sung (mỗi dòng một loại)', type: 'textarea', rows: 3, default: 'Tờ khai thông tin cá nhân (theo mẫu)\nBảng xác nhận hưởng lương ngân sách và tham gia chế độ Bảo hiểm (theo mẫu)' },
      { group: 'Danh sách tập huấn (kèm theo)' },
      { key: 'ds', label: 'HLV, VĐV', type: 'people', required: true, columns: [
        { key: 'ho_ten', label: 'Họ và tên', type: 'text', w: 40 },
        { key: 'don_vi', label: 'Đơn vị', type: 'unit', w: 35 },
        { key: 'chuc_danh', label: 'Chức danh', type: 'text', list: ['HLV trưởng', 'HLV', 'VĐV'], w: 25 }
      ] },
      { group: 'Nơi nhận' },
      { key: 'kinh_gui', label: 'Kính gửi', type: 'tags', listType: 'so', required: true, help: 'Tự điền theo cột “Đơn vị” của danh sách: Sở VH-TT(DL) các tỉnh, Trung tâm TDTT Quân đội, Trung tâm HL&TĐ TDTT Công an nhân dân. Sửa tay thì phần mềm giữ nguyên nội dung Anh/Chị đã sửa.', suggestFrom: 'ds' },
      fSoVT
    ],
    sample: { doi_tuyen: 'Xe đạp', so_qd: '180', ds: [{ ho_ten: 'Phạm Văn Long', don_vi: 'An Giang', chuc_danh: 'HLV trưởng' }, { ho_ten: 'Nguyễn Thị Bích', don_vi: 'Đồng Tháp', chuc_danh: 'VĐV' }], kinh_gui: ['Sở Văn hóa, Thể thao và Du lịch tỉnh An Giang', 'Sở Văn hóa, Thể thao và Du lịch tỉnh Đồng Tháp'] },
    fileName: function (d) { return 'CV thong bao tap trung - ' + (d.doi_tuyen || ''); },
    build: function (d, S) {
      const list = people(d);
      const recv = (d.kinh_gui || []).filter(Boolean);
      // 1 nơi nhận: ghi liền sau "Kính gửi:"; nhiều nơi: gạch đầu dòng, chấm phẩy, dấu chấm ở nơi cuối
      const kg = recv.length === 1 ? [[endDot(recv[0])]] : recv.map(function (s, i) { return ['- ' + endDot(s) + (i === recv.length - 1 ? '.' : ';')]; });
      if (!kg.length) kg.push([F('', '…………………')]);
      const items = String(d.giay_to || '').split('\n').map(function (s) { return endDot(s); }).filter(Boolean);
      const blocks = [
        M.kinhGui(kg),
        P(['Căn cứ ' + endDot(S.canCu282) + ';']),
        P(['Căn cứ ' + endDot(S.canCu18) + ';']),
        qdTapHuan(d, { taiTT: true, end: '.' }),
        P(['Nhằm thực hiện nghiêm túc kế hoạch tập huấn các đội tuyển quốc gia đã được các cấp có thẩm quyền phê duyệt, đồng thời để đảm bảo chế độ chính sách cho huấn luyện viên, vận động viên cũng như triển khai thu thập, quản lý thông tin, xây dựng cơ sở dữ liệu đối với đội tuyển quốc gia. Trung tâm Huấn luyện thể thao quốc gia trân trọng thông báo tới quý đơn vị có tên trên, cá nhân huấn luyện viên, vận động viên khi lên tập trung đội tuyển quốc gia, quan tâm và hỗ trợ kịp thời việc cung cấp các thông tin và giấy tờ có liên quan, với nội dung yêu cầu cụ thể như sau (danh sách kèm theo):']),
        D(['Thời gian: '].concat(rangeLong(d, 'tu_ngay', 'den_ngay')).concat(['.'])),
        D(['Khi lên tập trung huấn luyện viên, vận động viên phải bổ sung một số giấy tờ sau:'])
      ];
      items.forEach(function (s) { blocks.push(P(['+ ' + s + '.'])); });
      blocks.push(
        P(['Trung tâm Huấn luyện thể thao quốc gia trân trọng đề nghị quý Lãnh đạo và các đơn vị có liên quan tạo điều kiện, hỗ trợ cho huấn luyện viên, vận động viên lên tập trung đúng thời gian thông báo. Mọi chế độ, chính sách tập huấn của huấn luyện viên, vận động viên được hưởng theo Quyết định của Cục Thể dục thể thao Việt Nam.']),
        P(['Trân trọng./.']),
        M.closing([['- Như trên;'], ['- Các phòng, ban liên quan;'], luu(S, d)], signer(S, d)),
        M.pageBreak(),
        M.appendixTitle([['DANH SÁCH TẬP HUẤN ĐỘI TUYỂN ' + TEAM(d) + ' QUỐC GIA'], ['TẠI ' + U.upper(S.tenTrungTam)]],
          ['(Kèm theo Công văn số: ', F(d.so_vb, SO_PH), '/' + S.khCV + ' ', NVT(), '\ncủa ' + S.tenTrungTam + ')']),
        M.table({ head: [[{ text: 'TT' }, { text: 'Họ và tên' }, { text: 'Đơn vị' }, { text: 'Chức danh' }]], widths: [10, 38, 30, 22], align: ['center', 'left', 'left', 'center'],
          rows: list.length ? list.map(function (p, i) { return [String(i + 1), p.ho_ten || '', p.don_vi || '', p.chuc_danh || '']; }) : emptyRows(5, 4) })
      );
      return {
        formCode: 'M10',
        header: { left: orgCenter(S), number: number(d, S.khCV, 2), vv: ['V/v thông báo tập trung HLV, VĐV đội tuyển ', team(d), ' quốc gia'], date: placeDateVT(S) },
        blocks: blocks,
        notes: [NOTE_1, NOTE_CV, NOTE_END]
      };
    }
  });

  /* ================= M11 — Công văn thông báo thôi tập huấn (gửi Sở) ================= */
  T.push({
    id: 'M11', code: 'M11', qdImport: { fields: ['so_qd', 'ngay_qd', 'doi_tuyen'], people: null }, category: 'Công văn', target: 'Trung tâm HLTTQG', approver: 'Ban Giám đốc ký',
    title: 'Công văn thông báo thôi tập huấn HLV, VĐV (gửi Sở)',
    description: 'Thông báo Sở VH-TT(DL) địa phương về việc thôi tập huấn HLV, VĐV theo Quyết định của Cục TDTT.',
    fields: [
      { group: 'Thông tin chung' },
      { key: 'ten_so', label: 'Kính gửi (Sở/đơn vị chủ quản)', type: 'so', required: true },
      fTeam, fQd[0], fQd[1],
      { key: 'so_qd_thoi', label: 'Số QĐ thôi tập huấn', type: 'docno', suffix: '/QĐ-TDTTVN', required: true, half: true, placeholder: 'VD: 560' },
      { key: 'ngay_qd_thoi', label: 'Ngày QĐ thôi tập huấn', type: 'date', required: true, half: true },
      { group: 'Nội dung' },
      { key: 'ds', label: 'HLV, VĐV thôi tập huấn', type: 'people', required: true, columns: [
        { key: 'vai_tro', label: 'Vai trò', type: 'select', options: ['VĐV', 'HLV'], w: 18 },
        { key: 'ho_ten', label: 'Họ và tên', type: 'text', w: 52 },
        { key: 'nam_sinh', label: 'Năm sinh', type: 'year', w: 30 }
      ], help: 'Từ 03 người trở lên: phần mềm tự lập danh sách kèm theo.' },
      { key: 'tu_ngay', label: 'Thôi tập huấn kể từ ngày', type: 'date', required: true },
      fSoVT
    ],
    sample: { ten_so: 'Sở Văn hóa, Thể thao và Du lịch thành phố Đồng Nai', doi_tuyen: 'Taekwondo', so_qd: '125', so_qd_thoi: '560', ds: [{ vai_tro: 'VĐV', ho_ten: 'Nguyễn Văn C', nam_sinh: '2003' }] },
    fileName: function (d) { return 'CV thong bao thoi tap huan - ' + (d.ten_so || ''); },
    build: function (d, S) {
      const list = people(d), dt = doiTuong(list);
      const blocks = [
        M.kinhGui([[F(d.ten_so), '.']]),
        P(['Căn cứ ' + endDot(S.canCu18) + ';']),
        qdTapHuan(d),
        P(['Căn cứ Quyết định số ', docNo(d.so_qd_thoi, '/QĐ-TDTTVN'), ' ', FD(d.ngay_qd_thoi), ' của Cục Thể dục thể thao Việt Nam về việc thôi tập huấn ' + dt.full + ' đội tuyển ', team(d), ' quốc gia tại Trung tâm Huấn luyện thể thao quốc gia năm ' + yr(d) + '.']),
        P(['Trung tâm Huấn luyện thể thao quốc gia thông báo thôi tập huấn ' + dt.full + ' có tên sau' + (list.length >= 3 ? ' (danh sách kèm theo):' : ':'), N(3)])
      ];
      if (list.length && list.length < 3) {
        list.forEach(function (p, i) {
          blocks.push(P([(i + 1) + '. ' + (isHLV(p) ? 'Huấn luyện viên' : 'Vận động viên') + ': ' + (p.ho_ten || '……') + (p.nam_sinh ? ', sinh năm ' + p.nam_sinh : '') + (i === list.length - 1 ? '.' : ';')], { align: 'left' }));
        });
      } else if (!list.length) blocks.push(P(['1. Vận động viên: ', F('', '………………………')]));
      blocks.push(
        P(['Thời gian: Kể từ ', FD(d.tu_ngay), '.']),
        P(['Trung tâm Huấn luyện thể thao quốc gia thông báo đến ', F(d.ten_so), ' được biết để quản lý và chi trả chế độ cho ' + dt.full + '.']),
        P(['Trân trọng./.']),
        M.closing([['- Như trên;'], ['- Các phòng, ban liên quan;'], luu(S, d)], signer(S, d))
      );
      if (list.length >= 3) {
        blocks.push(M.pageBreak());
        blocks.push(M.appendixTitle([['DANH SÁCH ' + U.upper(dt.full) + ' THÔI TẬP HUẤN'], ['ĐỘI TUYỂN ' + TEAM(d) + ' QUỐC GIA NĂM ' + yr(d)]],
          ['(Kèm theo Công văn số: ', F(d.so_vb, SO_PH), '/' + S.khCV + ' ', NVT(), ' của ' + S.tenTrungTam + ')']));
        blocks.push(M.table({ head: [[{ text: 'TT' }, { text: 'Họ và tên' }, { text: 'Năm sinh' }, { text: 'Chức danh' }]], widths: [10, 50, 18, 22], align: ['center', 'left', 'center', 'center'],
          rows: list.map(function (p, i) { return [String(i + 1), p.ho_ten || '', p.nam_sinh || '', p.vai_tro || '']; }) }));
      }
      return {
        formCode: 'M11',
        header: { left: orgCenter(S), number: number(d, S.khCV, 2), vv: ['V/v thông báo thôi tập huấn ' + dt.short + '\nđội tuyển ', team(d), ' quốc gia'], date: placeDateVT(S) },
        blocks: blocks,
        notes: [NOTE_1, NOTE_CV, '(3) Từ 03 VĐV trở lên thì kèm theo danh sách (phần mềm tự lập).', NOTE_END]
      };
    }
  });

  friendly({ id: 'M12', code: 'M12', ban: true, sibling: 'M06' });

  /* ================= M13 — Báo cáo kết quả giải ================= */
  const MEDALS = ['', 'HCV', 'HCB', 'HCĐ'];
  function medalText(lists) {
    const c = { HCV: 0, HCB: 0, 'HCĐ': 0 };
    lists.forEach(function (list) { list.forEach(function (r) { if (c[r.huy_chuong] != null) c[r.huy_chuong]++; }); });
    if (!c.HCV && !c.HCB && !c['HCĐ']) return '';
    return withNum(c.HCV) + ' HCV, ' + withNum(c.HCB) + ' HCB, ' + withNum(c['HCĐ']) + ' HCĐ';
  }
  T.push({
    id: 'M13', code: 'M13', category: 'Báo cáo', target: 'Ban huấn luyện', approver: 'Phòng QLHL&CTCT ký xác nhận',
    title: 'Báo cáo kết quả giải thi đấu',
    description: 'Ban huấn luyện báo cáo kết quả (cá nhân, đồng đội), đánh giá chuyên môn sau giải; Phòng QLHL&CTCT ký xác nhận.',
    fields: [
      { group: 'Thông tin giải' },
      fTeam, fQd[0], fQd[1],
      { key: 'ten_giai', label: 'Tên giải', type: 'text', required: true, placeholder: 'VD: Vô địch Cầu lông các cây vợt xuất sắc quốc gia năm 2026' },
      { key: 'tu_ngay', label: 'Thi đấu từ ngày', type: 'date', required: true, half: true },
      { key: 'den_ngay', label: 'Đến ngày', type: 'date', required: true, half: true },
      { key: 'dia_diem', label: 'Địa điểm', type: 'text', required: true },
      { group: 'I. Thành phần tham dự' },
      { key: 'thanh_phan', label: 'Thành phần', type: 'people', required: true, columns: [
        { key: 'ho_ten', label: 'Họ và tên', type: 'text', w: 60 },
        { key: 'chuc_danh', label: 'Chức danh', type: 'text', list: ['HLV', 'VĐV', 'Bác sĩ'], w: 40 }
      ] },
      { group: 'II. Kết quả thi đấu' },
      { key: 'ket_qua', label: '1. Nội dung cá nhân', type: 'people', columns: [
        { key: 'ho_ten', label: 'Họ và tên VĐV', type: 'text', w: 34 },
        { key: 'noi_dung', label: 'Nội dung', type: 'text', w: 33 },
        { key: 'huy_chuong', label: 'Huy chương', type: 'select', options: MEDALS, w: 33 },
        { key: 'thanh_tich', label: 'Thành tích', type: 'text', w: 34 },
        { key: 'dang_cap', label: 'Đẳng cấp', type: 'text', w: 33 },
        { key: 'ky_luc', label: 'Kỷ lục', type: 'text', w: 33 }
      ] },
      { key: 'ket_qua_dd', label: '2. Nội dung phối hợp (đồng đội)', type: 'people', columns: [
        { key: 'noi_dung', label: 'Nội dung', type: 'text', w: 34 },
        { key: 'ho_ten', label: 'Họ tên các VĐV (cách nhau dấu phẩy)', type: 'text', w: 66 },
        { key: 'huy_chuong', label: 'Huy chương', type: 'select', options: MEDALS, w: 25 },
        { key: 'thanh_tich', label: 'Thành tích', type: 'text', w: 25 },
        { key: 'dang_cap', label: 'Đẳng cấp', type: 'text', w: 25 },
        { key: 'ky_luc', label: 'Kỷ lục', type: 'text', w: 25 }
      ] },
      { key: 'tong_hc', label: 'Tổng số huy chương', type: 'text', placeholder: 'Tự động tính từ 2 bảng kết quả', auto: function (d) { return medalText([people(d, 'ket_qua'), people(d, 'ket_qua_dd')]); } },
      { group: 'III. Đánh giá' },
      { key: 'dg1', label: '1. Nhận định chuyên môn (cho từng VĐV)', type: 'textarea', required: true },
      { key: 'dg2', label: '2. Kỹ chiến thuật, thể lực, tâm lý, tác phong', type: 'textarea', required: true },
      { key: 'dg3', label: '3. Công tác tổ chức giải (sân bãi, trọng tài…)', type: 'textarea' },
      { key: 'dg4', label: '4. Đề xuất, kiến nghị', type: 'textarea' },
      { group: 'Ký' }, fHlvKy, fNgay()
    ],
    sample: { doi_tuyen: 'Cầu lông', so_qd: '145', ten_giai: 'Vô địch Cầu lông các cây vợt xuất sắc quốc gia năm 2026', dia_diem: 'Nhà thi đấu TDTT thành phố Bắc Ninh', thanh_phan: [{ ho_ten: 'Nguyễn Văn H', chuc_danh: 'HLV' }, { ho_ten: 'Trần Thị L', chuc_danh: 'VĐV' }], ket_qua: [{ ho_ten: 'Trần Thị L', noi_dung: 'Đơn nữ', huy_chuong: 'HCV' }] },
    fileName: function (d) { return 'Bao cao ket qua giai - ' + (d.doi_tuyen || ''); },
    build: function (d, S) {
      const tp = people(d, 'thanh_phan'), kq = people(d, 'ket_qua'), dd = people(d, 'ket_qua_dd');
      const blocks = [
        P([{ text: 'BHL ĐỘI: ', b: true }, { text: TEAM(d), b: true, miss: !d.doi_tuyen }], { align: 'left', indent: false, before: 6 }),
        M.title('BÁO CÁO KẾT QUẢ', [['GIẢI ', { text: d.ten_giai ? U.upper(endDot(giai(d.ten_giai))) : '……………………', miss: !d.ten_giai }]], { rule: true, before: 6 }),
        M.kinhGui([['- Lãnh đạo ' + S.tenTrungTam + ';'], ['- ' + S.phongQLHL + '.']]),
        P(['Căn cứ Quyết định số ', docNo(d.so_qd, '/QĐ-TDTTVN'), ' ', FD(d.ngay_qd), ' của Cục trưởng Cục Thể dục thể thao Việt Nam về việc tập huấn đội tuyển ', team(d), ' quốc gia năm ' + yr(d) + ' tại Trung tâm Huấn luyện thể thao quốc gia;']),
        P(['Căn cứ vào kế hoạch thi đấu của đội ', team(d), ' năm ' + yr(d) + ' đã được Cục Thể dục thể thao Việt Nam phê duyệt;']),
        P(['Thời gian thi đấu: '].concat(range(d)).concat(['; địa điểm: ', Fd(d.dia_diem), '.'])),
        P(['Ban huấn luyện đội tuyển ', team(d), ' xin báo cáo và đánh giá kết quả đạt được tại giải như sau:']),
        P([B('I. Thành phần tham dự giải:')], { align: 'left', keepNext: true })
      ];
      if (tp.length) tp.forEach(function (p, i) { blocks.push(P([(i + 1) + '/ ' + (p.ho_ten || '……') + (p.chuc_danh ? ' – ' + p.chuc_danh : '') + (i === tp.length - 1 ? '.' : ';')], { align: 'left', after: 2 })); });
      else blocks.push(P(['1/ ', F('', '…………………………')]));
      blocks.push(P(['Tổng số huy chương đạt được: ', F(d.tong_hc, '……………………'), '.'], { before: 4 }));
      blocks.push(P([B('II. Kết quả thi đấu:')], { align: 'left', keepNext: true }));
      blocks.push(P(['1. Nội dung cá nhân'], { align: 'left', keepNext: true, after: 2 }));
      blocks.push(M.table({ head: [[{ text: 'TT' }, { text: 'HỌ & TÊN VĐV' }, { text: 'NỘI DUNG THI ĐẤU' }, { text: 'HUY CHƯƠNG' }, { text: 'THÀNH TÍCH' }, { text: 'ĐẲNG CẤP' }, { text: 'KỶ LỤC' }]],
        widths: [6, 23, 17, 15, 14, 12, 13], align: ['center', 'left', 'left', 'center', 'center', 'center', 'center'], size: 11,
        rows: kq.length ? kq.map(function (r, i) { return [String(i + 1), r.ho_ten || '', r.noi_dung || '', r.huy_chuong || '', r.thanh_tich || '', r.dang_cap || '', r.ky_luc || '']; }) : emptyRows(2, 7) }));
      blocks.push(P(['2. Nội dung phối hợp (đồng đội)'], { align: 'left', keepNext: true, after: 2 }));
      blocks.push(M.table({ head: [[{ text: 'TT' }, { text: 'NỘI DUNG THI ĐẤU' }, { text: 'HỌ & TÊN VĐV' }, { text: 'HUY CHƯƠNG' }, { text: 'THÀNH TÍCH' }, { text: 'ĐẲNG CẤP' }, { text: 'KỶ LỤC' }]],
        widths: [6, 17, 23, 15, 14, 12, 13], align: ['center', 'left', 'left', 'center', 'center', 'center', 'center'], size: 11,
        rows: dd.length ? dd.map(function (r, i) { return [String(i + 1), r.noi_dung || '', String(r.ho_ten || '').split(/\s*[,;]\s*/).filter(Boolean).join('\n'), r.huy_chuong || '', r.thanh_tich || '', r.dang_cap || '', r.ky_luc || '']; }) : emptyRows(2, 7) }));
      blocks.push(P([B('III. Đánh giá:')], { align: 'left', keepNext: true }));
      [['1/ Nhận định chuyên môn (cho từng vận động viên):', d.dg1], ['2/ Nhận định về kỹ chiến thuật, thể lực, tâm lý, tác phong:', d.dg2], ['3/ Công tác tổ chức giải (điều kiện sân bãi, trọng tài, …):', d.dg3], ['4/ Đề xuất, kiến nghị:', d.dg4]].forEach(function (x) {
        blocks.push(P([x[0]], { keepNext: true, after: 2 }));
        const lines = String(x[1] || '').split('\n').map(function (s) { return s.trim(); }).filter(Boolean);
        if (lines.length) lines.forEach(function (l) { blocks.push(P([l])); });
        else blocks.push(P([F('', '…………………………………………………………')]));
      });
      blocks.push(M.sign([[{ lines: [S.phongQLHLTat] }, { pre: placeDate(d, S), lines: ['TM. BAN HUẤN LUYỆN', { text: 'Huấn luyện viên', b: false }], name: [d.ten_hlv || ' '] }]]));
      return {
        formCode: 'M13',
        header: { left: orgPhong(S) },
        blocks: blocks,
        notes: [NOTE_1, '(2) Báo cáo của Ban huấn luyện đội tuyển không ghi số. Phòng QLHL&CTCT nhận báo cáo và ký xác nhận.', NOTE_END]
      };
    }
  });

  /* ================= M14 — Phúc đáp gửi HLV, VĐV tập huấn ================= */
  T.push({
    id: 'M14', code: 'M14', qdImport: { fields: ['doi_tuyen', 'tu_ngay', 'den_ngay'], people: 'ds', peopleDefault: false }, category: 'Công văn', target: 'Phòng QLHL&CTCT', approver: 'Ban Giám đốc ký',
    title: 'Công văn phúc đáp địa phương gửi HLV, VĐV tập huấn',
    description: 'Đồng ý tiếp nhận HLV, VĐV địa phương gửi tập huấn tại Trung tâm theo công văn đề nghị và ý kiến của Ban huấn luyện.',
    fields: [
      { group: 'Công văn đến' },
      { key: 'kinh_gui', label: 'Kính gửi (đơn vị gửi tập huấn)', type: 'so', required: true, placeholder: 'VD: Sở Văn hóa, Thể thao và Du lịch tỉnh Đồng Tháp' },
      { key: 'so_cv_den', label: 'Số công văn đến', type: 'text', required: true, half: true, placeholder: 'VD: 210/SVHTTDL-TDTT' },
      { key: 'ngay_cv_den', label: 'Ngày công văn đến', type: 'date', required: true, half: true },
      { key: 'don_vi_gui', label: 'Cơ quan ban hành công văn đến', type: 'so', placeholder: 'Để trống nếu trùng “Kính gửi”', auto: function (d) { return d.kinh_gui; } },
      { key: 'don_vi', label: 'Tên đơn vị gửi tập huấn (ghi trong nội dung, danh sách)', type: 'unit', required: true, placeholder: 'VD: tỉnh Đồng Tháp' },
      { group: 'Nội dung tiếp nhận' },
      fTeam,
      { key: 'tu_ngay', label: 'Tập huấn từ ngày', type: 'date', required: true, half: true },
      { key: 'den_ngay', label: 'Đến ngày', type: 'date', required: true, half: true },
      { key: 'ds', label: 'Danh sách HLV, VĐV (kèm theo)', type: 'people', required: true, columns: [
        { key: 'ho_ten', label: 'Họ và tên', type: 'text', w: 46 },
        { key: 'chuc_danh', label: 'Chức danh', type: 'text', list: ['HLV', 'VĐV'], w: 24 },
        { key: 'ghi_chu', label: 'Ghi chú', type: 'text', w: 30 }
      ] },
      { group: 'Ban hành' },
      { key: 'vv', label: 'Trích yếu (V/v)', type: 'text', placeholder: 'Tự động', auto: function (d) { return 'tiếp nhận HLV, VĐV ' + (d.don_vi || '…') + ' gửi tập huấn'; } },
      fSoVT
    ],
    sample: { kinh_gui: 'Sở Văn hóa, Thể thao và Du lịch tỉnh Đồng Tháp', so_cv_den: '210/SVHTTDL-TDTT', don_vi: 'tỉnh Đồng Tháp', doi_tuyen: 'Bơi lội trẻ', ds: [{ ho_ten: 'Lê Văn A', chuc_danh: 'HLV' }, { ho_ten: 'Trần Thị B', chuc_danh: 'VĐV' }] },
    fileName: function (d) { return 'CV phuc dap gui tap huan - ' + (d.don_vi || ''); },
    build: function (d, S) {
      const list = people(d), c = countRoles(list);
      const blocks = [
        M.kinhGui([[F(d.kinh_gui), '.']]),
        P(['Trung tâm Huấn luyện thể thao quốc gia nhận được Công văn số ', F(d.so_cv_den, '…/…'), ' ngày ', FS(d.ngay_cv_den), ' của ', F(d.don_vi_gui), ' về việc gửi HLV, VĐV ', team(d), ' tập huấn tại Trung tâm Huấn luyện thể thao quốc gia;']),
        P(['Căn cứ ' + endDot(S.canCu1115) + ';']),
        P(['Căn cứ ý kiến đề xuất của Ban huấn luyện đội tuyển ', team(d), ' quốc gia về việc tiếp nhận HLV, VĐV địa phương gửi tập huấn năm ' + (U.year(d.tu_ngay) || yr(d)) + '.']),
        P(['Trung tâm Huấn luyện thể thao quốc gia có ý kiến như sau:']),
        P(['Đồng ý tiếp nhận ', list.length ? withNum(c.hlv) : F('', '…'), ' HLV và ', list.length ? withNum(c.vdv) : F('', '…'), ' VĐV đội ', team(d), ' quốc gia đơn vị ', F(d.don_vi), ' gửi tập huấn từ ngày ', FS(d.tu_ngay), ' – ', FS(d.den_ngay), ' (danh sách kèm theo).']),
        P(['Đề nghị địa phương liên hệ ' + endDot(S.lienHe) + ' để được hỗ trợ thực hiện các thủ tục có liên quan đến công tác tiếp nhận và phối hợp quản lý HLV, VĐV gửi tập huấn.']),
        P(['Trân trọng./.']),
        M.closing([['- Như trên;'], ['- Các phòng, ban trực thuộc Trung tâm;'], ['- BHL đội tuyển ', team(d), ';'], luu(S, d)], signer(S, d)),
        M.pageBreak(),
        M.appendixTitle([['DANH SÁCH HLV, VĐV ĐƠN VỊ ', { text: d.don_vi ? U.upper(d.don_vi) : '……', miss: !d.don_vi }, ' GỬI TẬP HUẤN NĂM ' + (U.year(d.tu_ngay) || yr(d))]],
          ['(Kèm theo Công văn số ', F(d.so_vb, SO_PH), '/' + S.khCV + ' ', NVT(), '\ncủa ' + S.tenTrungTam + ')']),
        M.table({ head: [[{ text: 'TT' }, { text: 'Họ và tên' }, { text: 'Chức danh' }, { text: 'Ghi chú' }]], widths: [10, 45, 22, 23], align: ['center', 'left', 'center', 'left'],
          rows: list.length ? list.map(function (p, i) { return [String(i + 1), p.ho_ten || '', p.chuc_danh || '', p.ghi_chu || '']; }) : emptyRows(5, 4) })
      ];
      return {
        formCode: 'M14',
        header: { left: orgCenter(S), number: number(d, S.khCV, 2), vv: ['V/v ', F(d.vv)], date: placeDateVT(S) },
        blocks: blocks,
        notes: [NOTE_1, NOTE_CV, NOTE_END]
      };
    },
    check: function (d) {
      const n = U.daysInclusive(d.tu_ngay, d.den_ngay);
      return (n != null && n < 1) ? [{ level: 'error', msg: '“Đến ngày” phải sau hoặc bằng “Từ ngày”.' }] : [];
    }
  });

  /* ================= M15 — Tờ trình thôi tập huấn gửi Cục (mẫu cũ, giữ lại) ================= */
  const peopleStop = { key: 'ds', label: 'HLV, VĐV thôi tập huấn', type: 'people', required: true, columns: [
    { key: 'vai_tro', label: 'Vai trò', type: 'select', options: ['VĐV', 'HLV'], w: 14 },
    { key: 'ho_ten', label: 'Họ và tên', type: 'text', w: 34 },
    { key: 'nam_sinh', label: 'Năm sinh', type: 'year', w: 14 },
    { key: 'don_vi', label: 'Đơn vị', type: 'unit', w: 38 },
    { key: 'ly_do', label: 'Lý do thôi tập huấn', type: 'text', w: 0, wide: true }
  ] };
  function personLine(p, withReason) {
    let s = p.ho_ten || '……';
    const extra = [];
    if (p.nam_sinh) extra.push('sinh năm ' + p.nam_sinh);
    if (p.don_vi) extra.push('đơn vị: ' + p.don_vi);
    if (extra.length) s += ', ' + extra.join(', ');
    if (withReason && p.ly_do) s += '; lý do: ' + endDot(p.ly_do);
    return s;
  }
  T.push({
    id: 'M15', code: 'M15', category: 'Tờ trình', target: 'Trung tâm HLTTQG', approver: 'Lãnh đạo Cục TDTT',
    title: 'Tờ trình thôi tập huấn HLV, VĐV (gửi Cục TDTT)',
    description: 'Trung tâm trình Lãnh đạo Cục TDTT, Phòng Thể thao thành tích cao phê duyệt cho thôi tập huấn HLV/VĐV.',
    fields: [
      { group: 'Thông tin chung' },
      fTeam, fQd[0], fQd[1],
      { key: 'nguon', label: 'Trường hợp thôi tập huấn', type: 'radio', default: 'bhl', options: [
        { value: 'bhl', label: 'Ban huấn luyện đề xuất (vi phạm nội quy / không đáp ứng chuyên môn)' },
        { value: 'diaphuong', label: 'Địa phương có công văn xin thôi / rút về' },
        { value: 'kyluat', label: 'Trung tâm xử lý kỷ luật theo quy định' },
        { value: 'khac', label: 'Trường hợp khác (tự điền)' }
      ] },
      { key: 'nguon_khac', label: 'Căn cứ / trường hợp khác', type: 'textarea', required: true, placeholder: 'VD: Đơn xin thôi tập huấn của vận động viên … ngày …', help: 'Ghi thành một dòng “Căn cứ …;” trong tờ trình.', showIf: function (d) { return d.nguon === 'khac'; } },
      { group: 'Căn cứ' },
      { key: 'cv_so', label: 'Số công văn địa phương', type: 'text', required: true, half: true, placeholder: 'VD: 210/SVHTTDL-TDTT', showIf: function (d) { return d.nguon === 'diaphuong'; } },
      { key: 'cv_ngay', label: 'Ngày công văn', type: 'date', required: true, half: true, showIf: function (d) { return d.nguon === 'diaphuong'; } },
      { key: 'cv_cua', label: 'Cơ quan ban hành công văn', type: 'so', required: true, showIf: function (d) { return d.nguon === 'diaphuong'; } },
      { key: 'cv_ve_viec', label: 'Công văn về việc', type: 'text', required: true, placeholder: 'VD: xin cho vận động viên thôi tập huấn', showIf: function (d) { return d.nguon === 'diaphuong'; } },
      { key: 'ttr_so', label: 'Số Tờ trình của Ban huấn luyện', type: 'docno', suffix: '/TTr-BHL', half: true, placeholder: 'VD: 08', requiredIf: function (d) { return d.nguon !== 'kyluat'; } },
      { key: 'ttr_ngay', label: 'Ngày Tờ trình BHL', type: 'date', half: true, requiredIf: function (d) { return d.nguon !== 'kyluat'; } },
      { key: 'ttr_ve_viec', label: 'Tờ trình BHL về việc', type: 'text', placeholder: 'VD: đề nghị cho thôi tập huấn vận động viên', requiredIf: function (d) { return d.nguon !== 'kyluat'; } },
      { group: 'Nội dung' },
      peopleStop,
      { key: 'tu_ngay', label: 'Thôi tập huấn từ ngày', type: 'date', required: true },
      fSoVT
    ],
    sample: { doi_tuyen: 'Judo', so_qd: '125', nguon: 'bhl', ttr_so: '08', ttr_ve_viec: 'đề nghị cho thôi tập huấn vận động viên', ds: [{ vai_tro: 'VĐV', ho_ten: 'Nguyễn Văn Nam', nam_sinh: '2004', don_vi: 'TP. Hồ Chí Minh', ly_do: 'Không đáp ứng yêu cầu chuyên môn' }] },
    fileName: function (d) { return 'To trinh thoi tap huan - ' + (d.doi_tuyen || ''); },
    build: function (d, S) {
      const list = people(d), dt = doiTuong(list), nguon = d.nguon || 'bhl';
      const blocks = [
        M.title('TỜ TRÌNH', [['Về việc thôi tập huấn ' + dt.full], ['đội tuyển ', team(d), ' quốc gia năm ' + yr(d)]], { rule: true }),
        M.kinhGui([['- Lãnh đạo Cục Thể dục thể thao Việt Nam;'], ['- Phòng Thể thao thành tích cao.']]),
        P(['Căn cứ ' + endDot(S.canCu18) + ';'])
      ];
      if (nguon === 'bhl') blocks.push(P(['Căn cứ ' + endDot(S.canCu282) + ';', N(2)]));
      blocks.push(qdTapHuan(d, { cucTruong: true, taiTT: true }));
      if (nguon === 'khac') blocks.push(P(['Căn cứ ', Fd(String(d.nguon_khac || '').replace(/^căn cứ\s+/i, '')), ';']));
      if (nguon === 'diaphuong') blocks.push(P(['Căn cứ Công văn số ', F(d.cv_so, '……'), ' ', FD(d.cv_ngay), ' của ', F(d.cv_cua), ' về việc ', Fd(d.cv_ve_viec), ';', N(3)]));
      if (nguon !== 'kyluat' || d.ttr_so) blocks.push(P(['Căn cứ Tờ trình số ', docNo(d.ttr_so, '/TTr-BHL'), ' ', FD(d.ttr_ngay), ' của Ban huấn luyện đội tuyển ', team(d), ' về việc ', Fd(d.ttr_ve_viec), ';', N(4)]));
      blocks.push(P(['Trung tâm Huấn luyện thể thao quốc gia kính trình Lãnh đạo Cục Thể dục thể thao Việt Nam, Phòng Thể thao thành tích cao xem xét và phê duyệt cho thôi tập huấn đối với ' + dt.full + ' có tên sau' + (list.length >= 4 ? ' (danh sách kèm theo):' : ':'), N(5)]));
      if (list.length && list.length < 4) {
        const h = list.filter(isHLV), v = list.filter(function (p) { return !isHLV(p); });
        let i = 1;
        [['Huấn luyện viên', h], ['Vận động viên', v]].forEach(function (g) {
          if (!g[1].length) return;
          if (g[1].length === 1) blocks.push(P([(i++) + '. ' + g[0] + ': ' + personLine(g[1][0], true) + '.']));
          else {
            blocks.push(P([(i++) + '. ' + g[0] + ':'], { after: 2 }));
            g[1].forEach(function (p, k) { blocks.push(P(['- ' + personLine(p, true) + (k === g[1].length - 1 ? '.' : ';')], { after: 2 })); });
          }
        });
      } else if (!list.length) blocks.push(P(['1. Huấn luyện viên/Vận động viên: ', F('', '………………………')]));
      blocks.push(
        P(['Thời gian thôi tập huấn: Từ ', FD(d.tu_ngay), '.']),
        P(['Trân trọng./.']),
        M.closing([['- Như trên;'], luu(S, d)], signer(S, d))
      );
      if (list.length >= 4) {
        blocks.push(M.pageBreak());
        blocks.push(M.appendixTitle([['DANH SÁCH ' + U.upper(dt.full) + ' THÔI TẬP HUẤN'], ['ĐỘI TUYỂN ' + TEAM(d) + ' QUỐC GIA NĂM ' + yr(d)]],
          ['(Kèm theo Tờ trình số: ', F(d.so_vb, SO_PH), '/' + S.khTTrTT + ' ', NVT(), ' của ' + S.tenTrungTam + ')']));
        blocks.push(M.table({ head: [[{ text: 'STT' }, { text: 'Họ và tên' }, { text: 'Năm sinh' }, { text: 'Đơn vị' }, { text: 'Chức danh' }, { text: 'Lý do thôi tập huấn' }]],
          widths: [7, 24, 11, 20, 12, 26], align: ['center', 'left', 'center', 'left', 'center', 'left'],
          rows: list.map(function (p, i) { return [String(i + 1), p.ho_ten || '', p.nam_sinh || '', p.don_vi || '', p.vai_tro || '', p.ly_do || '']; }) }));
      }
      return {
        formCode: 'M15',
        header: { left: orgCenter(S), number: number(d, S.khTTrTT), date: placeDateVT(S) },
        blocks: blocks,
        notes: [NOTE_1,
          '(2) Nếu xuất phát từ đề xuất của Ban huấn luyện (VĐV vi phạm nội quy; không đáp ứng yêu cầu chuyên môn) thì bắt buộc có căn cứ Quyết định 282 (nếu có công văn của địa phương xin rút về thì không sử dụng căn cứ 282).',
          '(3) Trường hợp địa phương có Công văn xin thôi tập huấn hoặc Công văn rút VĐV về làm nhiệm vụ nhưng thời gian quá dài thì bắt buộc có căn cứ Công văn của địa phương.',
          '(4) Phần bắt buộc: các trường hợp thôi tập huấn đều xuất phát từ Tờ trình của Ban huấn luyện (trừ trường hợp Trung tâm xử lý kỷ luật HLV, VĐV theo quy định hiện hành).',
          '(5) Trường hợp thôi tập huấn từ 04 người trở lên thì lập danh sách đính kèm (phần mềm tự lập).', NOTE_END]
      };
    }
  });

  /* ================= M16 — Biên bản nhắc nhở / vụ việc (mẫu cũ, giữ lại) ================= */
  function hm(t) { const m = String(t || '').match(/^(\d{1,2}):(\d{2})/); return m ? [U.pad2(+m[1]), m[2]] : null; }
  T.push({
    id: 'M16', code: 'M16', category: 'Biên bản', target: 'Phòng QLHL&CTCT', approver: 'Các bên ký',
    title: 'Biên bản nhắc nhở / vụ việc vi phạm nội quy',
    description: 'Lập biên bản nhắc nhở VĐV, HLV vi phạm nội quy, quy chế. Mẫu 17A: có BHL chứng kiến; 17B: vụ việc chung.',
    fields: [
      { group: 'Loại biên bản' },
      { key: 'loai', label: 'Mẫu', type: 'radio', default: '17A', options: [{ value: '17A', label: '17A – Ban huấn luyện chứng kiến (VĐV vi phạm)' }, { value: '17B', label: '17B – Vụ việc chung (người chứng kiến)' }] },
      { key: 'noi_dung', label: 'Nội dung nhắc nhở / vi phạm', type: 'text', required: true, placeholder: 'VD: Không chào cờ đầu tuần' },
      { group: 'Thời gian, địa điểm' },
      { key: 'ngay_vb', label: 'Ngày lập', type: 'date', required: true, defaultToday: true, half: true },
      { key: 'gio_bd', label: 'Giờ bắt đầu', type: 'time', required: true, half: true },
      { key: 'dia_diem', label: 'Địa điểm', type: 'text', required: true, default: 'Cơ sở Thủ Đức', half: true },
      { key: 'gio_kt', label: 'Giờ kết thúc', type: 'time', required: true, half: true },
      { group: 'Thành phần' },
      { key: 'nguoi_lap', label: 'Người lập biên bản', type: 'text', required: true, half: true },
      { key: 'cd_lap', label: 'Chức danh', type: 'text', required: true, half: true, default: 'Chuyên viên Phòng QLHL&CTCT' },
      { key: 'nguoi_ck', label: 'Người chứng kiến / đại diện BHL', type: 'text', required: true, half: true },
      { key: 'cd_ck', label: 'Chức danh', type: 'text', required: true, half: true, placeholder: 'VD: HLV trưởng đội tuyển …' },
      { key: 'nguoi_vp', label: 'Người bị nhắc nhở / liên quan', type: 'text', required: true, half: true },
      { key: 'cd_vp', label: 'Chức danh', type: 'text', required: true, half: true, placeholder: 'VD: VĐV đội tuyển …' },
      { group: 'Kết luận' },
      { key: 'yeu_cau', label: 'Yêu cầu', type: 'textarea', required: true, default: 'Nghiêm túc kiểm điểm, chấp hành nghiêm nội quy, quy chế của Trung tâm; không tái phạm.' },
      { key: 'so_ban', label: 'Số bản lập', type: 'text', default: '03', half: true },
      Object.assign({}, fSo, { half: true })
    ],
    sample: { noi_dung: 'Không chào cờ đầu tuần', gio_bd: '08:30', gio_kt: '09:00', nguoi_lap: 'Võ Quốc Thắng', nguoi_ck: 'Trần Văn Mạnh', cd_ck: 'HLV trưởng đội tuyển Điền kinh', nguoi_vp: 'Nguyễn Văn Minh', cd_vp: 'VĐV đội tuyển Điền kinh' },
    fileName: function (d) { return 'Bien ban nhac nho - ' + (d.nguoi_vp || ''); },
    build: function (d, S) {
      const A = (d.loai || '17A') !== '17B';
      const a = hm(d.gio_bd), b = hm(d.gio_kt);
      const blocks = [
        M.title('BIÊN BẢN NHẮC NHỞ', [[{ text: 'Về việc thực hiện nội quy, quy chế của ' + S.tenTrungTam, b: true }]], { rule: true }),
        P([B('Nội dung nhắc nhở: '), Fd(d.noi_dung), '.', N(3)]),
        P(['Hôm nay, vào lúc ', a ? a[0] : F('', '……'), ' giờ ', a ? a[1] : F('', '……'), ', ', FD(d.ngay_vb), '.']),
        P(['Tại: ', Fd(d.dia_diem), '.']),
        P([B('Người lập biên bản:')], { after: 2, keepNext: true }),
        P(['Ông (bà): ', F(d.nguoi_lap), '; Chức danh: ', Fd(d.cd_lap), '.']),
        P([B(A ? 'Ban huấn luyện đại diện chứng kiến:' : 'Người chứng kiến:')], { after: 2, keepNext: true }),
        P(['Ông (bà): ', F(d.nguoi_ck), '; Chức danh: ', Fd(d.cd_ck), '.']),
        P([B(A ? 'Người bị nhắc nhở:' : 'Người liên quan đến vụ việc:')], { after: 2, keepNext: true }),
        P(['Ông (bà): ', F(d.nguoi_vp), '; Chức danh: ', Fd(d.cd_vp), '.']),
        P([B('Yêu cầu:')], { after: 2, keepNext: true }),
        P([Fd(d.yeu_cau, '…………………………………………'), '.']),
        P(['Biên bản được lập thành ', F(d.so_ban, '……'), ' bản.']),
        P(['Biên bản kết thúc vào lúc ', b ? b[0] : F('', '……'), ' giờ ', b ? b[1] : F('', '……'), ' cùng ngày, mọi người có tên trên xác nhận sự việc và cùng ký tên dưới đây.']),
        M.sign([[cell(A ? 'BAN HUẤN LUYỆN' : 'NGƯỜI CHỨNG KIẾN', d.nguoi_ck || ' '), cell(A ? 'NGƯỜI ĐƯỢC NHẮC NHỞ' : 'NGƯỜI LIÊN QUAN', d.nguoi_vp || ' '), cell('NGƯỜI LẬP BIÊN BẢN', d.nguoi_lap || ' ')]])
      ];
      return {
        formCode: 'M16' + (A ? 'A' : 'B'),
        header: { left: orgPhong(S), number: number(d, S.khBB, 2), date: placeDate(d, S) },
        blocks: blocks,
        notes: [NOTE_1, '(2) Số, ký hiệu biên bản: để trống phần số, Văn thư cấp khi ban hành; ký hiệu “BB-QLHL” = Biên bản do Phòng Quản lý huấn luyện và Công tác chính trị lập.', '(3) Nội dung nhắc nhở, địa điểm thay theo vụ việc thực tế.', NOTE_END]
      };
    },
    check: function (d) {
      const a = hm(d.gio_bd), b = hm(d.gio_kt);
      if (a && b && (+b[0] * 60 + +b[1]) <= (+a[0] * 60 + +a[1])) return [{ level: 'error', msg: 'Giờ kết thúc phải sau giờ bắt đầu.' }];
      return [];
    }
  });

  /* ================= PHÒNG QUẢN LÝ CÔNG TRÌNH, THIẾT BỊ: QT01 – QT05 =================
     (tách từ file "Mẫu biểu mới áp dụng từ 17-11"; file Word gốc từng mẫu nằm trong thư mục forms/qlct-tb) */
  function orgQHNS(S) {
    return { left: orgCenter(S), leftAfter: [{ text: 'Mã QHNS: ' + S.maQHNS }] };
  }
  function orgTTPhong(S, phong) {
    return S.donVi.split('\n').map(function (t) { return { text: t }; }).concat([{ text: phong, b: true }]);
  }
  const fPerson = [
    { key: 'ho_ten', label: 'Họ và tên người đề nghị', type: 'text', required: true, half: true },
    { key: 'chuc_vu', label: 'Chức vụ', type: 'text', required: true, half: true },
    { key: 'phong_ban', label: 'Phòng, Ban', type: 'text', required: true, list: 'phong' }
  ];
  function numCell(v) { const n = parseMoney(v); return n ? money(n) : (String(v || '').trim()); }
  function sumOf(list, key) { return list.reduce(function (a, r) { return a + parseMoney(r[key]); }, 0); }
  function personLines(list) {
    if (!list.length) return [P(['1. Ông/Bà: ', F('', '…………………………'), '        Chức vụ: ', F('', '……………………')], { align: 'left', after: 2 })];
    return list.map(function (p, i) { return P([(i + 1) + '. ' + (p.xung_ho || 'Ông/Bà') + ': ' + (p.ho_ten || '……………') + '        Chức vụ: ' + (p.chuc_vu || '……………')], { align: 'left', after: 2 }); });
  }
  const memberCols = [
    { key: 'xung_ho', label: 'Ông/Bà', type: 'select', options: ['Ông', 'Bà'], w: 16 },
    { key: 'ho_ten', label: 'Họ và tên', type: 'text', w: 44 },
    { key: 'chuc_vu', label: 'Chức vụ', type: 'text', w: 40 }
  ];

  /* QT01 — Giấy đề xuất */
  T.push({
    id: 'QT01', code: 'QT01', category: 'Công trình, thiết bị', target: 'Các phòng, ban', approver: 'Ban Giám đốc',
    title: 'Giấy đề xuất (mua sắm, sửa chữa…)', original: 'forms/qlct-tb/QT01-Giay-de-xuat.docx',
    description: 'Mẫu QLCT,TB.QT01 — đề xuất Ban Giám đốc và Phòng Quản lý Công trình, thiết bị giải quyết công việc cụ thể (kèm bảng chi tiết).',
    fields: [{ group: 'Người đề nghị' }].concat(fPerson, [
      { group: 'Nội dung đề xuất' },
      { key: 'ds', label: 'Chi tiết', type: 'people', required: true, columns: [
        { key: 'noi_dung', label: 'Nội dung diễn giải', type: 'text', w: 100 },
        { key: 'quy_cach', label: 'Quy cách', type: 'text', w: 34 },
        { key: 'nuoc_sx', label: 'Nước sản xuất', type: 'text', w: 33 },
        { key: 'dvt', label: 'ĐVT', type: 'text', w: 16 },
        { key: 'so_luong', label: 'Số lượng', type: 'text', w: 17 },
        { key: 'ghi_chu', label: 'Ghi chú', type: 'text', w: 0, wide: true }
      ] },
      { key: 'ly_do', label: 'Lý do đề nghị', type: 'textarea', required: true },
      { group: 'Ngày' }, fNgay('Ngày đề xuất')
    ]),
    sample: { ho_ten: 'Nguyễn Văn A', chuc_vu: 'Chuyên viên', phong_ban: 'Phòng Quản lý huấn luyện và Công tác chính trị', ds: [{ noi_dung: 'Sửa máy lạnh phòng làm việc', quy_cach: '1,5 HP', nuoc_sx: 'Việt Nam', dvt: 'Cái', so_luong: '1' }], ly_do: 'Máy lạnh hư, không hoạt động.' },
    fileName: function (d) { return 'Giay de xuat - ' + (d.phong_ban || ''); },
    build: function (d, S) {
      const list = people(d);
      const blocks = [
        M.title('GIẤY ĐỀ XUẤT', [], { before: 6 }),
        M.kinhGui([['- Ban Giám đốc ' + S.tenTrungTam + ';'], ['- ' + S.phongCTTB + '.']]),
        P(['- Tôi tên là: ', F(d.ho_ten), '        Chức vụ: ', F(d.chuc_vu)], { align: 'left' }),
        P(['- Phòng, Ban: ', F(d.phong_ban)], { align: 'left' }),
        P(['- Nay tôi làm giấy đề nghị kính chuyển Ban Giám đốc ' + S.tenTrungTam + ' và các đơn vị phòng ban chức năng xem xét và giải quyết một số công việc cụ thể sau:']),
        M.table({ head: [[{ text: 'Số TT' }, { text: 'Nội dung diễn giải' }, { text: 'Quy cách' }, { text: 'Nước sản xuất' }, { text: 'ĐVT' }, { text: 'Số lượng' }, { text: 'Ghi chú' }]],
          widths: [7, 33, 14, 13, 8, 10, 15], align: ['center', 'left', 'left', 'left', 'center', 'center', 'left'], size: 12,
          rows: list.length ? list.map(function (r, i) { return [String(i + 1), r.noi_dung || '', r.quy_cach || '', r.nuoc_sx || '', r.dvt || '', r.so_luong || '', r.ghi_chu || '']; }) : emptyRows(5, 7) }),
        P(['Lý do đề nghị: ', Fd(d.ly_do, '…………………………………………………'), '.']),
        M.sign([[cell('BAN GIÁM ĐỐC'), cell('PHÒNG, BAN QUẢN LÝ'), cell(S.phongCTTBTat), { pre: placeDate(d, S), lines: ['NGƯỜI ĐỀ NGHỊ'], sub: ['(Ký và ghi rõ họ tên)'], name: [d.ho_ten || ' '] }]])
      ];
      return { formLabel: 'Mẫu QLCT,TB.QT01', header: orgQHNS(S), blocks: blocks, notes: [] };
    }
  });

  /* QT02 — Bảng dự trù kinh phí */
  T.push({
    id: 'QT02', code: 'QT02', category: 'Công trình, thiết bị', target: 'Các phòng, ban', approver: 'Giám đốc, Kế toán trưởng',
    title: 'Bảng dự trù kinh phí', original: 'forms/qlct-tb/QT02-Bang-du-tru-kinh-phi.docx',
    description: 'Mẫu QLCT,TB.QT02 — đề nghị Ban Giám đốc, Kế toán trưởng phê duyệt dự trù kinh phí; tự tính thành tiền, tổng cộng và đọc số tiền bằng chữ.',
    fields: [{ group: 'Người lập' }].concat(fPerson, [
      { group: 'Nội dung dự trù' },
      { key: 'noi_dung_de_nghi', label: 'Nội dung đề nghị cấp kinh phí', type: 'textarea', required: true },
      { key: 'ds', label: 'Chi tiết dự trù', type: 'people', required: true, columns: [
        { key: 'noi_dung', label: 'Nội dung thực hiện', type: 'text', w: 100 },
        { key: 'don_gia', label: 'Đơn giá (đồng)', type: 'text', w: 50 },
        { key: 'so_luong', label: 'Số lượng', type: 'text', w: 50 }
      ], help: 'Thành tiền = Đơn giá x Số lượng; phần mềm tự cộng và đọc bằng chữ.' },
      { group: 'Ngày' }, fNgay('Ngày lập')
    ]),
    sample: { ho_ten: 'Nguyễn Văn A', chuc_vu: 'Chuyên viên', phong_ban: 'Phòng Quản lý huấn luyện và Công tác chính trị', noi_dung_de_nghi: 'Mua văn phòng phẩm phục vụ công tác quản lý huấn luyện', ds: [{ noi_dung: 'Giấy A4', don_gia: '75000', so_luong: '10' }, { noi_dung: 'Mực in', don_gia: '350000', so_luong: '2' }] },
    fileName: function (d) { return 'Bang du tru kinh phi - ' + (d.phong_ban || ''); },
    build: function (d, S) {
      const list = people(d);
      let total = 0;
      const rows = list.map(function (r, i) {
        const tt = parseMoney(r.don_gia) * (Number(String(r.so_luong || '').replace(',', '.')) || 0);
        total += tt;
        return [String(i + 1), r.noi_dung || '', numCell(r.don_gia), r.so_luong || '', tt ? money(tt) : ''];
      });
      rows.push(['', [{ text: 'Tổng cộng kinh phí dự trù', b: true }], '', '', [{ text: total ? money(total) : '', b: true }]]);
      const blocks = [
        M.title('BẢNG DỰ TRÙ KINH PHÍ', [], { before: 6 }),
        M.kinhGui([['Ban Giám đốc ' + S.tenTrungTam + '.']]),
        P(['- Tôi tên là: ', F(d.ho_ten), '        Chức vụ: ', F(d.chuc_vu)], { align: 'left' }),
        P(['- Phòng, ban: ', F(d.phong_ban)], { align: 'left' }),
        P(['- Nội dung đề nghị cấp kinh phí: ', Fd(d.noi_dung_de_nghi), '.']),
        P(['- Để phục vụ cho công tác của Phòng, ban, kính đề nghị Ban Giám đốc, Kế toán trưởng xem xét phê duyệt dự trù kinh phí thực hiện như sau:']),
        M.table({ head: [[{ text: 'Số TT' }, { text: 'Nội dung thực hiện' }, { text: 'Đơn giá' }, { text: 'Số lượng' }, { text: 'Thành tiền (đồng)' }]],
          widths: [8, 44, 16, 12, 20], align: ['center', 'left', 'right', 'center', 'right'], size: 12, rows: list.length ? rows : emptyRows(5, 5) }),
        P(['Bằng chữ: ', total ? soThanhChu(total) + '.' : F('', '…………………………………………………')]),
        M.sign([[{ lines: ['GIÁM ĐỐC'] }, cell(S.phongCTTBTat), cell('KẾ TOÁN TRƯỞNG'), { pre: placeDate(d, S), lines: ['NGƯỜI LẬP'], sub: ['(Ký và ghi rõ họ tên)'], name: [d.ho_ten || ' '] }]])
      ];
      return { formLabel: 'Mẫu QLCT,TB.QT02', header: orgQHNS(S), blocks: blocks, notes: [] };
    }
  });

  /* QT03 — Biên bản giao nhận tài sản cố định */
  T.push({
    id: 'QT03', code: 'QT03', category: 'Công trình, thiết bị', target: 'Phòng QLCT,TB', approver: 'Đại diện hai bên ký',
    title: 'Biên bản giao nhận tài sản cố định', original: 'forms/qlct-tb/QT03-Bien-ban-giao-nhan-TSCD.docx',
    description: 'Mẫu QLCT,TB.QT03 — giao nhận tài sản cố định theo hợp đồng mua bán; kèm bảng tài sản và dụng cụ, phụ tùng kèm theo.',
    fields: [
      { group: 'Căn cứ' },
      { key: 'can_cu_de_xuat', label: 'Căn cứ theo đề xuất, tờ trình (ghi rõ)', type: 'text', placeholder: 'VD: Giấy đề xuất ngày … của Phòng …' },
      { key: 'so_hd', label: 'Số hợp đồng mua bán', type: 'docno', suffix: '/HĐMB', required: true, half: true, placeholder: 'VD: 12' },
      { key: 'ngay_hd', label: 'Ngày hợp đồng', type: 'date', required: true, half: true },
      { group: 'Đại diện bên A (Trung tâm)' },
      { key: 'ben_a', label: 'Thành viên bên A', type: 'people', required: true, columns: memberCols },
      { group: 'Đại diện bên B' },
      { key: 'ten_ben_b', label: 'Tên đơn vị bên B', type: 'text', required: true },
      { key: 'ben_b', label: 'Thành viên bên B', type: 'people', required: true, columns: memberCols },
      { group: 'Tài sản giao nhận' },
      { key: 'ds', label: 'Tài sản cố định', type: 'people', required: true, columns: [
        { key: 'ten', label: 'Tên, ký hiệu, quy cách, số hiệu, nước SX, năm SX', type: 'text', w: 100 },
        { key: 'nam_sd', label: 'Năm đưa vào sử dụng', type: 'text', w: 25 },
        { key: 'cong_suat', label: 'Công suất (diện tích)', type: 'text', w: 25 },
        { key: 'nguyen_gia', label: 'Nguyên giá (đồng)', type: 'text', w: 25 },
        { key: 'ghi_chu', label: 'Ghi chú', type: 'text', w: 25 }
      ] },
      { key: 'phu_tung', label: 'Dụng cụ, phụ tùng kèm theo', type: 'people', columns: [
        { key: 'ten', label: 'Tên, quy cách dụng cụ, phụ tùng', type: 'text', w: 100 },
        { key: 'dvt', label: 'Đơn vị tính', type: 'text', w: 33 },
        { key: 'so_luong', label: 'Số lượng', type: 'text', w: 33 },
        { key: 'gia_tri', label: 'Giá trị (đồng)', type: 'text', w: 34 }
      ] },
      { group: 'Thành viên bên A tham gia' },
      { key: 'tv_qlct', label: 'Phòng QLCT, TB', type: 'text', half: true },
      { key: 'tv_ketoan', label: 'Kế toán vật tư, tài sản', type: 'text', half: true },
      { key: 'tv_thukho', label: 'Thủ kho', type: 'text', half: true },
      { key: 'tv_dvsd', label: 'Đơn vị sử dụng', type: 'text', half: true },
      fNgay('Ngày giao nhận')
    ],
    sample: { so_hd: '12', ten_ben_b: 'Công ty TNHH Thiết bị thể thao ABC', ben_a: [{ xung_ho: 'Bà', ho_ten: 'Nguyễn Thị A', chuc_vu: 'Trưởng phòng QLCT, TB' }], ben_b: [{ xung_ho: 'Ông', ho_ten: 'Trần Văn B', chuc_vu: 'Giám đốc' }], ds: [{ ten: 'Máy chạy bộ XYZ, Hàn Quốc, 2026', nam_sd: '2026', cong_suat: '3 HP', nguyen_gia: '85000000' }] },
    fileName: function (d) { return 'Bien ban giao nhan TSCD - ' + (d.ten_ben_b || ''); },
    build: function (d, S) {
      const ts = people(d), pt = people(d, 'phu_tung');
      const ngay = U.parseISO(d.ngay_vb);
      const blocks = [
        M.title('BIÊN BẢN GIAO NHẬN TÀI SẢN CỐ ĐỊNH', [[{ text: ngay ? 'Ngày ' + U.dayStr(ngay) + ' tháng ' + U.monthStr(ngay) + ' năm ' + ngay.getFullYear() : 'Ngày … tháng … năm ……', b: false, i: true }]], { before: 6 }),
        P(['- Căn cứ theo đề xuất, tờ trình của ', F(d.can_cu_de_xuat, '…………………………………'), ';']),
        P(['- Căn cứ theo hợp đồng mua bán số: ', docNo(d.so_hd, '/HĐMB'), ' ', FD(d.ngay_hd), ';']),
        P(['- Căn cứ tình hình thực hiện bàn giao.']),
        P([B('ĐẠI DIỆN BÊN A: ' + U.upper(S.tenTrungTam))], { align: 'left', keepNext: true })
      ].concat(personLines(people(d, 'ben_a'))).concat([
        P([B('ĐẠI DIỆN BÊN B: '), { text: d.ten_ben_b ? U.upper(d.ten_ben_b) : '…………………………………', b: true, miss: !d.ten_ben_b }], { align: 'left', keepNext: true, before: 4 })
      ]).concat(personLines(people(d, 'ben_b')));
      const rows = ts.map(function (r, i) { return [String(i + 1), r.ten || '', r.nam_sd || '', r.cong_suat || '', numCell(r.nguyen_gia), r.ghi_chu || '']; });
      const tong = sumOf(ts, 'nguyen_gia');
      blocks.push(M.table({ head: [[{ text: 'Số TT' }, { text: 'Tên, ký hiệu quy cách (cấp hạng), số hiệu, nước SX, năm SX' }, { text: 'Năm đưa vào sử dụng' }, { text: 'Công suất (diện tích)' }, { text: 'Nguyên giá' }, { text: 'Ghi chú' }], [{ text: 'A' }, { text: 'B' }, { text: '1' }, { text: '2' }, { text: '3' }, { text: 'C' }]],
        widths: [8, 38, 13, 13, 15, 13], align: ['center', 'left', 'center', 'center', 'right', 'left'], size: 12,
        rows: (ts.length ? rows : emptyRows(2, 6)).concat([['', [{ text: 'Cộng', b: true }], 'x', 'x', [{ text: tong ? money(tong) : '', b: true }], 'x']]) }));
      blocks.push(M.center([B('DỤNG CỤ, PHỤ TÙNG KÈM THEO')], { keepNext: true, before: 4 }));
      blocks.push(M.table({ head: [[{ text: 'Số TT' }, { text: 'Tên, quy cách dụng cụ, phụ tùng' }, { text: 'Đơn vị tính' }, { text: 'Số lượng' }, { text: 'Giá trị' }]],
        widths: [8, 46, 14, 14, 18], align: ['center', 'left', 'center', 'center', 'right'], size: 12,
        rows: pt.length ? pt.map(function (r, i) { return [String(i + 1), r.ten || '', r.dvt || '', r.so_luong || '', numCell(r.gia_tri)]; }) : emptyRows(2, 5) }));
      blocks.push(M.sign([[cell('ĐẠI DIỆN BÊN A'), cell('ĐẠI DIỆN BÊN B')]]));
      blocks.push(P([B('Các thành viên bên A tham gia')], { align: 'left', indent: false, keepNext: true }),
        P(['- Phòng QLCT, TB: ', F(d.tv_qlct, '…………………………')], { align: 'left', indent: false, after: 2 }),
        P(['- Kế toán vật tư, tài sản: ', F(d.tv_ketoan, '…………………………')], { align: 'left', indent: false, after: 2 }),
        P(['- Thủ kho: ', F(d.tv_thukho, '…………………………')], { align: 'left', indent: false, after: 2 }),
        P(['- Đơn vị sử dụng: ', F(d.tv_dvsd, '…………………………')], { align: 'left', indent: false, after: 2 }));
      return { formLabel: 'Mẫu số: QLCT,TB.03', header: Object.assign(orgQHNS(S), { date: placeDate(d, S) }), blocks: blocks, notes: [] };
    }
  });

  /* QT04 — Phiếu đề nghị điều chuyển tài sản */
  T.push({
    id: 'QT04', code: 'QT04', category: 'Công trình, thiết bị', target: 'Các phòng, ban', approver: 'Trưởng bộ phận',
    title: 'Phiếu đề nghị điều chuyển tài sản', original: 'forms/qlct-tb/QT04-Phieu-de-nghi-dieu-chuyen-tai-san.docx',
    description: 'Mẫu QLCT,TB.QT04 — phòng, ban đề nghị Phòng Quản lý Công trình, thiết bị điều chuyển tài sản.',
    fields: [
      { key: 'phong', label: 'Phòng/Ban đề nghị (VD: Quản lý huấn luyện và Công tác chính trị)', type: 'text', required: true },
      { key: 'ds', label: 'Tài sản cần điều chuyển', type: 'people', required: true, columns: [
        { key: 'ten', label: 'Tên thiết bị cần điều chuyển', type: 'text', w: 100 },
        { key: 'so_phong', label: 'Số phòng có tài sản', type: 'text', w: 50 },
        { key: 'tinh_trang', label: 'Tình trạng tài sản', type: 'text', w: 50 }
      ] },
      { key: 'thoi_han', label: 'Yêu cầu về thời gian hoàn thành', type: 'text', required: true },
      { key: 'nguoi_de_nghi', label: 'Người đề nghị', type: 'text', half: true },
      { key: 'truong_bp', label: 'Trưởng bộ phận', type: 'text', half: true },
      fNgay('Ngày đề nghị')
    ],
    sample: { phong: 'Quản lý huấn luyện và Công tác chính trị', ds: [{ ten: 'Bàn làm việc', so_phong: 'P.201', tinh_trang: 'Còn sử dụng tốt' }], thoi_han: 'Trước ngày 15/12/2026' },
    fileName: function (d) { return 'Phieu de nghi dieu chuyen tai san - ' + (d.phong || ''); },
    build: function (d, S) {
      const list = people(d);
      const ph = d.phong ? 'PHÒNG ' + U.upper(d.phong.replace(/^phòng\s+/i, '')) : 'PHÒNG ………………';
      const blocks = [
        M.title('PHIẾU ĐỀ NGHỊ ĐIỀU CHUYỂN TÀI SẢN', [], { before: 12 }),
        M.kinhGui([[S.phongCTTB + '.']]),
        P([{ text: ph, miss: !d.phong }, ' đề nghị được điều chuyển tài sản sau:']),
        M.table({ head: [[{ text: 'Số TT' }, { text: 'Tên thiết bị cần điều chuyển' }, { text: 'Số của phòng có tài sản cần điều chuyển' }, { text: 'Tình trạng tài sản' }]],
          widths: [9, 41, 25, 25], align: ['center', 'left', 'center', 'left'], size: 12,
          rows: list.length ? list.map(function (r, i) { return [String(i + 1), r.ten || '', r.so_phong || '', r.tinh_trang || '']; }) : emptyRows(4, 4) }),
        P(['Yêu cầu về thời gian hoàn thành: ', Fd(d.thoi_han, '……………………'), '.']),
        M.sign([[cell('TRƯỞNG BỘ PHẬN', d.truong_bp || ' '), cell('NGƯỜI ĐỀ NGHỊ', d.nguoi_de_nghi || ' ')]])
      ];
      return { formLabel: 'Mẫu QLCT,TB.QT04', header: { left: orgTTPhong(S, ph), date: placeDate(d, S) }, blocks: blocks, notes: [] };
    }
  });

  // Tổng số lượng bằng chữ, VD: "Năm (05) cái" (ghi kèm đơn vị khi các dòng cùng ĐVT)
  function slBangChu(list) {
    const n = list.reduce(function (a, r) { return a + (Number(String(r.sl || '').replace(',', '.')) || 0); }, 0);
    if (!n || n !== Math.floor(n)) return '';
    const units = Array.from(new Set(list.filter(function (r) { return r.sl; }).map(function (r) { return String(r.dvt || '').trim().toLowerCase(); })));
    return soThanhChu(n).replace(/ đồng$/, '') + ' (' + U.num2(n) + ')' + (units.length === 1 && units[0] ? ' ' + units[0] : '');
  }

  /* QT05 — Biên bản điều chuyển tài sản */
  T.push({
    id: 'QT05', code: 'QT05', category: 'Công trình, thiết bị', target: 'Phòng QLCT,TB', approver: 'Bên giao, bên nhận, Phòng QLCT,TB',
    title: 'Biên bản điều chuyển tài sản', original: 'forms/qlct-tb/QT05-Bien-ban-dieu-chuyen-tai-san.docx',
    description: 'Mẫu QLCT,TB.QT05 — Phòng Quản lý Công trình, thiết bị lập biên bản điều chuyển vật tư, thiết bị giữa các đơn vị; tự cộng số lượng và ghi bằng chữ.',
    fields: [
      { group: 'Bên giao' },
      { key: 'ben_giao', label: 'Đơn vị giao', type: 'text', required: true },
      { key: 'tv_giao', label: 'Đại diện bên giao', type: 'people', required: true, columns: memberCols },
      { group: 'Bên nhận' },
      { key: 'ben_nhan', label: 'Đơn vị nhận', type: 'text', required: true },
      { key: 'tv_nhan', label: 'Đại diện bên nhận', type: 'people', required: true, columns: memberCols },
      { group: 'Vật tư, thiết bị' },
      { key: 'ds', label: 'Danh mục', type: 'people', required: true, columns: [
        { key: 'ten', label: 'Tên vật tư, thiết bị', type: 'text', w: 60 },
        { key: 'ma_so', label: 'Mã số, tính năng, kỹ thuật', type: 'text', w: 40 },
        { key: 'dvt', label: 'ĐVT', type: 'text', w: 20 },
        { key: 'sl', label: 'SL', type: 'text', w: 20 },
        { key: 'tinh_trang', label: 'Tình trạng', type: 'text', w: 30 },
        { key: 'bao_hanh', label: 'Bảo hành', type: 'text', w: 15 },
        { key: 'ghi_chu', label: 'Ghi chú', type: 'text', w: 15 }
      ] },
      { key: 'bang_chu', label: 'Bằng chữ (tổng số lượng)', type: 'text', placeholder: 'Tự động theo dòng Tổng cộng', auto: function (d) { return slBangChu(people(d)); } },
      { key: 'yeu_cau', label: 'Các yêu cầu về thiết bị (mỗi dòng một ý)', type: 'textarea', default: 'Thiết bị đảm bảo' },
      { key: 'tinh_trang_bg', label: 'Tình trạng bàn giao, nghiệm thu', type: 'text', default: 'Thiết bị đáp ứng các yêu cầu trên' },
      { key: 'so_ban', label: 'Số bản lập', type: 'text', default: '04', half: true },
      fNgay('Ngày điều chuyển')
    ],
    sample: { ben_giao: 'Phòng Quản lý huấn luyện và Công tác chính trị', tv_giao: [{ xung_ho: 'Ông', ho_ten: 'Nguyễn Văn A', chuc_vu: 'Chuyên viên' }], ben_nhan: 'Phòng Hành chính - Tổng hợp', tv_nhan: [{ xung_ho: 'Bà', ho_ten: 'Trần Thị B', chuc_vu: 'Chuyên viên' }], ds: [{ ten: 'Máy in', ma_so: 'Canon LBP 2900', dvt: 'Cái', sl: '1', tinh_trang: 'Hoạt động tốt' }] },
    fileName: function (d) { return 'Bien ban dieu chuyen tai san'; },
    build: function (d, S) {
      const list = people(d);
      const yc = String(d.yeu_cau || '').split('\n').map(function (s) { return endDot(s); }).filter(Boolean);
      const tongSL = list.reduce(function (a, r) { return a + (Number(String(r.sl || '').replace(',', '.')) || 0); }, 0);
      const blocks = [
        M.title('BIÊN BẢN ĐIỀU CHUYỂN TÀI SẢN', [], { before: 12 }),
        P(['Hôm nay, ', FD(d.ngay_vb), ', tại ' + S.tenTrungTam + ', chúng tôi gồm:']),
        P([B('1. BÊN GIAO: '), { text: d.ben_giao || '……………………………', b: true, miss: !d.ben_giao }], { align: 'left', keepNext: true })
      ].concat(personLines(people(d, 'tv_giao')).map(function (p) { p.runs[0].text = p.runs[0].text.replace(/^\d+\. /, ''); return p; }))
        .concat([P([B('2. BÊN NHẬN: '), { text: d.ben_nhan || '……………………………', b: true, miss: !d.ben_nhan }], { align: 'left', keepNext: true, before: 4 })])
        .concat(personLines(people(d, 'tv_nhan')).map(function (p) { p.runs[0].text = p.runs[0].text.replace(/^\d+\. /, ''); return p; }))
        .concat([
          P(['Tiến hành kiểm tra và giao nhận thiết bị sau:'], { before: 4 }),
          M.table({ head: [[{ text: 'Số TT' }, { text: 'Tên vật tư, thiết bị' }, { text: 'Mã số, tính năng, kỹ thuật' }, { text: 'ĐVT' }, { text: 'SL' }, { text: 'Tình trạng thiết bị dụng cụ' }, { text: 'Bảo hành' }, { text: 'Ghi chú' }]],
            widths: [7, 21, 18, 8, 7, 17, 11, 11], align: ['center', 'left', 'left', 'center', 'center', 'left', 'center', 'left'], size: 11,
            rows: (list.length ? list.map(function (r, i) { return [String(i + 1), r.ten || '', r.ma_so || '', r.dvt || '', r.sl || '', r.tinh_trang || '', r.bao_hanh || '', r.ghi_chu || '']; }) : emptyRows(5, 8))
              .concat([['', [{ text: 'TỔNG CỘNG', b: true }], '', '', [{ text: tongSL ? String(tongSL) : '', b: true }], '', '', '']]) }),
          P(['Bằng chữ: ', F(d.bang_chu, '…………………………………………………'), d.bang_chu ? '.' : '']),
          P(['- Các yêu cầu về thiết bị:'], { after: 2 })
        ]);
      yc.forEach(function (s) { blocks.push(P(['+ ' + s + ';'], { after: 2 })); });
      blocks.push(
        P(['- Tình trạng bàn giao, nghiệm thu: ', Fd(d.tinh_trang_bg), ';']),
        P(['- Các bên cùng thống nhất với nội dung trên.']),
        P(['Biên bản điều chuyển vật tư, thiết bị được lập thành ', F(d.so_ban, '04'), ' bản có giá trị như nhau.']),
        M.sign([[cell('BÊN GIAO'), cell('BÊN NHẬN BÀN GIAO'), cell(S.phongCTTBTat)]])
      );
      return { formLabel: 'Mẫu QLCT,TB.QT05', header: { left: orgTTPhong(S, 'PHÒNG QUẢN LÝ CT, TB'), date: placeDate(d, S) }, blocks: blocks, notes: [] };
    }
  });

  /* ================= HỢP ĐỒNG LAO ĐỘNG: HĐ M1 – M8 ================= */
  // Đọc số tiền thành chữ (VD 14300000 -> "Mười bốn triệu ba trăm nghìn đồng")
  function soThanhChu(n) {
    n = Math.round(Number(n) || 0);
    if (!n) return 'Không đồng';
    const cs = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'];
    function ba(x, full) {
      const tr = Math.floor(x / 100), ch = Math.floor((x % 100) / 10), dv = x % 10;
      const out = [];
      if (full || tr) out.push(cs[tr] + ' trăm');
      if (ch > 1) { out.push(cs[ch] + ' mươi'); if (dv === 1) out.push('mốt'); else if (dv === 5) out.push('lăm'); else if (dv) out.push(cs[dv]); }
      else if (ch === 1) { out.push('mười'); if (dv === 5) out.push('lăm'); else if (dv) out.push(cs[dv]); }
      else if (dv) { if (full || tr) out.push('lẻ'); out.push(cs[dv]); }
      return out.join(' ');
    }
    const units = ['', ' nghìn', ' triệu', ' tỷ'];
    const groups = [];
    let x = n;
    while (x > 0) { groups.push(x % 1000); x = Math.floor(x / 1000); }
    const parts = [];
    for (let i = groups.length - 1; i >= 0; i--) {
      if (!groups[i]) continue;
      parts.push(ba(groups[i], i < groups.length - 1) + units[i % 4] + (i >= 4 ? ' tỷ' : ''));
    }
    const s = parts.join(' ').replace(/\s+/g, ' ').trim() + ' đồng';
    return s.charAt(0).toUpperCase() + s.slice(1);
  }
  function money(n) { return String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  function parseMoney(v) { return Number(String(v || '').replace(/[^\d]/g, '')) || 0; }

  const HD_COMMON_HLV = {
    dieu2: ['Thời gian làm việc: theo nội quy, quy chế làm việc của Trung tâm và theo kế hoạch huấn luyện năm đã được Trung tâm phê duyệt.',
      'Được trang bị dụng cụ, phương tiện, trang phục tập luyện và thi đấu theo mức phân bổ dự toán kinh phí được Trung tâm lập hàng năm.',
      'Phương tiện đi lại làm việc: Cá nhân tự túc.'],
    nghiaVu: ['Hoàn thành những nội dung đã cam kết trong hợp đồng lao động.',
      'Chấp hành sự phân công, điều động của tổ chức, nội quy kỷ luật lao động, an toàn lao động.',
      'Xây dựng kế hoạch, giáo án huấn luyện ngắn hạn, trung hạn và dài hạn (ngày, tuần, tháng, năm). Lập kế hoạch tập huấn, thi đấu giải, thi đấu giao hữu, đăng ký chỉ tiêu thành tích cụ thể trong mỗi lần tham dự giải.',
      'Tham gia đầy đủ các buổi họp chuyên môn của Phòng Quản lý huấn luyện và Công tác chính trị và Trung tâm. Báo cáo tình hình tập luyện của đội thường xuyên và hàng tuần cho Phòng Quản lý huấn luyện và Công tác chính trị.',
      'Phối hợp với Phòng Quản lý huấn luyện và Công tác chính trị, Ban quản sinh, quản lý tốt VĐV môn mình phụ trách, tổ chức sinh hoạt định kỳ, đột xuất; thường xuyên kiểm tra việc học văn hóa, luyện tập chuyên môn của vận động viên. Giáo dục đạo đức, ý thức tổ chức kỷ luật, chấp hành nội quy, quy chế của các VĐV.',
      'Quản lý tốt đội tuyển mỗi khi đi thi đấu, tập huấn. Tham mưu cho Phòng Quản lý huấn luyện và Công tác chính trị, Ban Giám đốc Trung tâm về kế hoạch phát triển đội, kế hoạch tuyển chọn, đào tạo và tìm kiếm VĐV tài năng, lập kế hoạch đề xuất VĐV tham dự các giải thi đấu cấp quốc gia, quốc tế.',
      'Những trường hợp khó khăn, trở ngại vượt khả năng xử lý phải báo cáo kịp thời cho Phòng Quản lý huấn luyện và Công tác chính trị, trường hợp đặc biệt báo cáo trực tiếp với Ban Giám đốc Trung tâm để có hướng giải quyết. HLV không được tự ý bỏ ngang công việc hoặc chuyển công tác khi chưa hết thời hạn hiệu lực của Hợp đồng.',
      'Có trách nhiệm bảo quản, bảo trì, giữ gìn trang thiết bị, dụng cụ tập luyện, thi đấu. Hết thời gian hợp đồng, phải có trách nhiệm bàn giao lại đầy đủ số tài sản, dụng cụ tập luyện thi đấu của đội tuyển được giao quản lý cho Trung tâm.',
      'Trong suốt thời gian thực hiện hợp đồng phải nghiêm túc chấp hành các quy định và quy chế làm việc của Trung tâm; chỉ được huấn luyện cho đội thể thao mà Trung tâm trực tiếp quản lý và chỉ đạo. Nếu chưa được sự đồng ý của Ban Giám đốc Trung tâm thì không được tham gia huấn luyện cho bất cứ đơn vị nào khác.',
      'Không tự ý viết hay cung cấp cho báo chí các thông tin như: các chỉ số tập luyện vận động viên, kế hoạch huấn luyện và dự báo thành tích cho vận động viên được giao huấn luyện. Trong thời gian tập huấn và thi đấu HLV chỉ được tiếp xúc với phóng viên hay cơ quan báo chí khi có sự đồng ý của Giám đốc Trung tâm.',
      'Thực hiện ký kết Hợp đồng hoặc Phụ lục hợp đồng lao động khi có sự thay đổi công việc hoặc điều chỉnh nội dung hợp đồng cho phù hợp với các quy định của cơ quan và pháp luật hiện hành.',
      'Trích nộp các khoản thuế thu nhập cá nhân (nếu có) theo quy định của Nhà nước.',
      'Bồi thường vi phạm và vật chất:'],
    boiThuong: ['Phải bồi thường một phần hay toàn bộ thiệt hại về vật chất trong trường hợp gây thiệt hại nghiêm trọng về tài sản và lợi ích của Trung tâm theo quy định của pháp luật lao động hiện hành.',
      'Phải có trách nhiệm quyết toán các khoản tài chính, thanh toán các khoản nợ có liên quan còn tồn đọng trước khi chấm dứt hợp đồng.'],
    ttNghiaVu: ['Bảo đảm việc làm và thực hiện đầy đủ những điều đã cam kết trong hợp đồng lao động.', 'Thanh toán đầy đủ, đúng thời hạn các chế độ và quyền lợi cho HLV.', 'Hoàn thiện đầy đủ thủ tục khi chấm dứt hợp đồng lao động với HLV.'],
    ttQuyen: ['Được điều hành HLV hoàn thành công việc theo hợp đồng đã ký kết (bố trí, điều chuyển, tạm ngừng việc).', 'Tạm hoãn, chấm dứt hợp đồng lao động, kỷ luật HLV theo quy định của pháp luật và nội quy cơ quan.', 'Được quyền đơn phương chấm dứt hợp đồng lao động theo quy định của Bộ luật Lao động hiện hành.']
  };
  function HD_VDV_NGHIAVU(S) {
    return ['VĐV phải có tinh thần tự giác, nghiêm túc trong học tập, tập luyện và thi đấu theo đúng giáo án, kế hoạch của Trung tâm, Ban huấn luyện đề ra.',
      'Phải đảm bảo việc học văn hóa, bồi dưỡng đạo đức kết hợp với tập luyện chuyên môn. Tự giác, tích cực, trung thực trong tập luyện và thi đấu, thẳng thắn đóng góp ý kiến xây dựng tập thể ngày càng vững mạnh.',
      'Bảo quản tốt công cụ, dụng cụ hay nơi ăn, ở, tập luyện và thi đấu không để hư hao, mất mát, gương mẫu trong sinh hoạt tập thể, không làm ảnh hưởng đến uy tín Ban huấn luyện và của Trung tâm.',
      'Trong suốt thời gian hợp đồng còn hiệu lực, VĐV không được tự ý bỏ, nghỉ tập luyện, tham gia thi đấu khi chưa được sự đồng ý bằng văn bản của Ban Giám đốc Trung tâm phê duyệt.',
      'Có mặt đúng giờ quy định tất cả các buổi họp, buổi tập, thi đấu. Nghỉ tập phải có lý do chính đáng và có đơn xin phép gửi trước 01 ngày cho Ban huấn luyện trình Phòng Quản lý huấn luyện và Công tác chính trị, Ban Giám đốc cho phép.',
      'Tuyệt đối thực hiện các chỉ dẫn về y tế do ' + S.phongNN + ' chỉ định. VĐV phải thực hiện việc kiểm tra sức khỏe và thể lực khi có yêu cầu. Trong vòng 24 giờ kể từ khi xảy ra chấn thương, đau ốm hay bất cứ vấn đề nào có nguy cơ làm giảm sút khả năng chuyên môn, VĐV phải thông báo cho Ban huấn luyện, Phòng ban chức năng, Ban Giám đốc của Trung tâm để có chỉ định xử lý, điều trị kịp thời.',
      'VĐV không được tự ý tham gia vào các hoạt động thể thao khác hay các hoạt động khác có tính chất nguy hiểm, dễ gây chấn thương. VĐV tự chịu trách nhiệm trong các trường hợp bị chấn thương, ốm đau do tập luyện hay tham gia các hoạt động thể thao khác không theo chỉ đạo của Ban huấn luyện, Phòng ban chức năng của Trung tâm.',
      'VĐV phải có nếp sống văn minh, lành mạnh; không được phép tham gia các hoạt động có tính chất cá độ, mê tín dị đoan, đánh bạc, mại dâm; không được sử dụng các loại ma túy, chất kích thích bị cấm, Doping và phải chịu kiểm tra đột xuất của Trung tâm.',
      'Không tự ý viết hay cung cấp cho báo chí các thông tin như: các chỉ số tập luyện cá nhân, đồng đội, ban huấn luyện và của Trung tâm trong và sau thời gian hợp đồng hết hiệu lực. Trong thời gian tập huấn và thi đấu VĐV chỉ được tiếp xúc với phóng viên hay cơ quan báo chí khi có sự đồng ý của Giám đốc Trung tâm.',
      'Trích nộp các khoản thuế thu nhập cá nhân (nếu có) theo quy định của Nhà nước.',
      'Bồi thường: VĐV đơn phương chấm dứt hợp đồng trước thời hạn không thuộc các trường hợp quy định tại ' + S.dieuLuatVDV + ' thì phải báo trước cho Ban huấn luyện và Trung tâm trước 05 ngày làm việc để hoàn tất các thủ tục pháp lý và hoàn trả toàn bộ trang thiết bị tập luyện và thi đấu Trung tâm đã cung cấp cho VĐV trong thời gian thực hiện hợp đồng.',
      'Hàng năm căn cứ vào kết quả thi đấu, năng lực chuyên môn, mức cống hiến, thành tích của VĐV trong năm và đề xuất của Ban huấn luyện làm căn cứ để Trung tâm báo cáo trình lãnh đạo Cục Thể dục thể thao Việt Nam khen thưởng theo quy định hiện hành.'];
  }
  const HD_VDV_TT = {
    nghiaVu: ['Thực hiện những quy định đã cam kết trong hợp đồng, tạo mọi điều kiện cho VĐV được tập huấn và thi đấu theo quy định về chức năng, nhiệm vụ của Trung tâm.',
      'Thanh toán đủ các chế độ, quyền lợi được hưởng của VĐV theo bản hợp đồng đã ký kết.',
      'Sắp xếp, bố trí học văn hóa cho các VĐV còn đang độ tuổi học văn hóa.',
      'Sắp xếp bố trí nơi ăn, nơi nghỉ cho VĐV tại Trung tâm, quản lý giờ giấc sinh hoạt, tập luyện, học văn hóa, tập luyện chuyên môn, tập huấn và thi đấu giải. Tổ chức sinh hoạt tập thể, sinh hoạt Đoàn, Đội theo các VĐV còn độ tuổi.'],
    quyen: ['Trung tâm có quyền trình tạm ngưng, chấm dứt hợp đồng khi VĐV có hành vi vi phạm nội quy, quy chế cơ quan, pháp luật và các khoản, điều khoản trong hợp đồng.',
      'Có quyền điều động VĐV đi tập huấn ngắn hạn hoặc dài hạn ở trong và ngoài nước theo quyết định của các cấp có thẩm quyền.',
      'Có quyền chấm dứt hợp đồng với VĐV khi xét thấy VĐV không đủ khả năng chuyên môn phục vụ theo yêu cầu tập luyện và thi đấu.',
      'Có quyền cắt, hạ chế độ hoặc kỷ luật nếu VĐV nghỉ tập luyện không có lý do chính đáng, vi phạm nội quy của Ban huấn luyện, hoặc nội quy của Trung tâm.'],
    chamDut: ['Thời hạn hợp đồng đã hết mà không gia hạn.', 'Hai bên thỏa thuận tại thời điểm chấm dứt hợp đồng trước khi hợp đồng hết hạn.', 'VĐV bị truy tố hình sự.', 'VĐV bị chết hoặc mất tích theo tuyên bố của Tòa án.']
  };

  function ageAt(birthISO, atISO) {
    const b = U.parseISO(birthISO), a = U.parseISO(atISO) || new Date();
    if (!b) return null;
    let y = a.getFullYear() - b.getFullYear();
    if (a.getMonth() < b.getMonth() || (a.getMonth() === b.getMonth() && a.getDate() < b.getDate())) y--;
    return y;
  }

  function contract(o) {
    const isH = o.kind === 'HLV';
    const tre = !!o.tre;
    const fields = [
      { group: 'Hợp đồng' },
      fTeam, fQd[0], fQd[1],
      { key: 'tu_ngay', label: 'Hợp đồng từ ngày', type: 'date', required: true, half: true },
      { key: 'den_ngay', label: 'Đến hết ngày', type: 'date', required: true, half: true },
      { key: 'muc_luong', label: 'Mức tiền/ngày (đồng)', type: 'text', placeholder: 'Theo Cài đặt', help: 'Theo Nghị định 349/2025/NĐ-CP (lấy mặc định trong Cài đặt). Chỉ sửa khi có thay đổi.', auto: function (d, S) { return S ? money(S[o.rateKey]) : ''; } },
      { group: isH ? 'Bên B — Huấn luyện viên' : 'Bên B — Vận động viên' }
    ];
    if (o.u15) fields.push(
      { key: 'nguoi_dd', label: 'Người đại diện pháp luật của VĐV', type: 'text', required: true, half: true },
      { key: 'quan_he', label: 'Là … của VĐV', type: 'text', required: true, half: true, placeholder: 'VD: Cha, Mẹ' }
    );
    fields.push(
      { key: 'ho_ten', label: isH ? 'Họ và tên HLV' : 'Họ và tên VĐV', type: 'text', required: true, half: true },
      { key: 'quoc_tich', label: 'Quốc tịch', type: 'text', default: 'Việt Nam', half: true },
      { key: 'ngay_sinh', label: 'Ngày sinh', type: 'date', required: true, half: true },
      { key: 'dan_toc', label: 'Dân tộc', type: 'text', default: 'Kinh', half: true }
    );
    if (isH) fields.push(
      { key: 'trinh_do', label: 'Trình độ bằng cấp', type: 'text', required: true },
      { key: 'van_bang', label: 'Các văn bằng chứng chỉ khác (nếu có)', type: 'text' }
    );
    fields.push(
      { key: 'dia_chi_tt', label: 'Địa chỉ thường trú', type: 'text', required: true },
      { key: 'noi_o', label: 'Nơi ở hiện nay', type: 'text', required: true },
      { key: 'cccd', label: 'CCCD số', type: 'text', required: true, half: true },
      { key: 'cccd_ngay', label: 'Ngày cấp', type: 'date', required: true, half: true },
      { key: 'cccd_noi', label: 'Nơi cấp', type: 'text', required: true, default: 'Bộ Công an' }
    );
    if (!o.u15) fields.push({ key: 'dien_thoai', label: 'Điện thoại liên lạc', type: 'text', required: true });
    if (isH) fields.push({ key: 'cong_viec', label: 'Công việc phải làm', type: 'text', auto: function (d) { return 'Huấn luyện đội tuyển ' + (d.doi_tuyen || '…') + (tre ? ' trẻ' : '') + ' quốc gia'; } });
    fields.push({ group: 'Ký hợp đồng' },
      { key: 'stt_ds', label: 'STT trong danh sách QĐ', type: 'text', half: true, placeholder: 'VD: 1', help: 'Dùng để tự đánh số hợp đồng: Số QĐ.STT.' },
      { key: 'so_vb', label: 'Số hợp đồng', type: 'text', half: true, placeholder: 'Tự động: Số QĐ.STT', auto: function (d) { const q = String(d.so_qd || '').replace(/\/.*$/, '').trim(); const n = String(d.stt_ds || '').trim(); return q && n ? q + '.' + n : ''; } },
      fNgay('Ngày ký hợp đồng'));

    T.push({
      id: o.id, code: o.code, category: 'Hợp đồng lao động', target: 'Phòng QLHL&CTCT', approver: 'Giám đốc ký',
      title: o.title, description: o.desc, fields: fields, contract: true,
      sample: Object.assign({ doi_tuyen: 'Cử tạ', so_qd: '125', ho_ten: isH ? 'Nguyễn Văn A' : 'Trần Thị B', ngay_sinh: o.u15 ? '2012-05-10' : (isH ? '1985-03-15' : '2005-08-20'), trinh_do: 'Cử nhân Giáo dục thể chất', dia_chi_tt: 'Phường Linh Xuân, TP. Hồ Chí Minh', noi_o: 'Phường Linh Xuân, TP. Hồ Chí Minh', cccd: '079000000000', cccd_noi: 'Bộ Công an', dien_thoai: '0900000000' },
        o.u15 ? { nguoi_dd: 'Trần Văn C', quan_he: 'Cha' } : {}),
      fileName: function (d) { return 'HDLD ' + o.short + ' - ' + (d.ho_ten || ''); },
      build: function (d, S) {
        const rate = parseMoney(d.muc_luong) || Number(S[o.rateKey]) || 0;
        const thang = rate * 26;
        const ap = (!tre && S.ngayApDungTuyen) ? ' từ ngày ' + S.ngayApDungTuyen : '';
        const who = isH ? 'HLV' : 'VĐV';
        const blocks = [
          M.title('HỢP ĐỒNG LAO ĐỘNG', [[o.subtitle]], { rule: true }),
          P(['Căn cứ ' + endDot(S.canCuBLLD) + ';']),
          P(['Căn cứ ' + endDot(S.canCuND145) + ';']),
          P(['Căn cứ ' + endDot(S.canCuND349) + ';']),
          P(['Căn cứ ' + endDot(S.canCu18) + ';']),
          qdTapHuan(d, { cucTruong: true, tre: tre, taiTT: true, end: '.' }),
          P(['Hôm nay, ', FD(d.ngay_vb), ' tại ' + S.tenTrungTam + ', chúng tôi gồm:']),
          P([B('BÊN A. ' + U.upper(S.tenTrungTam) + ' (ĐẠI DIỆN ĐƠN VỊ TRỰC TIẾP SỬ DỤNG ' + (isH ? 'HUẤN LUYỆN VIÊN' : 'VẬN ĐỘNG VIÊN') + ') (VIẾT TẮT LÀ TRUNG TÂM)')], { keepNext: true }),
          P(['Người đại diện: ' + S.hdDaiDien]),
          P(['Chức vụ: ' + S.hdChucVu]),
          P(['Địa chỉ: ' + S.hdDiaChi]),
          P(['Điện thoại: ' + S.hdDienThoai]),
          P([B('BÊN B. BÊN NHẬN HỢP ĐỒNG LÀM ' + (isH ? 'HUẤN LUYỆN VIÊN' : 'VẬN ĐỘNG VIÊN') + ' ĐỘI TUYỂN ' + (tre && !isH ? 'TRẺ ' : '') + 'QUỐC GIA (VIẾT TẮT ' + who + ')')], { keepNext: true })
        ];
        if (o.u15) blocks.push(P(['Người đại diện pháp luật của vận động viên: ', F(d.nguoi_dd)]), P(['Là ', F(d.quan_he, '……………'), ' của vận động viên.']));
        blocks.push(
          P([(isH ? 'Huấn luyện viên: ' : 'Vận động viên: '), F(d.ho_ten), '        Quốc tịch: ', F(d.quoc_tich)]),
          P(['Sinh ngày: ', FS(d.ngay_sinh), '        Dân tộc: ', F(d.dan_toc)])
        );
        if (isH) blocks.push(P(['Trình độ bằng cấp: ', F(d.trinh_do)]), P(['Các văn bằng chứng chỉ khác (nếu có): ', F(d.van_bang, 'Không')]));
        blocks.push(
          P(['Địa chỉ thường trú: ', F(d.dia_chi_tt)]),
          P(['Nơi ở hiện nay: ', F(d.noi_o)]),
          P(['CCCD số: ', F(d.cccd), '    Cấp ngày: ', FS(d.cccd_ngay), '    Tại: ', F(d.cccd_noi)])
        );
        if (!o.u15) blocks.push(P(['Điện thoại liên lạc: ', F(d.dien_thoai)]));
        const luong = [
          'Được hưởng chế độ theo Nghị định số 349/2025/NĐ-CP' + ap + ': Mức lương cơ bản cho ' + who + ' tham gia chế độ bảo hiểm theo Nghị định 349/2025/NĐ-CP ngày 30/12/2025 của Chính phủ chưa bao gồm các khoản đóng góp là: ' + money(rate) + ' đồng x 26 ngày = ' + money(thang) + ' đồng/tháng (' + soThanhChu(thang) + ').',
          'Tiền lương ' + who + ' được hưởng tính theo ngày thực tế tập huấn, thi đấu là: ' + money(rate) + ' đồng x số ngày thực tế tập huấn, thi đấu.',
          'Hình thức trả lương: Lương được chuyển trả hàng tháng.',
          'Kỳ hạn trả lương: Lương được trả một lần chậm nhất vào ngày ' + (isH ? 'làm việc' : 'tập luyện') + ' thứ 15 tháng sau.'
        ];
        function H(t) { blocks.push(P([B(t)], { keepNext: true, before: 4 })); }
        function L(arr) { arr.forEach(function (t) { blocks.push(D([t])); }); }
        if (isH) {
          blocks.push(P(['Sau khi bàn bạc, thống nhất hai bên đồng ý thỏa thuận ký kết hợp đồng lao động và cam kết thực hiện những điều khoản sau đây:']));
          H('Điều 1. Thời hạn và công việc hợp đồng');
          blocks.push(D(['Loại hợp đồng lao động: Xác định thời hạn.']), D(['Thời gian hợp đồng: Từ ngày ', FS(d.tu_ngay), ' đến hết ngày ', FS(d.den_ngay), '.']),
            D(['Địa điểm làm việc: ' + S.tenTrungTam + ', ' + S.hdDiaChi + '.']), D(['Chức danh chuyên môn: ' + (o.truong ? 'Huấn luyện viên trưởng' : 'Huấn luyện viên') + '.']),
            D(['Công việc phải làm: ', F(d.cong_viec), '.']));
          H('Điều 2. Chế độ làm việc'); L(HD_COMMON_HLV.dieu2);
          H('Điều 3. Quyền lợi và nghĩa vụ của huấn luyện viên');
          blocks.push(P([B('a) Quyền lợi')], { keepNext: true }), P(['Khi đã thực hiện ký kết hợp đồng HLV được hưởng các quyền lợi:']));
          L(['Tham gia bảo hiểm xã hội, bảo hiểm y tế, bảo hiểm thất nghiệp, bảo hiểm tai nạn lao động, bệnh nghề nghiệp: theo quy định hiện hành.', 'Thời gian nghỉ phép năm: thực hiện theo quy định hiện hành.'].concat(luong));
          blocks.push(P([B('b) Nghĩa vụ')], { keepNext: true }));
          L(HD_COMMON_HLV.nghiaVu);
          HD_COMMON_HLV.boiThuong.forEach(function (t) { blocks.push(P(['+ ' + t])); });
          H('Điều 4. Nghĩa vụ và quyền hạn của Trung tâm');
          blocks.push(P([B('a) Nghĩa vụ')], { keepNext: true })); L(HD_COMMON_HLV.ttNghiaVu);
          blocks.push(P([B('b) Quyền hạn')], { keepNext: true })); L(HD_COMMON_HLV.ttQuyen);
          H('Điều 5. Điều khoản thi hành');
          L(['Những vấn đề về lao động không ghi trong hợp đồng lao động này thì áp dụng quy định của pháp luật.',
            'Trong quá trình thực hiện Hợp đồng lao động, nếu bên nào có yêu cầu thay đổi nội dung hợp đồng thì phải báo cho bên kia biết trước ít nhất 03 ngày. Khi hai bên đã thống nhất các nội dung thay đổi của Hợp đồng thì thực hiện ký kết phụ lục Hợp đồng hoặc người sử dụng lao động ban hành các Quyết định để thực hiện nội dung thay đổi hợp đồng đã được các bên thống nhất. Nội dung của Phụ lục Hợp đồng hoặc các Quyết định cũng có giá trị như các nội dung của bản hợp đồng lao động này.',
            'Hợp đồng này có hiệu lực kể từ ngày ký và coi như là được thanh lý khi hết thời hạn hợp đồng hoặc khi nhận được quyết định thôi tập huấn của Cục trưởng Cục Thể dục thể thao Việt Nam.',
            'Hợp đồng này lập thành 03 bản, bên A giữ 02 bản, bên B giữ 01 bản có cùng nội dung và giá trị pháp lý như nhau. Mọi thay đổi về nội dung trong hợp đồng này đều phải được hai bên thống nhất và ký bổ sung phụ lục hợp đồng./.']);
        } else {
          blocks.push(P(['Hai bên cùng thống nhất ký hợp đồng VĐV tập huấn và thi đấu thể thao cấp quốc gia với những điều khoản sau:']));
          H('Điều 1. Đối tượng hợp đồng');
          blocks.push(P(['Bên B đồng ý ký hợp đồng với bên A về việc tập huấn và thi đấu thể thao theo Quyết định tập huấn của Cục trưởng Cục Thể dục thể thao Việt Nam ban hành.']));
          H('Điều 2. Thời hạn và công việc hợp đồng');
          blocks.push(P(['Bên A đồng ý ký kết hợp đồng đào tạo và sử dụng VĐV với bên B có thời hạn từ ngày ', FS(d.tu_ngay), ' đến ngày ', FS(d.den_ngay), '.']));
          H('Điều 3. Quyền lợi và nghĩa vụ của vận động viên');
          blocks.push(P([B('a) Quyền lợi')], { keepNext: true }), P(['Khi đã thực hiện ký kết hợp đồng VĐV được hưởng các quyền lợi:']));
          L(['Được trang bị dụng cụ, phương tiện, trang phục tập luyện và thi đấu theo mức phân bổ dự toán kinh phí được Trung tâm lập hàng năm.',
            'Tham gia bảo hiểm xã hội, bảo hiểm y tế, bảo hiểm thất nghiệp, bảo hiểm tai nạn lao động, bệnh nghề nghiệp: VĐV được hưởng theo quy định hiện hành.',
            'Thời gian nghỉ phép năm: thực hiện theo quy định hiện hành.'].concat(luong));
          blocks.push(P([B('b) Nghĩa vụ')], { keepNext: true }));
          L(HD_VDV_NGHIAVU(S));
          H('Điều 4. Nghĩa vụ và quyền hạn của Trung tâm');
          blocks.push(P([B('a) Nghĩa vụ')], { keepNext: true })); L(HD_VDV_TT.nghiaVu);
          blocks.push(P([B('b) Quyền hạn')], { keepNext: true })); L(HD_VDV_TT.quyen);
          H('Điều 5. Chấm dứt hợp đồng');
          blocks.push(P(['Hợp đồng đương nhiên chấm dứt khi:'])); L(HD_VDV_TT.chamDut);
          H('Điều 6. Điều khoản chung');
          L(['Nếu có vướng mắc xảy ra, hai bên sẽ cùng nhau bàn bạc thỏa thuận để tìm cách giải quyết. Trong khi chờ đợi giải quyết VĐV vẫn phải nghiêm túc chấp hành các quy định, quy chế của Trung tâm.',
            'Hợp đồng này có hiệu lực kể từ ngày ký và coi như là được thanh lý khi hết thời hạn hợp đồng hoặc khi nhận được quyết định thôi tập huấn của Cục trưởng Cục Thể dục thể thao Việt Nam.',
            'Hợp đồng này lập thành 03 bản, bên A giữ 02 bản, bên B giữ 01 bản có cùng nội dung và giá trị pháp lý như nhau. Mọi thay đổi về nội dung trong hợp đồng này đều phải được hai bên thống nhất và ký bổ sung phụ lục hợp đồng./.']);
        }
        blocks.push(M.sign([[
          { lines: ['ĐẠI DIỆN BÊN A', { text: S.hdChucVu, b: true }], name: [S.hdKyTen] },
          { lines: ['ĐẠI DIỆN BÊN B', { text: o.u15 ? 'Người đại diện pháp luật\ncho vận động viên' : (isH ? 'Huấn luyện viên' : 'Vận động viên'), b: true }], name: [(o.u15 ? d.nguoi_dd : d.ho_ten) || ' '] }
        ]]));
        return {
          formCode: o.code,
          header: { left: orgCenter(S), number: number(d, S.khHD), date: placeDate(d, S) },
          blocks: blocks,
          notes: [NOTE_1, '(2) Mức tiền/ngày lấy theo Cài đặt (Nghị định 349/2025/NĐ-CP); số tiền tháng = mức tiền/ngày x 26 ngày, phần mềm tự đọc thành chữ.', NOTE_END]
        };
      },
      check: function (d) {
        const out = [];
        const n = U.daysInclusive(d.tu_ngay, d.den_ngay);
        if (n != null && n < 1) out.push({ level: 'error', msg: '“Đến hết ngày” phải sau “Từ ngày”.' });
        if (!isH) {
          const age = ageAt(d.ngay_sinh, d.ngay_vb);
          if (age != null) {
            out.push({ level: 'info', msg: 'Tuổi VĐV tại ngày ký: ' + age + '.' });
            if (o.u15 && age >= 15) out.push({ level: 'warn', msg: 'VĐV đã đủ 15 tuổi: dùng mẫu không có người đại diện pháp luật.', action: { label: 'Chuyển sang ' + o.altCode, switchTo: o.alt } });
            if (!o.u15 && age < 15) out.push({ level: 'warn', msg: 'VĐV dưới 15 tuổi: phải dùng mẫu có người đại diện pháp luật ký thay.', action: { label: 'Chuyển sang ' + o.altCode, switchTo: o.alt } });
          }
        }
        return out;
      }
    });
  }
  contract({ id: 'HD1', code: 'HĐ-M1', kind: 'HLV', tre: true, truong: false, rateKey: 'luongHlvTre', short: 'HLV tre', title: 'Hợp đồng lao động HLV đội tuyển trẻ quốc gia', subtitle: 'Huấn luyện viên đội tuyển trẻ quốc gia', desc: 'Hợp đồng lao động với Huấn luyện viên đội tuyển trẻ quốc gia (mức tiền theo NĐ 349/2025/NĐ-CP).' });
  contract({ id: 'HD2', code: 'HĐ-M2', kind: 'HLV', tre: true, truong: true, rateKey: 'luongHlvTruongTre', short: 'HLV truong tre', title: 'Hợp đồng lao động HLV trưởng đội tuyển trẻ quốc gia', subtitle: 'Huấn luyện viên trưởng đội tuyển trẻ quốc gia', desc: 'Hợp đồng lao động với Huấn luyện viên trưởng đội tuyển trẻ quốc gia.' });
  contract({ id: 'HD3', code: 'HĐ-M3', kind: 'HLV', tre: false, truong: true, rateKey: 'luongHlvTruongTuyen', short: 'HLV truong tuyen', title: 'Hợp đồng lao động HLV trưởng đội tuyển quốc gia', subtitle: 'Huấn luyện viên trưởng đội tuyển quốc gia', desc: 'Hợp đồng lao động với Huấn luyện viên trưởng đội tuyển quốc gia.' });
  contract({ id: 'HD4', code: 'HĐ-M4', kind: 'HLV', tre: false, truong: false, rateKey: 'luongHlvTuyen', short: 'HLV tuyen', title: 'Hợp đồng lao động HLV đội tuyển quốc gia', subtitle: 'Huấn luyện viên đội tuyển quốc gia', desc: 'Hợp đồng lao động với Huấn luyện viên đội tuyển quốc gia.' });
  contract({ id: 'HD5', code: 'HĐ-M5', kind: 'VĐV', tre: true, u15: false, alt: 'HD8', altCode: 'HĐ-M8', rateKey: 'luongVdvTre', short: 'VDV tre', title: 'Hợp đồng lao động VĐV đội tuyển trẻ quốc gia', subtitle: 'Đào tạo và sử dụng vận động viên đội tuyển trẻ quốc gia', desc: 'Hợp đồng đào tạo và sử dụng VĐV đội tuyển trẻ quốc gia (VĐV từ đủ 15 tuổi).' });
  contract({ id: 'HD6', code: 'HĐ-M6', kind: 'VĐV', tre: false, u15: true, alt: 'HD7', altCode: 'HĐ-M7', rateKey: 'luongVdvTuyen', short: 'VDV tuyen duoi 15 tuoi', title: 'Hợp đồng lao động VĐV đội tuyển quốc gia (dưới 15 tuổi)', subtitle: 'Đào tạo và sử dụng vận động viên đội tuyển quốc gia', desc: 'Hợp đồng với VĐV đội tuyển quốc gia dưới 15 tuổi — người đại diện pháp luật ký thay.' });
  contract({ id: 'HD7', code: 'HĐ-M7', kind: 'VĐV', tre: false, u15: false, alt: 'HD6', altCode: 'HĐ-M6', rateKey: 'luongVdvTuyen', short: 'VDV tuyen', title: 'Hợp đồng lao động VĐV đội tuyển quốc gia', subtitle: 'Đào tạo và sử dụng vận động viên đội tuyển quốc gia', desc: 'Hợp đồng đào tạo và sử dụng VĐV đội tuyển quốc gia (VĐV từ đủ 15 tuổi).' });
  contract({ id: 'HD8', code: 'HĐ-M8', kind: 'VĐV', tre: true, u15: true, alt: 'HD5', altCode: 'HĐ-M5', rateKey: 'luongVdvTre', short: 'VDV tre duoi 15 tuoi', title: 'Hợp đồng lao động VĐV đội tuyển trẻ quốc gia (dưới 15 tuổi)', subtitle: 'Đào tạo và sử dụng vận động viên đội tuyển trẻ quốc gia', desc: 'Hợp đồng với VĐV đội tuyển trẻ quốc gia dưới 15 tuổi — người đại diện pháp luật ký thay.' });

  /* ---------- Gợi ý Trung tâm HL&TĐ cùng tỉnh với Sở ---------- */
  function suggestCenter(so) {
    if (!so) return '';
    const data = window.QLHL_DATA;
    const f = U.fold(so);
    const p = data.tinhThanh.find(function (t) { return f.indexOf(U.fold(t.ten.replace(/^(Thành phố|Tỉnh)\s+/i, ''))) >= 0; });
    if (!p) return '';
    const key = U.fold(p.ten.replace(/^(Thành phố|Tỉnh)\s+/i, ''));
    return data.trungTamTDTT.find(function (c) { return U.fold(c).indexOf(key) >= 0; }) || '';
  }

  /* =====================================================================
     M17 – M27: BIỂU MẪU LIÊN QUAN ĐẾN CÔNG TÁC QLHL (bổ sung 04/12/2026)
     ===================================================================== */
  // Chỗ trống để người dùng điền tay (không tô vàng vì là biểu mẫu để điền)
  function dots(v) { v = v == null ? '' : String(v).trim(); return v ? { text: v, field: true } : { text: '', fill: true }; }
  // Cơ quan chủ quản (Sở) theo tỉnh, thành có trong tên đơn vị
  function soOfUnit(unit) {
    const D = window.QLHL_DATA || {}, f = U.fold(unit || '');
    if (!f) return '';
    const t = (D.tinhThanh || []).find(function (t) {
      return [String(t.ten || '').replace(/^(Thành phố|Tỉnh)\s+/i, '')].concat(t.diaBanCu || []).some(function (n) { const x = U.fold(n).replace(/^(tp\.?|thanh pho|tinh)\s*/, ''); return x && f.indexOf(x) >= 0; });
    });
    return t ? t.so : '';
  }
  function namTH(d) { return d.nam ? String(d.nam).trim() : String(U.year(d.tu_ngay) || U.year(d.ngay_vb) || new Date().getFullYear()); }
  function isYTe(p) { return /y tế|y te|bác sĩ|bac si|săn sóc|y sĩ/i.test(p.chuc_danh || p.chuc_vu || p.nhiem_vu || ''); }
  function joinNames(list) {
    const n = list.map(function (p) { return p.ho_ten || '……'; });
    if (n.length <= 1) return n.join('');
    return n.slice(0, -1).join(', ') + ' và ' + n[n.length - 1];
  }
  function upperRuns(v, ph) { return v ? U.upper(String(v)) : ph; }
  const fTen = (lbl) => ({ key: 'ten_hlv', label: lbl || 'Họ tên HLV ký', type: 'text', placeholder: 'Để trống nếu ký tay sau' });
  const fNam = { key: 'nam', label: 'Năm', type: 'text', half: true, placeholder: 'Tự động theo thời gian', auto: function (d) { return namTH(d); } };
  const EXCEL_HELP = 'Có thể “Tải Excel mẫu” → điền → “Nhập từ Excel”, hoặc đọc danh sách từ Quyết định (PDF/ảnh).';

  /* ================= M17 — Bảng xác nhận hưởng lương NS và tham gia bảo hiểm ================= */
  T.push({
    id: 'M17', code: 'M17', category: 'Hồ sơ tập huấn', target: 'Địa phương / đơn vị quản lý HLV, VĐV', approver: 'Thủ trưởng đơn vị',
    qdImport: { fields: ['doi_tuyen', 'tu_ngay', 'den_ngay'], people: 'ds', peopleDefault: true },
    title: 'Bảng xác nhận hưởng lương ngân sách và tham gia bảo hiểm',
    description: 'Bảng (khổ ngang) gửi địa phương xác nhận HLV, VĐV có hưởng lương NSNN và đóng bảo hiểm trong thời gian tập trung đội tuyển quốc gia.',
    fields: [
      { group: 'Thông tin chung' },
      { key: 'don_vi', label: 'Đơn vị xác nhận (đơn vị quản lý HLV, VĐV)', type: 'unit', placeholder: 'Chọn hoặc tự điền. Để trống: địa phương tự ghi', help: 'VD: Trung tâm Huấn luyện và Thi đấu Thể dục thể thao thành phố Hà Nội.' },
      { key: 'chu_quan', label: 'Cơ quan chủ quản của đơn vị', type: 'so', placeholder: 'Tự gợi ý Sở theo tỉnh của đơn vị; có thể sửa', auto: function (d) { return soOfUnit(d.don_vi); } },
      fTeam,
      { key: 'tu_ngay', label: 'Tập trung từ ngày', type: 'date', half: true },
      { key: 'den_ngay', label: 'Đến ngày', type: 'date', half: true },
      fNam,
      { group: 'Danh sách HLV, VĐV' },
      { key: 'ds', label: 'HLV, VĐV', type: 'people', required: true, help: EXCEL_HELP + ' Các cột lương, bảo hiểm thường để địa phương tự điền.', columns: [
        { key: 'ho_ten', label: 'Họ và tên', type: 'text', w: 40 },
        { key: 'nam_sinh', label: 'Năm sinh', type: 'year', w: 15 },
        { key: 'mon', label: 'Môn', type: 'text', w: 25 },
        { key: 'luong_nsnn', label: 'Lương NSNN (hệ số/NĐ 349)', type: 'text', hidden: true, only: 'hlv', w: 18 },
        { key: 'luong_khac', label: 'Lương nguồn khác', type: 'text', hidden: true, w: 14 },
        { key: 'muc_bh', label: 'Mức lương đóng bảo hiểm', type: 'text', hidden: true, w: 18 },
        { key: 'bhxh', label: 'BHXH', type: 'text', hidden: true, w: 8, note: 'x = có tham gia; không' },
        { key: 'bhyt', label: 'BHYT', type: 'text', hidden: true, w: 8 },
        { key: 'bhtn', label: 'BHTN', type: 'text', hidden: true, w: 8 },
        { key: 'bhtnld', label: 'BHTNLĐ - BNN', type: 'text', hidden: true, w: 10 },
        { key: 'so_bhxh', label: 'Số sổ BHXH', type: 'text', hidden: true, w: 14 }
      ] },
      { key: 'huong_dan', label: 'In kèm phần Hướng dẫn 5 trường hợp', type: 'check', default: true }
    ],
    sample: { don_vi: 'Trung tâm Huấn luyện và Thi đấu thể thao thành phố Đồng Nai', doi_tuyen: 'Bơi lội', tu_ngay: '2027-01-05', den_ngay: '2027-12-31', ds: [{ ho_ten: 'Nguyễn Văn A', nam_sinh: '2004', mon: 'Bơi lội' }, { ho_ten: 'Trần Thị B', nam_sinh: '2006', mon: 'Bơi lội' }] },
    fileName: function (d) { return 'Bang xac nhan luong BH - ' + (d.don_vi || d.doi_tuyen || ''); },
    build: function (d, S) {
      const list = people(d);
      const rows = list.length ? list.map(function (p, i) {
        return [String(i + 1), p.ho_ten || '', p.nam_sinh || '', p.mon || d.doi_tuyen || '', p.luong_nsnn || '', p.luong_khac || '', p.muc_bh || '', p.bhxh || '', p.bhyt || '', p.bhtn || '', p.bhtnld || '', p.so_bhxh || ''];
      }) : emptyRows(5, 12);
      const blocks = [
        M.title('BẢNG XÁC NHẬN HƯỞNG LƯƠNG NGÂN SÁCH VÀ THAM GIA CHẾ ĐỘ BẢO HIỂM CHO', [['HUẤN LUYỆN VIÊN, VẬN ĐỘNG VIÊN TẬP HUẤN NĂM ' + namTH(d)]], { rule: true, before: 4, tight: true }),
        M.table({
          size: 11,
          head: [[{ text: 'Số TT', rowSpan: 2 }, { text: 'Họ và tên', rowSpan: 2 }, { text: 'Năm sinh', rowSpan: 2 }, { text: 'Môn', rowSpan: 2 }, { text: 'Hưởng lương từ nguồn', colSpan: 2 }, { text: 'Mức lương đóng bảo hiểm', rowSpan: 2 }, { text: 'Tham gia bảo hiểm', colSpan: 4 }, { text: 'Số sổ BHXH', rowSpan: 2 }],
            [{ text: 'Ngân sách Nhà nước (hệ số/NĐ 349)' }, { text: 'Khác' }, { text: 'BHXH' }, { text: 'BHYT' }, { text: 'BHTN' }, { text: 'BHTNLĐ - BNN' }]],
          widths: [5, 14, 7, 9, 15, 7, 10, 6, 6, 6, 9, 6], align: ['center', 'left', 'center', 'center', 'center', 'center', 'center', 'center', 'center', 'center', 'center', 'center'], rows: rows
        }),
        P([{ text: 'Ghi chú: ', b: true }, 'Xác nhận trong thời gian tập trung đội tuyển quốc gia theo quyết định từ ngày ', FS(d.tu_ngay, '……/……/……'), ' đến ngày ', FS(d.den_ngay, '……/……/……'), ' địa phương có chi lương NSNN và đóng bảo hiểm cho HLV, VĐV hay không? (Trung tâm Huấn luyện thể thao quốc gia chỉ đóng các loại bảo hiểm bắt buộc khi HLV, VĐV tập trung từ 01 tháng trở lên).'], { size: 10.5, indent: false, line: 240, after: 2 })
      ];
      if (d.huong_dan) {
        blocks.push(P([{ text: 'Hướng dẫn:', b: true }], { size: 10.5, indent: false, after: 0, line: 240 }));
        [
          'Trường hợp 1: Đơn vị có chi lương và đóng bảo hiểm trong thời gian tập trung đội tuyển quốc gia — ghi hệ số lương (VD 2,34; ghi rõ các loại phụ cấp, hệ số nếu có), cột Khác ghi “không”, đánh dấu “x” các loại bảo hiểm có tham gia.',
          'Trường hợp 2: Hưởng lương và đóng bảo hiểm theo Nghị định 349 — ghi mức lương (VD 14.300.000).',
          'Trường hợp 3: Đơn vị không chi lương và có đóng bảo hiểm trong thời gian tập trung đội tuyển quốc gia (theo Nghị định 349, địa phương được chi trả 32% tiền đóng bảo hiểm; nếu địa phương chi trả tiền bảo hiểm bằng ngân sách riêng và không cần chi trả lại theo Nghị định 349 thì ghi rõ ở phần ghi chú).',
          'Trường hợp 4: Không chi lương ngân sách nhà nước và có đóng bảo hiểm trong thời gian tập trung đội tuyển quốc gia (tư nhân).',
          'Trường hợp 5: Không chi lương và không đóng bảo hiểm trong thời gian tập trung đội tuyển quốc gia.'
        ].forEach(function (t, i, a) { blocks.push(D([t], { size: 10.5, indent: false, line: 240, after: i === a.length - 1 ? 2 : 0 })); });
      }
      blocks.push(M.sign([[cell('KẾ TOÁN TRƯỞNG', null, { sub: ['(Ký, họ tên)'] }), cell('THỦ TRƯỞNG ĐƠN VỊ', null, { sub: ['(Ký, họ tên, đóng dấu)'], pre: ['……………, ngày …… tháng …… năm ……'] })]], { compact: true, tight: true }));
      return {
        formCode: 'M17', landscape: true,
        header: { left: d.don_vi ? (d.chu_quan ? [{ text: U.upper(d.chu_quan) }] : []).concat([{ text: U.upper(d.don_vi), b: true }]) : [{ text: '……………………………………' }, { text: '……………………………………', b: true }], number: ['Số: ……………………'] },
        blocks: blocks, notes: [NOTE_1, NOTE_END]
      };
    },
    check: function (d) { const n = U.daysInclusive(d.tu_ngay, d.den_ngay); return (n != null && n < 1) ? [{ level: 'error', msg: '“Đến ngày” phải sau hoặc bằng “Từ ngày”.' }] : []; }
  });

  /* ================= M18 — Tờ khai thông tin cá nhân (mỗi người 1 tờ) ================= */
  T.push({
    id: 'M18', code: 'M18', category: 'Hồ sơ tập huấn', target: 'HLV, VĐV lên tập trung', approver: 'Người kê khai',
    qdImport: { fields: ['doi_tuyen'], people: 'ds', peopleDefault: true },
    title: 'Tờ khai thông tin cá nhân HLV, VĐV',
    description: 'Tờ khai thông tin cá nhân (mỗi HLV, VĐV một tờ). Điền sẵn các thông tin đã có; phần còn lại để trống cho người kê khai điền tay.',
    fields: [
      { group: 'Thông tin chung' },
      fTeam,
      { group: 'Người kê khai (mỗi người in 1 tờ)' },
      { key: 'ds', label: 'Danh sách', type: 'people', help: EXCEL_HELP + ' Để trống danh sách: in 1 tờ khai trắng.', columns: [
        { key: 'ho_ten', label: 'Họ và tên', type: 'text', w: 34 },
        { key: 'ngay_sinh', label: 'Ngày sinh (dd/mm/yyyy hoặc năm)', type: 'text', w: 22 },
        { key: 'gioi_tinh', label: 'Giới tính', type: 'select', options: ['', 'Nam', 'Nữ'], w: 12 },
        { key: 'don_vi', label: 'Đơn vị quản lý', type: 'unit', w: 32 },
        { key: 'quoc_tich', label: 'Quốc tịch', type: 'text', hidden: true },
        { key: 'dan_toc', label: 'Dân tộc', type: 'text', hidden: true },
        { key: 'so_nha', label: 'Số nhà, đường phố, thôn xóm', type: 'text', hidden: true },
        { key: 'xa', label: 'Xã (phường, thị trấn)', type: 'text', hidden: true },
        { key: 'tinh', label: 'Tỉnh (Tp)', type: 'text', hidden: true },
        { key: 'dien_thoai', label: 'Số điện thoại', type: 'text', hidden: true },
        { key: 'email', label: 'Email', type: 'text', hidden: true },
        { key: 'cccd', label: 'Số CCCD/mã số định danh', type: 'text', hidden: true },
        { key: 'cccd_ngay', label: 'Ngày cấp CCCD', type: 'text', hidden: true },
        { key: 'ma_bh', label: 'Mã số thẻ BHXH/BHYT', type: 'text', hidden: true },
        { key: 'chieu_cao', label: 'Chiều cao', type: 'text', hidden: true, only: 'vdv' },
        { key: 'can_nang', label: 'Cân nặng', type: 'text', hidden: true, only: 'vdv' },
        { key: 'thanh_tich', label: 'Thành tích cao nhất', type: 'text', hidden: true, only: 'vdv' },
        { key: 'suc_khoe', label: 'Tình trạng sức khỏe', type: 'text', hidden: true },
        { key: 'benh_su', label: 'Lịch sử bệnh tật, chấn thương', type: 'text', hidden: true },
        { key: 'hlv', label: 'Họ và tên HLV', type: 'text', hidden: true },
        { key: 'hlv_sdt', label: 'Số điện thoại HLV', type: 'text', hidden: true }
      ] }
    ],
    sample: { doi_tuyen: 'Bơi lội', ds: [{ ho_ten: 'Nguyễn Văn A', ngay_sinh: '15/03/2005', gioi_tinh: 'Nam', don_vi: 'Đồng Nai' }, { ho_ten: 'Trần Thị B', ngay_sinh: '2006', gioi_tinh: 'Nữ', don_vi: 'TP. Hồ Chí Minh' }] },
    fileName: function (d) { return 'To khai thong tin ca nhan - ' + (d.doi_tuyen || ''); },
    build: function (d, S) {
      const list = people(d);
      const persons = list.length ? list : [{}];
      const head = { left: orgCenter(S) };
      const blocks = [];
      const L = function (runs, o) { return P(runs, Object.assign({ indent: false, align: 'left', size: 12.5, after: 2, line: 240 }, o || {})); };
      persons.forEach(function (p, i) {
        if (i > 0) { blocks.push(M.pageBreak({ section: true })); blocks.push(M.head(head)); }
        blocks.push(M.title('TỜ KHAI THÔNG TIN CÁ NHÂN', [], { before: 12 }));
        blocks.push(L([{ text: 'I. THÔNG TIN CÁ NHÂN:', b: true }]));
        blocks.push(M.grid({ widths: [20, 80], size: 12.5, line: 240, rows: [
          [{ box: true, rowSpan: 5, align: 'center', runs: ['Ảnh 3x4'] }, ['[01]. Họ và tên: ', dots(p.ho_ten, 40)]],
          [['[02]. Ngày, tháng, năm sinh: ', dots(p.ngay_sinh, 24)]],
          [['[03]. Giới tính: ', dots(p.gioi_tinh, 12), '   [04]. Quốc tịch: ', dots(p.quoc_tich, 16)]],
          [['[05]. Dân tộc: ', dots(p.dan_toc, 40)]],
          [['']]
        ] }));
        blocks.push(L(['[06]. Địa chỉ thường trú:']));
        blocks.push(L(['[06.1]. Số nhà, đường phố, thôn xóm: ', dots(p.so_nha, 36)], { indentLeft: 567 }));
        blocks.push(L(['[06.2]. Xã (phường, thị trấn): ', dots(p.xa, 42)], { indentLeft: 567 }));
        blocks.push(L(['[06.3]. Tỉnh (Tp): ', dots(p.tinh, 52)], { indentLeft: 567 }));
        blocks.push(L(['[07]. Số điện thoại liên hệ: ', dots(p.dien_thoai, 20), ' Email: ', dots(p.email, 24)]));
        blocks.push(L(['[08]. Số thẻ CCCD/mã số định danh: ', dots(p.cccd, 22), ' Ngày cấp: ', dots(p.cccd_ngay, 14)]));
        blocks.push(L(['[09]. Mã số thẻ bảo hiểm xã hội/Bảo hiểm y tế: ', dots(p.ma_bh, 28)]));
        blocks.push(L(['[10]. Chiều cao: ', dots(p.chieu_cao, 20), ' [11]. Cân nặng: ', dots(p.can_nang, 20)]));
        blocks.push(L([{ text: 'II. THÔNG TIN VỀ HUẤN LUYỆN/THI ĐẤU VÀ Y TẾ:', b: true }]));
        blocks.push(L(['[12]. Môn huấn luyện/thi đấu: ', dots(d.doi_tuyen, 40)]));
        blocks.push(L(['[13]. Thành tích huấn luyện/thi đấu cao nhất đạt được (giải đấu trong nước, quốc tế): ', dots(p.thanh_tich)]));
        if (!p.thanh_tich) blocks.push(L([dots('')]));
        blocks.push(L(['[14]. Tình trạng sức khỏe hiện tại: ', dots(p.suc_khoe, 40)]));
        blocks.push(L(['[15]. Lịch sử bệnh tật hoặc chấn thương (nếu có): ', dots(p.benh_su, 28)]));
        blocks.push(L([{ text: 'III. THÔNG TIN VỀ ĐƠN VỊ:', b: true }]));
        blocks.push(L(['[16]. Đơn vị quản lý hiện tại: ', dots(p.don_vi, 40)]));
        blocks.push(L(['[17]. Họ và tên huấn luyện viên: ', dots(p.hlv, 38)]));
        blocks.push(L(['[18]. Số điện thoại liên hệ: ', dots(p.hlv_sdt, 42)]));
        blocks.push(P([{ text: 'Tôi cam đoan những nội dung kê khai là đúng và chịu trách nhiệm trước pháp luật về những nội dung đã kê khai.', i: true }], { indent: false, align: 'center', size: 12, indentLeft: 4300, before: 4, after: 0, line: 240 }));
        blocks.push(M.sign([[null, cell('NGƯỜI KÊ KHAI', p.ho_ten || ' ', { sub: ['(Ký, ghi rõ họ tên)'], pre: ['…………, ngày …… tháng …… năm ……'] })]], { compact: true }));
      });
      return { formCode: 'M18', header: head, blocks: blocks, notes: [NOTE_1, NOTE_END] };
    }
  });

  /* ================= M19 / M26 — Tờ trình tiếp nhận VĐV địa phương gửi tập huấn ================= */
  function tiepNhan(o) {
    T.push({
      id: o.id, code: o.code, category: 'Tờ trình', target: 'Ban huấn luyện', approver: 'Ban Giám đốc', sibling: o.sibling, place: o.ban ? 'ban' : 'thuduc',
      qdImport: { mode: 'cv', fields: ['don_vi_gui', 'so_cv_den', 'ngay_cv_den', 'doi_tuyen', 'tu_ngay', 'den_ngay'], people: 'ds', peopleDefault: true },
      title: 'Tờ trình tiếp nhận VĐV địa phương gửi tập huấn (' + (o.ban ? 'đội tại các Ban' : 'đội tại Thủ Đức, Tp.HCM') + ')',
      description: 'Ban huấn luyện đề nghị tiếp nhận VĐV do địa phương gửi tập huấn tại Trung tâm theo công văn đề nghị của địa phương.',
      fields: [
        { group: 'Thông tin chung' },
        fTeam,
        o.ban ? fBan : null,
        { group: 'Công văn đề nghị của địa phương' },
        { key: 'so_cv_den', label: 'Số công văn', type: 'text', required: true, half: true, placeholder: 'VD: 345/SVHTTDL-TDTT' },
        { key: 'ngay_cv_den', label: 'Ngày công văn', type: 'date', required: true, half: true },
        { key: 'don_vi_gui', label: 'Đơn vị gửi công văn', type: 'so', required: true, placeholder: 'VD: Sở Văn hóa, Thể thao và Du lịch thành phố Đồng Nai' },
        { key: 've_viec', label: 'Công văn về việc', type: 'text', default: 'gửi vận động viên tập huấn tại Trung tâm Huấn luyện thể thao quốc gia' },
        { group: 'Tiếp nhận' },
        { key: 'ds', label: 'VĐV gửi tập huấn', type: 'people', required: true, help: EXCEL_HELP, columns: [
          { key: 'ho_ten', label: 'Họ và tên', type: 'text', w: 40 },
          { key: 'nam_sinh', label: 'Năm sinh', type: 'year', w: 16 },
          { key: 'don_vi', label: 'Đơn vị', type: 'unit', w: 30 },
          { key: 'ghi_chu', label: 'Ghi chú', type: 'text', hidden: true }
        ] },
        { key: 'tu_ngay', label: 'Tập huấn từ ngày', type: 'date', required: true, half: true },
        { key: 'den_ngay', label: 'Đến hết ngày', type: 'date', required: true, half: true },
        fNam,
        { group: 'Ký' }, fTen(), fNgay()
      ].filter(Boolean),
      sample: { doi_tuyen: 'Taekwondo', so_cv_den: '345/SVHTTDL-TDTT', don_vi_gui: 'Sở Văn hóa, Thể thao và Du lịch thành phố Đồng Nai', tu_ngay: '2027-01-05', den_ngay: '2027-06-30', ds: [{ ho_ten: 'Lê Văn C', nam_sinh: '2008', don_vi: 'Đồng Nai' }] },
      fileName: function (d) { return 'To trinh tiep nhan VDV gui tap huan - ' + (d.doi_tuyen || ''); },
      build: function (d, S) {
        const list = people(d);
        const last = o.ban ? banRun(d) : S.phongNN;
        const many = list.length > 3;
        const ten = list.length ? (many ? withNum(list.length) + ' VĐV' : joinNames(list)) : F('', '……………');
        const blocks = [
          M.title('TỜ TRÌNH', [['Về việc tiếp nhận VĐV địa phương gửi tập huấn năm ' + namTH(d)]], { rule: true }),
          M.kinhGui([['- Ban Giám đốc ' + S.tenTrungTam + ';'], ['- ' + S.phongQLHL + ';'], ['- ', last, '.']]),
          P(['Căn cứ Công văn số ', F(d.so_cv_den, '……/……'), ' ', FD(d.ngay_cv_den), ' của ', F(d.don_vi_gui), ' về việc ', Fd(d.ve_viec), ';']),
          P(['Nhằm tạo điều kiện cho địa phương trong việc chuẩn bị tham dự các giải thi đấu trong năm ' + namTH(d) + '. Ban Huấn luyện đội ', team(d), ' kính đề nghị Ban Giám đốc và ' + S.phongQLHL + ', ', last, ' xem xét đồng ý tiếp nhận VĐV ', ten, ' thuộc ', F(d.don_vi_gui), ' gửi tập huấn tại Trung tâm từ ngày ', FS(d.tu_ngay), ' đến hết ngày ', FS(d.den_ngay), many ? ' (danh sách kèm theo).' : '.']),
          P(['Trong thời gian tiếp nhận VĐV gửi tập huấn, Ban huấn luyện có trách nhiệm:']),
          D(['Xây dựng kế hoạch, giáo án huấn luyện chuyên biệt, phù hợp với trình độ chuyên môn của VĐV;']),
          D(['Đảm bảo thực hiện công tác quản lý, giáo dục VĐV theo đúng Nội quy, Quy chế của Trung tâm;']),
          D(['Không gây ảnh hưởng đến việc triển khai kế hoạch huấn luyện của đội tuyển quốc gia.']),
          P(['Kính mong Quý lãnh đạo xem xét, tạo điều kiện.']),
          P(['Trân trọng./.']),
          M.sign([[null, cell(['TM. BAN HUẤN LUYỆN', 'HUẤN LUYỆN VIÊN'], d.ten_hlv || ' ')]])
        ];
        if (many) {
          blocks.push(M.pageBreak(), M.appendixTitle([['DANH SÁCH VĐV ĐỊA PHƯƠNG GỬI TẬP HUẤN NĂM ' + namTH(d)]], ['(Kèm theo Tờ trình ', FD(d.ngay_vb), ' của Ban huấn luyện đội ', team(d), ')']),
            M.table({ head: [[{ text: 'TT' }, { text: 'Họ và tên' }, { text: 'Năm sinh' }, { text: 'Đơn vị' }, { text: 'Ghi chú' }]], widths: [8, 36, 14, 26, 16], rows: list.map(function (p, i) { return [String(i + 1), p.ho_ten || '', p.nam_sinh || '', p.don_vi || '', p.ghi_chu || '']; }) }));
        }
        return { formCode: o.code, header: { left: orgTeam(S, d), date: placeDate(d, S) }, blocks: blocks, notes: [NOTE_1, NOTE_END] };
      },
      check: function (d) { const n = U.daysInclusive(d.tu_ngay, d.den_ngay); return (n != null && n < 1) ? [{ level: 'error', msg: '“Đến hết ngày” phải sau hoặc bằng “Từ ngày”.' }] : []; }
    });
  }

  /* ================= M20 / M21 — Tờ trình đề xuất danh sách tập huấn ================= */
  function deXuat(o) {
    T.push({
      id: o.id, code: o.code, category: 'Tờ trình', target: 'Ban huấn luyện', approver: o.cuc ? 'Cục TDTT Việt Nam' : 'Lãnh đạo Trung tâm', sibling: o.sibling,
      qdImport: { fields: ['doi_tuyen'], people: 'ds_vdv', split: { hlv: 'ds_hlv', yte: 'ds_yte', vdv: 'ds_vdv' }, peopleDefault: true },
      title: 'Tờ trình đề xuất danh sách tập huấn (' + (o.cuc ? 'gửi Cục TDTT Việt Nam' : 'gửi Trung tâm') + ')',
      description: 'Ban huấn luyện đề xuất danh sách HLV, nhân viên y tế, VĐV tập huấn năm sau, kèm Phụ lục thông tin HLV, VĐV (khổ ngang).',
      fields: [
        { group: 'Thông tin chung' },
        fTeam,
        o.cuc ? { key: 'lien_doan', label: 'Liên đoàn (nếu có)', type: 'text', placeholder: 'VD: Liên đoàn Bơi lội Việt Nam' } : null,
        { key: 'nam', label: 'Năm đề xuất tập huấn', type: 'text', half: true, placeholder: 'VD: 2027', auto: function () { return String(new Date().getFullYear() + 1); } },
        { group: 'Thông tin Huấn luyện viên (Bảng phụ lục 1)' },
        { key: 'ds_hlv', label: 'Huấn luyện viên', type: 'people', help: EXCEL_HELP, columns: [
          { key: 'ho_ten', label: 'Họ và tên', type: 'text', w: 30 },
          { key: 'chuc_danh', label: 'Chức vụ', type: 'select', options: ['HLV trưởng', 'HLV'], w: 16 },
          { key: 'nam_sinh', label: 'Năm sinh', type: 'year', w: 12 },
          { key: 'gioi_tinh', label: 'Giới tính', type: 'select', options: ['Nam', 'Nữ'], w: 12 },
          { key: 'don_vi', label: 'Đơn vị', type: 'unit', w: 22 },
          { key: 'ghi_chu', label: 'Ghi chú', type: 'select', options: ['Tiếp tục', 'Bổ sung'], w: 14 },
          { key: 'trinh_do', label: 'Trình độ chuyên môn (học vấn, chuyên ngành; văn bằng, chứng chỉ quốc tế khác)', type: 'text', w: 0, wide: true },
          { key: 'tham_nien_hl', label: 'Thâm niên huấn luyện (từ năm)', type: 'text', w: 30, cap: true },
          { key: 'thanh_tich_hl', label: 'Thành tích huấn luyện tốt nhất', type: 'text', w: 0, wide: true }
        ] },
        { group: 'Nhân viên y tế' },
        { key: 'ds_yte', label: 'Nhân viên y tế', type: 'people', columns: [
          { key: 'ho_ten', label: 'Họ và tên', type: 'text', w: 30 },
          { key: 'chuc_danh', label: 'Chức danh', type: 'select', options: ['Bác sĩ', 'Nhân viên y tế'], w: 16 },
          { key: 'nam_sinh', label: 'Năm sinh', type: 'year', w: 12 },
          { key: 'gioi_tinh', label: 'Giới tính', type: 'select', options: ['Nam', 'Nữ'], w: 12 },
          { key: 'don_vi', label: 'Đơn vị', type: 'unit', w: 22 },
          { key: 'ghi_chu', label: 'Ghi chú', type: 'select', options: ['Tiếp tục', 'Bổ sung'], w: 14 }
        ] },
        { group: 'Thông tin Vận động viên (Bảng phụ lục 2)' },
        { key: 'ds_vdv', label: 'Vận động viên', type: 'people', help: 'Bấm “Chi tiết” ở từng VĐV để nhập thông tin phụ lục (chiều cao, cân nặng, giải triệu tập, ưu/khuyết điểm…). ' + EXCEL_HELP, columns: [
          { key: 'ho_ten', label: 'Họ và tên', type: 'text', w: 30 },
          { key: 'nam_sinh', label: 'Năm sinh', type: 'year', w: 12 },
          { key: 'gioi_tinh', label: 'Giới tính', type: 'select', options: ['Nam', 'Nữ'], w: 12 },
          { key: 'don_vi', label: 'Đơn vị', type: 'unit', w: 22 },
          { key: 'ghi_chu', label: 'Ghi chú', type: 'select', options: ['Tiếp tục', 'Bổ sung'], w: 14 },
          { key: 'chieu_cao', label: 'Chiều cao (m)', type: 'text', hidden: true },
          { key: 'can_nang', label: 'Cân nặng (kg)', type: 'text', hidden: true },
          { key: 'tham_nien', label: 'Thâm niên tập luyện (từ năm)', type: 'text', hidden: true },
          { key: 'noi_dung', label: 'Nội dung thi đấu sở trường', type: 'text', hidden: true },
          { key: 'hoc_van', label: 'Học văn hóa', type: 'text', hidden: true },
          { key: 'tien_su', label: 'Tiền sử bệnh lý, chấn thương', type: 'text', hidden: true },
          { key: 'giai', label: 'Giải triệu tập chuẩn bị tham dự', type: 'text', hidden: true },
          { key: 'tg_dd', label: 'Thời gian, địa điểm giải', type: 'text', hidden: true },
          { key: 'muc_tieu', label: 'Mục tiêu thành tích', type: 'text', hidden: true },
          { key: 'uu_diem', label: 'Ưu điểm', type: 'text', hidden: true },
          { key: 'khuyet_diem', label: 'Khuyết điểm', type: 'text', hidden: true },
          { key: 'bien_phap', label: 'Biện pháp khắc phục', type: 'text', hidden: true },
          { key: 'thanh_tich', label: 'Thành tích thi đấu tốt nhất năm nay', type: 'text', hidden: true },
          { key: 'du_bao', label: 'Dự báo thành tích năm sau', type: 'text', hidden: true }
        ] },
        { key: 'phu_luc', label: 'Kèm Phụ lục thông tin HLV, VĐV (khổ ngang)', type: 'check', default: true, help: 'Bảng 1 (HLV) lấy từ mục “Thông tin Huấn luyện viên”; Bảng 2 (VĐV) lấy từ mục “Thông tin Vận động viên” (nút “Chi tiết”).' },
        { group: 'Ký' }, fTen('Họ tên HLV trưởng'), fNgay()
      ].filter(Boolean),
      sample: { doi_tuyen: 'Bơi lội', nam: '2027', ds_hlv: [{ ho_ten: 'Lê Văn Q', nam_sinh: '1980', gioi_tinh: 'Nam', don_vi: 'TP. Hồ Chí Minh', chuc_danh: 'HLV trưởng', ghi_chu: 'Tiếp tục', trinh_do: 'Cử nhân Giáo dục thể chất', tham_nien_hl: '2005' }], ds_yte: [{ ho_ten: 'Phạm Thị Y', nam_sinh: '1990', gioi_tinh: 'Nữ', don_vi: 'Hà Nội', chuc_danh: 'Bác sĩ', ghi_chu: 'Bổ sung' }], ds_vdv: [{ ho_ten: 'Nguyễn Văn A', nam_sinh: '2005', gioi_tinh: 'Nam', don_vi: 'Đồng Nai', ghi_chu: 'Tiếp tục', chieu_cao: '1.80', can_nang: '72' }] },
      fileName: function (d) { return 'To trinh de xuat tap huan - ' + (d.doi_tuyen || ''); },
      check: function (d) { return (people(d, 'ds_hlv').length + people(d, 'ds_yte').length + people(d, 'ds_vdv').length + people(d).length) ? [] : [{ level: 'warn', msg: 'Chưa có ai trong danh sách đề xuất (HLV, nhân viên y tế, VĐV).' }]; },
      build: function (d, S) {
        const nam = d.nam || String(new Date().getFullYear() + 1), namTruoc = String((+nam || new Date().getFullYear() + 1) - 1);
        const old = people(d); // dữ liệu cũ (1 danh sách chung)
        let hlv = people(d, 'ds_hlv'), yte = people(d, 'ds_yte'), vdv = people(d, 'ds_vdv');
        if (!hlv.length && !yte.length && !vdv.length && old.length) {
          yte = old.filter(isYTe); hlv = old.filter(function (p) { return !isYTe(p) && isHLV(p); }); vdv = old.filter(function (p) { return !isYTe(p) && !isHLV(p); });
        }
        yte = yte.map(function (p) { return Object.assign({}, p, { chuc_danh: p.chuc_danh || 'Nhân viên y tế' }); });
        vdv = vdv.map(function (p) { return Object.assign({}, p, { chuc_danh: 'VĐV' }); });
        const ld = String(d.lien_doan || '').trim();
        const kg = o.cuc
          ? [['- Lãnh đạo Cục Thể dục thể thao Việt Nam;']].concat(ld ? [['- Lãnh đạo ' + ld + ';']] : []).concat([['- Phòng Thể thao thành tích cao.']])
          : [['- Lãnh đạo ' + S.tenTrungTam + ';'], ['- ' + S.phongQLHL + '.']];
        const rows = [];
        [['Huấn luyện viên', hlv], ['Nhân viên y tế', yte], ['Vận động viên', vdv]].forEach(function (g) {
          rows.push({ group: g[0], align: 'center' });
          const arr = g[1].length ? g[1] : [{}, {}];
          arr.forEach(function (p, i) { rows.push([String(i + 1), p.ho_ten || '', p.nam_sinh || '', p.don_vi || '', p.chuc_danh || '', p.ho_ten ? (p.ghi_chu || '') : '']); });
        });
        const blocks = [
          M.title('TỜ TRÌNH', [['Danh sách đề xuất tập huấn đội ', team(d), ' năm ' + nam]], { rule: true }),
          M.kinhGui(kg),
          P(['Căn cứ kế hoạch tập huấn của đội ', team(d), ' quốc gia năm ' + nam + ';']),
          P(['Để chuẩn bị cho kế hoạch huấn luyện năm ' + nam + ' của đội ', team(d), ' quốc gia, Ban huấn luyện xin đề xuất danh sách cho đội ', team(d), ' quốc gia năm ' + nam + ' như sau:']),
          M.table({ head: [[{ text: 'TT' }, { text: 'Họ và tên' }, { text: 'Năm sinh' }, { text: 'Đơn vị' }, { text: 'Chức danh' }, { text: 'Ghi chú' }]], widths: [8, 30, 12, 22, 14, 14], rows: rows }),
          P(['Ban huấn luyện đội ', team(d), ' quốc gia kính đề nghị ' + (o.cuc ? 'lãnh đạo Cục Thể dục thể thao Việt Nam, ' + (ld ? 'lãnh đạo ' + ld + ', ' : '') + 'lãnh đạo Phòng Thể thao thành tích cao' : 'lãnh đạo Trung tâm, lãnh đạo ' + S.phongQLHL) + ' xem xét.']),
          P(['Trân trọng./.']),
          M.sign([[null, cell(['TM. BAN HUẤN LUYỆN', 'HLV TRƯỞNG'], d.ten_hlv || ' ')]])
        ];
        if (d.phu_luc) {
          const hRows = (hlv.length ? hlv : [{}]).map(function (p, i) { return [String(i + 1), p.ho_ten || '', p.chuc_danh || '', p.don_vi || '', p.nam_sinh || '', p.gioi_tinh || '', p.trinh_do || '', p.tham_nien_hl || '', p.thanh_tich_hl || '']; });
          const vRows = (vdv.length ? vdv : [{}]).map(function (p, i) {
            return [String(i + 1), p.ho_ten || '',
              '1. Đơn vị: ' + (p.don_vi || '') + '\n2. Năm sinh: ' + (p.nam_sinh || '') + '\n3. Giới tính: ' + (p.gioi_tinh || '') + '\n4. Chiều cao (m): ' + (p.chieu_cao || '') + '\n5. Cân nặng (kg): ' + (p.can_nang || '') +
              '\n6. Thâm niên tập luyện (từ năm): ' + (p.tham_nien || '') + '\n7. Nội dung thi đấu sở trường: ' + (p.noi_dung || '') + '\n8. Học văn hóa: ' + (p.hoc_van || '') + '\n9. Tiền sử bệnh lý, chấn thương: ' + (p.tien_su || ''),
              'Tên giải: ' + (p.giai || '') + '\nThời gian, địa điểm: ' + (p.tg_dd || '') + '\nMục tiêu thành tích: ' + (p.muc_tieu || ''),
              p.uu_diem || '', p.khuyet_diem || '', p.bien_phap || '', p.thanh_tich || '', p.du_bao || ''];
          });
          blocks.push(M.pageBreak({ landscape: true }),
            M.appendixTitle([['PHỤ LỤC'], ['THÔNG TIN HUẤN LUYỆN VIÊN, VẬN ĐỘNG VIÊN DỰ KIẾN TẬP HUẤN NĂM ' + nam + ' ĐỘI TUYỂN ' + TEAM(d)]], ['(Kèm theo Tờ trình ', FD(d.ngay_vb), ' của Ban huấn luyện đội ', team(d), ')']),
            P([{ text: '1. THÔNG TIN HUẤN LUYỆN VIÊN:', b: true }], { indent: false, size: 13, keepNext: true }),
            M.table({ size: 11, head: [[{ text: 'TT' }, { text: 'Họ và tên' }, { text: 'Chức vụ' }, { text: 'Đơn vị' }, { text: 'Năm sinh' }, { text: 'Giới tính' }, { text: 'Trình độ chuyên môn (học vấn, chuyên ngành; văn bằng, chứng chỉ quốc tế khác nếu có)' }, { text: 'Thâm niên huấn luyện (từ năm)' }, { text: 'Thành tích huấn luyện tốt nhất' }]],
              widths: [5, 15, 9, 13, 7, 7, 20, 9, 15], rows: hRows }),
            P([{ text: '2. THÔNG TIN VẬN ĐỘNG VIÊN:', b: true }], { indent: false, size: 13, keepNext: true }),
            M.table({ size: 11, head: [[{ text: 'TT' }, { text: 'Họ và tên' }, { text: 'Thông tin cơ bản' }, { text: 'Triệu tập chuẩn bị tham dự giải' }, { text: 'Ưu điểm' }, { text: 'Khuyết điểm' }, { text: 'Biện pháp khắc phục' }, { text: 'Thành tích thi đấu tốt nhất năm ' + namTruoc }, { text: 'Dự báo thành tích năm ' + nam }]],
              widths: [4, 11, 23, 15, 10, 10, 10, 9, 8], align: ['center', 'left', 'left', 'left', 'left', 'left', 'left', 'left', 'left'], rows: vRows }),
            M.sign([[null, cell('HUẤN LUYỆN VIÊN', d.ten_hlv || ' ', { pre: placeDate(d, S) })]], { compact: true }));
        }
        return { formCode: o.code, header: { left: orgTeam(S, d), date: placeDate(d, S) }, blocks: blocks, notes: [NOTE_1, NOTE_END] };
      }
    });
  }

  /* ================= M22 / M23 — Kế hoạch tham dự giải ================= */
  function keHoach(o) {
    T.push({
      id: o.id, code: o.code, category: 'Kế hoạch', target: 'Ban huấn luyện', approver: 'Ban Giám đốc', sibling: o.sibling, place: o.ban ? 'ban' : 'thuduc',
      qdImport: { fields: ['so_qd', 'ngay_qd', 'doi_tuyen'], people: 'ds', peopleDefault: true },
      title: 'Kế hoạch tham dự giải (' + (o.ban ? 'đội tại các Ban' : 'đội tại Thủ Đức, Tp.HCM') + ')',
      description: 'Ban huấn luyện báo cáo kế hoạch tham dự giải: thời gian, địa điểm, thành phần, di chuyển, kinh phí, đề xuất.',
      fields: [
        { group: 'Thông tin chung' },
        fTeam,
        o.ban ? fBan : null,
        fQd[0], fQd[1],
        { key: 'so_qd2', label: 'Số Quyết định cử tham dự giải', type: 'docno', suffix: '/QĐ-TDTTVN', half: true, placeholder: 'VD: 560' },
        { key: 'ngay_qd2', label: 'Ngày Quyết định cử tham dự', type: 'date', half: true },
        { key: 've_viec_qd2', label: 'Quyết định cử tham dự về việc', type: 'text', placeholder: 'VD: cử đoàn VĐV tham dự Giải Vô địch Châu Á năm 2027' },
        { group: 'Kế hoạch' },
        { key: 'ten_giai', label: 'Tên giải tham dự', type: 'text', required: true, placeholder: 'VD: Giải Vô địch Đông Nam Á năm 2027' },
        { key: 'tu_ngay', label: 'Từ ngày', type: 'date', required: true, half: true },
        { key: 'den_ngay', label: 'Đến ngày', type: 'date', required: true, half: true },
        { key: 'dia_diem', label: 'Địa điểm', type: 'text', required: true },
        { key: 'ds', label: 'Thành phần', type: 'people', required: true, help: EXCEL_HELP, columns: [
          { key: 'ho_ten', label: 'Họ và tên', type: 'text', w: 36 },
          { key: 'chuc_vu', label: 'Chức vụ', type: 'text', list: ['HLV trưởng', 'HLV', 'VĐV', 'Bác sĩ'], w: 22 },
          { key: 'du_kien', label: 'Dự kiến thành tích', type: 'text', w: 32 }
        ] },
        { key: 'di', label: 'Kế hoạch di chuyển — Đi', type: 'text', placeholder: 'VD: 08/03/2027, máy bay VN123 TP.HCM – Hà Nội' },
        { key: 've', label: 'Kế hoạch di chuyển — Về', type: 'text' },
        { key: 'kinh_phi', label: 'Kinh phí tham dự: căn cứ theo Quyết định số', type: 'text', placeholder: 'VD: 560/QĐ-TDTTVN ngày 01/03/2027' },
        { key: 'de_xuat', label: 'Đề xuất Trung tâm hỗ trợ (mỗi dòng một nội dung)', type: 'textarea', rows: 3 },
        o.ban ? { key: 'noi_o', label: 'Liên quan đến chỗ ở (gửi thêm Phòng QLND&YHTT)', type: 'check', default: false } : null,
        { group: 'Ký' }, fTen(), fNgay()
      ].filter(Boolean),
      sample: { doi_tuyen: 'Cử tạ', so_qd: '118', ten_giai: 'Giải Vô địch Đông Nam Á năm 2027', dia_diem: 'Bangkok, Thái Lan', di: '08/03/2027, máy bay TP.HCM – Bangkok', ve: '16/03/2027', kinh_phi: '560/QĐ-TDTTVN ngày 01/03/2027', de_xuat: 'Xe đưa đón ra sân bay\nThuốc, dụng cụ y tế', ds: [{ ho_ten: 'Lê Văn Q', chuc_vu: 'HLV' }, { ho_ten: 'Nguyễn Văn A', chuc_vu: 'VĐV', du_kien: 'HCV' }] },
      fileName: function (d) { return 'Ke hoach tham du giai - ' + (d.doi_tuyen || ''); },
      build: function (d, S) {
        const list = people(d);
        const c = { hlv: list.filter(function (p) { return /hlv|huấn luyện/i.test(p.chuc_vu || ''); }).length };
        c.vdv = list.filter(function (p) { return /vđv|vdv|vận động/i.test(p.chuc_vu || ''); }).length;
        const kg = [['- Ban Giám đốc ' + S.tenTrungTam + ';'], ['- ' + S.phongQLHL + ';']];
        if (o.ban) { if (d.noi_o) kg.push(['- ' + S.phongNN + ';']); kg.push(['- ', banRun(d), '.']); } else kg.push(['- ' + S.phongHCTH + '.']);
        const blocks = [
          M.title('KẾ HOẠCH', [['Tham dự ', Fd(d.ten_giai)]], { rule: true }),
          M.kinhGui(kg),
          qdTapHuan(d, { cucTruong: true, taiTT: true }),
          P(['Căn cứ Quyết định số ', docNo(d.so_qd2, '/QĐ-TDTTVN'), ' ', FD(d.ngay_qd2), ' của Cục trưởng Cục Thể dục thể thao Việt Nam về việc ', Fd(d.ve_viec_qd2), ';']),
          P(['Ban huấn luyện đội tuyển ', team(d), ' xin báo cáo kế hoạch tham dự ', Fd(d.ten_giai), ' như sau:']),
          P([{ text: 'Thời gian, địa điểm và thành phần:', b: true }]),
          D(['Thời gian: '].concat(range(d)).concat([';'])),
          D(['Địa điểm: ', Fd(d.dia_diem), ';']),
          D(['Thành phần: ' + (list.length ? withNum(c.hlv) + ' HLV và ' + withNum(c.vdv) + ' VĐV' : '…… HLV và …… VĐV') + ' (danh sách dưới đây).']),
          M.table({ head: [[{ text: 'STT' }, { text: 'Họ và tên' }, { text: 'Chức vụ' }, { text: 'Dự kiến thành tích' }]], widths: [10, 40, 20, 30], rows: list.length ? list.map(function (p, i) { return [String(i + 1), p.ho_ten || '', p.chuc_vu || '', p.du_kien || '']; }) : emptyRows(4, 4) }),
          P([{ text: '1. Kế hoạch di chuyển:', b: true }]),
          D(['Đi: ', Fd(d.di), ';']),
          D(['Về: ', Fd(d.ve), '.']),
          P([{ text: '2. Kinh phí tham dự: ', b: true }, 'Căn cứ theo Quyết định số ', Fd(d.kinh_phi), '.']),
          P([{ text: '3. Đề xuất, kiến nghị:', b: true }]),
          P(['Để tạo điều kiện thuận lợi cho đoàn hoàn thành nhiệm vụ được giao, Ban huấn luyện kính đề nghị Trung tâm hỗ trợ:'])
        ];
        const dx = String(d.de_xuat || '').split('\n').map(endDot).filter(Boolean);
        (dx.length ? dx : ['']).forEach(function (t, i, a) { blocks.push(D([t ? t : F('', '……………………………'), i === a.length - 1 ? '.' : ';'])); });
        blocks.push(P(['Kính mong Lãnh đạo Trung tâm xem xét, chấp thuận để Ban huấn luyện và đội tuyển thực hiện tốt nhiệm vụ được giao.']), P(['Trân trọng./.']));
        const bhl = cell(['TM. BAN HUẤN LUYỆN', 'HUẤN LUYỆN VIÊN'], d.ten_hlv || ' ');
        blocks.push(M.sign(o.ban
          ? [(d.noi_o ? [cell(S.phongNNTat)] : []).concat([cell(S.phongQLHLTat), bhl]), [cell('BAN GIÁM ĐỐC'), cell(BAN_UP(d))]]
          : [[cell(S.phongQLHLTat), bhl], [cell('BAN GIÁM ĐỐC'), cell(S.phongHCTHTat)]], { compact: true }));
        return { formCode: o.code, header: { left: orgCenter(S), leftAfter: [{ text: 'ĐỘI TUYỂN ' + TEAM(d), b: true }], date: placeDate(d, S) }, blocks: blocks, notes: [NOTE_1, NOTE_END] };
      },
      check: function (d) { const n = U.daysInclusive(d.tu_ngay, d.den_ngay); return (n != null && n < 1) ? [{ level: 'error', msg: '“Đến ngày” phải sau hoặc bằng “Từ ngày”.' }] : []; }
    });
  }

  /* ================= M24 / M25 — Tờ trình nghỉ Lễ, Tết ================= */
  function nghiLe(o) {
    T.push({
      id: o.id, code: o.code, category: 'Tờ trình', target: 'Ban huấn luyện', approver: 'Ban Giám đốc', sibling: o.sibling, place: o.ban ? 'ban' : 'thuduc',
      qdImport: { fields: ['so_qd', 'ngay_qd', 'doi_tuyen'], people: 'ds', peopleDefault: true },
      title: 'Tờ trình nghỉ Lễ, Tết (' + (o.ban ? 'đội tại các Ban' : 'đội tại Thủ Đức, Tp.HCM') + ')',
      description: 'Ban huấn luyện đề nghị cho HLV, VĐV về nghỉ Lễ, Tết theo Thông báo của Trung tâm, kèm danh sách ngày về, ngày tập trung.',
      fields: [
        { group: 'Thông tin chung' },
        fTeam,
        o.ban ? fBan : null,
        fQd[0], fQd[1],
        { key: 'so_tb', label: 'Số Thông báo nghỉ Lễ, Tết của Trung tâm', type: 'docno', suffix: '/TB-HLTTQG', half: true, placeholder: 'VD: 25' },
        { key: 'ngay_tb', label: 'Ngày Thông báo', type: 'date', half: true },
        { key: 'dip_tb', label: 'Thông báo về việc', type: 'text', default: 'nghỉ Tết Dương lịch và Âm lịch năm 2027 đối với các đội tuyển quốc gia' },
        { group: 'Nội dung' },
        { key: 'dip', label: 'Dịp nghỉ', type: 'text', required: true, default: 'Tết Nguyên đán năm 2027', placeholder: 'VD: Tết Nguyên đán năm 2027' },
        { key: 'noi_ve', label: 'Về (nơi)', type: 'text', default: 'địa phương' },
        { key: 'ngay_ve', label: 'Ngày về (chung)', type: 'date', half: true },
        { key: 'ngay_tt', label: 'Ngày tập trung lại (chung)', type: 'date', half: true },
        { key: 'ds', label: 'HLV, VĐV nghỉ', type: 'people', required: true, help: EXCEL_HELP + ' Ô ngày để trống: lấy ngày chung.', columns: [
          { key: 'ho_ten', label: 'Họ và tên', type: 'text', w: 34 },
          { key: 'ngay_ve', label: 'Ngày về (dd/mm/yyyy)', type: 'text', w: 18 },
          { key: 'ngay_tt', label: 'Ngày tập trung (dd/mm/yyyy)', type: 'text', w: 18 },
          { key: 'ghi_chu', label: 'Ghi chú', type: 'text', w: 20 }
        ] },
        { key: 'giu_che_do', label: 'Đề nghị giữ nguyên chế độ tiền dinh dưỡng', type: 'check', default: true },
        { group: 'Ký' }, fTen(), fNgay()
      ].filter(Boolean),
      sample: { doi_tuyen: 'Bắn cung', so_qd: '125', so_tb: '25', dip: 'Tết Nguyên đán năm 2027', ngay_ve: '2027-02-03', ngay_tt: '2027-02-12', ds: [{ ho_ten: 'Lê Văn Q' }, { ho_ten: 'Nguyễn Thị M', ngay_ve: '04/02/2027' }] },
      fileName: function (d) { return 'To trinh nghi Le Tet - ' + (d.doi_tuyen || ''); },
      build: function (d, S) {
        const list = people(d);
        const last = o.ban ? banRun(d) : S.phongNN;
        const blocks = [
          M.title('TỜ TRÌNH', [['Về việc HLV, VĐV đội ', team(d), ' về nghỉ ', Fd(d.dip)]], { rule: true }),
          M.kinhGui([['- Ban Giám đốc ' + S.tenTrungTam + ';'], ['- ' + S.phongQLHL + ';'], ['- ', last, '.']]),
          qdTapHuan(d, { cucTruong: true, taiTT: true }),
          P(['Căn cứ Thông báo số ', docNo(d.so_tb, '/TB-HLTTQG'), ' ', FD(d.ngay_tb), ' về việc ', Fd(d.dip_tb), ';']),
          P(['Nhằm tạo điều kiện cho HLV, VĐV được sắp xếp thời gian về ', Fd(d.noi_ve), ', thăm gia đình, Ban Huấn luyện kính đề nghị Ban Giám đốc Trung tâm, lãnh đạo ' + S.phongQLHL + ', ', last, ' xem xét, chấp thuận cho HLV, VĐV có tên sau nghỉ ', Fd(d.dip), ' theo thời gian sau (danh sách đính kèm).'])
        ];
        if (d.giu_che_do) blocks.push(P(['Đề nghị Trung tâm giữ nguyên chế độ tiền dinh dưỡng và chuyển vào tài khoản cá nhân của HLV, VĐV theo quy định.']));
        blocks.push(
          P(['Ban Huấn luyện cam kết phối hợp cùng địa phương quản lý chặt chẽ thời gian nghỉ phép của HLV, VĐV; yêu cầu các HLV, VĐV trở lại tập huấn đúng thời gian quy định, đảm bảo duy trì kỷ luật, thể lực và chất lượng chuyên môn theo kế hoạch huấn luyện chung của Trung tâm.']),
          P(['Rất mong được sự chấp thuận của lãnh đạo.']),
          P(['Trân trọng./.']),
          M.sign([[cell(S.phongQLHLTat), cell('BAN HUẤN LUYỆN', d.ten_hlv || ' ')], [cell(o.ban ? BAN_UP(d) : S.phongNNTat), cell('KẾ TOÁN TRƯỞNG')], [cell('BAN GIÁM ĐỐC')]], { compact: true }),
          M.pageBreak(),
          M.appendixTitle([['DANH SÁCH ĐỘI TUYỂN ' + TEAM(d) + ' NGHỈ ' + upperRuns(d.dip, '……')]], ['(Kèm theo Tờ trình ', FD(d.ngay_vb), ' của Ban huấn luyện)']),
          M.table({ head: [[{ text: 'STT', rowSpan: 2 }, { text: 'Họ và tên', rowSpan: 2 }, { text: 'Thời gian', colSpan: 2 }, { text: 'Ghi chú', rowSpan: 2 }], [{ text: 'Ngày về' }, { text: 'Ngày tập trung' }]],
            widths: [10, 38, 18, 18, 16], align: ['center', 'left', 'center', 'center', 'left'],
            rows: list.length ? list.map(function (p, i) { return [String(i + 1), p.ho_ten || '', p.ngay_ve || U.fmtShort(d.ngay_ve) || '', p.ngay_tt || U.fmtShort(d.ngay_tt) || '', p.ghi_chu || '']; }) : emptyRows(5, 5) })
        );
        return { formCode: o.code, header: { left: orgCenter(S), leftAfter: [{ text: 'ĐỘI TUYỂN ' + TEAM(d), b: true }], date: placeDate(d, S) }, blocks: blocks, notes: [NOTE_1, NOTE_END] };
      },
      check: function (d) { const n = U.daysInclusive(d.ngay_ve, d.ngay_tt); return (n != null && n < 1) ? [{ level: 'error', msg: '“Ngày tập trung lại” phải sau “Ngày về”.' }] : []; }
    });
  }

  /* ================= M27 — Báo cáo tổng kết công tác huấn luyện của BHL ================= */
  T.push({
    id: 'M27', code: 'M27', category: 'Báo cáo', target: 'Ban huấn luyện', approver: 'Lãnh đạo Trung tâm',
    qdImport: { fields: ['so_qd', 'ngay_qd', 'doi_tuyen'], people: 'ds', peopleDefault: true },
    title: 'Báo cáo tổng kết công tác huấn luyện năm của Ban huấn luyện',
    description: 'Báo cáo tổng kết năm và phương hướng năm sau: thành phần đội, thuận lợi/khó khăn, chuyên môn, kết quả giải, đề xuất (8 bảng).',
    fields: [
      { group: 'Thông tin chung' },
      fTeam, fQd[0], fQd[1],
      { key: 'nam', label: 'Năm báo cáo', type: 'text', half: true, auto: function (d) { return String(U.year(d.ngay_vb) || new Date().getFullYear()); } },
      { group: 'I. Tình hình chung' },
      { key: 'ds', label: 'Bảng 1 — Danh sách đội (HLV, VĐV)', type: 'people', required: true, help: EXCEL_HELP + ' Cột ưu/khuyết điểm (Bảng 3) nhập qua Excel.', columns: [
        { key: 'ho_ten', label: 'Họ và tên', type: 'text', w: 30 },
        { key: 'nam_sinh', label: 'Năm sinh', type: 'year', w: 12 },
        { key: 'gioi_tinh', label: 'Giới tính', type: 'select', options: ['Nam', 'Nữ'], w: 12 },
        { key: 'chuc_danh', label: 'Chức danh', type: 'text', list: ['HLV trưởng', 'HLV', 'VĐV'], w: 16 },
        { key: 'don_vi', label: 'Đơn vị', type: 'unit', w: 22 },
        { key: 'tiep_tuc', label: 'Đề nghị tiếp tục năm sau', type: 'select', options: ['Có', 'Không'], w: 14 },
        { key: 'uu_diem', label: 'Ưu điểm', type: 'text', hidden: true, only: 'vdv' },
        { key: 'khuyet_diem', label: 'Khuyết điểm', type: 'text', hidden: true, only: 'vdv' },
        { key: 'khac_phuc', label: 'Hướng khắc phục', type: 'text', hidden: true, only: 'vdv' },
        { key: 'du_bao', label: 'Dự báo', type: 'text', hidden: true, only: 'vdv' }
      ] },
      { key: 'ds_thoi', label: 'Bảng 2 — VĐV thôi tập huấn trong năm', type: 'people', columns: [
        { key: 'ho_ten', label: 'Họ và tên', type: 'text', w: 30 }, { key: 'nam_sinh', label: 'Năm sinh', type: 'year', w: 12 },
        { key: 'chuc_danh', label: 'Chức danh', type: 'text', w: 14 }, { key: 'don_vi', label: 'Đơn vị', type: 'unit', w: 20 }, { key: 'ly_do', label: 'Lý do', type: 'text', w: 24 }
      ] },
      { key: 'thuan_loi', label: 'Thuận lợi', type: 'textarea', rows: 3 },
      { key: 'kho_khan', label: 'Khó khăn', type: 'textarea', rows: 3 },
      { group: 'II. Công tác giáo dục chính trị, tư tưởng' },
      { key: 'giao_duc', label: 'Nội dung', type: 'textarea', rows: 3 },
      { group: 'III. Công tác chuyên môn' },
      { key: 'giai', label: 'Bảng 4 — Kết quả các giải tham gia', type: 'people', columns: [
        { key: 'loai', label: 'Loại giải', type: 'select', options: ['Quốc tế', 'Trong nước'], w: 14 }, { key: 'ten_giai', label: 'Tên giải', type: 'text', w: 30 },
        { key: 'hlv', label: 'Số HLV', type: 'text', w: 8 }, { key: 'vdv', label: 'Số VĐV', type: 'text', w: 8 }, { key: 'thoi_gian', label: 'Thời gian', type: 'text', w: 14 },
        { key: 'dia_diem', label: 'Địa điểm', type: 'text', w: 16 }, { key: 'hcv', label: 'HCV', type: 'text', w: 6 }, { key: 'hcb', label: 'HCB', type: 'text', w: 6 }, { key: 'hcd', label: 'HCĐ', type: 'text', w: 6 }
      ] },
      { key: 'thanh_tich', label: 'Bảng 5 — VĐV có thành tích', type: 'people', columns: [
        { key: 'ho_ten', label: 'Họ và tên', type: 'text', w: 34 }, { key: 'don_vi', label: 'Đơn vị', type: 'unit', w: 26 }, { key: 'thanh_tich', label: 'Thành tích', type: 'text', w: 40 }
      ] },
      { group: 'IV – V. Sinh hoạt, vấn đề khác' },
      { key: 'sinh_hoat', label: 'IV. Các mặt sinh hoạt ăn ở của VĐV', type: 'textarea', rows: 3 },
      { key: 'van_de_khac', label: 'V. Các vấn đề khác', type: 'textarea', rows: 2 },
      { group: 'VI. Đề xuất, kiến nghị' },
      { key: 'de_xuat_thoi', label: 'Bảng 6 — Đề nghị thôi tập huấn', type: 'people', columns: [
        { key: 'ho_ten', label: 'Họ và tên', type: 'text', w: 30 }, { key: 'nam_sinh', label: 'Năm sinh', type: 'year', w: 12 }, { key: 'don_vi', label: 'Đơn vị', type: 'unit', w: 20 },
        { key: 'tham_nien', label: 'Thâm niên tập luyện', type: 'text', w: 14 }, { key: 'ly_do', label: 'Lý do thôi tập huấn', type: 'text', w: 24 }
      ] },
      { key: 'bo_sung', label: 'Bảng 7 — Đề nghị bổ sung VĐV', type: 'people', columns: [
        { key: 'ho_ten', label: 'Họ và tên', type: 'text', w: 30 }, { key: 'nam_sinh', label: 'Năm sinh', type: 'year', w: 12 }, { key: 'don_vi', label: 'Đơn vị', type: 'unit', w: 20 },
        { key: 'ghi_chu', label: 'Ghi chú', type: 'text', w: 16 }, { key: 'thanh_tich', label: 'Thành tích', type: 'text', w: 22 }
      ] },
      { key: 'kien_nghi', label: 'Kiến nghị', type: 'textarea', rows: 3 },
      { group: 'Ký' }, fTen('Họ tên HLV trưởng'), fNgay()
    ],
    sample: { doi_tuyen: 'Bơi lội', so_qd: '125', nam: '2026', ds: [{ ho_ten: 'Lê Văn Q', nam_sinh: '1980', gioi_tinh: 'Nam', chuc_danh: 'HLV trưởng', don_vi: 'TP. Hồ Chí Minh', tiep_tuc: 'Có' }, { ho_ten: 'Nguyễn Văn A', nam_sinh: '2005', gioi_tinh: 'Nam', chuc_danh: 'VĐV', don_vi: 'Đồng Nai', tiep_tuc: 'Có' }, { ho_ten: 'Trần Thị B', nam_sinh: '2006', gioi_tinh: 'Nữ', chuc_danh: 'VĐV', don_vi: 'Hà Nội', tiep_tuc: 'Có' }],
      giai: [{ loai: 'Quốc tế', ten_giai: 'Vô địch Đông Nam Á', hlv: '1', vdv: '2', thoi_gian: '6/2026', dia_diem: 'Thái Lan', hcv: '1', hcb: '0', hcd: '1' }, { loai: 'Trong nước', ten_giai: 'Vô địch quốc gia', hlv: '1', vdv: '2', thoi_gian: '9/2026', dia_diem: 'Hà Nội', hcv: '2', hcb: '1', hcd: '0' }],
      thanh_tich: [{ ho_ten: 'Nguyễn Văn A', don_vi: 'Đồng Nai', thanh_tich: 'HCV 100m tự do – Vô địch Đông Nam Á' }] },
    fileName: function (d) { return 'Bao cao tong ket BHL - ' + (d.doi_tuyen || ''); },
    build: function (d, S) {
      const nam = d.nam || String(U.year(d.ngay_vb) || new Date().getFullYear()), namSau = String((+nam || new Date().getFullYear()) + 1);
      const list = people(d), thoi = people(d, 'ds_thoi'), giaiL = people(d, 'giai'), tt = people(d, 'thanh_tich'), dxt = people(d, 'de_xuat_thoi'), bs = people(d, 'bo_sung');
      const c = countRoles(list), vdvL = list.filter(function (p) { return !isHLV(p); });
      const text = function (v, ph) { const a = String(v || '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean); return a.length ? a.map(function (x) { return P([x]); }) : [P([F('', ph || '……………………………………………………')])]; };
      const H = function (t) { return P([{ text: t, b: true }], { keepNext: true }); };
      const cap = function (t) { return P([{ text: t, i: true, b: true }], { indent: false, align: 'left', size: 13, after: 3, keepNext: true }); };
      const n = function (v) { return parseInt(v, 10) || 0; };
      const sum = function (arr, k) { return arr.reduce(function (a, p) { return a + n(p[k]); }, 0); };
      const blocks = [
        M.title('BÁO CÁO', [['TỔNG KẾT CÔNG TÁC HUẤN LUYỆN NĂM ' + nam], ['PHƯƠNG HƯỚNG NHIỆM VỤ NĂM ' + namSau]], { rule: true }),
        qdTapHuan(d, { cucTruong: true, taiTT: true }),
        P(['Căn cứ kế hoạch huấn luyện năm ' + nam + ' đã được Lãnh đạo ' + S.tenTrungTam + ' phê duyệt. Qua quá trình tổ chức thực hiện theo kế hoạch huấn luyện, Ban huấn luyện (BHL) xin báo cáo tổng kết công tác huấn luyện năm ' + nam + ' như sau:']),
        H('I. TÌNH HÌNH CHUNG'), H('1. Thành phần đội'),
        P(['Theo Quyết định của Cục TDTTVN, đội tuyển ', team(d), ' tập huấn tại ' + S.tenTrungTam + ' gồm có ' + (list.length ? withNum(c.hlv) + ' HLV và ' + withNum(c.vdv) + ' VĐV' : '…… HLV và …… VĐV') + ', thành phần đội như sau:']),
        cap('Bảng 1. Danh sách đội'),
        M.table({ head: [[{ text: 'TT' }, { text: 'Họ và tên' }, { text: 'Năm sinh' }, { text: 'Chức danh' }, { text: 'Đơn vị' }]], widths: [8, 36, 14, 16, 26], rows: list.length ? list.map(function (p, i) { return [String(i + 1), p.ho_ten || '', p.nam_sinh || '', p.chuc_danh || '', p.don_vi || '']; }) : emptyRows(2, 5) }),
        cap('Bảng 2. Danh sách VĐV thôi tập huấn'),
        M.table({ head: [[{ text: 'TT' }, { text: 'Họ và tên' }, { text: 'Năm sinh' }, { text: 'Chức danh' }, { text: 'Đơn vị' }, { text: 'Lý do' }]], widths: [7, 28, 11, 13, 19, 22], rows: thoi.length ? thoi.map(function (p, i) { return [String(i + 1), p.ho_ten || '', p.nam_sinh || '', p.chuc_danh || '', p.don_vi || '', p.ly_do || '']; }) : [['', 'Không có', '', '', '', '']] }),
        H('2. Thuận lợi và khó khăn'), P([{ text: 'a. Thuận lợi:', i: true }])
      ];
      text(d.thuan_loi).forEach(function (x) { blocks.push(x); });
      blocks.push(P([{ text: 'b. Khó khăn:', i: true }]));
      text(d.kho_khan).forEach(function (x) { blocks.push(x); });
      blocks.push(H('II. CÔNG TÁC GIÁO DỤC CHÍNH TRỊ, TƯ TƯỞNG'));
      text(d.giao_duc).forEach(function (x) { blocks.push(x); });
      blocks.push(H('III. CÔNG TÁC CHUYÊN MÔN'), cap('Bảng 3. Đánh giá VĐV'),
        M.table({ head: [[{ text: 'TT' }, { text: 'Họ và tên' }, { text: 'Ưu điểm' }, { text: 'Khuyết điểm' }, { text: 'Hướng khắc phục' }, { text: 'Dự báo' }]], widths: [7, 25, 17, 17, 17, 17], rows: vdvL.length ? vdvL.map(function (p, i) { return [String(i + 1), p.ho_ten || '', p.uu_diem || '', p.khuyet_diem || '', p.khac_phuc || '', p.du_bao || '']; }) : emptyRows(2, 6) }),
        cap('Bảng 4. Kết quả các giải tham gia trong năm ' + nam));
      const gRows = [];
      const qt = giaiL.filter(function (g) { return g.loai !== 'Trong nước'; }), tn = giaiL.filter(function (g) { return g.loai === 'Trong nước'; });
      const gr = function (arr) { return (arr.length ? arr : [{}]).map(function (g, i) { return [String(i + 1), g.ten_giai || '', g.hlv || '', g.vdv || '', g.thoi_gian || '', g.dia_diem || '', g.hcv || '', g.hcb || '', g.hcd || '']; }); };
      const tot = function (arr, label) { return { b: true, cells: [{ runs: label, span: 6, align: 'center' }, String(sum(arr, 'hcv')), String(sum(arr, 'hcb')), String(sum(arr, 'hcd'))] }; };
      gRows.push({ cells: [{ runs: 'I', align: 'center' }, { runs: 'Quốc tế', span: 8, align: 'left' }], b: true });
      gr(qt).forEach(function (r) { gRows.push(r); });
      gRows.push(tot(qt, 'Cộng I'));
      gRows.push({ cells: [{ runs: 'II', align: 'center' }, { runs: 'Trong nước', span: 8, align: 'left' }], b: true });
      gr(tn).forEach(function (r) { gRows.push(r); });
      gRows.push(tot(tn, 'Cộng II'));
      gRows.push(tot(giaiL, 'Tổng cộng I + II'));
      blocks.push(M.table({ size: 12, head: [[{ text: 'Số TT', rowSpan: 2 }, { text: 'Tên giải', rowSpan: 2 }, { text: 'HLV', rowSpan: 2 }, { text: 'VĐV', rowSpan: 2 }, { text: 'Thời gian', rowSpan: 2 }, { text: 'Địa điểm', rowSpan: 2 }, { text: 'Thành tích', colSpan: 3 }], [{ text: 'HCV' }, { text: 'HCB' }, { text: 'HCĐ' }]],
        widths: [7, 29, 7, 7, 12, 14, 8, 8, 8], align: ['center', 'left', 'center', 'center', 'center', 'center', 'center', 'center', 'center'], rows: gRows }));
      blocks.push(cap('Bảng 5. Các VĐV tham gia giải có thành tích'),
        M.table({ head: [[{ text: 'TT' }, { text: 'Họ và tên' }, { text: 'Đơn vị' }, { text: 'Thành tích' }]], widths: [8, 30, 22, 40], rows: tt.length ? tt.map(function (p, i) { return [String(i + 1), p.ho_ten || '', p.don_vi || '', p.thanh_tich || '']; }) : emptyRows(2, 4) }),
        H('IV. CÁC MẶT SINH HOẠT ĂN Ở CỦA VẬN ĐỘNG VIÊN'));
      text(d.sinh_hoat).forEach(function (x) { blocks.push(x); });
      blocks.push(H('V. CÁC VẤN ĐỀ KHÁC'));
      text(d.van_de_khac).forEach(function (x) { blocks.push(x); });
      const tiep = list.filter(function (p) { return p.tiep_tuc !== 'Không'; });
      blocks.push(H('VI. ĐỀ XUẤT, KIẾN NGHỊ'), H('1. Đề xuất'), cap('Bảng 6. Danh sách đề nghị thôi tập huấn'),
        M.table({ head: [[{ text: 'STT' }, { text: 'Họ và tên' }, { text: 'Năm sinh' }, { text: 'Đơn vị' }, { text: 'Thâm niên tập luyện' }, { text: 'Lý do thôi tập huấn' }]], widths: [7, 26, 11, 19, 13, 24], rows: dxt.length ? dxt.map(function (p, i) { return [String(i + 1), p.ho_ten || '', p.nam_sinh || '', p.don_vi || '', p.tham_nien || '', p.ly_do || '']; }) : [['', 'Không có', '', '', '', '']] }),
        cap('Bảng 7. Danh sách đề nghị bổ sung VĐV năm ' + namSau),
        M.table({ head: [[{ text: 'TT' }, { text: 'Họ và tên' }, { text: 'Năm sinh' }, { text: 'Đơn vị' }, { text: 'Ghi chú' }, { text: 'Thành tích ' + nam }]], widths: [7, 28, 11, 20, 14, 20], rows: bs.length ? bs.map(function (p, i) { return [String(i + 1), p.ho_ten || '', p.nam_sinh || '', p.don_vi || '', p.ghi_chu || '', p.thanh_tich || '']; }) : [['', 'Không có', '', '', '', '']] }),
        cap('Bảng 8. Danh sách HLV, VĐV tiếp tục đề nghị tập huấn năm ' + namSau),
        M.table({ head: [[{ text: 'TT', rowSpan: 2 }, { text: 'Họ và tên', rowSpan: 2 }, { text: 'Năm sinh', colSpan: 2 }, { text: 'Chức danh', rowSpan: 2 }, { text: 'Đơn vị', rowSpan: 2 }, { text: 'Ghi chú', rowSpan: 2 }], [{ text: 'Nam' }, { text: 'Nữ' }]],
          widths: [7, 29, 10, 10, 14, 20, 10], rows: tiep.length ? tiep.map(function (p, i) { const nu = p.gioi_tinh === 'Nữ'; return [String(i + 1), p.ho_ten || '', nu ? '' : (p.nam_sinh || ''), nu ? (p.nam_sinh || '') : '', p.chuc_danh || '', p.don_vi || '', '']; }) : emptyRows(2, 7) }),
        H('2. Kiến nghị'));
      text(d.kien_nghi).forEach(function (x) { blocks.push(x); });
      blocks.push(P(['Trên đây là báo cáo tổng kết công tác huấn luyện năm ' + nam + ' và phương hướng nhiệm vụ năm ' + namSau + ' của đội tuyển ', team(d), ' tập huấn tại ' + S.tenTrungTam + '. Kính mong các cấp lãnh đạo quan tâm, xem xét, tạo điều kiện và có ý kiến chỉ đạo để BHL hoàn thành tốt hơn nhiệm vụ công tác./.']),
        M.sign([[cell(['Ý KIẾN CỦA', 'LÃNH ĐẠO TRUNG TÂM']), cell(['TM. BAN HUẤN LUYỆN', 'HLV TRƯỞNG'], d.ten_hlv || ' ')]]),
        P([{ text: 'Nơi nhận:', b: true, i: true }], { indent: false, align: 'left', size: 12, after: 0 }),
        P(['- BGĐ Trung tâm (để báo cáo);'], { indent: false, align: 'left', size: 11, after: 0 }),
        P(['- Phòng QLHL&CTCT (lưu);'], { indent: false, align: 'left', size: 11, after: 0 }),
        P(['- Lưu BHL.'], { indent: false, align: 'left', size: 11, after: 0 }));
      return { formCode: 'M27', header: { left: orgTeam(S, d), date: placeDate(d, S) }, blocks: blocks, notes: [NOTE_1, NOTE_END] };
    }
  });

  tiepNhan({ id: 'M19', code: 'M19', ban: true, sibling: 'M26' });
  deXuat({ id: 'M20', code: 'M20', cuc: false });
  deXuat({ id: 'M21', code: 'M21', cuc: true });
  keHoach({ id: 'M22', code: 'M22', ban: false, sibling: 'M23' });
  keHoach({ id: 'M23', code: 'M23', ban: true, sibling: 'M22' });
  nghiLe({ id: 'M24', code: 'M24', ban: true, sibling: 'M25' });
  nghiLe({ id: 'M25', code: 'M25', ban: false, sibling: 'M24' });
  tiepNhan({ id: 'M26', code: 'M26', ban: false, sibling: 'M19' });
  /* ================= M28 — Kế hoạch huấn luyện năm (đội tuyển / đội tuyển trẻ) ================= */
  (function () {
    const LH = function (lbl, key, rows) { return { key: key, label: lbl, type: 'textarea', rows: rows || 3 }; };
    const L = function (key, label, cols, help) { return { key: key, label: label, type: 'people', help: help || EXCEL_HELP, columns: cols }; };
    const C = function (key, label, w, o) { return Object.assign({ key: key, label: label, type: 'text', w: w || 20 }, o || {}); };
    const HID = function (key, label, o) { return Object.assign({ key: key, label: label, type: 'text', hidden: true }, o || {}); };
    // Nội dung gợi ý của mẫu: in khi để trống (nếu chọn "Điền sẵn nội dung gợi ý")
    const DEF = {
      mt_cb: ['Phát triển năng lực thể chất chung.', 'Phát triển năng lực vận động đặc thù cho môn thể thao (chuyên môn).', 'Phát triển, hoàn thiện kỹ chiến thuật.', 'Phát triển năng lực tâm lý.', 'Phát triển kiến thức về lý thuyết, phương pháp, luật thi đấu cho VĐV.'],
      nv_cbc: ['Kiểm tra sức khoẻ, chuyên môn (test);', 'Phát triển thể lực chung (sức mạnh chung, SM tối đa, sức bền ưa khí, tốc độ, sức nhanh linh hoạt…);', 'Phát triển thể lực chuyên môn (SM tốc độ, SM bền, sức bền yếm khí, tốc độ, linh hoạt chuyên môn…);', 'Phát triển, củng cố kỹ chiến thuật;', 'Phát triển năng lực tâm lý;', 'Phát triển kiến thức về lý thuyết, phương pháp, luật thi đấu…;', 'Học văn hoá (VĐV năng khiếu/trẻ).'],
      nv_cbcm: ['Duy trì thể lực chung (sức mạnh chung, SM tối đa, sức bền ưa khí, tốc độ, linh hoạt…);', 'Phát triển thể lực chuyên môn (SM tốc độ, SM bền, sức bền yếm khí, tốc độ, linh hoạt chuyên môn…);', 'Củng cố, hoàn thiện kỹ chiến thuật;', 'Chuẩn bị năng lực tâm lý thi đấu;', 'Kiểm tra chuyên môn;', 'Học văn hoá (VĐV năng khiếu/trẻ).'],
      ct_tl: ['Bài tập, lượng vận động…'], ct_kct: ['Bài tập, lượng vận động…'], ct_tlg: [],
      mt_td: ['Tiếp tục phát triển các năng lực vận động và năng lực tâm lý phù hợp với môn thể thao.', 'Củng cố và hoàn thiện kỹ chiến thuật.', 'Duy trì trạng thái thể lực tốt nhất.', 'Trang bị kiến thức (kinh nghiệm thi đấu, chiến lược thi đấu, đặc thù đối phương, luật thi đấu…).'],
      nv_cbtd: ['Thi đấu (kiểm tra, tập, giao hữu…) để HLV có thể đánh giá chính xác và toàn diện về trình độ chuẩn bị thể lực, kỹ chiến thuật, tâm lý…', 'Thực hiện các điều chỉnh cần thiết.'],
      ct_cbtd: ['Đặc điểm: giảm cường độ và khối lượng.'],
      dc_td: ['Điều chỉnh lượng vận động, hồi phục.'],
      nd_ct: ['Tổng kết, đánh giá kế hoạch chu kỳ và điều chỉnh cho chu kỳ tiếp theo.', 'Nghỉ ngơi hồi phục, điều trị chấn thương (nếu có).']
    };
    const LG = function (key, label, sec, def) { return HID(key, label, { long: true, sec: sec, note: def && def.length ? 'Để trống = dùng gợi ý của mẫu: ' + def.join(' ') : '' }); };
    const GD = ['Chuẩn bị chung', 'Chuẩn bị chuyên môn', 'Chuẩn bị thi đấu'];
    T.push({
      id: 'M28', code: 'M28', category: 'Kế hoạch', target: 'Ban huấn luyện', approver: 'Lãnh đạo Trung tâm',
      fileImport: { kind: 'm28' },
      qdImport: { fields: ['so_qd', 'ngay_qd', 'doi_tuyen'], people: 'ds_vdv', split: { hlv: 'ds_bhl', yte: 'ds_bhl', vdv: 'ds_vdv' }, peopleDefault: true },
      title: 'Kế hoạch huấn luyện năm (đội tuyển / đội tuyển trẻ)',
      description: 'Kế hoạch huấn luyện năm: Phần I kế hoạch chung (thực trạng, mục tiêu, lịch thi đấu – tập huấn, điều kiện), Phần II kế hoạch chuyên môn theo chu kỳ, Phụ lục thiết bị. Tải file Word / Excel / PDF lên để tự điền.',
      fields: [
        { group: 'Thông tin chung' },
        fTeam,
        { key: 'cap', label: 'Cấp đội', type: 'select', options: ['Đội tuyển', 'Đội tuyển trẻ'], half: true },
        { key: 'nam', label: 'Năm kế hoạch', type: 'text', half: true, auto: function (d) { return String(U.year(d.ngay_vb) || new Date().getFullYear()); } },
        fQd[0], fQd[1],
        { group: 'Phần I – I. Mục đích, nhiệm vụ' },
        LH('1. Mục đích', 'muc_dich'), LH('Nhiệm vụ của BHL (phân công chuyên gia, HLV trưởng, HLV)', 'nv_bhl'), LH('Nhiệm vụ của VĐV', 'nv_vdv'),
        LH('Huấn luyện thể lực', 'hl_the_luc', 2), LH('Huấn luyện kỹ thuật', 'hl_ky_thuat', 2), LH('Huấn luyện chiến thuật', 'hl_chien_thuat', 2), LH('Huấn luyện tâm lý', 'hl_tam_ly', 2), LH('Kiểm tra, đánh giá', 'kiem_tra', 2),
        { group: 'II. Đánh giá thực trạng' },
        L('ds_cg', '1. Chuyên gia', [C('ho_ten', 'Họ và tên', 26), C('nam_sinh', 'Năm sinh', 12, { type: 'year' }), C('gioi_tinh', 'Giới tính', 12, { type: 'select', options: ['Nam', 'Nữ'] }), C('quoc_tich', 'Quốc tịch', 16), C('chuyen_mon', 'Chuyên môn', 18), C('thanh_tich', 'Thành tích huấn luyện tốt nhất', 0, { wide: true }), C('kinh_phi', 'Kinh phí', 18, { cap: true }), C('thoi_gian', 'Thời gian thuê', 18, { cap: true })]),
        L('ds_bhl', '2. Ban huấn luyện', [C('ho_ten', 'Họ và tên', 26), C('chuc_danh', 'Chức vụ', 16, { list: ['HLV trưởng', 'HLV', 'Bác sĩ'] }), C('don_vi', 'Đơn vị', 20, { type: 'unit' }), C('nam_sinh', 'Năm sinh', 12, { type: 'year' }), C('gioi_tinh', 'Giới tính', 12, { type: 'select', options: ['Nam', 'Nữ'] }), C('trinh_do', 'Trình độ chuyên môn', 0, { wide: true }), C('tham_nien', 'Thâm niên huấn luyện', 20, { cap: true }), C('thanh_tich', 'Thành tích huấn luyện tốt nhất', 0, { wide: true })]),
        L('ds_vdv', '3. Thực trạng VĐV', [C('ho_ten', 'Họ và tên', 28), C('nam_sinh', 'Năm sinh', 12, { type: 'year' }), C('gioi_tinh', 'Giới tính', 12, { type: 'select', options: ['Nam', 'Nữ'] }), C('don_vi', 'Đơn vị', 22, { type: 'unit' }),
          HID('chieu_cao', 'Chiều cao (m)'), HID('hang_can', 'Hạng cân / nội dung'), HID('tham_nien', 'Thâm niên tập luyện (năm)'), HID('hoc_van', 'Học văn hóa'), HID('tien_su', 'Tiền sử chấn thương, bệnh lý'),
          HID('uu_diem', 'Ưu điểm'), HID('khuyet_diem', 'Khuyết điểm'), HID('bien_phap', 'Biện pháp khắc phục'), HID('thanh_tich', 'Thành tích thi đấu tốt nhất năm trước'), HID('du_bao', 'Dự báo thành tích năm kế hoạch'), HID('tiem_nang', 'Tiềm năng phát triển')]),
        LH('4a. Đối thủ — Thế giới (nếu có)', 'dt_tg', 2), LH('4b. Đối thủ — Khu vực Châu Á', 'dt_ca', 2), LH('4c. Đối thủ — Khu vực Đông Nam Á', 'dt_dna', 2),
        L('ds_dt', 'Bảng phân tích VĐV đối thủ chính', [C('vdv', 'VĐV Việt Nam', 24), C('noi_dung', 'Hạng cân / nội dung', 16), C('thanh_tich', 'Thành tích hiện tại', 16), C('doi_thu', 'Đối thủ tranh chấp (mỗi người 1 dòng)', 0, { wide: true }), C('quoc_gia', 'Quốc gia đối thủ', 18, { cap: true }), C('thanh_tich_dt', 'Thành tích đối thủ', 18, { cap: true }), C('giai', 'Giải đấu trọng điểm', 24, { cap: true })]),
        { group: 'III. Mục tiêu, chỉ tiêu' },
        LH('1. Mục tiêu', 'muc_tieu'), LH('Thành tích thi đấu cả đội / từng VĐV', 'chi_tieu', 2), LH('Chỉ số hiệu suất KPI', 'kpi', 2),
        L('ds_ct', 'Bảng chỉ tiêu thành tích', [C('ho_ten', 'Họ và tên', 26), C('nam_sinh', 'Năm sinh', 12, { type: 'year' }), C('gioi_tinh', 'Giới tính', 12, { type: 'select', options: ['Nam', 'Nữ'] }), C('noi_dung', 'Nội dung / hạng cân', 18), C('hcv', 'HCV', 8), C('hcb', 'HCB', 8), C('hcd', 'HCĐ', 8), C('giai', 'Giải thi đấu', 0, { wide: true })]),
        { group: 'IV. Lịch tập huấn và thi đấu (dự kiến)' },
        L('ds_tdqt', '1a. Thi đấu quốc tế', [C('ten', 'Tên giải', 30), C('tu', 'Từ', 12), C('den', 'Đến', 12), C('dia_diem', 'Địa điểm', 18), C('hlv', 'Số HLV, CG', 10), C('vdv', 'Số VĐV', 10), C('chi_tieu', 'Chỉ tiêu', 16, { cap: true }), C('kinh_phi', 'Kinh phí', 16, { cap: true })]),
        L('ds_tdtn', '1b. Thi đấu trong nước', [C('ten', 'Tên giải', 30), C('tu', 'Từ', 12), C('den', 'Đến', 12), C('dia_diem', 'Địa điểm', 18), C('hlv', 'Số HLV, CG', 10), C('vdv', 'Số VĐV', 10), C('chi_tieu', 'Chỉ tiêu', 16, { cap: true }), C('kinh_phi', 'Kinh phí', 16, { cap: true })]),
        L('ds_thnn', '2a. Tập huấn ngoài nước', [C('ten', 'Nội dung tập huấn', 30), C('tu', 'Từ', 12), C('den', 'Đến', 12), C('dia_diem', 'Địa điểm', 18), C('hlv', 'Số HLV, CG', 10), C('vdv', 'Số VĐV', 10), C('kinh_phi', 'Kinh phí', 16, { cap: true })]),
        L('ds_thtn', '2b. Tập huấn trong nước', [C('ten', 'Nội dung tập huấn', 30), C('tu', 'Từ', 12), C('den', 'Đến', 12), C('dia_diem', 'Địa điểm', 18), C('hlv', 'Số HLV, CG', 10), C('vdv', 'Số VĐV', 10), C('kinh_phi', 'Kinh phí', 16, { cap: true })]),
        { group: 'V. Điều kiện đảm bảo' },
        LH('1. Cơ sở sân bãi, dụng cụ, trang thiết bị tập luyện', 'dk1', 2), LH('2. Dụng cụ, trang thiết bị tập luyện - thi đấu', 'dk2', 2), LH('3. Kiểm tra sức khoẻ, chuyên môn và y học', 'dk3', 2), LH('4. Chế độ dinh dưỡng và hồi phục', 'dk4', 2), LH('5. Các điều kiện khác', 'dk5', 2),
        { group: 'Phần II – Kế hoạch huấn luyện chuyên môn' },
        L('ds_ck', 'I. Chu kỳ huấn luyện năm', [C('tu', 'Từ', 14), C('den', 'Đến', 14), C('so_tuan', 'Số tuần', 10), C('muc_tieu', 'Mục tiêu: chuẩn bị cho giải', 0, { wide: true }),
          HID('tk_cb', 'Thời kỳ chuẩn bị: từ … đến … (… tuần)', { sec: '1. Thời kỳ chuẩn bị' }), LG('mt_cb', 'Mục tiêu thời kỳ chuẩn bị (mỗi dòng 1 ý)', '', DEF.mt_cb),
          HID('gd_cbc', 'Giai đoạn chuẩn bị chung: từ … đến … (… tuần)', { sec: 'Giai đoạn chuẩn bị chung' }), LG('nv_cbc', 'a) Nhiệm vụ (mỗi dòng 1 ý)', '', DEF.nv_cbc),
          LG('ct_cbc_tl', 'c) Chương trình — Thể lực: bài tập, lượng vận động', '', DEF.ct_tl), LG('ct_cbc_kct', 'c) Chương trình — Kỹ chiến thuật: bài tập, lượng vận động', '', DEF.ct_kct), LG('ct_cbc_tlg', 'c) Chương trình — Tâm lý', ''),
          HID('gd_cbcm', 'Giai đoạn chuẩn bị chuyên môn: từ … đến … (… tuần)', { sec: 'Giai đoạn chuẩn bị chuyên môn' }), LG('nv_cbcm', 'a) Nhiệm vụ (giai đoạn chuẩn bị chuyên môn)', '', DEF.nv_cbcm),
          LG('ct_cbcm_tl', 'c) Chương trình CM — Thể lực', '', DEF.ct_tl), LG('ct_cbcm_kct', 'c) Chương trình CM — Kỹ chiến thuật', '', DEF.ct_kct), LG('ct_cbcm_tlg', 'c) Chương trình CM — Tâm lý', ''),
          HID('tk_td', 'Thời kỳ thi đấu: từ … đến … (… tuần)', { sec: '2. Thời kỳ thi đấu' }), LG('mt_td', 'Mục tiêu thời kỳ thi đấu (mỗi dòng 1 ý)', '', DEF.mt_td),
          HID('gd_cbtd', 'Giai đoạn chuẩn bị thi đấu: từ … đến …', { sec: 'Giai đoạn chuẩn bị thi đấu' }), LG('nv_cbtd', 'a) Nhiệm vụ (giai đoạn chuẩn bị thi đấu)', '', DEF.nv_cbtd), LG('ct_cbtd', 'b) Chương trình thi đấu, huấn luyện cụ thể', '', DEF.ct_cbtd),
          HID('tg_td', 'Giai đoạn thi đấu: từ … đến …', { sec: 'Giai đoạn thi đấu' }), LG('gd_td', 'Thi đấu giải …, lịch thi đấu', ''), LG('dc_td', 'Điều chỉnh lượng vận động, hồi phục', '', DEF.dc_td),
          HID('tk_ct', 'Thời kỳ chuyển tiếp: từ … đến …', { sec: '3. Thời kỳ chuyển tiếp' }), LG('nd_ct', 'Nội dung thời kỳ chuyển tiếp (mỗi dòng 1 ý)', '', DEF.nd_ct),
          LG('noi_dung', 'Nội dung khác của chu kỳ (mỗi dòng 1 ý)', 'Khác')],
          'Mỗi dòng là một chu kỳ. Bấm “Chi tiết” để nhập thời kỳ, giai đoạn, nhiệm vụ, chương trình huấn luyện. Bảng tỷ trọng và kế hoạch tuần nhập ở hai danh sách dưới.'),
        L('ds_tt', 'Tỷ trọng nội dung huấn luyện', [C('ck', 'Chu kỳ', 8, { cap: true }), C('gd', 'Giai đoạn', 22, { type: 'select', options: GD }),
          C('tl', 'Thể lực (%)', 10, { cap: true }), C('tlc', 'Thể lực chung (%)', 10, { cap: true }), C('tlc_h', 'Thể lực chung (giờ)', 10, { cap: true }), C('cm', 'Thể lực chuyên môn (%)', 10, { cap: true }), C('cm_h', 'Thể lực chuyên môn (giờ)', 10, { cap: true }),
          C('kct', 'Kỹ - chiến thuật (%)', 10, { cap: true }), C('kt', 'Kỹ thuật (%)', 10, { cap: true }), C('kt_h', 'Kỹ thuật (giờ)', 10, { cap: true }), C('ct', 'Chiến thuật (%)', 10, { cap: true }), C('ct_h', 'Chiến thuật (giờ)', 10, { cap: true }),
          C('tly', 'Tâm lý / Thi đấu kiểm tra (%)', 10, { cap: true }), C('tly_h', 'Tâm lý / Thi đấu kiểm tra (giờ)', 10, { cap: true })],
          'Mỗi dòng là bảng tỷ trọng của một giai đoạn (ghi số chu kỳ: 1, 2…). Giai đoạn chưa nhập sẽ in bảng trống để điền tay.'),
        L('ds_tuan', 'Kế hoạch huấn luyện tuần', [C('ck', 'Chu kỳ', 8, { cap: true }), C('gd', 'Giai đoạn', 22, { type: 'select', options: GD }), C('buoi', 'Thời gian (buổi, giờ)', 0, { wide: true }),
          C('t2', 'Thứ 2', 14, { cap: true }), C('t3', 'Thứ 3', 14, { cap: true }), C('t4', 'Thứ 4', 14, { cap: true }), C('t5', 'Thứ 5', 14, { cap: true }), C('t6', 'Thứ 6', 14, { cap: true }), C('t7', 'Thứ 7', 14, { cap: true })],
          'Mỗi dòng là một buổi trong bảng kế hoạch tuần (VD: “Sáng (150 phút) từ 8h – 10h30”). Trong một ô, nhiều nội dung cách nhau bằng dấu “;”. VD: Tốc độ (20p); Chuyên môn (130p).'),
        { key: 'khung_mau', label: 'Mục để trống: điền sẵn nội dung gợi ý của mẫu (nhiệm vụ, mục tiêu… — bỏ chọn để in dòng chấm điền tay)', type: 'check', default: true },
        { group: 'Phần II – II. Đề xuất, kiến nghị' },
        LH('1. Cơ sở sân bãi, dụng cụ, trang thiết bị tập luyện', 'dx1', 2), LH('2. Kiểm tra sức khoẻ, chuyên môn và y học', 'dx2', 2), LH('3. Tập huấn, thi đấu giải', 'dx3', 2), LH('4. Chế độ dinh dưỡng và hồi phục', 'dx4', 2), LH('5. Các điều kiện khác', 'dx5', 2),
        { group: 'Phụ lục — Danh mục thiết bị, dụng cụ đề nghị mua sắm' },
        L('ds_tb', 'Thiết bị, dụng cụ', [C('ten', 'Danh mục', 30), C('dvt', 'Đơn vị tính', 12), C('nhan_hieu', 'Nhãn hiệu - Xuất xứ', 20), C('ky_ma_hieu', 'Ký mã hiệu', 14), C('so_luong', 'Số lượng', 10), C('don_gia', 'Đơn giá', 14)]),
        LH('Phụ lục các biểu mẫu có liên quan khác (mỗi dòng 1 phụ lục)', 'pl_khac', 2),
        { group: 'Ký' },
        { key: 'pt_bo_mon', label: 'Họ tên Phụ trách bộ môn', type: 'text', placeholder: 'Để trống nếu ký tay sau' },
        fTen('Họ tên đại diện Ban huấn luyện'), fNgay()
      ],
      sample: { doi_tuyen: 'Cử tạ', cap: 'Đội tuyển', nam: '2027', so_qd: '76',
        muc_dich: 'Chuẩn bị lực lượng tham dự SEA Games 34 và Giải vô địch châu Á năm 2027.',
        ds_bhl: [{ ho_ten: 'Lê Văn Q', chuc_danh: 'HLV trưởng', don_vi: 'TP. Hồ Chí Minh', nam_sinh: '1980', gioi_tinh: 'Nam', trinh_do: 'Thạc sĩ Huấn luyện thể thao', tham_nien: '2005' }],
        ds_vdv: [{ ho_ten: 'Nguyễn Văn A', nam_sinh: '2004', gioi_tinh: 'Nam', don_vi: 'Hà Nội', hang_can: '61 kg', chieu_cao: '1.62' }],
        ds_tdqt: [{ ten: 'SEA Games 34', tu: '12/2027', den: '12/2027', dia_diem: 'Malaysia', hlv: '2', vdv: '6', chi_tieu: '3 HCV' }],
        ds_ck: [{ tu: '05/01/2027', den: '30/06/2027', so_tuan: '25', muc_tieu: 'Giải vô địch châu Á' }],
        ds_tt: [{ ck: '1', gd: 'Chuẩn bị chung', tl: '60', tlc: '40', tlc_h: '120', cm: '20', cm_h: '60', kct: '35', kt: '25', kt_h: '75', ct: '10', ct_h: '30', tly: '5', tly_h: '15' }],
        ds_tuan: [{ ck: '1', gd: 'Chuẩn bị chung', buoi: 'Sáng (150 phút) từ 8h – 10h30', t2: 'Tốc độ (20p); Chuyên môn (130p)', t3: 'Chuyên môn (120p); Sức bền ưa khí (30p)', t4: 'Tốc độ (20p); Chuyên môn (130p)', t5: 'Chuyên môn (120p); Sức bền ưa khí (30p)', t6: 'Tốc độ (20p); Chuyên môn (130p)', t7: 'Sức bền ưa khí (30-40p)' }],
        ds_tb: [{ ten: 'Bộ tạ thi đấu', dvt: 'bộ', nhan_hieu: 'Eleiko - Thụy Điển', so_luong: '2', don_gia: '150.000.000' }] },
      fileName: function (d) { return 'Ke hoach huan luyen nam ' + (d.nam || '') + ' - ' + (d.doi_tuyen || ''); },
      build: function (d, S) {
        const nam = d.nam || String(U.year(d.ngay_vb) || new Date().getFullYear()), namTruoc = String((+nam || 2026) - 1);
        const doiTxt = (d.cap === 'Đội tuyển trẻ' ? 'ĐỘI TUYỂN TRẺ ' : 'ĐỘI TUYỂN ') + TEAM(d);
        const doiLow = (d.cap === 'Đội tuyển trẻ' ? 'đội tuyển trẻ ' : 'đội tuyển ');
        const H = function (t) { return P([{ text: t, b: true }], { indent: false, keepNext: true }); };
        const H2 = function (t) { return P([{ text: t, b: true }], { keepNext: true }); };
        const I = function (t) { return P([{ text: t, i: true, b: true }], { keepNext: true }); };
        const CEN = function (t) { return P([{ text: t, b: true }], { align: 'center', indent: false, keepNext: true, after: 2 }); };
        const CAP = function (t) { return P([{ text: t, b: true, i: true }], { align: 'center', indent: false, size: 13, keepNext: true, after: 3 }); };
        const txt = function (v, blocks) {
          const a = String(v || '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean);
          if (!a.length) { blocks.push(P([F('', '……………………………………………………')])); return; }
          a.forEach(function (x) { blocks.push(/^[-–+•]/.test(x) ? P([x.replace(/^[–•]\s*/, '- ')]) : P([x])); });
        };
        const field = function (label, v, blocks) {
          const a = String(v || '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean);
          if (a.length <= 1) blocks.push(D([label + ': ', a.length ? a[0] : F('', '……………………………')]));
          else { blocks.push(D([label + ':'])); a.forEach(function (x) { blocks.push(P([x])); }); }
        };
        const L2 = function (k) { return people(d, k); };
        const rowsOr = function (arr, n, fn) { return arr.length ? arr.map(fn) : emptyRows(1, n); };
        const blocks = [
          M.title('KẾ HOẠCH HUẤN LUYỆN NĂM ' + nam, [[doiTxt]], { rule: true }),
          D(['Căn cứ Quyết định số ', docNo(d.so_qd, '/QĐ-TDTTVN'), ' ', FD(d.ngay_qd), ' của Cục Thể dục thể thao Việt Nam về việc tập huấn ' + doiLow, team(d), ' quốc gia năm ' + nam + ';']),
          D(['Căn cứ kế hoạch hoạt động của ' + S.tenTrungTam + ' năm ' + nam + ';']),
          D(['Căn cứ thực trạng đội tuyển và các điều kiện đảm bảo;']),
          D(['Căn cứ lịch thi đấu, tập huấn trong nước và quốc tế năm ' + nam + ';']),
          P([doiLow.charAt(0).toUpperCase() + doiLow.slice(1), team(d), ' xây dựng kế hoạch năm ' + nam + ' như sau:']),
          CEN('PHẦN I'), CEN('KẾ HOẠCH CHUNG'),
          H('I. MỤC ĐÍCH, NHIỆM VỤ'), H2('1. Mục đích')
        ];
        txt(d.muc_dich, blocks);
        blocks.push(H2('2. Nhiệm vụ'), I('a. Nhiệm vụ chung'), P([{ text: 'Nhiệm vụ của Ban huấn luyện:', i: true }]));
        txt(d.nv_bhl, blocks);
        blocks.push(P([{ text: 'Nhiệm vụ của VĐV:', i: true }]));
        txt(d.nv_vdv, blocks);
        blocks.push(I('b. Nhiệm vụ chuyên môn'));
        field('Huấn luyện thể lực', d.hl_the_luc, blocks); field('Huấn luyện kỹ thuật', d.hl_ky_thuat, blocks); field('Huấn luyện chiến thuật', d.hl_chien_thuat, blocks);
        field('Huấn luyện tâm lý', d.hl_tam_ly, blocks); field('Kiểm tra, đánh giá', d.kiem_tra, blocks);
        // II. Thực trạng
        const cg = L2('ds_cg'), bhl = L2('ds_bhl'), vdv = L2('ds_vdv');
        blocks.push(H('II. ĐÁNH GIÁ THỰC TRẠNG'), H2('1. Thực trạng về chuyên gia'),
          M.table({ size: 11, head: [[{ text: 'TT', rowSpan: 2 }, { text: 'Họ và tên', rowSpan: 2 }, { text: 'Năm sinh', colSpan: 2 }, { text: 'Quốc tịch', rowSpan: 2 }, { text: 'Chuyên môn', rowSpan: 2 }, { text: 'Thành tích huấn luyện tốt nhất', rowSpan: 2 }, { text: 'Kinh phí', rowSpan: 2 }, { text: 'Thời gian thuê', rowSpan: 2 }], [{ text: 'Nam' }, { text: 'Nữ' }]],
            widths: [6, 18, 8, 8, 11, 12, 17, 10, 10], rows: rowsOr(cg, 9, function (p, i) { const nu = p.gioi_tinh === 'Nữ'; return [String(i + 1), p.ho_ten || '', nu ? '' : (p.nam_sinh || ''), nu ? (p.nam_sinh || '') : '', p.quoc_tich || '', p.chuyen_mon || '', p.thanh_tich || '', p.kinh_phi || '', p.thoi_gian || '']; }) }),
          H2('2. Thực trạng Ban huấn luyện'),
          M.table({ size: 11, head: [[{ text: 'TT' }, { text: 'Họ và tên' }, { text: 'Chức vụ' }, { text: 'Đơn vị' }, { text: 'Năm sinh' }, { text: 'Giới tính' }, { text: 'Trình độ chuyên môn' }, { text: 'Thâm niên huấn luyện' }, { text: 'Thành tích huấn luyện tốt nhất' }]],
            widths: [6, 17, 10, 12, 8, 8, 15, 10, 14], rows: rowsOr(bhl, 9, function (p, i) { return [String(i + 1), p.ho_ten || '', p.chuc_danh || '', p.don_vi || '', p.nam_sinh || '', p.gioi_tinh || '', p.trinh_do || '', p.tham_nien || '', p.thanh_tich || '']; }) }),
          H2('3. Thực trạng của ' + doiLow + (d.doi_tuyen || '……') + ' quốc gia'),
          M.table({ size: 10.5, head: [[{ text: 'TT' }, { text: 'Họ và tên' }, { text: 'Thông tin cơ bản' }, { text: 'Ưu điểm' }, { text: 'Khuyết điểm' }, { text: 'Biện pháp khắc phục' }, { text: 'Thành tích thi đấu tốt nhất năm ' + namTruoc }, { text: 'Dự báo thành tích năm ' + nam }, { text: 'Tiềm năng phát triển' }]],
            widths: [5, 12, 23, 10, 10, 10, 10, 10, 10], align: ['center', 'left', 'left', 'left', 'left', 'left', 'left', 'left', 'left'],
            rows: (vdv.length ? vdv : [{}]).map(function (p, i) {
              return [String(i + 1), p.ho_ten || '', '1. Đơn vị: ' + (p.don_vi || '') + '\n2. Năm sinh: ' + (p.nam_sinh || '') + '\n3. Giới tính: ' + (p.gioi_tinh || '') + '\n4. Chiều cao (m): ' + (p.chieu_cao || '') + '\n5. Hạng cân: ' + (p.hang_can || '') +
                '\n6. Thâm niên tập luyện (năm): ' + (p.tham_nien || '') + '\n7. Học văn hóa: ' + (p.hoc_van || '') + '\n8. Tiền sử chấn thương, bệnh lý: ' + (p.tien_su || ''),
                p.uu_diem || '', p.khuyet_diem || '', p.bien_phap || '', p.thanh_tich || '', p.du_bao || '', p.tiem_nang || ''];
            }) }),
          H2('4. Phân tích và đánh giá VĐV đối thủ chính trong các giải thi đấu chính'));
        [['a) Thế giới (nếu có)', d.dt_tg], ['b) Khu vực Châu Á', d.dt_ca], ['c) Khu vực Đông Nam Á', d.dt_dna]].forEach(function (x) {
          blocks.push(P([{ text: x[0], i: true }], { keepNext: true }));
          if (String(x[1] || '').trim()) txt(x[1], blocks);
        });
        const dt = L2('ds_dt');
        blocks.push(CAP('Bảng phân tích và đánh giá VĐV đối thủ chính trong các giải thi đấu chính'),
          M.table({ size: 11, head: [[{ text: 'STT' }, { text: 'VĐV Việt Nam' }, { text: 'Hạng cân / nội dung' }, { text: 'Thành tích hiện tại' }, { text: 'Đối thủ tranh chấp' }, { text: 'Quốc gia đối thủ' }, { text: 'Thành tích đối thủ' }, { text: 'Giải đấu trọng điểm ' + nam }]],
            widths: [6, 15, 11, 11, 19, 11, 11, 16], rows: (dt.length ? dt : [{}]).map(function (p, i) {
              const ds = String(p.doi_thu || '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean);
              return [String(i + 1), p.vdv || '', p.noi_dung || '', p.thanh_tich || '', (ds.length ? ds : ['', '', '']).map(function (x, k) { return (k + 1) + '. ' + x; }).join('\n'), p.quoc_gia || '', p.thanh_tich_dt || '', p.giai || ''];
            }) }));
        // III. Mục tiêu
        blocks.push(H('III. MỤC TIÊU, CHỈ TIÊU'), H2('1. Mục tiêu'));
        txt(d.muc_tieu, blocks);
        blocks.push(H2('2. Chỉ tiêu'));
        field('Thành tích thi đấu cả đội/từng VĐV', d.chi_tieu, blocks);
        field('Chỉ số hiệu suất KPI', d.kpi, blocks);
        const ct = L2('ds_ct');
        blocks.push(CAP('Bảng chỉ tiêu thành tích'),
          M.table({ size: 11, head: [[{ text: 'TT', rowSpan: 2 }, { text: 'Họ và tên', rowSpan: 2 }, { text: 'Năm sinh', colSpan: 2 }, { text: 'Nội dung / hạng cân', rowSpan: 2 }, { text: 'Dự kiến thành tích', colSpan: 3 }, { text: 'Giải thi đấu', rowSpan: 2 }], [{ text: 'Nam' }, { text: 'Nữ' }, { text: 'HCV' }, { text: 'HCB' }, { text: 'HCĐ' }]],
            widths: [6, 22, 8, 8, 13, 7, 7, 7, 22], rows: rowsOr(ct, 9, function (p, i) { const nu = p.gioi_tinh === 'Nữ'; return [String(i + 1), p.ho_ten || '', nu ? '' : (p.nam_sinh || ''), nu ? (p.nam_sinh || '') : '', p.noi_dung || '', p.hcv || '', p.hcb || '', p.hcd || '', p.giai || '']; }) }));
        // IV. Lịch
        const giaiT = function (arr) {
          return M.table({ size: 11, head: [[{ text: 'TT', rowSpan: 2 }, { text: 'Tên giải', rowSpan: 2 }, { text: 'Thời gian', colSpan: 2 }, { text: 'Địa điểm', rowSpan: 2 }, { text: 'Số lượng', colSpan: 2 }, { text: 'Chỉ tiêu', rowSpan: 2 }, { text: 'Kinh phí', rowSpan: 2 }], [{ text: 'Từ' }, { text: 'Đến' }, { text: 'HLV, CG' }, { text: 'VĐV' }]],
            widths: [6, 22, 10, 10, 14, 8, 8, 11, 11], rows: rowsOr(arr, 9, function (p, i) { return [String(i + 1), p.ten || '', p.tu || '', p.den || '', p.dia_diem || '', p.hlv || '', p.vdv || '', p.chi_tieu || '', p.kinh_phi || '']; }) });
        };
        const thT = function (arr) {
          return M.table({ size: 11, head: [[{ text: 'TT', rowSpan: 2 }, { text: 'Nội dung tập huấn', rowSpan: 2 }, { text: 'Thời gian', colSpan: 2 }, { text: 'Địa điểm', rowSpan: 2 }, { text: 'Số lượng', colSpan: 2 }, { text: 'Kinh phí', rowSpan: 2 }], [{ text: 'Từ' }, { text: 'Đến' }, { text: 'HLV, CG' }, { text: 'VĐV' }]],
            widths: [6, 26, 11, 11, 16, 9, 9, 12], rows: rowsOr(arr, 8, function (p, i) { return [String(i + 1), p.ten || '', p.tu || '', p.den || '', p.dia_diem || '', p.hlv || '', p.vdv || '', p.kinh_phi || '']; }) });
        };
        blocks.push(H('IV. LỊCH TẬP HUẤN VÀ THI ĐẤU (DỰ KIẾN)'), H2('1. Lịch thi đấu'), I('a. Thi đấu quốc tế'), giaiT(L2('ds_tdqt')), I('b. Thi đấu trong nước'), giaiT(L2('ds_tdtn')),
          H2('2. Lịch tập huấn'), I('a. Tập huấn ngoài nước'), thT(L2('ds_thnn')), I('b. Tập huấn trong nước'), thT(L2('ds_thtn')),
          H('V. ĐIỀU KIỆN ĐẢM BẢO'));
        [['1. Cơ sở sân bãi, dụng cụ, trang thiết bị tập luyện', d.dk1], ['2. Dụng cụ, trang thiết bị tập luyện - thi đấu (phần phụ lục đính kèm)', d.dk2], ['3. Kiểm tra sức khoẻ, chuyên môn và y học', d.dk3], ['4. Chế độ dinh dưỡng và hồi phục', d.dk4], ['5. Các điều kiện khác', d.dk5]].forEach(function (x) {
          blocks.push(H2(x[0])); txt(x[1], blocks);
        });
        blocks.push(M.sign([[cell(S.phongQLHLTat), cell('PHỤ TRÁCH BỘ MÔN', d.pt_bo_mon || ' '), cell('BAN HUẤN LUYỆN', d.ten_hlv || ' ')]], { compact: true }));
        // PHẦN II
        const ck = L2('ds_ck');
        blocks.push(M.pageBreak(), CEN('PHẦN II'), CEN('KẾ HOẠCH HUẤN LUYỆN CHUYÊN MÔN'), H('I. CHU KỲ HUẤN LUYỆN NĂM'),
          P(['Căn cứ mục đích, nhiệm vụ và lịch thi đấu, kế hoạch huấn luyện năm của đội được chia thành ' + (ck.length ? withNum(ck.length) : '……') + ' chu kỳ.']));
        const r = function (v) { return v && String(v).trim() ? String(v).trim() : 'Từ …… đến …… (…… tuần)'; };
        const tt = L2('ds_tt'), wk = L2('ds_tuan');
        const ckOf = function (x) { const m = String(x.ck || '').match(/\d+/); return m ? +m[0] : 1; };
        const pick = function (arr, n, gd) { return arr.filter(function (x) { return ckOf(x) === n && (x.gd || GD[0]) === gd; }); };
        // nội dung: dữ liệu người dùng, nếu trống -> gợi ý của mẫu hoặc dòng chấm
        const body = function (v, def) {
          const a = String(v || '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean);
          const src = a.length ? a : (d.khung_mau && def && def.length ? def : []);
          if (!src.length) { blocks.push(P([F('', '……………………………………………………')])); return; }
          src.forEach(function (x) { blocks.push(D([x.replace(/^[-–+•]\s*/, '')])); });
        };
        const inl = function (label, v, def) {
          const a = String(v || '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean);
          const src = a.length ? a : (d.khung_mau && def && def.length ? def : []);
          if (src.length <= 1) blocks.push(D([label + ': ', src.length ? src[0].replace(/^[-–+•]\s*/, '') : F('', '……………………………')]));
          else { blocks.push(D([label + ':'])); src.forEach(function (x) { blocks.push(P(['+ ' + x.replace(/^[-–+•]\s*/, '')])); }); }
        };
        const v_ = function (x) { return String(x || '').trim(); };
        const tyTrong = function (row, tdkt, cap) {
          const o = row || {};
          return M.table({ size: 11, head: [[{ text: cap }, { text: 'Tỷ lệ (%)' }, { text: 'Phân loại' }, { text: 'Tỷ lệ (%)' }, { text: 'Số giờ tập' }]], widths: [24, 14, 24, 14, 24],
            rows: [['Thể lực', v_(o.tl), 'Thể lực chung', v_(o.tlc), v_(o.tlc_h)], ['', '', 'Chuyên môn', v_(o.cm), v_(o.cm_h)], ['Kỹ - chiến thuật', v_(o.kct), 'Kỹ thuật', v_(o.kt), v_(o.kt_h)], ['', '', 'Chiến thuật', v_(o.ct), v_(o.ct_h)], [tdkt ? 'Thi đấu kiểm tra - Tâm lý' : 'Tâm lý', v_(o.tly), '', '', v_(o.tly_h)]] });
        };
        const cellTxt = function (x) { return String(x || '').split(/\s*;\s*/).map(function (q) { return q.trim(); }).filter(Boolean).join('\n'); };
        const tuan = function (rows) {
          return M.table({ size: 11, head: [[{ text: 'Thời gian' }, { text: 'Thứ 2' }, { text: 'Thứ 3' }, { text: 'Thứ 4' }, { text: 'Thứ 5' }, { text: 'Thứ 6' }, { text: 'Thứ 7' }]], widths: [16, 14, 14, 14, 14, 14, 14],
            rows: rows.length ? rows.map(function (x) { return [cellTxt(x.buoi), cellTxt(x.t2), cellTxt(x.t3), cellTxt(x.t4), cellTxt(x.t5), cellTxt(x.t6), cellTxt(x.t7)]; })
              : [['Sáng', '', '', '', '', '', ''], ['Chiều (học văn hóa)', '', '', '', '', '', ''], ['Chiều', '', '', '', '', '', '']] });
        };
        const giaiDoan = function (c, n, gd, keys, tdkt) {
          blocks.push(P([{ text: 'a) Nhiệm vụ:', i: true }], { keepNext: true })); body(c[keys.nv], DEF[keys.nv]);
          const t1 = pick(tt, n, gd);
          blocks.push(P([{ text: 'b) Tỷ trọng các nội dung huấn luyện:', i: true }], { keepNext: true }), tyTrong(t1[0], tdkt, 'Huấn luyện'));
          blocks.push(P([{ text: 'c) Xây dựng các chương trình huấn luyện cụ thể (theo nhiệm vụ):', i: true }], { keepNext: true }));
          inl('Thể lực', c[keys.tl], DEF.ct_tl); inl('Kỹ chiến thuật', c[keys.kct], DEF.ct_kct); inl('Tâm lý', c[keys.tlg], DEF.ct_tlg);
          blocks.push(P([{ text: 'd) Kế hoạch huấn luyện tuần:', i: true }], { keepNext: true }), tuan(pick(wk, n, gd)));
        };
        (ck.length ? ck : [{}]).forEach(function (c, i) {
          const n = i + 1;
          blocks.push(H2(n + '. Chu kỳ ' + n + ': Từ ' + (c.tu || '……') + ' đến ' + (c.den || '……') + ' (' + (c.so_tuan || '……') + ' tuần)'), P(['Mục tiêu: Chuẩn bị cho ', Fd(c.muc_tieu, '……………')]));
          blocks.push(P([{ text: n + '.1. Thời kỳ chuẩn bị: ' + r(c.tk_cb), b: true }], { keepNext: true }), P(['Mục tiêu:'], { keepNext: true }));
          body(c.mt_cb, DEF.mt_cb);
          blocks.push(I('Giai đoạn chuẩn bị chung: ' + r(c.gd_cbc)));
          giaiDoan(c, n, GD[0], { nv: 'nv_cbc', tl: 'ct_cbc_tl', kct: 'ct_cbc_kct', tlg: 'ct_cbc_tlg' }, false);
          blocks.push(I('Giai đoạn chuẩn bị chuyên môn: ' + r(c.gd_cbcm)));
          giaiDoan(c, n, GD[1], { nv: 'nv_cbcm', tl: 'ct_cbcm_tl', kct: 'ct_cbcm_kct', tlg: 'ct_cbcm_tlg' }, true);
          blocks.push(P([{ text: n + '.2. Thời kỳ thi đấu: ' + r(c.tk_td), b: true }], { keepNext: true }), P(['Mục tiêu:'], { keepNext: true }));
          body(c.mt_td, DEF.mt_td);
          blocks.push(I('Giai đoạn chuẩn bị thi đấu: ' + r(c.gd_cbtd)), P([{ text: 'a) Nhiệm vụ:', i: true }], { keepNext: true }));
          body(c.nv_cbtd, DEF.nv_cbtd);
          blocks.push(P([{ text: 'b) Xây dựng các chương trình thi đấu, huấn luyện cụ thể:', i: true }], { keepNext: true }));
          body(c.ct_cbtd, DEF.ct_cbtd);
          blocks.push(P([{ text: 'c) Tỷ lệ nội dung huấn luyện giai đoạn chuẩn bị thi đấu:', i: true }], { keepNext: true }), tyTrong(pick(tt, n, GD[2])[0], true, 'Nội dung'));
          const w3 = pick(wk, n, GD[2]);
          if (w3.length) blocks.push(P([{ text: 'd) Kế hoạch huấn luyện tuần:', i: true }], { keepNext: true }), tuan(w3));
          blocks.push(I('Giai đoạn thi đấu: ' + r(c.tg_td)));
          inl('Thi đấu giải, lịch thi đấu', c.gd_td, []);
          body(c.dc_td, DEF.dc_td);
          blocks.push(P([{ text: n + '.3. Thời kỳ chuyển tiếp: ' + r(c.tk_ct), b: true }], { keepNext: true }));
          body(c.nd_ct, DEF.nd_ct);
          if (String(c.noi_dung || '').trim()) txt(c.noi_dung, blocks);
        });
        blocks.push(H('II. ĐỀ XUẤT, KIẾN NGHỊ'));
        [['1. Cơ sở sân bãi, dụng cụ, trang thiết bị tập luyện', d.dx1], ['2. Kiểm tra sức khoẻ, chuyên môn và y học', d.dx2], ['3. Tập huấn, thi đấu giải', d.dx3], ['4. Chế độ dinh dưỡng và hồi phục', d.dx4], ['5. Các điều kiện khác', d.dx5]].forEach(function (x) {
          blocks.push(H2(x[0])); txt(x[1], blocks);
        });
        // Phụ lục
        const tb = L2('ds_tb');
        const num = function (v) { const n = parseFloat(String(v || '').replace(/\./g, '').replace(',', '.')); return isFinite(n) ? n : 0; };
        const vnd = function (n) { return n ? Math.round(n).toLocaleString('vi-VN') : ''; };
        let tong = 0;
        const tbRows = rowsOr(tb, 8, function (p, i) { const tt = num(p.so_luong) * num(p.don_gia); tong += tt; return [String(i + 1), p.ten || '', p.dvt || '', p.nhan_hieu || '', p.ky_ma_hieu || '', p.so_luong || '', p.don_gia || '', vnd(tt)]; });
        tbRows.push({ b: true, cells: [{ runs: 'TỔNG CỘNG', span: 7, align: 'center' }, { runs: vnd(tong), align: 'right' }] });
        blocks.push(M.pageBreak(), M.appendixTitle([['PHỤ LỤC'], ['DANH MỤC THIẾT BỊ, DỤNG CỤ ĐỀ NGHỊ MUA SẮM NĂM ' + nam]], ['(Kèm theo Kế hoạch huấn luyện năm ' + nam + ' ' + doiLow, team(d), ')']),
          M.table({ size: 11, head: [[{ text: 'STT' }, { text: 'Danh mục' }, { text: 'Đơn vị tính' }, { text: 'Nhãn hiệu - Xuất xứ' }, { text: 'Ký mã hiệu' }, { text: 'Số lượng' }, { text: 'Đơn giá' }, { text: 'Thành tiền' }]],
            widths: [6, 21, 8, 15, 10, 8, 15, 17], align: ['center', 'left', 'center', 'left', 'center', 'center', 'right', 'right'], rows: tbRows }));
        const plk = String(d.pl_khac || '').split('\n').map(function (x) { return x.trim(); }).filter(Boolean);
        if (plk.length) { blocks.push(P([{ text: 'Phụ lục các biểu mẫu có liên quan khác:', b: true }], { indent: false, keepNext: true })); plk.forEach(function (x) { blocks.push(D([x.replace(/^[-–+•]\s*/, '')])); }); }
        return { formCode: 'M28', header: { left: orgCenter(S), leftAfter: [{ text: doiTxt, b: true }], date: placeDate(d, S) }, blocks: blocks, notes: [NOTE_1, NOTE_END] };
      }
    });
  })();

  // Sắp xếp M17 → M27 theo thứ tự mã
  (function () {
    const idx = T.findIndex(function (t) { return t.id === 'M17'; });
    if (idx < 0) return;
    const tail = T.splice(idx).sort(function (a, b) { return a.id < b.id ? -1 : 1; });
    tail.forEach(function (t) { T.push(t); });
  })();

  const KY_FIELDS = [
    { group: 'Người ký, người soạn' },
    { key: 'nguoi_ky', label: 'Người ký', type: 'signer' },
    { key: 'ky_quyen_han', label: 'Quyền hạn ký (VD: KT. GIÁM ĐỐC)', type: 'text', half: true, required: true, showIf: function (d) { return d.nguoi_ky === '__other'; } },
    { key: 'ky_chuc_vu', label: 'Chức vụ (VD: PHÓ GIÁM ĐỐC)', type: 'text', half: true, showIf: function (d) { return d.nguoi_ky === '__other'; } },
    { key: 'ky_ho_ten', label: 'Họ tên người ký', type: 'text', required: true, showIf: function (d) { return d.nguoi_ky === '__other'; } },
    { key: 'nguoi_soan', label: 'Người soạn văn bản (họ và tên)', type: 'text', half: true, required: true, mustHave: true, list: 'soan', remember: 'soan', placeholder: 'VD: Phạm Ngọc Thắng' },
    { key: 'viet_tat', label: 'Viết tắt ở dòng “Lưu”', type: 'text', half: true, auto: function (d) { return vietTat(d.nguoi_soan); } }
  ];
  T.forEach(function (t) {
    if (!t.contract && /M\.closing\(/.test(String(t.build))) t.fields = t.fields.concat(KY_FIELDS);
  });
  // Mọi văn bản đều phải ghi người soạn (lưu ở Bản nháp, Lịch sử và thống kê)
  const SOAN_FIELDS = [
    { group: 'Người soạn văn bản' },
    { key: 'nguoi_soan', label: 'Người soạn văn bản (họ và tên)', type: 'text', required: true, mustHave: true, list: 'soan', remember: 'soan', placeholder: 'VD: Phạm Ngọc Thắng', help: 'Bắt buộc. Dùng để lưu trữ, thống kê văn bản đã soạn.' }
  ];
  T.forEach(function (t) {
    if (!t.fields.some(function (f) { return f.key === 'nguoi_soan'; })) t.fields = t.fields.concat(SOAN_FIELDS);
  });

  window.QLHL_TEMPLATES = T;
  window.QLHL_HELPERS = { SOAN_FIELDS: SOAN_FIELDS, signerList: signerList, vietTat: vietTat, suggestCenter: suggestCenter, people: people, countRoles: countRoles, pickLeave: pickLeave };
})();
