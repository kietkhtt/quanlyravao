/* Định nghĩa 16 biểu mẫu SOP của Phòng QLHL&CTCT (bám nội dung file Word V1).
   Mỗi biểu mẫu gồm: thông tin, danh sách trường nhập, hàm dựng văn bản (build), hàm kiểm tra (check), Lưu ý. */
(function () {
  'use strict';
  const U = window.U, M = window.DocModel;
  const F = M.F, N = M.N, P = M.P, D = M.D, B = M.B;

  /* ================= TIỆN ÍCH CHUNG ================= */
  const NOTE_1 = '(1) Mã hiệu biểu mẫu (BM.QLHL.xx) dùng để quản lý, tra cứu, viện dẫn trong SOP; không phải số, ký hiệu văn bản. Khi ban hành chính thức, xoá ô mã hiệu này; số, ký hiệu văn bản do Văn thư cấp.';
  const NOTE_END = '* Những phần đánh số trên văn bản mẫu mang tính chất hướng dẫn. Khi soạn thảo, chuyên quản cần xoá bỏ những con số này và toàn bộ trang Lưu ý. (Phần mềm tự xoá khi chọn "Bản chính thức".)';
  const NOTE_TTR = '(2) Số, ký hiệu tờ trình: để trống phần số, Văn thư cấp khi ban hành; ký hiệu “TTr-BHL” = Tờ trình của Ban huấn luyện đội tuyển.';
  const NOTE_CV = '(2) Số, ký hiệu công văn: để trống phần số, Văn thư cấp khi ban hành; ký hiệu “HLTTQG-QLHL” = Trung tâm Huấn luyện thể thao quốc gia – Phòng Quản lý huấn luyện và Công tác chính trị (đơn vị soạn thảo).';

  function FD(iso, ph) { const s = U.fmtLong(iso); return s ? { text: s, field: true } : { text: ph || 'ngày … tháng … năm ……', miss: true }; }
  function FS(iso, ph) { const s = U.fmtShort(iso); return s ? { text: s, field: true } : { text: ph || '…/…/……', miss: true }; }
  function yr(d) { return U.year(d.ngay_qd) || U.year(d.ngay_vb) || new Date().getFullYear(); }
  function team(d) { return F(d.doi_tuyen, '……………'); }
  function TEAM(d) { return d.doi_tuyen ? U.upper(d.doi_tuyen) : '……………'; }
  function endDot(s) { s = String(s || '').trim(); return s ? U.trimEnd(s, '.;,') : s; }
  function Fd(v, ph) { return F(endDot(v), ph); } // trường không kèm dấu câu cuối

  function placeDate(d, S, key) { return [S.diaDanh + ', ', FD(d[key || 'ngay_vb'])]; }
  function placeDate2(d, S, key) { return [S.diaDanh + ',\n', FD(d[key || 'ngay_vb'])]; }

  function orgCenter(S) {
    return [{ text: S.capTren }].concat(S.donVi.split('\n').map(function (t) { return { text: t, b: true }; }));
  }
  function orgTeam(S, d) {
    return [{ text: S.capTren }].concat(S.donVi.split('\n').map(function (t) { return { text: t }; }))
      .concat([{ text: 'ĐỘI TUYỂN ' + TEAM(d), b: true }]);
  }
  function orgPhong(S) {
    return [{ text: S.capTren }].concat(S.donVi.split('\n').map(function (t) { return { text: t }; }))
      .concat([{ text: 'PHÒNG QUẢN LÝ HUẤN LUYỆN', b: true }, { text: 'VÀ CÔNG TÁC CHÍNH TRỊ', b: true }]);
  }
  function number(d, kh, noteNo) { return ['Số: ', F(d.so_vb, '……'), '/' + kh].concat(noteNo ? [N(noteNo)] : []); }

  function range(d, a, b) {
    return ['Từ ngày ', FS(d[a || 'tu_ngay']), ' đến ngày ', FS(d[b || 'den_ngay'])];
  }
  function rangeLong(d, a, b) {
    const x = U.parseISO(d[a]), y = U.parseISO(d[b]);
    if (x && y && x.getFullYear() === y.getFullYear()) {
      return ['Từ ngày ' + U.dayStr(x) + ' tháng ' + U.monthStr(x) + ' đến ngày ' + U.dayStr(y) + ' tháng ' + U.monthStr(y) + ' năm ' + y.getFullYear()];
    }
    return ['Từ ', FD(d[a]), ' đến ', FD(d[b])];
  }

  function qdTapHuan(d, opt) {
    opt = opt || {};
    return P(['Căn cứ Quyết định số ', F(d.so_qd, '………/QĐ-TDTTVN'), ' ', FD(d.ngay_qd), ' của ' + (opt.cucTruong ? 'Cục trưởng ' : '') + 'Cục Thể dục thể thao Việt Nam về việc tập huấn đội tuyển ', team(d),
      opt.tai ? [' tại ', opt.tai] : '', ' quốc gia năm ' + yr(d), opt.taiTT ? ' tại Trung tâm Huấn luyện thể thao quốc gia' : '', opt.end || ';']);
  }

  function signer(S) { return { lines: [S.signer.quyenHan, S.signer.chucVu], name: [S.signer.hoTen] }; }
  function luu(S) {
    let s = '- Lưu: ' + S.luu;
    if (S.nguoiSoan) s += ', ' + S.nguoiSoan;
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
    { key: 'so_qd', label: 'Số Quyết định tập huấn', type: 'text', required: true, placeholder: 'VD: 125/QĐ-TDTTVN', half: true },
    { key: 'ngay_qd', label: 'Ngày Quyết định tập huấn', type: 'date', required: true, half: true }
  ];
  const fBan = { key: 'ten_ban', label: 'Tên Ban quản lý cơ sở', type: 'ban', required: true, placeholder: 'VD: Ban Quản lý cơ sở ……' };
  const fCoSo = { key: 'co_so', label: 'Nơi đội đang tập huấn', type: 'radio', options: [{ value: 'thuduc', label: 'Trụ sở Thủ Đức, TP.HCM' }, { value: 'ban', label: 'Tại các Ban' }], default: 'thuduc' };
  const fHlvKy = { key: 'ten_hlv', label: 'Họ tên HLV ký tờ trình', type: 'text', placeholder: 'Để trống nếu ký tay sau' };

  const T = [];

  /* ================= NHÓM NGHỈ PHÉP: BM.QLHL.01 – 04 ================= */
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
      { key: 'ly_do', label: 'Lý do xin nghỉ', type: 'text', required: true, placeholder: 'VD: Giải quyết việc gia đình' },
      { key: 'giu_che_do', label: 'Đề nghị được giữ nguyên chế độ', type: 'check' },
      { key: 'noi_dung_che_do', label: 'Chế độ đề nghị giữ', type: 'text', placeholder: 'VD: tiền ăn, tiền công', required: true, showIf: function (d) { return !!d.giu_che_do; } },
      fNgay('Ngày viết đơn')
    );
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
        if (o.bgd) blocks.push(M.kinhGui([
          ['- Ban Giám đốc ' + S.tenTrungTam + ';'], ['- ' + S.phongQLHL + ';'], ['- ', nn, '.', N(2)]
        ]));
        else blocks.push(M.kinhGui([[S.phongQLHL + '.']]));
        blocks.push(
          P([pr + ' tên: ', F(d.ho_ten)], { align: 'left' }),
          P(['Là ' + o.who + ' đội: ', team(d)], { align: 'left' }),
          P(['Hôm nay' + (isH ? ', ' : ' ') + pl + ' viết đơn này kính mong ' + (o.bgd ? 'Ban Giám đốc, ' + S.phongQLHL + ', ' : S.phongQLHL + ' '),
            o.bgd ? [nn, ' '] : '', 'cho phép ' + pl + ' được nghỉ phép từ ngày ', FS(d.tu_ngay), ' đến hết ngày ', FS(d.den_ngay), '.']),
          P(['Lý do: ', Fd(d.ly_do), '.'], { align: 'left' })
        );
        if (d.giu_che_do) blocks.push(P(['Đề nghị được giữ nguyên chế độ ', Fd(d.noi_dung_che_do, '……………………………'), ' và chuyển vào tài khoản cá nhân.', N(3)]));
        blocks.push(
          P([pr + ' xin hứa: thực hiện đúng thời gian nghỉ được duyệt, có mặt đúng ngày quy định; không vi phạm pháp luật và nội quy của Trung tâm, nếu vi phạm xin hoàn toàn chịu trách nhiệm.']),
          P(['Kính mong được sự chấp thuận của Quý lãnh đạo.']),
          P([pr + ' xin chân thành cảm ơn!'])
        );
        const writer = { pre: placeDate2(d, S), lines: ['NGƯỜI VIẾT ĐƠN'], name: [F(d.ho_ten, ' ')] };
        const QL = cell(S.phongQLHLTat), BHL = cell('BAN HUẤN LUYỆN'), NN = cell(nnUp), BGD = cell('BAN GIÁM ĐỐC');
        let rows;
        if (o.code === 'BM.QLHL.01') rows = [[BHL, writer], [NN, QL], [BGD]];
        else if (o.code === 'BM.QLHL.02') rows = [[QL, BHL, writer]];
        else if (o.code === 'BM.QLHL.03') rows = [[QL, writer]];
        else rows = [[NN, QL, writer], [BGD]];
        blocks.push(M.sign(rows));
        return {
          formCode: o.code,
          header: { left: orgTeam(S, d) },
          blocks: blocks,
          notes: [NOTE_1,
            '(2) Nếu tập huấn tại Ban thì thay thế “' + S.phongNNNgan + '” bằng tên Ban, ở cả phần Kính gửi, nội dung đơn và khối ký duyệt (phần mềm tự đổi khi chọn “Tại các Ban”).',
            '(3) Chỉ ghi khi thuộc trường hợp được giữ chế độ; nếu không thì xoá câu này (phần mềm tự xoá khi bỏ chọn).', NOTE_END]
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
    if (who === 'VĐV') return n > 3 ? 'BM_QLHL_01' : 'BM_QLHL_02';
    return n >= 3 ? 'BM_QLHL_04' : 'BM_QLHL_03';
  }

  leave({ id: 'BM_QLHL_01', code: 'BM.QLHL.01', who: 'VĐV', bgd: true, title: 'Đơn xin nghỉ phép VĐV (trên 03 ngày)', sub: '(áp dụng nghỉ phép trên 03 ngày)', desc: 'VĐV xin nghỉ phép trên 03 ngày — Ban Giám đốc phê duyệt; thông báo Phòng QLHL&CTCT và Phòng QLNN&ND VĐV (hoặc Ban).' });
  leave({ id: 'BM_QLHL_02', code: 'BM.QLHL.02', who: 'VĐV', bgd: false, title: 'Đơn xin nghỉ phép VĐV (01 – 03 ngày)', sub: '(áp dụng nghỉ phép từ 01 đến 03 ngày)', desc: 'VĐV xin nghỉ phép từ 01 đến 03 ngày — Trưởng phòng QLHL&CTCT phê duyệt.' });
  leave({ id: 'BM_QLHL_03', code: 'BM.QLHL.03', who: 'HLV', bgd: false, title: 'Đơn xin nghỉ phép HLV (01 – 02 ngày)', sub: '(áp dụng cho HLV nghỉ phép từ 01 đến 02 ngày)', desc: 'HLV xin nghỉ phép từ 01 đến 02 ngày — Trưởng phòng QLHL&CTCT phê duyệt.' });
  leave({ id: 'BM_QLHL_04', code: 'BM.QLHL.04', who: 'HLV', bgd: true, title: 'Đơn xin nghỉ phép HLV (từ 03 ngày trở lên)', sub: '(áp dụng cho HLV nghỉ phép từ 03 ngày trở lên)', desc: 'HLV xin nghỉ phép từ 03 ngày trở lên — Ban Giám đốc phê duyệt.' });

  /* ================= BM.QLHL.05 — Phúc đáp địa phương ================= */
  T.push({
    id: 'BM_QLHL_05', code: 'BM.QLHL.05', category: 'Công văn', target: 'Phòng QLHL&CTCT', approver: 'Ban Giám đốc ký',
    title: 'Công văn phúc đáp địa phương (đồng ý cho HLV, VĐV về địa phương)',
    description: 'Đồng ý cho HLV, VĐV đang tập huấn về địa phương làm nhiệm vụ/tham dự giải theo công văn đề nghị của địa phương.',
    fields: [
      { group: 'Công văn đến' },
      { key: 'kinh_gui', label: 'Kính gửi (đơn vị đề nghị)', type: 'so', required: true, placeholder: 'VD: Sở Văn hóa, Thể thao và Du lịch tỉnh Đồng Nai' },
      { key: 'so_cv_den', label: 'Số công văn đến', type: 'text', required: true, placeholder: 'VD: 345/SVHTTDL-TDTT', half: true },
      { key: 'ngay_cv_den', label: 'Ngày công văn đến', type: 'date', required: true, half: true },
      { key: 'don_vi_gui', label: 'Cơ quan ban hành công văn đến', type: 'so', placeholder: 'Để trống nếu trùng “Kính gửi”', auto: function (d) { return d.kinh_gui; } },
      fTeam,
      { key: 'ten_giai', label: 'Tên giải / nhiệm vụ', type: 'text', required: true, placeholder: 'VD: Giải Vô địch quốc gia năm 2026' },
      { group: 'Danh sách được về địa phương' },
      { key: 'ds', label: 'HLV, VĐV', type: 'people', required: true, columns: [
        { key: 'vai_tro', label: 'Vai trò', type: 'select', options: ['VĐV', 'HLV'], w: 22 },
        { key: 'ho_ten', label: 'Họ và tên', type: 'text', w: 78 }
      ] },
      { key: 'tu_ngay', label: 'Từ ngày', type: 'date', required: true, half: true },
      { key: 'den_ngay', label: 'Đến ngày', type: 'date', required: true, half: true },
      { key: 'don_vi_quan_ly', label: 'Đơn vị quản lý HLV, VĐV khi về địa phương', type: 'unit', required: true, placeholder: 'VD: Trung tâm Huấn luyện và Thi đấu TDTT tỉnh Đồng Nai', auto: function (d) { return suggestCenter(d.kinh_gui); }, help: 'Tự gợi ý Trung tâm HL&TĐ TDTT cùng tỉnh với “Kính gửi”.' },
      { group: 'Ban hành' },
      Object.assign({}, fCoSo, { label: 'Nơi đội tập huấn (để ghi Nơi nhận)' }),
      Object.assign({}, fBan, { required: false, showIf: function (d) { return d.co_so === 'ban'; } }),
      fSo, fNgay()
    ],
    sample: { kinh_gui: 'Sở Văn hóa, Thể thao và Du lịch tỉnh Đồng Nai', so_cv_den: '345/SVHTTDL-TDTT', doi_tuyen: 'Bắn súng', ten_giai: 'Giải Vô địch Bắn súng các câu lạc bộ quốc gia', ds: [{ vai_tro: 'HLV', ho_ten: 'Trần Văn H' }, { vai_tro: 'VĐV', ho_ten: 'Lê Văn C' }, { vai_tro: 'VĐV', ho_ten: 'Phạm Thị D' }] },
    fileName: function (d) { return 'CV phuc dap - ' + (d.kinh_gui || ''); },
    build: function (d, S) {
      const list = people(d);
      const h = list.filter(isHLV), v = list.filter(function (p) { return !isHLV(p); });
      const blocks = [
        M.kinhGui([[F(d.kinh_gui)]]),
        P(['Trung tâm Huấn luyện thể thao quốc gia nhận được Công văn số ', F(d.so_cv_den, '…/…'), ' ', FD(d.ngay_cv_den), ' của ', F(d.don_vi_gui), ' về việc xin phép cho huấn luyện viên, vận động viên đang tập huấn đội tuyển ', team(d), ' quốc gia về tham dự giải ', Fd(d.ten_giai), '. Trung tâm Huấn luyện thể thao quốc gia đồng ý cho các huấn luyện viên, vận động viên có tên sau được trở về địa phương gồm:'])
      ];
      let i = 1;
      [['Huấn luyện viên', h], ['Vận động viên', v]].forEach(function (g) {
        if (!g[1].length) return;
        if (g[1].length === 1) blocks.push(P([(i++) + '. ' + g[0] + ': ' + g[1][0].ho_ten + '.'], { align: 'left' }));
        else {
          blocks.push(P([(i++) + '. ' + g[0] + ':'], { align: 'left', after: 2 }));
          g[1].forEach(function (p, k) { blocks.push(P(['- ' + (p.ho_ten || '……') + (k === g[1].length - 1 ? '.' : ';')], { align: 'left', after: 2 })); });
        }
      });
      if (!list.length) blocks.push(P([(i++) + '. Huấn luyện viên, vận động viên: ', F('', '………………………')]));
      blocks.push(
        P([(i++) + '. Thời gian: '].concat(range(d)).concat(['.']), { align: 'left' }),
        P(['Trong thời gian các huấn luyện viên, vận động viên trở về địa phương, ', F(d.don_vi_quan_ly), N(3), ' chịu trách nhiệm quản lý toàn diện các huấn luyện viên, vận động viên có tên nêu trên.']),
        P(['Trân trọng./.']),
        M.closing([['- Như trên;'], ['- ', d.co_so === 'ban' ? banRun(d) : S.phongNNNoiNhan, ';'], luu(S)], signer(S))
      );
      return {
        formCode: 'BM.QLHL.05',
        header: { left: orgCenter(S), number: number(d, S.khCV, 2), vv: ['V/v đồng ý cho HLV, VĐV về địa phương'], date: placeDate(d, S) },
        blocks: blocks,
        notes: [NOTE_1, NOTE_CV, '(3) Ghi đúng tên đơn vị địa phương (cơ quan quản lý huấn luyện viên, vận động viên khi trở về địa phương).', NOTE_END]
      };
    }
  });

  /* ================= BM.QLHL.06 / 07 — Thi đấu giao hữu ================= */
  function friendly(o) {
    const fields = [
      { group: 'Thông tin chung' },
      fTeam,
      o.ban ? fBan : null,
      fQd[0], fQd[1],
      { key: 'giai', label: 'Căn cứ Kế hoạch chuẩn bị thi đấu các giải', type: 'text', required: true, placeholder: 'VD: Vô địch Đông Nam Á năm 2026' },
      { key: 'muc_dich', label: 'Mục đích', type: 'textarea', default: 'giúp vận động viên có điều kiện thi đấu cọ xát, tích lũy kinh nghiệm, nâng cao trình độ chuyên môn' },
      { group: 'Kế hoạch thi đấu giao hữu' },
      { key: 'doi_tuong', label: 'Đồng ý cho (đối tượng)', type: 'text', placeholder: 'Tự động theo danh sách', auto: function (d) { const c = countRoles(people(d)); return 'đội tuyển ' + (d.doi_tuyen || '…') + ' quốc gia' + (c.hlv + c.vdv ? ' (gồm ' + withNum(c.hlv) + ' HLV, ' + withNum(c.vdv) + ' VĐV)' : ''); } },
      { key: 'tu_ngay', label: 'Từ ngày', type: 'date', required: true, half: true },
      { key: 'den_ngay', label: 'Đến ngày', type: 'date', required: true, half: true },
      { key: 'dia_diem', label: 'Địa điểm', type: 'text', required: true, placeholder: 'VD: Nhà thi đấu Quân khu 7, TP. Hồ Chí Minh' },
      { key: 'phuong_tien', label: 'Phương tiện di chuyển', type: 'text', required: true, placeholder: 'VD: Xe của Trung tâm / tự túc' },
      { key: 'giu_che_do', label: 'Đề nghị giữ nguyên chế độ tiền lương, tiền ăn', type: 'check', default: true, help: 'Chỉ áp dụng khi thời gian thi đấu giao hữu không quá 06 ngày.' },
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
      fSo, fNgay()
    ].filter(Boolean);
    T.push({
      id: o.id, code: o.code, category: 'Tờ trình', target: 'Ban huấn luyện', approver: 'Ban Giám đốc',
      sibling: o.sibling, place: o.ban ? 'ban' : 'thuduc',
      title: 'Tờ trình thi đấu giao hữu (' + (o.ban ? 'đội tại các Ban' : 'đội tại Trụ sở Thủ Đức') + ')',
      description: 'Tờ trình xin chủ trương cho đội tuyển đi thi đấu giao hữu, kèm danh sách HLV, VĐV.',
      fields: fields,
      sample: { doi_tuyen: 'Taekwondo', so_qd: '125/QĐ-TDTTVN', giai: 'Vô địch Đông Nam Á năm 2026', dia_diem: 'Nhà thi đấu Quân khu 7, TP. Hồ Chí Minh', phuong_tien: 'Xe của Trung tâm', ds: [{ ho_ten: 'Lê Văn Q', gioi_tinh: 'Nam', nam_sinh: '1985', nhiem_vu: 'HLV trưởng' }, { ho_ten: 'Nguyễn Thị M', gioi_tinh: 'Nữ', nam_sinh: '2002', nhiem_vu: 'VĐV' }] },
      fileName: function (d) { return 'To trinh thi dau giao huu - ' + (d.doi_tuyen || ''); },
      build: function (d, S) {
        const list = people(d);
        const third = o.ban ? banRun(d) : null;
        const kg = [['- Ban Giám đốc ' + S.tenTrungTam + ';'], ['- ' + S.phongQLHL + ';']];
        if (o.ban) kg.push(['- ', third, '.', N(3)]);
        else { kg.push(['- ' + S.phongHCTH + ';']); kg.push(['- ' + S.phongNNNgan + '.', N(3)]); }
        const blocks = [
          M.title('TỜ TRÌNH', [['Về việc thi đấu giao hữu của đội ', team(d)]], { rule: true }),
          M.kinhGui(kg),
          qdTapHuan(d),
          P(['Căn cứ Kế hoạch chuẩn bị thi đấu các giải ', Fd(d.giai), ';']),
          P(['Nhằm ', Fd(d.muc_dich), ';']),
          P(['Ban huấn luyện kính trình Ban Giám đốc Trung tâm, ' + S.phongQLHL + ', ', o.ban ? third : S.phongHCTH + ', ' + S.phongNNNgan, ' xem xét, đồng ý cho ', F(d.doi_tuong), ' đi thi đấu giao hữu với kế hoạch như sau:']),
          D(['Thời gian: '].concat(range(d)).concat([';'])),
          D(['Địa điểm: ', Fd(d.dia_diem), ';']),
          D(['Phương tiện di chuyển: ', Fd(d.phuong_tien), ';']),
          D(['Thành phần tham gia thi đấu giao hữu: theo danh sách đính kèm;']),
          D(['Ban huấn luyện chịu trách nhiệm quản lý và đảm bảo chuyên môn của vận động viên.'])
        ];
        if (d.giu_che_do) blocks.push(P(['Về chế độ: đề nghị giữ nguyên chế độ tiền lương, tiền ăn và chuyển vào tài khoản cá nhân.', N(4)]));
        blocks.push(P(['Kính mong được sự chấp thuận của Quý lãnh đạo.']), P(['Trân trọng./.']));
        const HLV = cell('HUẤN LUYỆN VIÊN', d.ten_hlv || ' ');
        blocks.push(M.sign(o.ban
          ? [[cell(BAN_UP(d)), cell(S.phongQLHLTat), HLV], [cell('BAN GIÁM ĐỐC'), cell('KẾ TOÁN TRƯỞNG')]]
          : [[cell(S.phongNNTat), cell(S.phongQLHLTat), HLV], [cell(S.phongHCTHTat), cell('BAN GIÁM ĐỐC'), cell('KẾ TOÁN TRƯỞNG')]], { compact: true }));
        // Danh sách kèm theo
        blocks.push(M.pageBreak());
        blocks.push(M.appendixTitle([['DANH SÁCH HLV, VĐV ĐỘI ' + TEAM(d)], ['THAM GIA THI ĐẤU GIAO HỮU']],
          ['(Kèm theo Tờ trình số: ', F(d.so_vb, '……'), '/' + S.khTTrBHL + ' ', FD(d.ngay_vb), ' của Ban huấn luyện đội ', team(d), ')']));
        const rows = list.length ? list.map(function (p, i) {
          const nu = /^n(ữ|u)/i.test(U.fold(p.gioi_tinh || '')) || p.gioi_tinh === 'Nữ';
          return [String(i + 1), p.ho_ten || '', nu ? '' : (p.nam_sinh || ''), nu ? (p.nam_sinh || '') : '', p.nhiem_vu || '', p.ghi_chu || ''];
        }) : emptyRows(5, 6);
        blocks.push(M.table({
          head: [[{ text: 'STT', rowSpan: 2 }, { text: 'Họ và tên', rowSpan: 2 }, { text: 'Năm sinh', colSpan: 2 }, { text: 'Nhiệm vụ', rowSpan: 2 }, { text: 'Ghi chú', rowSpan: 2 }], [{ text: 'Nam' }, { text: 'Nữ' }]],
          widths: [8, 34, 11, 11, 18, 18], align: ['center', 'left', 'center', 'center', 'center', 'left'], rows: rows
        }));
        blocks.push(M.sign([[null, { pre: placeDate2(d, S), lines: ['NGƯỜI LẬP DANH SÁCH'], name: [d.nguoi_lap || ' '] }]]));
        return {
          formCode: o.code,
          header: { left: orgTeam(S, d), number: number(d, S.khTTrBHL, 2), date: placeDate(d, S) },
          blocks: blocks,
          notes: [NOTE_1, NOTE_TTR,
            '(3) Mẫu ' + o.code + ' dùng cho đội tập huấn ' + (o.ban ? 'tại Ban; đội tập huấn tại Trụ sở Thủ Đức dùng mẫu BM.QLHL.06.' : 'tại Trụ sở Thủ Đức, Tp. Hồ Chí Minh; đội tập huấn tại các Ban dùng mẫu BM.QLHL.07.'),
            '(4) Giữ nguyên chế độ tiền lương, tiền ăn và chuyển vào tài khoản cá nhân chỉ áp dụng khi thời gian tập huấn, thi đấu giao hữu không quá 06 ngày.', NOTE_END]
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
  friendly({ id: 'BM_QLHL_06', code: 'BM.QLHL.06', ban: false, sibling: 'BM_QLHL_07' });
  friendly({ id: 'BM_QLHL_07', code: 'BM.QLHL.07', ban: true, sibling: 'BM_QLHL_06' });

  /* ================= BM.QLHL.08 / 09 — Tập luyện ngày Lễ, Chủ nhật ================= */
  function weekend(o) {
    T.push({
      id: o.id, code: o.code, category: 'Tờ trình', target: 'Ban huấn luyện', approver: 'Ban Giám đốc',
      sibling: o.sibling, place: o.ban ? 'ban' : 'thuduc',
      title: 'Tờ trình tập luyện ngày Lễ, Chủ nhật (' + (o.ban ? 'đội tại các Ban' : 'đội tại Trụ sở Thủ Đức') + ')',
      description: 'Tờ trình xin tập luyện và hưởng chấm công ngày Lễ, Chủ nhật; kèm danh sách HLV, VĐV và giáo án.',
      fields: [
        { group: 'Thông tin chung' },
        fTeam, o.ban ? fBan : null, fQd[0], fQd[1],
        { key: 'loai_ngay', label: 'Loại ngày tập', type: 'select', options: ['ngày Chủ nhật', 'ngày Lễ', 'ngày Lễ, Chủ nhật'], default: 'ngày Chủ nhật' },
        { key: 'giai', label: 'Giải chuẩn bị', type: 'text', required: true, placeholder: 'VD: Giải Vô địch quốc gia năm 2026' },
        { key: 'thoi_diem_giai', label: 'Thời điểm diễn ra giải', type: 'text', required: true, placeholder: 'VD: tháng 12 năm 2026' },
        { key: 'muc_tieu', label: 'Nội dung tập luyện (phần gạch chân trong mẫu)', type: 'textarea', default: 'tổ chức thi đấu kiểm tra, tập luyện tăng cường để đảm bảo khối lượng tập luyện, rút kinh nghiệm sau thi đấu' },
        { key: 'ngay_tap', label: 'Ngày tập luyện', type: 'dates', required: true },
        { group: 'Danh sách HLV, VĐV (kèm theo)' },
        { key: 'ds', label: 'HLV, VĐV', type: 'people', required: true, columns: [
          { key: 'ho_ten', label: 'Họ và tên', type: 'text', w: 46 },
          { key: 'chuc_danh', label: 'Chức danh', type: 'text', list: ['HLV', 'HLV trưởng', 'VĐV'], w: 24 },
          { key: 'ghi_chu', label: 'Ghi chú', type: 'text', w: 30 }
        ] },
        { group: 'Ký' }, fHlvKy,
        { key: 'nguoi_lap', label: 'Người lập danh sách', type: 'text', auto: function (d) { return d.ten_hlv; } },
        fSo, fNgay()
      ].filter(Boolean),
      sample: { doi_tuyen: 'Điền kinh', so_qd: '112/QĐ-TDTTVN', giai: 'Giải Điền kinh quốc tế TP. Hồ Chí Minh mở rộng năm 2026', thoi_diem_giai: 'tháng 12 năm 2026', ds: [{ ho_ten: 'Nguyễn Văn T', chuc_danh: 'HLV' }, { ho_ten: 'Lê Thị K', chuc_danh: 'VĐV' }] },
      fileName: function (d) { return 'To trinh tap Le CN - ' + (d.doi_tuyen || ''); },
      build: function (d, S) {
        const list = people(d), c = countRoles(list);
        const third = o.ban ? banRun(d) : S.phongHCTH;
        const kg = o.ban
          ? [['- Ban Giám đốc ' + S.tenTrungTam + ';'], ['- ' + S.phongQLHL + ';'], ['- ', third, '.', N(3)]]
          : [['- Ban Giám đốc ' + S.tenTrungTam + ';'], ['- ' + S.phongHCTH + ';'], ['- ' + S.phongQLHL + '.', N(3)]];
        const blocks = [
          M.title('TỜ TRÌNH', [['Về việc tập luyện ' + (d.loai_ngay || 'ngày Chủ nhật')]], { rule: true }),
          M.kinhGui(kg),
          qdTapHuan(d),
          P(['Nhằm chuẩn bị thật tốt cho giải ', Fd(d.giai), ' vào ', Fd(d.thoi_diem_giai, 'tháng … năm …'), ', Ban huấn luyện đội tuyển ', team(d), ' ', Fd(d.muc_tieu), '.', N(4)]),
          P(['Ban huấn luyện kính trình Ban Giám đốc Trung tâm, ' + S.phongQLHL + ' và ', third, ' chấp thuận cho đội tuyển ', team(d), ' quốc gia (gồm ', list.length ? withNum(c.hlv) : F('', '…'), ' HLV, ', list.length ? withNum(c.vdv) : F('', '…'), ' VĐV) được tập luyện và hưởng chấm công '].concat(datesText(d.ngay_tap)).concat([' (có danh sách HLV, VĐV và giáo án kèm theo).'])),
          P(['Rất mong được sự chấp thuận của Lãnh đạo Trung tâm.']),
          P(['Trân trọng./.'])
        ];
        const HLV = cell('HUẤN LUYỆN VIÊN', d.ten_hlv || ' ');
        blocks.push(M.sign(o.ban
          ? [[cell(BAN_UP(d)), cell(S.phongQLHLTat), HLV], [cell('BAN GIÁM ĐỐC'), cell('KẾ TOÁN TRƯỞNG')]]
          : [[cell(S.phongHCTHTat), cell(S.phongQLHLTat), HLV], [cell('BAN GIÁM ĐỐC'), cell('KẾ TOÁN TRƯỞNG')]], { compact: true }));
        blocks.push(M.pageBreak());
        blocks.push(M.appendixTitle([['DANH SÁCH HLV, VĐV ĐỘI TUYỂN ' + TEAM(d)]],
          ['(Kèm theo Tờ trình số: ', F(d.so_vb, '……'), '/' + S.khTTrBHL + ' ', FD(d.ngay_vb), ' của Ban huấn luyện đội ', team(d), ')']));
        blocks.push(M.table({
          head: [[{ text: 'STT' }, { text: 'Họ và tên' }, { text: 'Chức danh' }, { text: 'Ghi chú' }]],
          widths: [10, 45, 22, 23], align: ['center', 'left', 'center', 'left'],
          rows: list.length ? list.map(function (p, i) { return [String(i + 1), p.ho_ten || '', p.chuc_danh || '', p.ghi_chu || '']; }) : emptyRows(5, 4)
        }));
        blocks.push(M.sign([[null, { pre: placeDate2(d, S), lines: ['NGƯỜI LẬP DANH SÁCH'], name: [d.nguoi_lap || ' '] }]]));
        return {
          formCode: o.code,
          header: { left: orgTeam(S, d), number: number(d, S.khTTrBHL, 2), date: placeDate(d, S) },
          blocks: blocks,
          notes: [NOTE_1, NOTE_TTR,
            '(3) Mẫu ' + o.code + ' dùng cho đội tập huấn ' + (o.ban ? 'tại Ban; đội tại Trụ sở Thủ Đức dùng mẫu BM.QLHL.08.' : 'tại Trụ sở Thủ Đức, Tp. Hồ Chí Minh; đội tại các Ban dùng mẫu BM.QLHL.09.'),
            '(4) Phần nội dung tập luyện thay đổi tùy theo đội và mục tiêu tập luyện.', NOTE_END]
        };
      },
      check: function (d) {
        const out = [];
        const ds = (d.ngay_tap || []).filter(U.parseISO);
        if (/Chủ nhật/.test(d.loai_ngay || 'ngày Chủ nhật') && !/Lễ/.test(d.loai_ngay || '')) {
          ds.forEach(function (x) {
            if (U.parseISO(x).getDay() !== 0) out.push({ level: 'warn', msg: 'Ngày ' + U.fmtShort(x) + ' là ' + U.weekdayName(x) + ', không phải Chủ nhật.' });
          });
        }
        return out;
      }
    });
  }
  weekend({ id: 'BM_QLHL_08', code: 'BM.QLHL.08', ban: false, sibling: 'BM_QLHL_09' });
  weekend({ id: 'BM_QLHL_09', code: 'BM.QLHL.09', ban: true, sibling: 'BM_QLHL_08' });

  /* ================= BM.QLHL.10 / 11 — HLV đi quan sát giải ================= */
  function observe(o) {
    T.push({
      id: o.id, code: o.code, category: 'Tờ trình', target: 'Ban huấn luyện', approver: 'Ban Giám đốc',
      sibling: o.sibling, place: o.ban ? 'ban' : 'thuduc',
      title: 'Tờ trình HLV đi quan sát giải (' + (o.ban ? 'đội tại các Ban' : 'đội tại Trụ sở Thủ Đức') + ')',
      description: 'Tờ trình cử HLV đi quan sát, đánh giá VĐV, phát hiện nhân tố mới tại giải thi đấu.',
      fields: [
        { group: 'Thông tin chung' },
        fTeam, o.ban ? fBan : null, fQd[0], fQd[1],
        { key: 'ten_giai', label: 'Tên giải đi quan sát', type: 'text', required: true, placeholder: 'VD: Giải Vô địch Cử tạ thanh thiếu niên quốc gia năm 2026' },
        { key: 'dieu_le', label: 'Điều lệ giải số', type: 'text', required: true, placeholder: 'VD: 45/ĐL-TDTTVN ngày 10/10/2026' },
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
        fSo, fNgay()
      ].filter(Boolean),
      sample: { doi_tuyen: 'Cử tạ', so_qd: '118/QĐ-TDTTVN', ten_giai: 'Giải Vô địch Cử tạ thanh thiếu niên quốc gia năm 2026', dieu_le: '45/ĐL-TDTTVN', dia_diem: 'Trung tâm Huấn luyện và Thi đấu TDTT tỉnh Thanh Hóa', ds: [{ ho_ten: 'Đỗ Văn P', chuc_danh: 'HLV' }] },
      fileName: function (d) { return 'To trinh HLV quan sat giai - ' + (d.doi_tuyen || ''); },
      build: function (d, S) {
        const list = people(d);
        const third = o.ban ? banRun(d) : S.phongNNNgan;
        const who = list.length > 1 ? [withNum(list.length) + ' HLV (có danh sách kèm theo)'] : ['HLV ', F(list[0] && list[0].ho_ten)];
        const blocks = [
          M.title('TỜ TRÌNH', [['Về việc huấn luyện viên đi quan sát giải ', Fd(d.ten_giai)]], { rule: true }),
          M.kinhGui([['- Ban Giám đốc ' + S.tenTrungTam + ';'], ['- ' + S.phongQLHL + ';'], ['- ', third, '.', N(3)]]),
          qdTapHuan(d),
          P(['Căn cứ Điều lệ giải số ', Fd(d.dieu_le), ';']),
          P(['Nhằm giúp huấn luyện viên được quan sát trực tiếp vận động viên thi đấu tại giải ', Fd(d.ten_giai), ', qua đó đánh giá hiệu quả của công tác huấn luyện, đồng thời phát hiện các nhân tố mới để xây dựng lực lượng kế cận chất lượng cao cho đội tuyển trong thời gian tới. Ban huấn luyện đội tuyển ', team(d), ' kính trình Ban Giám đốc Trung tâm, ' + S.phongQLHL + ', ', third, ' xem xét, đồng ý cho '].concat(who).concat([' được đi quan sát giải với kế hoạch cụ thể như sau:'])),
          D(['Thời gian: '].concat(range(d)).concat([';'])),
          D(['Địa điểm: ', Fd(d.dia_diem), ';']),
          D(['Kinh phí di chuyển và tiền ở: ', Fd(d.kinh_phi), d.giu_che_do ? ';' : '.'])
        ];
        if (d.giu_che_do) blocks.push(D(['Về chế độ: đề nghị giữ nguyên chế độ tiền lương, dinh dưỡng (tiền ăn) và chuyển vào tài khoản cá nhân.']));
        blocks.push(P(['Kính mong được sự chấp thuận của Quý lãnh đạo.']), P(['Trân trọng./.']));
        const HLV = cell('HUẤN LUYỆN VIÊN', d.ten_hlv || ' ');
        blocks.push(M.sign([[cell(o.ban ? BAN_UP(d) : S.phongNNTat), cell(S.phongQLHLTat), HLV], [cell('BAN GIÁM ĐỐC'), cell('KẾ TOÁN TRƯỞNG')]], { compact: true }));
        if (list.length > 1) {
          blocks.push(M.pageBreak());
          blocks.push(M.appendixTitle([['DANH SÁCH HLV ĐI QUAN SÁT GIẢI'], [U.upper(endDot(d.ten_giai) || '……')]],
            ['(Kèm theo Tờ trình số: ', F(d.so_vb, '……'), '/' + S.khTTrBHL + ' ', FD(d.ngay_vb), ' của Ban huấn luyện đội ', team(d), ')']));
          blocks.push(M.table({ head: [[{ text: 'STT' }, { text: 'Họ và tên' }, { text: 'Chức danh' }, { text: 'Ghi chú' }]], widths: [10, 45, 22, 23], align: ['center', 'left', 'center', 'left'],
            rows: list.map(function (p, i) { return [String(i + 1), p.ho_ten || '', p.chuc_danh || '', p.ghi_chu || '']; }) }));
          blocks.push(M.sign([[null, { pre: placeDate2(d, S), lines: ['NGƯỜI LẬP DANH SÁCH'], name: [d.ten_hlv || ' '] }]]));
        }
        return {
          formCode: o.code,
          header: { left: orgTeam(S, d), number: number(d, S.khTTrBHL, 2), date: placeDate(d, S) },
          blocks: blocks,
          notes: [NOTE_1, NOTE_TTR,
            '(3) Mẫu ' + o.code + ' dùng cho đội tập huấn ' + (o.ban ? 'tại Ban; đội tại Trụ sở Thủ Đức dùng mẫu BM.QLHL.10.' : 'tại Trụ sở Thủ Đức, Tp. Hồ Chí Minh; đội tại các Ban dùng mẫu BM.QLHL.11.'),
            '(4) Nếu chỉ có một HLV đi quan sát thì không lập trang danh sách (phần mềm tự xử lý).', NOTE_END]
        };
      },
      check: function (d) {
        const n = U.daysInclusive(d.tu_ngay, d.den_ngay);
        return (n != null && n < 1) ? [{ level: 'error', msg: '“Đến ngày” phải sau hoặc bằng “Từ ngày”.' }] : [];
      }
    });
  }
  observe({ id: 'BM_QLHL_10', code: 'BM.QLHL.10', ban: false, sibling: 'BM_QLHL_11' });
  observe({ id: 'BM_QLHL_11', code: 'BM.QLHL.11', ban: true, sibling: 'BM_QLHL_10' });

  /* ================= BM.QLHL.12 — Tờ trình thôi tập huấn gửi Cục ================= */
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
    id: 'BM_QLHL_12', code: 'BM.QLHL.12', category: 'Tờ trình', target: 'Trung tâm HLTTQG', approver: 'Lãnh đạo Cục TDTT',
    title: 'Tờ trình thôi tập huấn HLV, VĐV (gửi Cục TDTT)',
    description: 'Trung tâm trình Lãnh đạo Cục TDTT, Phòng Thể thao thành tích cao phê duyệt cho thôi tập huấn HLV/VĐV.',
    fields: [
      { group: 'Thông tin chung' },
      fTeam, fQd[0], fQd[1],
      { key: 'nguon', label: 'Trường hợp thôi tập huấn', type: 'radio', default: 'bhl', options: [
        { value: 'bhl', label: 'Ban huấn luyện đề xuất (vi phạm nội quy / không đáp ứng chuyên môn)' },
        { value: 'diaphuong', label: 'Địa phương có công văn xin thôi / rút về' },
        { value: 'kyluat', label: 'Trung tâm xử lý kỷ luật theo quy định' }
      ] },
      { group: 'Căn cứ' },
      { key: 'cv_so', label: 'Số công văn địa phương', type: 'text', required: true, half: true, placeholder: 'VD: 210/SVHTTDL-TDTT', showIf: function (d) { return d.nguon === 'diaphuong'; } },
      { key: 'cv_ngay', label: 'Ngày công văn', type: 'date', required: true, half: true, showIf: function (d) { return d.nguon === 'diaphuong'; } },
      { key: 'cv_cua', label: 'Cơ quan ban hành công văn', type: 'so', required: true, showIf: function (d) { return d.nguon === 'diaphuong'; } },
      { key: 'cv_ve_viec', label: 'Công văn về việc', type: 'text', required: true, placeholder: 'VD: xin cho vận động viên thôi tập huấn', showIf: function (d) { return d.nguon === 'diaphuong'; } },
      { key: 'ttr_so', label: 'Số Tờ trình của Ban huấn luyện', type: 'text', half: true, placeholder: 'VD: 08/TTr-BHL', requiredIf: function (d) { return d.nguon !== 'kyluat'; } },
      { key: 'ttr_ngay', label: 'Ngày Tờ trình BHL', type: 'date', half: true, requiredIf: function (d) { return d.nguon !== 'kyluat'; } },
      { key: 'ttr_ve_viec', label: 'Tờ trình BHL về việc', type: 'text', placeholder: 'VD: đề nghị cho thôi tập huấn vận động viên', requiredIf: function (d) { return d.nguon !== 'kyluat'; } },
      { group: 'Nội dung' },
      peopleStop,
      { key: 'tu_ngay', label: 'Thôi tập huấn từ ngày', type: 'date', required: true },
      fSo, fNgay()
    ],
    sample: { doi_tuyen: 'Judo', so_qd: '125/QĐ-TDTTVN', nguon: 'bhl', ttr_so: '08/TTr-BHL', ttr_ve_viec: 'đề nghị cho thôi tập huấn vận động viên', ds: [{ vai_tro: 'VĐV', ho_ten: 'Nguyễn Văn Nam', nam_sinh: '2004', don_vi: 'TP. Hồ Chí Minh', ly_do: 'Không đáp ứng yêu cầu chuyên môn' }] },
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
      if (nguon === 'diaphuong') blocks.push(P(['Căn cứ Công văn số ', F(d.cv_so, '……'), ' ', FD(d.cv_ngay), ' của ', F(d.cv_cua), ' về việc ', Fd(d.cv_ve_viec), ';', N(3)]));
      if (nguon !== 'kyluat' || d.ttr_so) blocks.push(P(['Căn cứ Tờ trình số ', F(d.ttr_so, '……/TTr-BHL'), ' ', FD(d.ttr_ngay), ' của Ban huấn luyện đội tuyển ', team(d), ' về việc ', Fd(d.ttr_ve_viec), ';', N(4)]));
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
        M.closing([['- Như trên;'], luu(S)], signer(S))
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
        formCode: 'BM.QLHL.12',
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

  /* ================= BM.QLHL.13 — CV thông báo thôi tập huấn gửi Sở ================= */
  T.push({
    id: 'BM_QLHL_13', code: 'BM.QLHL.13', category: 'Công văn', target: 'Trung tâm HLTTQG', approver: 'Ban Giám đốc ký',
    title: 'Công văn thông báo thôi tập huấn HLV, VĐV (gửi Sở)',
    description: 'Thông báo Sở VH-TT(DL) địa phương về việc thôi tập huấn HLV/VĐV theo Quyết định của Cục TDTT.',
    fields: [
      { group: 'Thông tin chung' },
      { key: 'ten_so', label: 'Kính gửi (Sở/đơn vị chủ quản)', type: 'so', required: true },
      fTeam, fQd[0], fQd[1],
      { key: 'so_qd_thoi', label: 'Số QĐ thôi tập huấn', type: 'text', required: true, half: true, placeholder: 'VD: 560/QĐ-TDTTVN' },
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
    sample: { ten_so: 'Sở Văn hóa, Thể thao và Du lịch tỉnh Đồng Nai', doi_tuyen: 'Taekwondo', so_qd: '125/QĐ-TDTTVN', so_qd_thoi: '560/QĐ-TDTTVN', ds: [{ vai_tro: 'VĐV', ho_ten: 'Nguyễn Văn C', nam_sinh: '2003' }] },
    fileName: function (d) { return 'CV thong bao thoi tap huan - ' + (d.ten_so || ''); },
    build: function (d, S) {
      const list = people(d), dt = doiTuong(list);
      const blocks = [
        M.kinhGui([[F(d.ten_so)]]),
        P(['Căn cứ ' + endDot(S.canCu18) + ';']),
        qdTapHuan(d),
        P(['Căn cứ Quyết định số ', F(d.so_qd_thoi, '……/QĐ-TDTTVN'), ' ', FD(d.ngay_qd_thoi), ' của Cục Thể dục thể thao Việt Nam về việc thôi tập huấn ' + dt.full + ' đội tuyển ', team(d), ' quốc gia tại Trung tâm Huấn luyện thể thao quốc gia năm ' + yr(d) + '.']),
        P(['Trung tâm Huấn luyện thể thao quốc gia thông báo thôi tập huấn ' + dt.full + ' có tên sau' + (list.length >= 3 ? ' (danh sách kèm theo):' : ':'), N(3)])
      ];
      if (list.length && list.length < 3) {
        list.forEach(function (p, i) {
          blocks.push(P([(i + 1) + '. ' + (isHLV(p) ? 'Huấn luyện viên' : 'Vận động viên') + ': ' + (p.ho_ten || '……') + (p.nam_sinh ? ', sinh năm ' + p.nam_sinh : '') + '.'], { align: 'left' }));
        });
      } else if (!list.length) blocks.push(P(['1. Vận động viên: ', F('', '………………………')]));
      blocks.push(
        P(['Thời gian: Kể từ ', FD(d.tu_ngay), '.']),
        P(['Trung tâm Huấn luyện thể thao quốc gia thông báo đến ', F(d.ten_so), ' được biết để quản lý và chi trả chế độ cho ' + dt.full + '.']),
        P(['Trân trọng./.']),
        M.closing([['- Như trên;'], luu(S)], signer(S))
      );
      if (list.length >= 3) {
        blocks.push(M.pageBreak());
        blocks.push(M.appendixTitle([['DANH SÁCH ' + U.upper(dt.full) + ' THÔI TẬP HUẤN'], ['ĐỘI TUYỂN ' + TEAM(d) + ' QUỐC GIA NĂM ' + yr(d)]],
          ['(Kèm theo Công văn số: ', F(d.so_vb, '……'), '/' + S.khCV + ' ', FD(d.ngay_vb), ' của ' + S.tenTrungTam + ')']));
        blocks.push(M.table({ head: [[{ text: 'STT' }, { text: 'Họ và tên' }, { text: 'Năm sinh' }, { text: 'Chức danh' }]], widths: [10, 50, 18, 22], align: ['center', 'left', 'center', 'center'],
          rows: list.map(function (p, i) { return [String(i + 1), p.ho_ten || '', p.nam_sinh || '', p.vai_tro || '']; }) }));
      }
      return {
        formCode: 'BM.QLHL.13',
        header: { left: orgCenter(S), number: number(d, S.khCV, 2), vv: ['V/v thông báo thôi tập huấn ' + dt.short + ' đội tuyển ', team(d), ' quốc gia'], date: placeDate(d, S) },
        blocks: blocks,
        notes: [NOTE_1, NOTE_CV, '(3) Từ 03 vận động viên trở lên thì lập danh sách đính kèm (phần mềm tự lập).', NOTE_END]
      };
    }
  });

  /* ================= BM.QLHL.15 — CV triệu tập tập huấn ================= */
  T.push({
    id: 'BM_QLHL_15', code: 'BM.QLHL.15', category: 'Công văn', target: 'Trung tâm HLTTQG', approver: 'Ban Giám đốc ký',
    title: 'Công văn thông báo tập trung (triệu tập) HLV, VĐV',
    description: 'Thông báo các Sở/địa phương về việc tập trung HLV, VĐV lên tập huấn theo Quyết định của Cục TDTT, kèm danh sách.',
    fields: [
      { group: 'Thông tin chung' },
      fTeam, fQd[0], fQd[1],
      { key: 'dia_diem', label: 'Địa điểm tập huấn', type: 'text', required: true, default: 'Trung tâm Huấn luyện thể thao quốc gia' },
      { key: 'tu_ngay', label: 'Tập huấn từ ngày', type: 'date', required: true, half: true },
      { key: 'den_ngay', label: 'Đến ngày', type: 'date', required: true, half: true },
      { key: 'giay_to', label: 'Giấy tờ HLV, VĐV cần bổ sung (mỗi dòng một loại)', type: 'textarea', rows: 3, default: 'Tờ khai thông tin cá nhân (theo mẫu)\nBảng xác nhận hưởng lương ngân sách và tham gia chế độ Bảo hiểm cho huấn luyện viên tập huấn năm 2026 (theo mẫu)' },
      { group: 'Danh sách triệu tập (kèm theo)' },
      { key: 'ds', label: 'HLV, VĐV', type: 'people', required: true, columns: [
        { key: 'ho_ten', label: 'Họ và tên', type: 'text', w: 40 },
        { key: 'don_vi', label: 'Đơn vị', type: 'unit', w: 35 },
        { key: 'chuc_danh', label: 'Chức danh', type: 'text', list: ['HLV trưởng', 'HLV', 'VĐV'], w: 25 }
      ] },
      { group: 'Nơi nhận' },
      { key: 'kinh_gui', label: 'Kính gửi (các Sở)', type: 'tags', listType: 'so', required: true, help: 'Bấm “Lấy từ danh sách” để tự điền Sở theo đơn vị của HLV, VĐV.', suggestFrom: 'ds' },
      fSo, fNgay()
    ],
    sample: { doi_tuyen: 'Xe đạp', so_qd: '180/QĐ-TDTTVN', ds: [{ ho_ten: 'Phạm Văn Long', don_vi: 'An Giang', chuc_danh: 'HLV trưởng' }, { ho_ten: 'Nguyễn Thị Bích', don_vi: 'Đồng Tháp', chuc_danh: 'VĐV' }], kinh_gui: ['Sở Văn hóa, Thể thao và Du lịch tỉnh An Giang', 'Sở Văn hóa, Thể thao và Du lịch tỉnh Đồng Tháp'] },
    fileName: function (d) { return 'CV trieu tap tap huan - ' + (d.doi_tuyen || ''); },
    build: function (d, S) {
      const list = people(d);
      const kg = (d.kinh_gui || []).filter(Boolean).map(function (s) { return ['- ' + endDot(s) + ';']; });
      if (!kg.length) kg.push(['- ', F('', 'Sở Văn hóa, Thể thao và Du lịch tỉnh …'), ';']);
      kg.push(['- Các địa phương có tên trong Quyết định tập huấn.']);
      const items = String(d.giay_to || '').split('\n').map(function (s) { return endDot(s); }).filter(Boolean);
      const blocks = [
        M.kinhGui(kg),
        P(['Căn cứ ' + endDot(S.canCu18) + ';']),
        P(['Căn cứ Quyết định số ', F(d.so_qd, '……/QĐ-TDTTVN'), ' ', FD(d.ngay_qd), ' của Cục Thể dục thể thao Việt Nam về việc tập huấn đội tuyển ', team(d), ' tại ', Fd(d.dia_diem), ' năm ' + yr(d) + '.']),
        P(['Nhằm thực hiện nghiêm túc kế hoạch tập huấn các đội tuyển quốc gia đã được các cấp có thẩm quyền phê duyệt, đồng thời bảo đảm chế độ, chính sách cho huấn luyện viên, vận động viên cũng như triển khai thu thập, quản lý thông tin, xây dựng cơ sở dữ liệu đối với huấn luyện viên, vận động viên quốc gia, Trung tâm Huấn luyện thể thao quốc gia trân trọng thông báo tới quý đơn vị có tên trên: khi huấn luyện viên, vận động viên lên tập trung đội tuyển quốc gia, đề nghị quan tâm và hỗ trợ kịp thời việc cung cấp các thông tin, giấy tờ có liên quan, với nội dung yêu cầu cụ thể như sau (danh sách kèm theo):']),
        D(['Thời gian: '].concat(rangeLong(d, 'tu_ngay', 'den_ngay')).concat(['.'])),
        D(['Khi lên tập trung, huấn luyện viên, vận động viên phải bổ sung một số giấy tờ sau:'])
      ];
      items.forEach(function (s, i) { blocks.push(P(['+ ' + s + (i === items.length - 1 ? '.' : ';')])); });
      blocks.push(
        P(['Trung tâm Huấn luyện thể thao quốc gia trân trọng đề nghị quý Lãnh đạo và các đơn vị có liên quan tạo điều kiện, hỗ trợ cho huấn luyện viên, vận động viên lên tập trung đúng thời gian thông báo. Mọi chế độ, chính sách tập huấn của huấn luyện viên, vận động viên được hưởng theo Quyết định của Cục Thể dục thể thao Việt Nam.']),
        P(['Trân trọng./.']),
        M.closing([['- Như trên;'], luu(S)], signer(S)),
        M.pageBreak(),
        M.appendixTitle([['DANH SÁCH'], ['TẬP HUẤN ĐỘI TUYỂN ' + TEAM(d) + ' NĂM ' + yr(d)]],
          ['(Ban hành kèm theo Công văn số: ', F(d.so_vb, '……'), '/' + S.khCV + ' ', FD(d.ngay_vb), ')']),
        M.table({ head: [[{ text: 'STT' }, { text: 'HỌ VÀ TÊN' }, { text: 'ĐƠN VỊ' }, { text: 'CHỨC DANH' }]], widths: [10, 38, 30, 22], align: ['center', 'left', 'left', 'center'],
          rows: list.length ? list.map(function (p, i) { return [String(i + 1), p.ho_ten || '', p.don_vi || '', p.chuc_danh || '']; }) : emptyRows(5, 4) })
      );
      return {
        formCode: 'BM.QLHL.15',
        header: { left: orgCenter(S), number: number(d, S.khCV, 2), vv: ['V/v tập trung HLV, VĐV đội tuyển ', team(d), ' quốc gia'], date: placeDate(d, S) },
        blocks: blocks,
        notes: [NOTE_1, NOTE_CV, NOTE_END]
      };
    }
  });

  /* ================= BM.QLHL.16 — Báo cáo kết quả giải ================= */
  function medalText(list) {
    const c = { HCV: 0, HCB: 0, 'HCĐ': 0 };
    list.forEach(function (r) { if (c[r.huy_chuong] != null) c[r.huy_chuong]++; });
    if (!c.HCV && !c.HCB && !c['HCĐ']) return '';
    return withNum(c.HCV) + ' HCV, ' + withNum(c.HCB) + ' HCB, ' + withNum(c['HCĐ']) + ' HCĐ';
  }
  T.push({
    id: 'BM_QLHL_16', code: 'BM.QLHL.16', category: 'Báo cáo', target: 'Ban huấn luyện', approver: 'Phòng QLHL&CTCT ký xác nhận',
    title: 'Báo cáo kết quả giải thi đấu',
    description: 'Ban huấn luyện báo cáo kết quả, đánh giá chuyên môn sau giải; Phòng QLHL&CTCT nhận và ký xác nhận.',
    fields: [
      { group: 'Thông tin giải' },
      fTeam, fQd[0], fQd[1],
      { key: 'ten_giai', label: 'Tên giải', type: 'text', required: true, placeholder: 'VD: Giải Vô địch Cầu lông các cây vợt xuất sắc quốc gia năm 2026' },
      { key: 'tu_ngay', label: 'Thi đấu từ ngày', type: 'date', required: true, half: true },
      { key: 'den_ngay', label: 'Đến ngày', type: 'date', required: true, half: true },
      { key: 'dia_diem', label: 'Địa điểm', type: 'text', required: true },
      { group: 'I. Thành phần tham dự' },
      { key: 'thanh_phan', label: 'Thành phần', type: 'people', required: true, columns: [
        { key: 'ho_ten', label: 'Họ và tên', type: 'text', w: 60 },
        { key: 'chuc_danh', label: 'Chức danh', type: 'text', list: ['HLV', 'VĐV', 'Bác sĩ'], w: 40 }
      ] },
      { group: 'II. Kết quả thi đấu' },
      { key: 'ket_qua', label: 'Kết quả từng VĐV', type: 'people', columns: [
        { key: 'ho_ten', label: 'Họ và tên VĐV', type: 'text', w: 34 },
        { key: 'noi_dung', label: 'Nội dung', type: 'text', w: 33 },
        { key: 'huy_chuong', label: 'Huy chương', type: 'select', options: ['', 'HCV', 'HCB', 'HCĐ'], w: 33 },
        { key: 'thanh_tich', label: 'Thành tích', type: 'text', w: 34 },
        { key: 'dang_cap', label: 'Đẳng cấp', type: 'text', w: 33 },
        { key: 'ky_luc', label: 'Kỷ lục', type: 'text', w: 33 }
      ] },
      { key: 'tong_hc', label: 'Tổng số huy chương', type: 'text', placeholder: 'Tự động tính từ bảng kết quả', auto: function (d) { return medalText(people(d, 'ket_qua')); } },
      { group: 'III. Đánh giá' },
      { key: 'dg1', label: '1. Nhận định chuyên môn (cho từng VĐV)', type: 'textarea', required: true },
      { key: 'dg2', label: '2. Kỹ chiến thuật, thể lực, tâm lý, tác phong', type: 'textarea', required: true },
      { key: 'dg3', label: '3. Công tác tổ chức giải (sân bãi, trọng tài…)', type: 'textarea' },
      { key: 'dg4', label: '4. Đề xuất, kiến nghị', type: 'textarea' },
      { group: 'Ký' }, fHlvKy, fSo, fNgay()
    ],
    sample: { doi_tuyen: 'Cầu lông', so_qd: '145/QĐ-TDTTVN', ten_giai: 'Giải Vô địch Cầu lông các cây vợt xuất sắc quốc gia năm 2026', dia_diem: 'Nhà thi đấu TDTT tỉnh Bắc Ninh', thanh_phan: [{ ho_ten: 'Nguyễn Văn H', chuc_danh: 'HLV' }, { ho_ten: 'Trần Thị L', chuc_danh: 'VĐV' }], ket_qua: [{ ho_ten: 'Trần Thị L', noi_dung: 'Đơn nữ', huy_chuong: 'HCV' }] },
    fileName: function (d) { return 'Bao cao ket qua giai - ' + (d.doi_tuyen || ''); },
    build: function (d, S) {
      const tp = people(d, 'thanh_phan'), kq = people(d, 'ket_qua');
      const blocks = [
        M.title('BÁO CÁO', [['Kết quả giải ', Fd(d.ten_giai)]], { rule: true }),
        M.kinhGui([['- Lãnh đạo ' + S.tenTrungTam + ';'], ['- ' + S.phongQLHL + '.']]),
        qdTapHuan(d, { cucTruong: true, taiTT: true }),
        P(['Căn cứ kế hoạch thi đấu của đội ', team(d), ' năm ' + yr(d) + ' đã được Cục Thể dục thể thao Việt Nam phê duyệt;']),
        P(['Thời gian thi đấu: '].concat(range(d)).concat(['; địa điểm: ', Fd(d.dia_diem), '.'])),
        P(['Ban huấn luyện đội tuyển ', team(d), ' xin báo cáo và đánh giá kết quả đạt được tại giải như sau:']),
        P([B('I. Thành phần tham dự giải')], { align: 'left', keepNext: true })
      ];
      if (tp.length) tp.forEach(function (p, i) { blocks.push(P([(i + 1) + '. ' + (p.ho_ten || '……') + (p.chuc_danh ? ' – ' + p.chuc_danh : '') + (i === tp.length - 1 ? '.' : ';')], { align: 'left', after: 2 })); });
      else blocks.push(P(['1. ', F('', '…………………………')]));
      blocks.push(P(['Tổng số huy chương đạt được: ', F(d.tong_hc, '……………………'), '.'], { before: 4 }));
      blocks.push(P([B('II. Kết quả thi đấu')], { align: 'left', keepNext: true }));
      blocks.push(M.table({ head: [[{ text: 'STT' }, { text: 'Họ và tên VĐV' }, { text: 'Nội dung thi đấu' }, { text: 'Huy chương' }, { text: 'Thành tích' }, { text: 'Đẳng cấp' }, { text: 'Kỷ lục' }]],
        widths: [7, 24, 19, 12, 14, 12, 12], align: ['center', 'left', 'left', 'center', 'center', 'center', 'center'], size: 12,
        rows: kq.length ? kq.map(function (r, i) { return [String(i + 1), r.ho_ten || '', r.noi_dung || '', r.huy_chuong || '', r.thanh_tich || '', r.dang_cap || '', r.ky_luc || '']; }) : emptyRows(3, 7) }));
      blocks.push(P([B('III. Đánh giá')], { align: 'left', keepNext: true }));
      [['1. Nhận định chuyên môn (cho từng vận động viên):', d.dg1], ['2. Nhận định về kỹ chiến thuật, thể lực, tâm lý, tác phong:', d.dg2], ['3. Công tác tổ chức giải (điều kiện sân bãi, trọng tài, …):', d.dg3], ['4. Đề xuất, kiến nghị:', d.dg4]].forEach(function (x) {
        blocks.push(P([x[0]], { keepNext: true, after: 2 }));
        const lines = String(x[1] || '').split('\n').map(function (s) { return s.trim(); }).filter(Boolean);
        if (lines.length) lines.forEach(function (l) { blocks.push(P([l])); });
        else blocks.push(P([F('', '…………………………………………………………')]));
      });
      blocks.push(M.sign([[{ lines: [S.phongQLHLTat], sub: ['(Ký xác nhận)'] }, { pre: placeDate2(d, S), lines: ['TM. BAN HUẤN LUYỆN', 'HUẤN LUYỆN VIÊN'], name: [d.ten_hlv || ' '] }]]));
      return {
        formCode: 'BM.QLHL.16',
        header: { left: orgTeam(S, d), number: number(d, S.khBC, 2), date: placeDate(d, S) },
        blocks: blocks,
        notes: [NOTE_1, '(2) Số, ký hiệu báo cáo: để trống phần số, Văn thư cấp khi ban hành; ký hiệu “BC-BHL” = Báo cáo của Ban huấn luyện đội tuyển. Phòng QLHL&CTCT giữ vai trò nhận báo cáo và ký xác nhận.', NOTE_END]
      };
    }
  });

  /* ================= BM.QLHL.17 — Biên bản nhắc nhở / vụ việc ================= */
  function hm(t) { const m = String(t || '').match(/^(\d{1,2}):(\d{2})/); return m ? [U.pad2(+m[1]), m[2]] : null; }
  T.push({
    id: 'BM_QLHL_17', code: 'BM.QLHL.17', category: 'Biên bản', target: 'Phòng QLHL&CTCT', approver: 'Các bên ký',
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
        formCode: 'BM.QLHL.' + (A ? '17A' : '17B'),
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

  window.QLHL_TEMPLATES = T;
  window.QLHL_HELPERS = { suggestCenter: suggestCenter, people: people, countRoles: countRoles, pickLeave: pickLeave };
})();
