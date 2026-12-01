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
  function number(d, kh, noteNo) { return ['Số: ', F(d.so_vb, '……'), '/' + kh].concat(noteNo ? [N(noteNo)] : []); }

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
      id: o.id, code: o.code, category: 'Nghỉ phép', target: isH ? 'Huấn luyện viên' : 'Vận động viên',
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
    description: 'Đồng ý giải quyết cho HLV, VĐV đang tập huấn về địa phương làm nhiệm vụ/tham dự giải theo công văn đề nghị của địa phương.',
    fields: [
      { group: 'Công văn đến' },
      { key: 'kinh_gui', label: 'Kính gửi (đơn vị đề nghị)', type: 'so', required: true, placeholder: 'VD: Sở Văn hóa, Thể thao và Du lịch tỉnh Đồng Nai' },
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
        { key: 'ho_ten', label: 'Họ và tên', type: 'text', w: 78 }
      ] },
      { key: 'tu_ngay', label: 'Từ ngày', type: 'date', required: true, half: true },
      { key: 'den_ngay', label: 'Đến ngày', type: 'date', required: true, half: true },
      { key: 'don_vi_quan_ly', label: 'Đơn vị quản lý, chi trả chế độ khi về địa phương', type: 'unit', required: true, placeholder: 'VD: Trung tâm Huấn luyện và Thi đấu TDTT tỉnh Đồng Nai', auto: function (d) { return /^trung tâm/i.test(String(d.kinh_gui || '').trim()) ? String(d.kinh_gui).trim() : suggestCenter(d.kinh_gui); }, help: 'Tự gợi ý: chính đơn vị đề nghị (nếu là Trung tâm) hoặc Trung tâm HL&TĐ TDTT cùng tỉnh.' },
      { group: 'Ban hành' },
      fSo, fNgay()
    ],
    sample: { kinh_gui: 'Sở Văn hóa, Thể thao và Du lịch tỉnh Đồng Nai', so_cv_den: '345/SVHTTDL-TDTT', doi_tuyen: 'Bắn súng', ten_giai: 'Vô địch Bắn súng các câu lạc bộ quốc gia', ds: [{ vai_tro: 'HLV', ho_ten: 'Trần Văn H' }, { vai_tro: 'VĐV', ho_ten: 'Lê Văn C' }, { vai_tro: 'VĐV', ho_ten: 'Phạm Thị D' }] },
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
      const blocks = [
        M.kinhGui([[F(d.kinh_gui)]]),
        P(['Trung tâm Huấn luyện thể thao quốc gia nhận được Công văn số ', F(d.so_cv_den, '…/…'), ' ', FD(d.ngay_cv_den), ' của ', F(d.don_vi_gui), ' về việc xin phép cho ' + who + ' đang tập huấn đội tuyển ', team(d), ' quốc gia'].concat(purpose).concat(['. Trung tâm Huấn luyện thể thao quốc gia đồng ý giải quyết cho ' + cac + who + ' có tên sau được trở về địa phương' + (list.length > 1 ? ' gồm' : '') + ':']))
      ];
      // Trình bày như mẫu chuẩn: nhãn – họ tên, căn thẳng cột, không gạch đầu dòng, không chấm phẩy
      const rows = [];
      [['Huấn luyện viên:', h], ['Vận động viên:', v]].forEach(function (g) {
        g[1].forEach(function (p, k) {
          rows.push([[''], [k === 0 ? g[0] : ''], [p.ho_ten ? p.ho_ten : F('', '……………')]]);
        });
      });
      if (!rows.length) rows.push([[''], ['Vận động viên:'], [F('', '………………………')]]);
      blocks.push(M.grid({ widths: [8, 25, 67], rows: rows }));
      blocks.push(
        P(['Thời gian: '].concat(range(d)), { align: 'left', indent: true }),
        P(['Trong thời gian ' + cac + who + ' trở về địa phương, ', F(d.don_vi_quan_ly), ' chịu trách nhiệm quản lý toàn diện, đồng thời chi trả các chế độ cho ' + cac + who + ' có tên nêu trên.']),
        P(['Trân trọng./.']),
        M.closing([['- Như trên;'], ['- Các phòng, ban liên quan;'], luu(S, d)], signer(S, d))
      );
      return {
        formCode: 'M05',
        header: { left: orgCenter(S), number: number(d, S.khCV, 2), vv: ['V/v đồng ý cho ' + (h.length && !v.length ? 'HLV' : (v.length && !h.length ? 'VĐV' : 'HLV, VĐV')) + ' về địa phương'], date: placeDate(d, S) },
        blocks: blocks,
        notes: [NOTE_1, NOTE_CV, NOTE_END]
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
      fSo, fNgay()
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
          ['(Kèm theo Công văn số: ', F(d.so_vb, '……'), '/' + S.khCV + ' ', FD(d.ngay_vb), '\ncủa ' + S.tenTrungTam + ')']),
        M.table({ head: [[{ text: 'TT' }, { text: 'Họ và tên' }, { text: 'Đơn vị' }, { text: 'Chức danh' }]], widths: [10, 38, 30, 22], align: ['center', 'left', 'left', 'center'],
          rows: list.length ? list.map(function (p, i) { return [String(i + 1), p.ho_ten || '', p.don_vi || '', p.chuc_danh || '']; }) : emptyRows(5, 4) })
      );
      return {
        formCode: 'M10',
        header: { left: orgCenter(S), number: number(d, S.khCV, 2), vv: ['V/v thông báo tập trung HLV, VĐV đội tuyển ', team(d), ' quốc gia'], date: placeDate(d, S) },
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
      fSo, fNgay()
    ],
    sample: { ten_so: 'Sở Văn hóa, Thể thao và Du lịch tỉnh Đồng Nai', doi_tuyen: 'Taekwondo', so_qd: '125', so_qd_thoi: '560', ds: [{ vai_tro: 'VĐV', ho_ten: 'Nguyễn Văn C', nam_sinh: '2003' }] },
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
          ['(Kèm theo Công văn số: ', F(d.so_vb, '……'), '/' + S.khCV + ' ', FD(d.ngay_vb), ' của ' + S.tenTrungTam + ')']));
        blocks.push(M.table({ head: [[{ text: 'TT' }, { text: 'Họ và tên' }, { text: 'Năm sinh' }, { text: 'Chức danh' }]], widths: [10, 50, 18, 22], align: ['center', 'left', 'center', 'center'],
          rows: list.map(function (p, i) { return [String(i + 1), p.ho_ten || '', p.nam_sinh || '', p.vai_tro || '']; }) }));
      }
      return {
        formCode: 'M11',
        header: { left: orgCenter(S), number: number(d, S.khCV, 2), vv: ['V/v thông báo thôi tập huấn ' + dt.short + '\nđội tuyển ', team(d), ' quốc gia'], date: placeDate(d, S) },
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
    sample: { doi_tuyen: 'Cầu lông', so_qd: '145', ten_giai: 'Vô địch Cầu lông các cây vợt xuất sắc quốc gia năm 2026', dia_diem: 'Nhà thi đấu TDTT tỉnh Bắc Ninh', thanh_phan: [{ ho_ten: 'Nguyễn Văn H', chuc_danh: 'HLV' }, { ho_ten: 'Trần Thị L', chuc_danh: 'VĐV' }], ket_qua: [{ ho_ten: 'Trần Thị L', noi_dung: 'Đơn nữ', huy_chuong: 'HCV' }] },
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
      fSo, fNgay()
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
          ['(Kèm theo Công văn số ', F(d.so_vb, '……'), '/' + S.khCV + ' ', FD(d.ngay_vb), '\ncủa ' + S.tenTrungTam + ')']),
        M.table({ head: [[{ text: 'TT' }, { text: 'Họ và tên' }, { text: 'Chức danh' }, { text: 'Ghi chú' }]], widths: [10, 45, 22, 23], align: ['center', 'left', 'center', 'left'],
          rows: list.length ? list.map(function (p, i) { return [String(i + 1), p.ho_ten || '', p.chuc_danh || '', p.ghi_chu || '']; }) : emptyRows(5, 4) })
      ];
      return {
        formCode: 'M14',
        header: { left: orgCenter(S), number: number(d, S.khCV, 2), vv: ['V/v ', F(d.vv)], date: placeDate(d, S) },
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
      fSo, fNgay()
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
          ['(Kèm theo Tờ trình số: ', F(d.so_vb, '……'), '/' + S.khTTrTT + ' ', FD(d.ngay_vb), ' của ' + S.tenTrungTam + ')']));
        blocks.push(M.table({ head: [[{ text: 'STT' }, { text: 'Họ và tên' }, { text: 'Năm sinh' }, { text: 'Đơn vị' }, { text: 'Chức danh' }, { text: 'Lý do thôi tập huấn' }]],
          widths: [7, 24, 11, 20, 12, 26], align: ['center', 'left', 'center', 'left', 'center', 'left'],
          rows: list.map(function (p, i) { return [String(i + 1), p.ho_ten || '', p.nam_sinh || '', p.don_vi || '', p.vai_tro || '', p.ly_do || '']; }) }));
      }
      return {
        formCode: 'M15',
        header: { left: orgCenter(S), number: number(d, S.khTTrTT), date: placeDate(d, S) },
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
