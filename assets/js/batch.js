/* Tạo HỢP ĐỒNG LAO ĐỘNG hàng loạt từ Excel: tải file mẫu -> điền -> tải lên -> xuất .zip (mỗi người 1 file Word). */
(function () {
  'use strict';
  const U = window.U, M = window.DocModel, X = window.XLSX_LITE;

  // Cột của file Excel mẫu (thứ tự cố định). type: date | text
  const COLS = [
    { key: 'stt', header: 'STT', w: 6 },
    { key: 'mau', header: 'Mẫu HĐ\n(để trống = tự xác định)', w: 14, note: 'HĐ-M1 … HĐ-M8. Để trống: phần mềm tự chọn theo Vai trò, Cấp đội, HLV trưởng, tuổi VĐV.' },
    { key: 'vai_tro', header: 'Vai trò\n(HLV/VĐV)', w: 10, req: true, note: 'HLV hoặc VĐV.' },
    { key: 'cap_doi', header: 'Cấp đội\n(Trẻ/Tuyển)', w: 11, req: true, note: 'Trẻ = đội tuyển trẻ quốc gia; Tuyển = đội tuyển quốc gia.' },
    { key: 'hlv_truong', header: 'HLV trưởng\n(x nếu có)', w: 11, note: 'Ghi x nếu là Huấn luyện viên trưởng.' },
    { key: 'doi_tuyen', header: 'Đội tuyển\n(môn)', w: 16, req: true, note: 'VD: Cử tạ, Bơi lội. Không ghi chữ “trẻ”.' },
    { key: 'ho_ten', header: 'Họ và tên', w: 24, req: true },
    { key: 'ngay_sinh', header: 'Ngày sinh\n(dd/mm/yyyy)', w: 13, type: 'date', req: true },
    { key: 'nam_sinh', header: 'Năm sinh\n(theo QĐ)', w: 10, note: 'Tự điền khi lập danh sách từ Quyết định. Dùng để chọn mẫu HĐ khi chưa có ngày sinh đầy đủ (vẫn cần bổ sung ngày sinh).' },
    { key: 'quoc_tich', header: 'Quốc tịch', w: 11, note: 'Để trống = Việt Nam.' },
    { key: 'dan_toc', header: 'Dân tộc', w: 9, note: 'Để trống = Kinh.' },
    { key: 'trinh_do', header: 'Trình độ bằng cấp\n(HLV)', w: 22, note: 'Chỉ dùng cho HLV.' },
    { key: 'van_bang', header: 'Văn bằng, chứng chỉ khác\n(HLV)', w: 22 },
    { key: 'dia_chi_tt', header: 'Địa chỉ thường trú', w: 30, req: true },
    { key: 'noi_o', header: 'Nơi ở hiện nay', w: 30, req: true },
    { key: 'cccd', header: 'Số CCCD', w: 15, req: true, note: 'Nên định dạng ô là Văn bản để giữ số 0 đầu.' },
    { key: 'cccd_ngay', header: 'Ngày cấp CCCD\n(dd/mm/yyyy)', w: 14, type: 'date', req: true },
    { key: 'cccd_noi', header: 'Nơi cấp CCCD', w: 16, note: 'Để trống = Bộ Công an.' },
    { key: 'dien_thoai', header: 'Điện thoại', w: 13, note: 'Bắt buộc với HLV và VĐV từ đủ 15 tuổi.' },
    { key: 'nguoi_dd', header: 'Người đại diện pháp luật\n(VĐV dưới 15 tuổi)', w: 24 },
    { key: 'quan_he', header: 'Quan hệ với VĐV\n(Cha, Mẹ…)', w: 14 },
    { key: 'so_qd', header: 'Số QĐ tập huấn\n(VD: 125)', w: 13, note: 'Để trống = lấy giá trị chung nhập trên phần mềm.' },
    { key: 'ngay_qd', header: 'Ngày QĐ tập huấn\n(dd/mm/yyyy)', w: 14, type: 'date' },
    { key: 'tu_ngay', header: 'HĐ từ ngày\n(dd/mm/yyyy)', w: 13, type: 'date' },
    { key: 'den_ngay', header: 'HĐ đến hết ngày\n(dd/mm/yyyy)', w: 14, type: 'date' },
    { key: 'ngay_vb', header: 'Ngày ký HĐ\n(dd/mm/yyyy)', w: 13, type: 'date' },
    { key: 'so_vb', header: 'Số HĐ\n(để trống = Số QĐ.STT)', w: 12, note: 'Để trống: phần mềm tự đánh số theo Số QĐ.STT, VD QĐ 245, STT 1 → 245.1.' },
    { key: 'muc_luong', header: 'Mức tiền/ngày\n(để trống = theo Cài đặt)', w: 15 }
  ];
  const COMMON = ['so_qd', 'ngay_qd', 'tu_ngay', 'den_ngay', 'ngay_vb', 'doi_tuyen', 'cap_doi'];
  // Số hợp đồng tự động: <Số QĐ>.<STT trong danh sách>  (VD QĐ 245, người thứ 1 -> 245.1)
  function autoSoHD(soQd, stt) { const q = String(soQd || '').replace(/\/.*$/, '').trim(); return q && stt ? q + '.' + stt : ''; }

  function foldH(s) { return U.fold(String(s || '').split('\n')[0]).replace(/[^a-z0-9]/g, ''); }

  /* ---------- File Excel mẫu ---------- */
  B_downloadTemplate = function (prefill, fileName) {
    const head = COLS.map(function (c) { return c.header; });
    const guide = [['HƯỚNG DẪN ĐIỀN DANH SÁCH HỢP ĐỒNG LAO ĐỘNG'], [''],
      ['1. Điền mỗi người một dòng ở trang “Danh sách”, bắt đầu từ dòng 2. Không đổi tên, thứ tự các cột.'],
      ['2. Ngày tháng ghi dạng dd/mm/yyyy (VD: 05/03/2012). Các ô đã định dạng sẵn kiểu Văn bản.'],
      ['3. Cột có dấu (*) ở bảng dưới là bắt buộc. Thiếu thông tin: hợp đồng vẫn được tạo, chỗ thiếu để “……” và tô vàng.'],
      ['4. Số QĐ tập huấn, ngày QĐ, thời hạn HĐ, ngày ký: nếu giống nhau cho cả danh sách thì có thể để trống và nhập chung trên phần mềm.'],
      ['5. Mẫu HĐ tự xác định khi để trống:'],
      ['    HLV đội trẻ → HĐ-M1; HLV trưởng đội trẻ → HĐ-M2; HLV trưởng đội tuyển → HĐ-M3; HLV đội tuyển → HĐ-M4'],
      ['    VĐV đội trẻ (từ đủ 15 tuổi) → HĐ-M5; VĐV đội tuyển dưới 15 tuổi → HĐ-M6; VĐV đội tuyển (từ đủ 15 tuổi) → HĐ-M7; VĐV đội trẻ dưới 15 tuổi → HĐ-M8'],
      ['    (Tuổi tính tại ngày ký hợp đồng.)'],
      ['6. Lưu file dạng .xlsx rồi tải lên phần mềm: Biểu mẫu → bấm “Soạn” ở một mẫu Hợp đồng lao động → “Tạo hàng loạt từ Excel”. Có thể tải Quyết định tập huấn lên để tự điền số QĐ, ngày, đội, thời gian và lập sẵn danh sách. Số HĐ tự đánh theo Số QĐ.STT (VD 245.1).'],
      [''], ['STT', 'Cột', 'Bắt buộc', 'Ghi chú']]
      .concat(COLS.map(function (c, i) { return [String(i + 1), c.header.replace(/\n/g, ' '), c.req ? '(*)' : '', c.note || '']; }))
      .concat([[''], ['VÍ DỤ (không dán vào trang Danh sách nếu không dùng):'], head.map(function (h) { return h.replace(/\n/g, ' '); }),
        ['1', '', 'HLV', 'Tuyển', 'x', 'Cử tạ', 'Nguyễn Văn A', '15/03/1985', '1985', 'Việt Nam', 'Kinh', 'Cử nhân Giáo dục thể chất', '', 'Phường Linh Xuân, TP. Hồ Chí Minh', 'Phường Linh Xuân, TP. Hồ Chí Minh', '079085000000', '10/01/2022', 'Bộ Công an', '0900000000', '', '', '125', '15/01/2026', '01/01/2026', '31/12/2026', '01/12/2026', '', ''],
        ['2', '', 'VĐV', 'Trẻ', '', 'Bơi lội', 'Trần Thị B', '10/05/2012', '2012', '', '', '', '', 'Phường 1, tỉnh Đồng Tháp', 'Phường Linh Xuân, TP. Hồ Chí Minh', '087212000000', '20/06/2024', '', '', 'Trần Văn C', 'Cha', '', '', '', '', '', '', '']]);
    const blob = X.write([
      { name: 'Danh sách', rows: [head.map(function (h, i) { return COLS[i].req ? h.replace(/\n|$/, ' (*)\n').trim() : h; })].concat(prefill || []), widths: COLS.map(function (c) { return c.w; }), header: true, freeze: true, grid: true, blankRows: 50 },
      { name: 'Hướng dẫn', rows: guide, widths: [8, 48, 10, 70], boldRows: [0, 12, 12 + COLS.length + 2] }
    ]);
    U.download(blob, fileName || 'Mau danh sach Hop dong lao dong.xlsx');
  };

  /* ---------- Đọc file ---------- */
  function cellStr(v) {
    if (v == null) return '';
    if (typeof v === 'object' && v.date) return U.toISO(v.date);
    return String(v).trim();
  }
  function toISODate(v) {
    if (v && typeof v === 'object' && v.date) return U.toISO(v.date);
    const s = String(v || '').trim();
    if (!s) return '';
    let m = s.match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{4})$/);
    if (m) { const iso = m[3] + '-' + U.pad2(+m[2]) + '-' + U.pad2(+m[1]); return U.parseISO(iso) ? iso : ''; }
    m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (m) return U.parseISO(m[0]) ? m[0] : '';
    if (/^\d{5}(\.\d+)?$/.test(s)) { const d = new Date(Math.round((+s - 25569) * 86400000)); return U.toISO(new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())); }
    return '';
  }

  async function parseFile(file) {
    let rows;
    if (/\.csv$/i.test(file.name)) rows = X.readCSV(await U.readFileAsText(file));
    else if (/\.xlsx$/i.test(file.name)) rows = X.read(await U.readFileAsArrayBuffer(file));
    else throw new Error('Chỉ nhận file .xlsx (Excel 2007 trở lên) hoặc .csv. File .xls cần mở bằng Excel rồi “Lưu thành” .xlsx.');
    // tìm dòng tiêu đề (dòng có cột “Họ và tên”)
    let hi = rows.findIndex(function (r) { return r.some(function (c) { return foldH(cellStr(c)) === 'hovaten'; }); });
    if (hi < 0) throw new Error('Không tìm thấy dòng tiêu đề có cột “Họ và tên”. Hãy dùng file Excel mẫu của phần mềm.');
    const map = {};
    rows[hi].forEach(function (h, ci) {
      const f = foldH(cellStr(h));
      const col = COLS.find(function (c) { return foldH(c.header) === f; });
      if (col && map[col.key] == null) map[col.key] = ci;
    });
    const out = [];
    for (let r = hi + 1; r < rows.length; r++) {
      const row = rows[r] || [];
      const rec = { _row: r + 1 };
      COLS.forEach(function (c) {
        const v = map[c.key] != null ? row[map[c.key]] : '';
        rec[c.key] = c.type === 'date' ? toISODate(v) : cellStr(v);
        if (c.type === 'date' && cellStr(v) && !rec[c.key]) rec['_bad_' + c.key] = cellStr(v);
      });
      if (!rec.ho_ten && !rec.cccd) continue; // bỏ dòng trống
      out.push(rec);
    }
    return out;
  }

  /* ---------- Xác định mẫu ---------- */
  function ageAt(b, a) {
    const x = U.parseISO(b), y = U.parseISO(a) || new Date();
    if (!x) return null;
    let n = y.getFullYear() - x.getFullYear();
    if (y.getMonth() < x.getMonth() || (y.getMonth() === x.getMonth() && y.getDate() < x.getDate())) n--;
    return n;
  }
  function pickTemplate(rec) {
    const m = U.fold(rec.mau).replace(/[^a-z0-9]/g, '').match(/(\d)$/);
    if (rec.mau && m && +m[1] >= 1 && +m[1] <= 8) return { id: 'HD' + m[1] };
    const role = U.fold(rec.vai_tro);
    const isH = /hlv|huan luyen/.test(role), isV = /vdv|van dong/.test(role);
    const cap = U.fold(rec.cap_doi);
    const tre = /tre/.test(cap), tuyen = /tuyen/.test(cap) && !tre;
    if (!isH && !isV) return { err: 'Thiếu hoặc sai “Vai trò” (HLV/VĐV)' };
    if (!tre && !tuyen) return { err: 'Thiếu hoặc sai “Cấp đội” (Trẻ/Tuyển)' };
    if (isH) {
      const truong = /^(x|co|có|1|true|yes|truong)$/.test(U.fold(rec.hlv_truong)) || /truong/.test(U.fold(rec.hlv_truong));
      return { id: tre ? (truong ? 'HD2' : 'HD1') : (truong ? 'HD3' : 'HD4') };
    }
    let age = ageAt(rec.ngay_sinh, rec.ngay_vb);
    if (age == null && /^(19|20)\d\d$/.test(String(rec.nam_sinh || '').trim())) {
      const y = (U.parseISO(rec.ngay_vb) || new Date()).getFullYear() - (+rec.nam_sinh);
      if (y >= 16) age = y; else if (y <= 14) age = y; // đúng 15 theo năm: chưa chắc, cần ngày sinh
    }
    if (age == null) return { err: 'Thiếu “Ngày sinh” để xác định VĐV dưới/trên 15 tuổi' };
    return { id: tre ? (age < 15 ? 'HD8' : 'HD5') : (age < 15 ? 'HD6' : 'HD7') };
  }

  /* ---------- Đọc Quyết định tập huấn để điền chung + lập sẵn danh sách ---------- */
  async function readQD(file, body) {
    const st = body.querySelector('#b-qd-status');
    const say = function (m) { st.textContent = m; };
    if (!window.QLHL_QD) { say('Chưa tải được bộ đọc Quyết định.'); return; }
    let res;
    try { res = await window.QLHL_QD.readFile(file, say); } catch (e) { say('Không đọc được file: ' + e.message); return; }
    const info = window.QLHL_QD.parse(res.text);
    const set = function (k, v) { const el = body.querySelector('#b-' + k); if (el && v) el.value = v; };
    set('so_qd', info.so_qd); set('ngay_qd', info.ngay_qd); set('tu_ngay', info.tu_ngay); set('den_ngay', info.den_ngay); set('doi_tuyen', info.doi_tuyen);
    if (info.doi_tuyen) set('cap_doi', info.tre ? 'Trẻ' : 'Tuyển');
    const ppl = info.people || [];
    const miss = ['so_qd', 'ngay_qd', 'tu_ngay', 'den_ngay', 'doi_tuyen'].filter(function (k) { return !info[k]; });
    st.innerHTML = 'Đã đọc: Số QĐ <b>' + U.esc(info.so_qd || '?') + '</b>, ngày ' + U.esc(info.ngay_qd ? U.fmtShort(info.ngay_qd) : '?') + ', đội ' + U.esc(info.doi_tuyen || '?') + ', ' + ppl.length + ' người.' +
      (miss.length ? ' <span style="color:var(--warn)">Chưa đọc được một số mục — kiểm tra, nhập tay ở ô bên dưới.</span>' : ' Kiểm tra lại các ô bên dưới.') +
      (res.thumb ? '<details style="margin-top:4px"><summary style="cursor:pointer">Xem phần đầu Quyết định</summary><img src="' + res.thumb + '" alt="" style="width:100%;border:1px solid var(--line);border-radius:6px;background:#fff"></details>' : '') +
      (ppl.length ? '<div style="margin-top:6px"><button type="button" class="btn sm primary" id="b-tpl-qd">Tải Excel có sẵn danh sách ' + ppl.length + ' người theo QĐ</button> — bổ sung ngày sinh, CCCD, địa chỉ… rồi tải lên ở bước 3.</div>' : '');
    const btn = body.querySelector('#b-tpl-qd');
    if (btn) btn.addEventListener('click', function () {
      const v = function (k) { const el = body.querySelector('#b-' + k); return el ? el.value : ''; };
      const fd = function (iso) { return U.parseISO(iso) ? U.fmtShort(iso) : ''; };
      const cap = v('cap_doi') || (info.tre ? 'Trẻ' : 'Tuyển');
      const rows = ppl.map(function (p, i) {
        const cd = String(p.chuc_danh || '');
        const isH = /hlv|huấn luyện/i.test(cd);
        const rec = { stt: String(i + 1), mau: '', vai_tro: isH ? 'HLV' : 'VĐV', cap_doi: cap, hlv_truong: isH && /trưởng/i.test(cd) ? 'x' : '', doi_tuyen: v('doi_tuyen'), ho_ten: p.ho_ten || '', nam_sinh: p.nam_sinh || '',
          so_qd: v('so_qd'), ngay_qd: fd(v('ngay_qd')), tu_ngay: fd(v('tu_ngay')), den_ngay: fd(v('den_ngay')), ngay_vb: fd(v('ngay_vb')), so_vb: autoSoHD(v('so_qd'), i + 1) };
        return COLS.map(function (c) { return rec[c.key] || ''; });
      });
      B_downloadTemplate(rows, 'Danh sach Hop dong theo QD ' + (v('so_qd') || '') + '.xlsx');
    });
  }

  /* ---------- Hộp thoại ---------- */
  B_open = async function (A) {
    const S = A.st.settings;
    const cur = A.data();
    const commonHtml = '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">' +
      '<div><label class="lbl" for="b-so_qd">Số QĐ tập huấn (chung)</label><div class="docno"><input type="text" id="b-so_qd" value="' + U.esc(cur.so_qd || '') + '" placeholder="VD: 125"><span class="suffix">/QĐ-TDTTVN</span></div></div>' +
      '<div><label class="lbl" for="b-ngay_qd">Ngày QĐ tập huấn</label><input type="date" id="b-ngay_qd" value="' + U.esc(cur.ngay_qd || '') + '"></div>' +
      '<div><label class="lbl" for="b-tu_ngay">HĐ từ ngày</label><input type="date" id="b-tu_ngay" value="' + U.esc(cur.tu_ngay || '') + '"></div>' +
      '<div><label class="lbl" for="b-den_ngay">HĐ đến hết ngày</label><input type="date" id="b-den_ngay" value="' + U.esc(cur.den_ngay || '') + '"></div>' +
      '<div><label class="lbl" for="b-ngay_vb">Ngày ký HĐ</label><input type="date" id="b-ngay_vb" value="' + U.esc(cur.ngay_vb || U.todayISO()) + '"></div>' +
      '<div><label class="lbl" for="b-doi_tuyen">Đội tuyển (chung)</label><input type="text" id="b-doi_tuyen" list="dl-team" value="' + U.esc(cur.doi_tuyen || '') + '" placeholder="VD: Boxing nữ"></div>' +
      '<div><label class="lbl" for="b-cap_doi">Cấp đội (chung)</label><select id="b-cap_doi"><option value="">— theo từng dòng Excel —</option><option value="Tuyển">Đội tuyển</option><option value="Trẻ">Đội tuyển trẻ</option></select></div></div>' +
      '<p class="help" style="margin:4px 0 0">Số HĐ tự đánh theo <b>Số QĐ.STT</b> (VD QĐ 245: người thứ 1 → 245.1, người thứ 10 → 245.10), trừ dòng Excel đã ghi sẵn Số HĐ.</p>';
    const r = await A.dialog('<h3>Tạo hợp đồng lao động hàng loạt từ Excel</h3>' +
      '<ol style="margin:0;padding-left:18px;display:grid;gap:4px">' +
      '<li><b>Tải Quyết định tập huấn</b> (PDF hoặc ảnh) để tự điền số, ngày QĐ, đội tuyển, thời gian và danh sách — không bắt buộc:<input type="file" id="b-qd" accept=".pdf,image/*" style="margin-top:4px"><div id="b-qd-status" class="help"></div></li>' +
      '<li><button type="button" class="btn sm" id="b-tpl">Tải file Excel mẫu</button> rồi điền danh sách (mỗi người một dòng).</li>' +
      '<li>Chọn file đã điền (.xlsx):<input type="file" id="b-file" accept=".xlsx,.csv" style="margin-top:4px"></li>' +
      '<li>Thông tin chung (dùng khi ô tương ứng trong Excel để trống):</li></ol>' + commonHtml +
      '<div><label class="lbl" for="b-soan">Người soạn văn bản (họ và tên) <b style="color:var(--danger,#b00020)">*</b></label><input type="text" id="b-soan" list="dl-soan" placeholder="VD: Phạm Ngọc Thắng" value="' + U.esc(cur.nguoi_soan || '') + '"></div>' +
      '<label class="mode" style="margin:0"><input type="checkbox" id="b-clean" checked><span><b>Bản chính thức</b> (không kèm mã mẫu và trang Lưu ý)</span></label>' +
      '<div id="b-preview" class="help"></div>',
      [{ label: 'Huỷ', value: 'cancel' }, { label: 'Kiểm tra & xuất', value: 'ok', primary: true }],
      function (body) {
        body.querySelector('#b-tpl').addEventListener('click', function () { B_downloadTemplate(); });
        body.querySelector('#b-qd').addEventListener('change', function (e) { const f = e.target.files[0]; if (f) readQD(f, body); });
      });
    if (r !== 'ok') return;
    const file = document.getElementById('b-file').files[0];
    const soan = (document.getElementById('b-soan').value || '').trim();
    if (!soan) { A.toast('Bắt buộc nhập Người soạn văn bản.', true); return; }
    if (!file) { A.toast('Chưa chọn file Excel.', true); return; }
    const common = {};
    COMMON.forEach(function (k) { const el = document.getElementById('b-' + k); if (el && el.value) common[k] = el.value.trim(); });
    const clean = document.getElementById('b-clean').checked;
    let recs;
    try { recs = await parseFile(file); } catch (e) { A.toast(e.message, true); return; }
    if (!recs.length) { A.toast('File không có dòng dữ liệu nào (cần ít nhất cột “Họ và tên”).', true); return; }

    // Lập kế hoạch + kiểm tra
    const plan = recs.map(function (rec, idx) {
      COMMON.forEach(function (k) { if (!rec[k] && common[k]) rec[k] = common[k]; });
      if (!rec.so_vb) rec.so_vb = autoSoHD(rec.so_qd, parseInt(rec.stt, 10) || idx + 1);
      rec.nguoi_soan = soan;
      const pick = pickTemplate(rec);
      const item = { rec: rec, id: pick.id, err: pick.err, warns: [] };
      if (pick.id) {
        const t = A.getTpl(pick.id);
        const d = buildData(rec);
        A.ensureDefaults(t, d);
        const miss = A.missingFields(t, d).map(function (f) { return f.label; });
        if (miss.length) item.warns.push('thiếu ' + miss.join(', '));
        COLS.forEach(function (c) { if (rec['_bad_' + c.key]) item.warns.push(c.header.split('\n')[0] + ' “' + rec['_bad_' + c.key] + '” không đúng dạng dd/mm/yyyy'); });
        item.t = t; item.d = d;
      }
      return item;
    });
    const okN = plan.filter(function (p) { return p.id; }).length;
    const table = '<div class="tbl-wrap" style="max-height:300px"><table class="list"><thead><tr><th>Dòng</th><th>Họ và tên</th><th>Số HĐ</th><th>Mẫu</th><th>Ghi chú</th></tr></thead><tbody>' +
      plan.map(function (p) {
        return '<tr><td class="n">' + p.rec._row + '</td><td>' + U.esc(p.rec.ho_ten || '—') + '</td><td>' + U.esc(p.rec.so_vb || '—') + '</td><td>' + (p.t ? '<span class="badge">' + U.esc(p.t.code) + '</span>' : '—') + '</td><td>' +
          (p.err ? '<span style="color:var(--err)">' + U.esc(p.err) + ' — không tạo</span>' : (p.warns.length ? '<span style="color:var(--warn)">' + U.esc(p.warns.join('; ')) + '</span>' : '<span style="color:var(--ok)">Đủ thông tin</span>')) + '</td></tr>';
      }).join('') + '</tbody></table></div>';
    const r2 = await A.dialog('<h3>Kết quả kiểm tra: ' + recs.length + ' dòng</h3><p>Sẽ tạo <b>' + okN + '</b> hợp đồng' + (okN < recs.length ? ', bỏ qua ' + (recs.length - okN) + ' dòng lỗi' : '') + '. Chỗ thiếu sẽ để “……” và tô vàng.</p>' + table,
      [{ label: 'Huỷ', value: 'cancel' }, { label: 'Xuất ' + okN + ' hợp đồng (.zip)', value: 'ok', primary: true }]);
    if (r2 !== 'ok' || !okN) return;

    A.toast('Đang tạo ' + okN + ' hợp đồng…');
    const zip = new window.PizZip();
    const used = {};
    let n = 0;
    const lines = [['STT', 'Dòng Excel', 'Họ và tên', 'Mẫu', 'Tên file', 'Ghi chú']];
    for (const p of plan) {
      if (!p.id) { lines.push([String(lines.length), String(p.rec._row), p.rec.ho_ten || '', '', '', p.err]); continue; }
      const fd = A.filled(p.t, p.d);
      const doc = Object.assign(p.t.build(fd, S), { fileTitle: p.t.title });
      const blob = await M.toDocx(doc, { clean: clean, fit: window.PAGINATE ? window.PAGINATE.render(doc, clean, M).level : 0 });
      n++;
      let name = A.safeName(U.num2(n).padStart(3, '0') + ' - ' + p.t.code + ' - ' + (p.rec.ho_ten || 'Khong ten')) + '.docx';
      if (used[name]) name = name.replace(/\.docx$/, ' (' + (++used[name]) + ').docx'); else used[name] = 1;
      zip.file(name, await blob.arrayBuffer());
      lines.push([String(lines.length), String(p.rec._row), p.rec.ho_ten || '', p.t.code, name, p.warns.join('; ')]);
    }
    zip.file('00 - Danh sach hop dong da tao.xlsx', await (X.write([{ name: 'Đã tạo', rows: lines, widths: [6, 10, 26, 10, 50, 60], header: true, freeze: true }])).arrayBuffer());
    const out = zip.generate({ type: 'blob', mimeType: 'application/zip' });
    const fname = 'Hop dong lao dong (' + n + ' file) - ' + U.fmtShort(U.todayISO()).replace(/\//g, '-') + '.zip';
    U.download(out, fname);
    A.addHistory({ tplId: A.st.tplId, code: 'HĐ', title: 'Hợp đồng hàng loạt', file: fname, soan: soan, action: 'Hàng loạt', data: {} });
    if (window.QLHL_LOGSTAT) window.QLHL_LOGSTAT({ m: 'HĐ', ti: 'Hợp đồng lao động (hàng loạt)', s: soan, d: '', nd: 'Hợp đồng lao động hàng loạt: ' + n + ' hợp đồng', a: 'loat', n: n, f: fname });
    A.toast('Đã tạo ' + n + ' hợp đồng trong file ' + fname);
  };

  function buildData(rec) {
    const d = {};
    ['doi_tuyen', 'ho_ten', 'quoc_tich', 'dan_toc', 'trinh_do', 'van_bang', 'dia_chi_tt', 'noi_o', 'cccd', 'cccd_noi', 'dien_thoai', 'nguoi_dd', 'quan_he', 'so_qd', 'so_vb', 'muc_luong',
      'ngay_sinh', 'cccd_ngay', 'ngay_qd', 'tu_ngay', 'den_ngay', 'ngay_vb', 'nguoi_soan'].forEach(function (k) { if (rec[k]) d[k] = rec[k]; });
    // bỏ chữ "trẻ" nếu người dùng ghi kèm tên đội (mẫu đã tự thêm "trẻ")
    if (d.doi_tuyen) d.doi_tuyen = d.doi_tuyen.replace(/\s+trẻ$/i, '').trim();
    if (d.so_qd) d.so_qd = d.so_qd.replace(/\/QĐ-TDTTVN$/i, '');
    return d;
  }

  var B_downloadTemplate, B_open;
  window.QLHL_BATCH = { open: function (A) { return B_open(A); }, downloadTemplate: function () { return B_downloadTemplate(); }, pickTemplate: pickTemplate, parseFile: parseFile };
})();
