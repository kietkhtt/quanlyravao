/* Ứng dụng Soạn thảo văn bản QLHL — điều khiển giao diện. */
(function () {
  'use strict';
  const U = window.U, M = window.DocModel, DATA = window.QLHL_DATA, H = window.QLHL_HELPERS;
  const BUILTIN = window.QLHL_TEMPLATES;
  // Bản “Hỗ trợ HLV soạn thảo văn bản” (hlv.html): cùng mã nguồn, bật thêm các phần riêng của HLV
  const HLV = window.HLV || null;
  const $ = function (s, r) { return (r || document).querySelector(s); };
  const $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ================= CÀI ĐẶT MẶC ĐỊNH ================= */
  const DEFAULT_SETTINGS = {
    capTren: 'CỤC THỂ DỤC THỂ THAO VIỆT NAM',
    donVi: 'TRUNG TÂM HUẤN LUYỆN\nTHỂ THAO QUỐC GIA',
    tenTrungTam: 'Trung tâm Huấn luyện thể thao quốc gia',
    diaDanh: 'Tp. Hồ Chí Minh',
    signer: { quyenHan: 'KT. GIÁM ĐỐC', chucVu: 'PHÓ GIÁM ĐỐC', hoTen: 'Nguyễn Ngọc Long' },
    signers: 'GIÁM ĐỐC | | Phạm Thanh Tú\nKT. GIÁM ĐỐC | PHÓ GIÁM ĐỐC | Nguyễn Ngọc Long\nKT. GIÁM ĐỐC | PHÓ GIÁM ĐỐC | Nguyễn Trọng Nguyên\nKT. GIÁM ĐỐC | PHÓ GIÁM ĐỐC | Nguyễn Duy Chức',
    signerDefault: 'Nguyễn Ngọc Long',
    phongQLHL: 'Phòng Quản lý huấn luyện và Công tác chính trị',
    phongQLHLTat: 'PHÒNG QLHL&CTCT',
    phongNN: 'Phòng Quản lý Nuôi dưỡng và Y học thể thao',
    phongNNNgan: 'Phòng Quản lý Nuôi dưỡng và Y học thể thao',
    phongNNTat: 'PHÒNG QLND&YHTT',
    phongNNNoiNhan: 'Phòng QLND&YHTT',
    phongCTTB: 'Phòng Quản lý Công trình, thiết bị',
    phongCTTBTat: 'PHÒNG QLCT,TB',
    phongHCTH: 'Phòng Hành chính - Tổng hợp',
    phongHCTHTat: 'PHÒNG HC,TH',
    khCV: 'HLTTQG-QLHL', khTTrBHL: 'TTr-BHL', khTTrTT: 'TTr-HLTTQG', khBC: 'BC-BHL', khBB: 'BB-QLHL',
    luu: 'VT, QLHL&CTCT', nguoiSoan: '', soBanLuu: '02',
    canCu18: 'Quyết định số 1584/QĐ-TDTTVN ngày 30/10/2026 của Cục trưởng Cục Thể dục thể thao Việt Nam quy định chức năng, nhiệm vụ, quyền hạn và cơ cấu tổ chức của Trung tâm Huấn luyện thể thao quốc gia',
    canCu282: 'Quyết định số 282/QĐ-TDTTVN ngày 21/4/2025 của Cục trưởng Cục Thể dục thể thao Việt Nam về việc ban hành Quy định thành lập đội thể thao quốc gia',
    canCu1115: 'Công văn số 1115/HLTTQG-QLHL ngày 26/11/2026 của Trung tâm Huấn luyện thể thao quốc gia về việc các điều kiện đảm bảo khi tiếp nhận VĐV địa phương gửi tập huấn tại Trung tâm Huấn luyện thể thao quốc gia',
    lienHe: 'ông Phạm Tấn Kiệt, Phó trưởng phòng Quản lý huấn luyện và Công tác chính trị (SĐT: 037.955.0647)',
    // Hợp đồng lao động
    maQHNS: '1058908',
    khHD: 'HĐ-HLTTQG',
    hdDaiDien: 'Ông Phạm Thanh Tú', hdChucVu: 'Giám đốc', hdKyTen: 'Phạm Thanh Tú',
    hdDiaChi: 'Khu phố 33, Phường Linh Xuân, TP. Hồ Chí Minh',
    hdDienThoai: '028.37245891 – fax: 028.37245890',
    canCuBLLD: 'Bộ luật Lao động số 45/2019/QH14 có hiệu lực từ ngày 01/01/2021 của Quốc hội nước Cộng hòa xã hội chủ nghĩa Việt Nam',
    canCuND145: 'Nghị định số 145/2020/NĐ-CP ngày 14/12/2020 của Chính phủ quy định chi tiết và hướng dẫn thi hành một số điều của Bộ luật Lao động về điều kiện lao động và quan hệ lao động',
    canCuND349: 'Nghị định số 349/2025/NĐ-CP ngày 30/12/2025 của Chính phủ quy định chế độ, chính sách đối với thành viên đội thể thao tham gia tập trung, tập huấn, thi đấu',
    luongHlvTre: 550000, luongHlvTruongTre: 750000, luongHlvTuyen: 750000, luongHlvTruongTuyen: 1100000, luongVdvTre: 430000, luongVdvTuyen: 550000,
    ngayApDungTuyen: '15/02/2026',
    dieuLuatVDV: 'điều 37 Bộ luật Lao động (sửa đổi năm 2012)',
    bans: 'Ban Quản lý cơ sở Đà Lạt\nBan Quản lý cơ sở Cần Thơ\nBan Quản lý cơ sở Mũi Né',
    theme: 'auto'
  };
  function mergeSettings(s) {
    const out = U.clone(DEFAULT_SETTINGS);
    if (s && typeof s === 'object') {
      Object.keys(out).forEach(function (k) {
        if (k === 'signer') out.signer = Object.assign(out.signer, s.signer || {});
        else if (s[k] != null) out[k] = s[k];
      });
      // Chuyển đổi tên phòng cũ (Phòng Quản lý Nhà nghỉ và Nuôi dưỡng VĐV) sang tên mới
      if (/Nhà nghỉ|QLNN/i.test([s.phongNN, s.phongNNNgan, s.phongNNTat, s.phongNNNoiNhan].join(' '))) {
        ['phongNN', 'phongNNNgan', 'phongNNTat', 'phongNNNoiNhan'].forEach(function (k) { out[k] = DEFAULT_SETTINGS[k]; });
      }
      if (!s.bans || /Hải Phòng|Vĩnh Long/.test(s.bans)) out.bans = DEFAULT_SETTINGS.bans;
      // Bộ biểu mẫu 01/12/2026: căn cứ mới
      if (/18\/QĐ-TDTTVN/.test(s.canCu18 || '')) out.canCu18 = DEFAULT_SETTINGS.canCu18;
      if (/năm 2026/.test(s.canCu282 || '')) out.canCu282 = DEFAULT_SETTINGS.canCu282;
      if (s.luu === 'VT, QLHL') out.luu = DEFAULT_SETTINGS.luu;
    }
    return out;
  }

  /* ================= TRẠNG THÁI ================= */
  const st = {
    settings: mergeSettings(U.store.get('settings', null)),
    work: U.store.get('work', {}),            // dữ liệu đang soạn theo từng biểu mẫu
    tplId: HLV ? U.store.get('lastTpl', 'M03') : 'M01', // bản chính: luôn vào M01; bản HLV: mở lại mẫu đang soạn dở
    clean: U.store.get('clean', true),
    zoom: 'fit',
    customs: U.store.get('customs', []),      // biểu mẫu Word tự thêm (metadata)
    extras: U.store.get('contacts', []),      // danh bạ bổ sung [{cat, text}]
    drafts: U.store.get('drafts', []),
    history: U.store.get('history', []),
    currentDraftId: null,
    customCache: {}                           // id -> {zip text paragraphs}
  };

  // Chuyển dữ liệu theo mã mẫu cũ (BM.QLHL.xx) sang mã mới (M01–M16) — bộ biểu mẫu 01/12/2026
  (function migrateIds() {
    if (HLV || U.store.get('idv', 1) >= 3) return;
    const map = { BM_QLHL_01: 'M01', BM_QLHL_02: 'M02', BM_QLHL_03: 'M03', BM_QLHL_04: 'M04', BM_QLHL_05: 'M05', BM_QLHL_06: 'M06', BM_QLHL_07: 'M12',
      BM_QLHL_08: 'M08', BM_QLHL_09: 'M08', BM_QLHL_10: 'M09', BM_QLHL_11: 'M07', BM_QLHL_12: 'M15', BM_QLHL_13: 'M11', BM_QLHL_15: 'M10', BM_QLHL_16: 'M13', BM_QLHL_17: 'M16' };
    const w = {};
    Object.keys(st.work).forEach(function (k) { const n = map[k] || k; if (!w[n] || k === 'BM_QLHL_09') w[n] = st.work[k]; });
    st.work = w;
    st.drafts.forEach(function (x) { if (map[x.tplId]) { x.tplId = map[x.tplId]; x.code = x.tplId; } });
    st.history.forEach(function (x) { if (map[x.tplId]) x.tplId = map[x.tplId]; });
    if (map[st.tplId]) st.tplId = map[st.tplId];
    U.store.set('work', st.work); U.store.set('drafts', st.drafts); U.store.set('history', st.history); U.store.set('lastTpl', st.tplId);
    U.store.set('idv', 4); // đã ánh xạ thẳng sang mã mới nhất
  })();
  // Đánh số lại liền mạch (bỏ khoảng trống M08): M09→M08 … M17→M16
  (function renumber() {
    if (HLV || U.store.get('idv', 1) >= 4) return;
    const map = { M09: 'M08', M10: 'M09', M11: 'M10', M12: 'M11', M13: 'M12', M14: 'M13', M15: 'M14', M16: 'M15', M17: 'M16' };
    const w = {};
    Object.keys(st.work).forEach(function (k) { w[map[k] || k] = st.work[k]; });
    st.work = w;
    st.drafts.forEach(function (x) { if (map[x.tplId]) { x.tplId = map[x.tplId]; x.code = x.tplId; } });
    st.history.forEach(function (x) { if (map[x.tplId]) { x.tplId = map[x.tplId]; x.code = x.tplId; } });
    if (map[st.tplId]) st.tplId = map[st.tplId];
    U.store.set('work', st.work); U.store.set('drafts', st.drafts); U.store.set('history', st.history); U.store.set('lastTpl', st.tplId);
    U.store.set('idv', 4);
  })();

  function allTemplates() { return BUILTIN.concat(st.customs.map(customToTemplate)); }
  function getTpl(id) { return allTemplates().find(function (t) { return t.id === id; }); }
  function tpl() { return getTpl(st.tplId) || BUILTIN[0]; }
  // Mã mẫu theo dữ liệu (VD: M05 tự chuyển M05b khi danh sách trên 03 người)
  function codeOf(t, d) { try { return t.codeFor ? t.codeFor(d || {}) : t.code; } catch (e) { return t.code; } }

  /* ================= THÔNG BÁO ================= */
  let toastTimer = null;
  function toast(msg, isErr) {
    const t = $('#toast');
    t.textContent = msg;
    t.className = 'toast show' + (isErr ? ' err' : '');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.className = 'toast'; }, 3200);
  }

  // Hộp thoại dùng chung. buttons: [{label, value, primary, danger}]
  function dialog(html, buttons, onOpen) {
    return new Promise(function (resolve) {
      const dlg = $('#dlg'), body = $('#dlg-body');
      body.innerHTML = html + '<div class="dlg-actions">' + buttons.map(function (b) {
        return '<button class="btn' + (b.primary ? ' primary' : '') + (b.danger ? ' danger' : '') + '" value="' + U.esc(b.value) + '">' + U.esc(b.label) + '</button>';
      }).join('') + '</div>';
      const token = {}; dlg._token = token;
      function done() { if (dlg._token !== token || dlg.open) return; dlg.removeEventListener('close', done); resolve(dlg.returnValue || 'cancel'); }
      dlg.returnValue = 'cancel';
      dlg.addEventListener('close', done);
      dlg.showModal();
      if (onOpen) onOpen(body);
      const first = body.querySelector('input,select,textarea') || body.querySelector('.btn.primary');
      if (first) first.focus();
    });
  }

  /* ================= THEME ================= */
  function applyTheme() {
    const t = st.settings.theme;
    if (t === 'light' || t === 'dark') document.documentElement.setAttribute('data-theme', t);
    else document.documentElement.removeAttribute('data-theme');
  }

  /* ================= DANH SÁCH GỢI Ý (datalist) ================= */
  function shortProvince(ten) { return ten.replace(/^(Thành phố|Tỉnh)\s+/i, '').replace(/^Hồ Chí Minh$/, 'TP. Hồ Chí Minh'); }
  function extrasOf(cat) { return st.extras.filter(function (e) { return e.cat === cat; }).map(function (e) { return e.text; }); }
  function lists() {
    const so = DATA.tinhThanh.map(function (t) { return t.so; });
    return {
      team: DATA.doiTuyen.concat(extrasOf('doituyen')),
      so: so.concat(DATA.trungTamTDTT, DATA.theThaoNganh, DATA.lienDoan, extrasOf('so'), extrasOf('trungtam'), extrasOf('nganh'), extrasOf('liendoan'), extrasOf('khac')),
      unit: DATA.tinhThanh.map(function (t) { return shortProvince(t.ten); }).concat(DATA.theThaoNganh, DATA.trungTamTDTT, extrasOf('trungtam'), extrasOf('nganh'), extrasOf('khac')),
      soan: U.store.get('soanNames', []).filter(function (x) { return !soanError(x); }),
      phong: [st.settings.phongQLHL, st.settings.phongHCTH, st.settings.phongNN, st.settings.phongCTTB],
      ban: String(st.settings.bans || '').split('\n').map(function (s) { return s.trim(); }).filter(Boolean),
      'roster-vdv': HLV ? HLV.roster().filter(function (r) { return !HLV.isCoachRole(r.chuc_danh); }).map(function (r) { return String(r.ho_ten).trim(); }) : []
    };
  }
  function renderDatalists() {
    const L = lists();
    let host = $('#datalists');
    if (!host) { host = document.createElement('div'); host.id = 'datalists'; host.hidden = true; document.body.appendChild(host); }
    host.innerHTML = Object.keys(L).map(function (k) {
      return '<datalist id="dl-' + k + '">' + Array.from(new Set(L[k])).map(function (v) { return '<option value="' + U.esc(v) + '">'; }).join('') + '</datalist>';
    }).join('');
  }

  // Tìm Sở theo đơn vị/tỉnh (kể cả tên tỉnh cũ trước sáp nhập)
  // Viết đầy đủ tên đơn vị viết tắt (ĐH, TDTT, CLB, TP.HCM…)
  function expandUnit(u) {
    return String(u || '').trim()
      .replace(/\bTP\.?\s*HCM\b|\bTPHCM\b|\bHCM\b|\bSài Gòn\b/gi, 'Thành phố Hồ Chí Minh')
      .replace(/^TT\s+/i, 'Trung tâm ').replace(/(^|[\s,(])HL\s*&\s*TĐ(?=[\s,)]|$)/g, '$1Huấn luyện và Thi đấu')
      .replace(/(^|[\s,(])ĐH(?=[\s,)]|$)/g, '$1Đại học').replace(/\bTDTT\b/g, 'Thể dục thể thao').replace(/\bCLB\b/g, 'Câu lạc bộ')
      .replace(/\bTP\.\s*/g, 'thành phố ').replace(/\s+/g, ' ');
  }
  function soFromUnit(unit) {
    unit = expandUnit(unit);
    const f = U.fold(unit);
    if (!f) return '';
    // Đơn vị trực tiếp quản lý (trường, câu lạc bộ, trung tâm…): gửi thẳng đơn vị đó
    if (/^(truong|hoc vien|vien|cau lac bo|trung tam|cong ty)\b/.test(f) && !/huan luyen the thao quoc gia|^trung tam hlttqg/.test(f)) return unit.charAt(0).toUpperCase() + unit.slice(1);
    // Đơn vị lực lượng vũ trang (xét trước tên tỉnh, VD "Công an Hà Nội")
    if (/quan doi|quan khu|bo quoc phong|the cong|\bbqp\b|qdnd/.test(f)) return 'Trung tâm Thể dục Thể thao Quân đội';
    if (/cong an|\bcand\b|\bbca\b/.test(f)) return 'Trung tâm Huấn luyện và Thi đấu Thể dục thể thao Công an Nhân dân';
    let hit = null;
    DATA.tinhThanh.forEach(function (t) {
      if (hit) return;
      const names = [shortProvince(t.ten)].concat(t.diaBanCu);
      if (names.some(function (n) { const x = U.fold(n).replace(/^tp\.?\s*/, ''); return x && (f === x || f.indexOf(x) >= 0); })) hit = t;
    });
    return hit ? hit.so : '';
  }
  // Danh sách nơi nhận suy ra từ đơn vị của HLV, VĐV (không trùng, giữ thứ tự)
  function recipientsFrom(ppl) {
    const out = [];
    (ppl || []).forEach(function (p) { const so = soFromUnit(p && p.don_vi); if (so && out.indexOf(so) < 0) out.push(so); });
    return out;
  }
  // Ô "Kính gửi" tự cập nhật theo danh sách, trừ khi người dùng đã tự sửa
  const autoRedraw = {};
  function autoRecipients(t, d, changedKey) {
    (t.fields || []).forEach(function (f) {
      if (!f.suggestFrom) return;
      const flag = f.key + '__manual';
      if (changedKey === f.key) { d[flag] = (d[f.key] || []).some(function (x) { return String(x || '').trim(); }); return; }
      if (d[flag]) return;
      if (changedKey && changedKey !== f.suggestFrom) return;
      const next = recipientsFrom(d[f.suggestFrom]);
      const cur = Array.isArray(d[f.key]) ? d[f.key] : (d[f.key] = []);
      if (next.join('|') === cur.join('|')) return;
      cur.length = 0; next.forEach(function (x) { cur.push(x); });
      if (autoRedraw[f.key]) autoRedraw[f.key]();
    });
  }

  /* ================= DỮ LIỆU BIỂU MẪU ================= */
  function visibleFields(t, d) {
    return (t.fields || []).filter(function (f) { return !f.group && (!f.showIf || f.showIf(d)); });
  }
  function ensureDefaults(t, d) {
    if (HLV && !t.custom) HLV.prefill(t, d); // tự điền từ Hồ sơ HLV
    (t.fields || []).forEach(function (f) {
      if (f.group || !f.key) return;
      if (d[f.key] === undefined) {
        if (f.defaultToday) d[f.key] = U.todayISO();
        else if (f.default !== undefined) d[f.key] = U.clone(f.default);
        else if (f.type === 'people' || f.type === 'tags' || f.type === 'dates') d[f.key] = [];
      }
    });
    return d;
  }
  function data() {
    const t = tpl();
    if (!st.work[t.id]) st.work[t.id] = {};
    return ensureDefaults(t, st.work[t.id]);
  }
  // Dữ liệu dùng để dựng văn bản: thêm giá trị tự động cho trường để trống
  function filled(t, d) {
    const out = U.clone(d);
    (t.fields || []).forEach(function (f) {
      if (f.auto && isEmpty(out[f.key])) {
        const v = f.auto(out, st.settings);
        if (v) out[f.key] = v;
      }
    });
    return out;
  }
  function isEmpty(v) {
    if (v == null) return true;
    if (Array.isArray(v)) return !v.some(function (x) { return typeof x === 'object' && x ? Object.keys(x).some(function (k) { return String(x[k] || '').trim(); }) : String(x || '').trim(); });
    if (typeof v === 'boolean') return false;
    return !String(v).trim();
  }
  function missingFields(t, d) {
    const fd = filled(t, d);
    return visibleFields(t, d).filter(function (f) {
      const req = f.required || (f.requiredIf && f.requiredIf(d));
      return req && isEmpty(fd[f.key]);
    });
  }

  let saveTimer = null;
  function persistWork() {
    clearTimeout(saveTimer);
    $('#autosave').textContent = 'Đang lưu…';
    saveTimer = setTimeout(function () {
      const ok = U.store.set('work', st.work);
      $('#autosave').textContent = ok ? 'Đã tự lưu ' + U.nowStamp().slice(-5) : 'Không lưu được (bộ nhớ trình duyệt đầy/bị chặn)';
    }, 400);
  }

  /* ================= CHỌN BIỂU MẪU ================= */
  function renderPicker() {
    const t = tpl();
    $('#tpl-code').textContent = codeOf(t, data());
    $('#tpl-name').textContent = t.title;
    const meta = $('#tpl-meta');
    let html = U.esc(t.description || '') + '<div class="tags">' +
      '<span class="tag">Nhóm: ' + U.esc(t.category) + '</span>' +
      (t.target ? '<span class="tag">Đơn vị lập: ' + U.esc(t.target) + '</span>' : '') +
      (t.approver ? '<span class="tag">Duyệt/ký: ' + U.esc(t.approver) + '</span>' : '') + '</div>';
    if (t.sibling) {
      html += '<div class="sibling" role="group" aria-label="Nơi đội tập huấn"><span class="muted" style="align-self:center">Đội tập huấn tại:</span>' +
        '<button class="btn sm' + (t.place === 'thuduc' ? ' on' : '') + '" data-place="thuduc">Trụ sở Thủ Đức</button>' +
        '<button class="btn sm' + (t.place === 'ban' ? ' on' : '') + '" data-place="ban">Các Ban / địa điểm khác</button></div>';
    }
    meta.innerHTML = html;
    const bt = $('#back-title'); if (bt) bt.textContent = t.code + ' — ' + t.title;
    $('#btn-batch').hidden = !t.contract;
    $('#btn-qd').hidden = !t.qdImport;
    $('#btn-file').hidden = !t.fileImport;
    const bk = $('#btn-khhl'); if (bk) bk.hidden = t.id !== 'M28';
    if (t.qdImport) $('#btn-qd').textContent = t.qdImport.mode === 'cv' ? 'Đọc từ công văn đề nghị (PDF/ảnh)' : 'Đọc từ Quyết định (PDF/ảnh)';
    $$('[data-place]', meta).forEach(function (b) {
      b.addEventListener('click', function () {
        if (b.dataset.place !== t.place) switchTemplate(t.sibling, true);
      });
    });
  }

  function renderTplList(filter) {
    const list = $('#tpl-list');
    const f = U.fold(filter || '');
    const groups = {};
    allTemplates().forEach(function (t) {
      if (f && U.fold(t.code + ' ' + (t.codeAlt || '') + ' ' + t.title + ' ' + t.category + ' ' + (t.description || '')).indexOf(f) < 0) return;
      (groups[t.category] = groups[t.category] || []).push(t);
    });
    const keys = Object.keys(groups);
    list.innerHTML = keys.length ? keys.map(function (g) {
      return '<div class="combo-group">' + U.esc(g) + '</div>' + groups[g].map(function (t) {
        return '<button type="button" class="combo-item' + (t.id === st.tplId ? ' active' : '') + '" role="option" data-id="' + U.esc(t.id) + '"><span class="code">' + U.esc(t.code) + '</span><span>' + U.esc(t.title) + '</span></button>';
      }).join('');
    }).join('') : '<div class="muted" style="padding:10px">Không tìm thấy biểu mẫu phù hợp.</div>';
  }

  function openPicker(open) {
    const pop = $('#tpl-pop'), btn = $('#tpl-btn');
    pop.hidden = !open;
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) { $('#tpl-search').value = ''; renderTplList(''); $('#tpl-search').focus(); }
  }

  function switchTemplate(id, carryData) {
    const prev = tpl();
    const t = getTpl(id);
    if (!t) return;
    if (carryData && prev && prev.id !== id) {
      const cur = U.clone(st.work[prev.id] || {});
      st.work[id] = Object.assign({}, st.work[id] || {}, cur);
      if (t.place) st.work[id].co_so = t.place;
    }
    st.tplId = id;
    st.currentDraftId = null;
    U.store.set('lastTpl', id);
    persistWork();
    openPicker(false);
    renderAll();
  }

  /* ================= FORM NHẬP LIỆU ================= */
  function visKey(t, d) { return (t.fields || []).map(function (f) { return f.group || !f.showIf ? '' : (f.showIf(d) ? '1' : '0'); }).join(''); }

  function renderForm() {
    const t = tpl(), d = data();
    const form = $('#form');
    form.innerHTML = '';
    if (t.custom) { renderCustomForm(t, d, form); return; }
    const fd = filled(t, d);
    let groupOpen = false;
    (t.fields || []).forEach(function (f) {
      if (f.group) {
        const g = document.createElement('div'); g.className = 'fgroup'; g.textContent = f.group; form.appendChild(g); groupOpen = true;
        if (f.help) { const hp = document.createElement('div'); hp.className = 'help full fgroup-help'; hp.textContent = f.help; form.appendChild(hp); }
        return;
      }
      if (f.showIf && !f.showIf(d)) return;
      form.appendChild(fieldEl(f, d, fd));
    });
    void groupOpen;
  }

  function onChange(key, value, opts) {
    const t = tpl(), d = data();
    const before = visKey(t, d);
    d[key] = value;
    autoRecipients(t, d, key);
    persistWork();
    if ((opts && opts.rerender) || visKey(t, d) !== before) renderForm();
    else refreshAutoHints();
    schedulePreview();
  }

  function refreshAutoHints() {
    const t = tpl(), d = data(), fd = filled(t, d);
    $$('[data-auto-for]').forEach(function (el) {
      const k = el.getAttribute('data-auto-for');
      const v = isEmpty(d[k]) ? fd[k] : '';
      el.textContent = v ? 'Tự động: ' + v : '';
      const input = $('[data-key="' + k + '"]');
      if (input && 'placeholder' in input) input.placeholder = v ? v : (input.dataset.ph || '');
    });
  }

  function fieldEl(f, d, fd) {
    const wrap = document.createElement('div');
    wrap.className = 'field' + (f.half ? '' : ' full');
    const id = 'f-' + f.key;
    const req = f.required || (f.requiredIf && f.requiredIf(d));
    const label = '<label class="l" for="' + id + '">' + U.esc(f.label) + (req ? '<span class="req" aria-hidden="true">*</span>' : '') + '</label>';
    let input;
    const listId = { team: 'dl-team', so: 'dl-so', unit: 'dl-unit' }[f.type];
    switch (f.type) {
      case 'ban': {
        wrap.innerHTML = label;
        const bans = lists().ban;
        const cur = d[f.key] || '';
        const isOther = cur && bans.indexOf(cur) < 0;
        input = document.createElement('div');
        input.style.cssText = 'display:grid;gap:6px';
        const sel = document.createElement('select');
        sel.id = id;
        sel.innerHTML = '<option value="">— Chọn Ban / địa điểm —</option>' + bans.map(function (b) { return '<option' + (b === cur ? ' selected' : '') + '>' + U.esc(b) + '</option>'; }).join('') +
          '<option value="__other"' + (isOther ? ' selected' : '') + '>Địa điểm khác (tự điền)…</option>';
        const other = document.createElement('input');
        other.type = 'text'; other.placeholder = f.placeholder || 'Nhập tên Ban'; other.value = isOther ? cur : '';
        other.hidden = !isOther; other.setAttribute('aria-label', 'Đơn vị tiếp nhận tại địa điểm khác');
        sel.addEventListener('change', function () {
          if (sel.value === '__other') { other.hidden = false; other.focus(); onChange(f.key, other.value); }
          else { other.hidden = true; onChange(f.key, sel.value); }
        });
        other.addEventListener('input', function () { onChange(f.key, other.value); });
        input.appendChild(sel); input.appendChild(other);
        if (!bans.length) { const h = document.createElement('div'); h.className = 'help'; h.textContent = 'Chưa có danh sách Ban: thêm trong tab Cài đặt.'; input.appendChild(h); }
        break;
      }
      case 'docno': {
        wrap.innerHTML = label;
        input = document.createElement('div');
        input.className = 'docno';
        const inp = document.createElement('input');
        inp.type = 'text'; inp.id = id; inp.inputMode = 'numeric';
        let v = d[f.key] || '';
        if (v.indexOf('/') >= 0 && v.slice(v.indexOf('/')) === f.suffix) { v = v.slice(0, v.indexOf('/')); d[f.key] = v; }
        inp.value = v; inp.placeholder = f.placeholder || '';
        const suf = document.createElement('span'); suf.className = 'suffix'; suf.textContent = f.suffix;
        inp.addEventListener('input', function () {
          let x = inp.value;
          if (x.indexOf('/') >= 0 && x.slice(x.indexOf('/')).toUpperCase() === f.suffix.toUpperCase()) { x = x.slice(0, x.indexOf('/')); inp.value = x; }
          suf.hidden = x.indexOf('/') >= 0;
          onChange(f.key, x);
        });
        suf.hidden = v.indexOf('/') >= 0;
        input.appendChild(inp); input.appendChild(suf);
        break;
      }
      case 'signer': {
        wrap.innerHTML = label;
        input = document.createElement('select');
        input.id = id;
        const list = H.signerList(st.settings);
        const cur = d[f.key] || st.settings.signerDefault || (list[0] && list[0].hoTen) || '';
        if (!d[f.key]) d[f.key] = cur;
        input.innerHTML = list.map(function (k) {
          const cv = String(k.chucVu || k.quyenHan || '').replace(/^KT\.\s*/i, '').toLocaleLowerCase('vi-VN');
          const label2 = (cv ? cv.charAt(0).toLocaleUpperCase('vi-VN') + cv.slice(1) + ' ' : '') + k.hoTen;
          return '<option value="' + U.esc(k.hoTen) + '"' + (cur === k.hoTen ? ' selected' : '') + '>' + U.esc(label2) + '</option>';
        }).join('') + '<option value="__other"' + (cur === '__other' ? ' selected' : '') + '>Người ký khác (tự điền)…</option>';
        input.addEventListener('change', function () { onChange(f.key, input.value, { rerender: true }); });
        break;
      }
      case 'text': case 'team': case 'so': case 'unit':
        wrap.innerHTML = label;
        input = document.createElement('input');
        input.type = 'text'; input.id = id; input.value = d[f.key] || '';
        if (listId) input.setAttribute('list', listId);
        else if (typeof f.list === 'string') input.setAttribute('list', 'dl-' + f.list);
        input.dataset.ph = f.placeholder || '';
        input.placeholder = (f.auto && isEmpty(d[f.key]) && fd[f.key]) ? fd[f.key] : (f.placeholder || '');
        input.addEventListener('input', function () { onChange(f.key, input.value); });
        break;
      case 'textarea':
        wrap.innerHTML = label;
        input = document.createElement('textarea');
        input.id = id; input.rows = f.rows || 3; input.value = d[f.key] || '';
        input.placeholder = f.placeholder || '';
        input.addEventListener('input', function () { onChange(f.key, input.value); });
        break;
      case 'date': case 'time':
        wrap.innerHTML = label;
        input = document.createElement('input');
        input.type = f.type; input.id = id; input.value = d[f.key] || '';
        input.addEventListener('change', function () { onChange(f.key, input.value); });
        input.addEventListener('input', function () { onChange(f.key, input.value); });
        break;
      case 'select':
        wrap.innerHTML = label;
        input = document.createElement('select');
        input.id = id;
        input.innerHTML = f.options.map(function (o) { return '<option value="' + U.esc(o) + '"' + (d[f.key] === o ? ' selected' : '') + '>' + U.esc(o || '—') + '</option>'; }).join('');
        input.addEventListener('change', function () { onChange(f.key, input.value); });
        break;
      case 'radio': {
        wrap.innerHTML = '<span class="l" style="display:block;font-size:13px;font-weight:600;margin-bottom:4px">' + U.esc(f.label) + '</span>';
        input = document.createElement('div');
        input.className = 'radio-group'; input.setAttribute('role', 'radiogroup');
        f.options.forEach(function (o) {
          const l = document.createElement('label');
          l.innerHTML = '<input type="radio" name="' + id + '" value="' + U.esc(o.value) + '"' + (d[f.key] === o.value ? ' checked' : '') + '><span>' + U.esc(o.label) + '</span>';
          l.querySelector('input').addEventListener('change', function () { onChange(f.key, o.value, { rerender: true }); });
          input.appendChild(l);
        });
        break;
      }
      case 'check': {
        input = document.createElement('label');
        input.className = 'check';
        input.innerHTML = '<input type="checkbox" id="' + id + '"' + (d[f.key] ? ' checked' : '') + '><span>' + U.esc(f.label) + '</span>';
        input.querySelector('input').addEventListener('change', function (e) { onChange(f.key, e.target.checked, { rerender: true }); });
        break;
      }
      case 'people': input = peopleEl(f, d); wrap.innerHTML = '<span class="l" style="display:block;font-size:13px;font-weight:600;margin-bottom:4px">' + U.esc(f.label) + (req ? '<span class="req">*</span>' : '') + '</span>'; break;
      case 'tags': input = tagsEl(f, d); wrap.innerHTML = '<span class="l" style="display:block;font-size:13px;font-weight:600;margin-bottom:4px">' + U.esc(f.label) + (req ? '<span class="req">*</span>' : '') + '</span>'; break;
      case 'dates': input = datesEl(f, d); wrap.innerHTML = '<span class="l" style="display:block;font-size:13px;font-weight:600;margin-bottom:4px">' + U.esc(f.label) + (req ? '<span class="req">*</span>' : '') + '</span>'; break;
    }
    input.setAttribute('data-key', f.key);
    wrap.appendChild(input);
    if (f.auto) {
      const h = document.createElement('div');
      h.className = 'auto-hint'; h.setAttribute('data-auto-for', f.key);
      const v = isEmpty(d[f.key]) ? fd[f.key] : '';
      h.textContent = v ? 'Tự động: ' + v : '';
      wrap.appendChild(h);
    }
    if (f.help) { const h = document.createElement('div'); h.className = 'help'; h.textContent = f.help; wrap.appendChild(h); }
    return wrap;
  }

  function peopleEl(f, d) {
    const box = document.createElement('div');
    box.className = 'people';
    const list = d[f.key] = Array.isArray(d[f.key]) ? d[f.key] : [];
    const hidCols = f.columns.filter(function (c) { return c.hidden; });
    const openRows = {}; // dòng đang mở phần "Chi tiết"
    function draw() {
      box.innerHTML = '';
      list.forEach(function (row, i) {
        const r = document.createElement('div');
        r.className = 'prow';
        r.style.gridTemplateColumns = '22px 1fr 30px';
        const idx = document.createElement('div'); idx.className = 'idx'; idx.textContent = i + 1;
        const cells = document.createElement('div');
        cells.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px';
        f.columns.forEach(function (c) {
          if (c.hidden) return; // cột chi tiết: nhập qua Excel
          let el;
          if (c.type === 'select') {
            el = document.createElement('select');
            el.innerHTML = c.options.map(function (o) { return '<option value="' + U.esc(o) + '"' + ((row[c.key] || '') === o ? ' selected' : '') + '>' + U.esc(o || c.label) + '</option>'; }).join('');
            if (row[c.key] === undefined) row[c.key] = c.options[0];
            el.addEventListener('change', function () { row[c.key] = el.value; onChange(f.key, list); if (/^(chuc_danh|vai_tro|chuc_vu)$/.test(c.key) && hidCols.some(function (h) { return h.only; })) draw(); });
          } else {
            el = document.createElement('input');
            el.type = 'text'; el.value = row[c.key] || ''; el.placeholder = c.label;
            if (c.type === 'year') { el.inputMode = 'numeric'; el.maxLength = 4; }
            if (c.type === 'unit') el.setAttribute('list', 'dl-unit');
            if (c.list) { const lid = 'dl-c-' + f.key + '-' + c.key; el.setAttribute('list', lid); if (!document.getElementById(lid)) { const dl = document.createElement('datalist'); dl.id = lid; dl.innerHTML = c.list.map(function (o) { return '<option value="' + U.esc(o) + '">'; }).join(''); $('#datalists').appendChild(dl); } }
            el.addEventListener('input', function () { row[c.key] = el.value; onChange(f.key, list); });
            if (/^(chuc_danh|vai_tro|chuc_vu)$/.test(c.key) && hidCols.some(function (h) { return h.only; })) el.addEventListener('change', function () { draw(); });
          }
          el.setAttribute('aria-label', c.label + ' (dòng ' + (i + 1) + ')');
          el.title = c.label;
          el.style.flex = c.wide ? '1 1 100%' : '1 1 ' + Math.max(80, (c.w || 30) * 3) + 'px';
          el.style.minWidth = '0';
          el.style.width = 'auto';
          if (c.cap || c.wide) {
            // ô thông tin thêm: có nhãn nhỏ phía trên để biết đang nhập gì
            const w = document.createElement('label'); w.className = 'pcap';
            w.style.flex = el.style.flex;
            const lb = document.createElement('span'); lb.textContent = c.label;
            el.style.flex = ''; el.style.width = '100%';
            w.appendChild(lb); w.appendChild(el); cells.appendChild(w);
          } else cells.appendChild(el);
        });
        // chỉ hiện ô chi tiết phù hợp vai trò (HLV/nhân viên y tế hay VĐV)
        const isStaff = /hlv|huấn luyện|bác sĩ|y tế|y sĩ|chuyên gia/i.test(row.chuc_danh || row.vai_tro || row.chuc_vu || '');
        const hidRow = hidCols.filter(function (c) { return !c.only || (c.only === 'hlv') === isStaff; });
        if (hidRow.length) {
          // Thông tin chi tiết (phụ lục): nhập ngay trên form hoặc qua Excel
          const filledN = hidRow.filter(function (c) { return String(row[c.key] || '').trim(); }).length;
          const tg = document.createElement('button');
          tg.type = 'button'; tg.className = 'btn ghost sm pdet-btn';
          tg.textContent = (openRows[i] ? '▾ ' : '▸ ') + 'Chi tiết (' + filledN + '/' + hidRow.length + ')';
          tg.title = 'Nhập thông tin chi tiết cho phụ lục';
          tg.addEventListener('click', function () { openRows[i] = !openRows[i]; draw(); });
          cells.appendChild(tg);
          if (openRows[i]) {
            const det = document.createElement('div');
            det.className = 'pdet';
            hidRow.forEach(function (c) {
              if (c.sec) { const h = document.createElement('div'); h.className = 'pdet-sec'; h.textContent = c.sec; det.appendChild(h); }
              const w = document.createElement('label'); w.className = 'pdet-f' + (c.long ? ' pdet-long' : '');
              const lb = document.createElement('span'); lb.textContent = c.label;
              const long = c.long || /ưu điểm|khuyết|biện pháp|khắc phục|thành tích|trình độ|tiền sử|bệnh|dự báo|mục tiêu|nội dung|lý do/i.test(c.label);
              const el = document.createElement(long ? 'textarea' : 'input');
              if (long) el.rows = c.long ? 3 : 2; else el.type = 'text';
              el.value = row[c.key] || ''; el.placeholder = c.note || c.label;
              el.addEventListener('input', function () { row[c.key] = el.value; onChange(f.key, list); });
              w.appendChild(lb); w.appendChild(el); det.appendChild(w);
            });
            cells.appendChild(det);
          }
        }
        const del = document.createElement('button');
        del.type = 'button'; del.className = 'del'; del.innerHTML = '&times;'; del.title = 'Xoá dòng ' + (i + 1);
        del.setAttribute('aria-label', 'Xoá dòng ' + (i + 1));
        del.addEventListener('click', function () { list.splice(i, 1); draw(); onChange(f.key, list); });
        r.appendChild(idx); r.appendChild(cells); r.appendChild(del);
        box.appendChild(r);
      });
      const foot = document.createElement('div');
      foot.className = 'people-foot';
      const add = document.createElement('button');
      add.type = 'button'; add.className = 'btn sm'; add.textContent = '+ Thêm dòng';
      add.addEventListener('click', function () {
        const row = {}; f.columns.forEach(function (c) { if (c.type === 'select') row[c.key] = c.options[0]; });
        list.push(row); draw(); onChange(f.key, list);
        const inputs = box.querySelectorAll('.prow:last-of-type input'); if (inputs[0]) inputs[0].focus();
      });
      const paste = document.createElement('button');
      paste.type = 'button'; paste.className = 'btn ghost sm'; paste.textContent = 'Dán từ Excel';
      paste.title = 'Dán nhiều dòng từ Excel/Google Sheets (các cột theo đúng thứ tự)';
      paste.addEventListener('click', function () { pasteRows(f, list, draw); });
      const xdl = document.createElement('button');
      xdl.type = 'button'; xdl.className = 'btn ghost sm'; xdl.textContent = 'Tải Excel mẫu';
      xdl.title = 'Tải file Excel có sẵn các cột của danh sách này (kèm dữ liệu đang có) để điền';
      xdl.addEventListener('click', function () { excelDownload(f, list); });
      const xup = document.createElement('label');
      xup.className = 'btn ghost sm'; xup.textContent = 'Nhập từ Excel'; xup.title = 'Chọn file Excel (.xlsx) đã điền theo mẫu';
      const xin = document.createElement('input'); xin.type = 'file'; xin.accept = '.xlsx,.csv'; xin.hidden = true;
      xin.addEventListener('change', function () { const fl = xin.files[0]; xin.value = ''; if (fl) excelImport(f, list, draw, fl); });
      xup.appendChild(xin);
      foot.appendChild(add); foot.appendChild(paste); foot.appendChild(xdl); foot.appendChild(xup);
      const info = document.createElement('span'); info.className = 'muted'; info.style.fontSize = '12px';
      const hid = f.columns.filter(function (c) { return c.hidden; }).length;
      info.textContent = (list.length ? list.length + ' dòng' : 'Chưa có dòng nào') + (hid ? ' · Thông tin phụ lục: bấm “Chi tiết” ở từng dòng, hoặc “Tải Excel mẫu” → điền → “Nhập từ Excel”' : '');
      foot.appendChild(info);
      box.appendChild(foot);
    }
    draw();
    return box;
  }

  /* ----- Danh sách <-> Excel (dùng chung cho mọi danh sách) ----- */
  function excelDownload(f, list) {
    const X = window.XLSX_LITE, t = tpl();
    const head = ['STT'].concat(f.columns.map(function (c) { return c.label; }));
    const rows = list.map(function (r, i) { return [String(i + 1)].concat(f.columns.map(function (c) { return r[c.key] == null ? '' : String(r[c.key]); })); });
    const guide = [['HƯỚNG DẪN'], [''], ['1. Điền mỗi người một dòng ở trang “Danh sách”, giữ nguyên dòng tiêu đề và thứ tự cột.'],
      ['2. Lưu file dạng .xlsx rồi bấm “Nhập từ Excel” trên phần mềm.'], [''], ['Cột', 'Giá trị hợp lệ / ghi chú']]
      .concat(f.columns.map(function (c) { return [c.label, c.type === 'select' ? c.options.filter(Boolean).join(' / ') : (c.type === 'year' ? 'Năm 4 chữ số, VD 2005' : (c.note || ''))]; }));
    U.download(X.write([
      { name: 'Danh sách', rows: [head].concat(rows), widths: [6].concat(f.columns.map(function (c) { return Math.max(10, Math.min(40, (c.w || 20) * 0.9)); })), header: true, freeze: true, grid: true, blankRows: 30 },
      { name: 'Hướng dẫn', rows: guide, widths: [34, 70], boldRows: [0, 5] }
    ]), safeName(t.code + ' - ' + f.label) + '.xlsx');
  }
  async function excelImport(f, list, draw, file) {
    const X = window.XLSX_LITE;
    let rows;
    try {
      if (/\.csv$/i.test(file.name)) rows = X.readCSV(await U.readFileAsText(file));
      else rows = X.read(await U.readFileAsArrayBuffer(file));
    } catch (e) { toast('Không đọc được file Excel: ' + e.message, true); return; }
    const fold = function (v) { return U.fold(String(v == null ? '' : (v && v.date ? U.toISO(v.date) : v)).split('\n')[0]).replace(/[^a-z0-9]/g, ''); };
    const keys = f.columns.map(function (c) { return fold(c.label); });
    const hi = rows.findIndex(function (r) { return (r || []).filter(function (c) { return keys.indexOf(fold(c)) >= 0; }).length >= Math.min(2, keys.length); });
    if (hi < 0) { toast('Không thấy dòng tiêu đề khớp các cột của danh sách. Dùng “Tải Excel mẫu” để có đúng mẫu.', true); return; }
    const map = {};
    rows[hi].forEach(function (h, ci) { const k = keys.indexOf(fold(h)); if (k >= 0 && map[k] == null) map[k] = ci; });
    const cellStr = function (v) { if (v == null) return ''; if (typeof v === 'object' && v.date) return U.fmtShort(U.toISO(v.date)); return String(v).trim(); };
    const out = [];
    for (let r = hi + 1; r < rows.length; r++) {
      const row = rows[r] || [], o = {};
      let any = false;
      f.columns.forEach(function (c, k) {
        let v = map[k] != null ? cellStr(row[map[k]]) : '';
        if (c.type === 'select' && v) { const m = c.options.find(function (x) { return U.fold(x) === U.fold(v); }); v = m != null ? m : v; }
        if (c.type === 'select' && !v) v = c.options[0];
        if (v && !(c.type === 'select' && v === c.options[0] && !(map[k] != null && cellStr(row[map[k]])))) any = true;
        o[c.key] = v;
      });
      if (any) out.push(o);
    }
    if (!out.length) { toast('File không có dòng dữ liệu nào.', true); return; }
    let mode = 'replace';
    if (list.length) {
      const r = await dialog('<h3>Nhập ' + out.length + ' dòng từ Excel</h3><p>Danh sách đang có ' + list.length + ' dòng.</p>', [{ label: 'Huỷ', value: 'cancel' }, { label: 'Thêm vào cuối', value: 'append' }, { label: 'Thay toàn bộ', value: 'replace', primary: true }]);
      if (r === 'cancel') return;
      mode = r;
    }
    if (mode === 'replace') list.length = 0;
    out.forEach(function (o) { list.push(o); });
    draw(); onChange(f.key, list);
    toast('Đã nhập ' + out.length + ' dòng từ Excel.');
  }

  async function pasteRows(f, list, draw) {
    const cols = f.columns.map(function (c) { return c.label; }).join(' | ');
    const res = await dialog('<h3>Dán danh sách từ Excel</h3><p class="muted">Sao chép các ô trong Excel/Google Sheets rồi dán vào ô dưới. Thứ tự cột: <b>' + U.esc(cols) + '</b>. Không cần cột STT.</p><textarea id="paste-area" rows="8" placeholder="Dán vào đây…"></textarea>',
      [{ label: 'Huỷ', value: 'cancel' }, { label: 'Thêm vào danh sách', value: 'ok', primary: true }]);
    if (res !== 'ok') return;
    const txt = ($('#paste-area') || {}).value || '';
    let n = 0;
    txt.split(/\r?\n/).forEach(function (line) {
      if (!line.trim()) return;
      let parts = line.split('\t');
      if (parts.length === 1) parts = line.split(/\s*[;|]\s*/);
      // bỏ cột STT nếu có
      if (parts.length > f.columns.length && /^\d+\.?$/.test(parts[0].trim())) parts.shift();
      const row = {};
      f.columns.forEach(function (c, i) {
        let v = (parts[i] || '').trim();
        if (c.type === 'select') { const m = c.options.find(function (o) { return U.fold(o) === U.fold(v); }); v = m != null ? m : c.options[0]; }
        row[c.key] = v;
      });
      list.push(row); n++;
    });
    draw(); onChange(f.key, list);
    toast('Đã thêm ' + n + ' dòng.');
  }

  function tagsEl(f, d) {
    const box = document.createElement('div');
    box.className = 'tags';
    const list = d[f.key] = Array.isArray(d[f.key]) ? d[f.key] : [];
    if (f.suggestFrom && !d[f.key + '__manual'] && !list.some(function (x) { return String(x || '').trim(); })) {
      list.length = 0; recipientsFrom(d[f.suggestFrom]).forEach(function (x) { list.push(x); });
    }
    function draw() {
      box.innerHTML = '';
      list.forEach(function (v, i) {
        const r = document.createElement('div'); r.className = 'tag-row';
        const inp = document.createElement('input'); inp.type = 'text'; inp.value = v; inp.setAttribute('list', 'dl-' + (f.listType || 'so'));
        inp.setAttribute('aria-label', f.label + ' ' + (i + 1));
        inp.addEventListener('input', function () { list[i] = inp.value; onChange(f.key, list); });
        const del = document.createElement('button'); del.type = 'button'; del.className = 'btn ghost sm'; del.innerHTML = '&times;'; del.setAttribute('aria-label', 'Xoá');
        del.addEventListener('click', function () { list.splice(i, 1); draw(); onChange(f.key, list); });
        r.appendChild(inp); r.appendChild(del); box.appendChild(r);
      });
      const foot = document.createElement('div'); foot.className = 'tag-row';
      const add = document.createElement('button'); add.type = 'button'; add.className = 'btn sm'; add.textContent = '+ Thêm nơi nhận';
      add.addEventListener('click', function () { list.push(''); draw(); onChange(f.key, list); const ins = box.querySelectorAll('input'); if (ins.length) ins[ins.length - 1].focus(); });
      foot.appendChild(add);
      autoRedraw[f.key] = draw;
      if (f.suggestFrom) {
        const sug = document.createElement('button'); sug.type = 'button'; sug.className = 'btn ghost sm'; sug.textContent = 'Lấy từ danh sách HLV, VĐV';
        sug.addEventListener('click', function () {
          const ppl = (data()[f.suggestFrom] || []);
          data()[f.key + '__manual'] = false;
          let added = 0, unknown = [];
          ppl.forEach(function (p) {
            const so = soFromUnit(p.don_vi);
            if (so && list.indexOf(so) < 0) { list.push(so); added++; }
            else if (!so && p.don_vi && unknown.indexOf(p.don_vi) < 0) unknown.push(p.don_vi);
          });
          draw(); onChange(f.key, list);
          toast(added ? 'Đã thêm ' + added + ' Sở.' + (unknown.length ? ' Chưa nhận diện: ' + unknown.join(', ') : '') : (unknown.length ? 'Không nhận diện được: ' + unknown.join(', ') : 'Không có Sở mới để thêm.'), !added && unknown.length > 0);
        });
        foot.appendChild(sug);
      }
      box.appendChild(foot);
    }
    draw();
    return box;
  }

  function datesEl(f, d) {
    const box = document.createElement('div');
    box.className = 'dates';
    const list = d[f.key] = Array.isArray(d[f.key]) ? d[f.key] : [];
    if (!list.length) list.push('');
    function draw() {
      box.innerHTML = '';
      list.forEach(function (v, i) {
        const r = document.createElement('div'); r.className = 'tag-row';
        const inp = document.createElement('input'); inp.type = 'date'; inp.value = v || '';
        inp.setAttribute('aria-label', 'Ngày ' + (i + 1));
        const wd = document.createElement('span'); wd.className = 'muted'; wd.style.cssText = 'font-size:12px;min-width:64px'; wd.textContent = U.weekdayName(v);
        inp.addEventListener('change', function () { list[i] = inp.value; wd.textContent = U.weekdayName(inp.value); onChange(f.key, list); });
        const del = document.createElement('button'); del.type = 'button'; del.className = 'btn ghost sm'; del.innerHTML = '&times;'; del.setAttribute('aria-label', 'Xoá ngày');
        del.addEventListener('click', function () { list.splice(i, 1); if (!list.length) list.push(''); draw(); onChange(f.key, list); });
        r.appendChild(inp); r.appendChild(wd); r.appendChild(del); box.appendChild(r);
      });
      const add = document.createElement('button'); add.type = 'button'; add.className = 'btn sm'; add.textContent = '+ Thêm ngày';
      add.addEventListener('click', function () { list.push(''); draw(); });
      box.appendChild(add);
    }
    draw();
    return box;
  }

  /* ================= KIỂM TRA ================= */
  // Họ tên người soạn phải là họ tên tiếng Việt thật (chặn kiểu "âsassaaaaass adasd")
  const SYL = /^(ngh|ng|nh|ch|gh|gi|kh|ph|qu|th|tr|[bcdghklmnpqrstvx])?[aeiouy]{1,3}(ch|ng|nh|[cmnpt])?$/;
  function soanError(name) {
    const n = String(name || '').trim().replace(/\s+/g, ' ');
    if (!n) return '';
    if (/[^A-Za-zÀ-ỹĐđ ]/.test(n)) return 'Họ tên người soạn chỉ gồm chữ cái, không có số hoặc ký hiệu.';
    const w = n.split(' ');
    if (w.length < 2 || w.length > 7) return 'Nhập đầy đủ họ và tên người soạn (VD: Phạm Ngọc Thắng).';
    const bad = w.filter(function (x) {
      const f = U.fold(x).replace(/đ/g, 'd');
      return /(.)\1\1/.test(f) || !SYL.test(f);
    });
    if (bad.length) return 'Họ tên người soạn không hợp lệ (“' + bad.join(' ') + '”). Nhập đúng họ tên tiếng Việt có dấu, VD: Phạm Ngọc Thắng.';
    return '';
  }
  // Viết hoa chữ đầu mỗi tiếng: "pham ngoc thang" -> "Pham Ngoc Thang"
  function soanName(name) {
    return String(name || '').trim().replace(/\s+/g, ' ').split(' ').map(function (x) { return x.charAt(0).toLocaleUpperCase('vi') + x.slice(1).toLocaleLowerCase('vi'); }).join(' ');
  }
  function computeChecks() {
    const t = tpl(), d = data();
    const out = [];
    const se = soanError(d.nguoi_soan);
    if (se) { const fs = (t.fields || []).find(function (x) { return x.key === 'nguoi_soan'; }); out.push({ level: 'error', msg: se, missing: fs ? [fs] : [] }); }
    const miss = missingFields(t, d);
    if (miss.length) out.push({ level: 'warn', msg: 'Còn ' + miss.length + ' mục chưa nhập: ' + miss.map(function (f) { return f.label; }).join(', ') + '. Chỗ thiếu được tô vàng trên văn bản.', missing: miss });
    // Văn bản Trung tâm gửi đi: bắt buộc có người soạn (không có thì không cho xuất, in)
    (t.fields || []).forEach(function (f) {
      if (f.mustHave && !String(d[f.key] || '').trim()) out.unshift({ level: 'error', msg: 'Bắt buộc nhập “' + f.label + '” trước khi xuất hoặc in văn bản.', missing: [f] });
    });
    if (t.check) { try { (t.check(filled(t, d), st.settings) || []).forEach(function (c) { out.push(c); }); } catch (e) { console.error(e); } }
    // Mẫu tự chuyển theo số người (M05 ↔ M05b)
    if (t.codeFor && t.codeFor(d) !== t.code) out.unshift({ level: 'info', msg: 'Danh sách trên 03 người: phần mềm tự chuyển sang mẫu ' + t.codeFor(d) + ' — công văn ghi “(danh sách đính kèm)” và lập trang danh sách kèm theo. Còn từ 03 người trở xuống sẽ tự trở về mẫu ' + t.code + '.' });
    // Sau khi “Kiểm tra thể thức KHHL” tự điều chỉnh: nhắc các thông tin còn thiếu so với mẫu
    if (t.id === 'M28' && st.khhl && window.QLHL_KHHL) {
      const km = window.QLHL_KHHL.missingInfo(d);
      const kf = km.map(function (m) { return (t.fields || []).find(function (x) { return x.key === m.keys[0]; }); }).filter(Boolean);
      if (km.length) out.unshift({ level: 'warn', msg: 'Kiểm tra thể thức KHHL (file “' + st.khhl.file + '”): còn thiếu ' + km.length + ' thông tin — ' + km.map(function (m) { return m.label; }).join('; ') + '. Nhập trực tiếp hoặc tải lên file khác.', missing: kf, action: { label: 'Tải lên file khác', run: function () { window.QLHL_KHHL.supplement(window.QLHL_APP); } } });
      else out.unshift({ level: 'ok', msg: 'Kiểm tra thể thức KHHL: đã đúng mẫu, đủ thông tin bắt buộc.' });
    }
    if (!out.some(function (c) { return c.level === 'error' || c.level === 'warn'; })) out.unshift({ level: 'ok', msg: 'Đã nhập đủ thông tin bắt buộc.' });
    return out;
  }

  function renderChecks() {
    const box = $('#checks');
    const list = computeChecks();
    box.innerHTML = '';
    list.forEach(function (c) {
      const el = document.createElement('div');
      el.className = 'chk ' + c.level;
      el.innerHTML = '<span class="ico" aria-hidden="true">' + ({ error: '!', warn: '!', info: 'i', ok: '✓' }[c.level]) + '</span><span>' + U.esc(c.msg) + '</span>';
      if (c.action) {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'btn sm'; b.textContent = c.action.label;
        b.addEventListener('click', function () {
          if (c.action.run) { c.action.run(); return; }
          if (c.action.switchTo) switchTemplate(c.action.switchTo, true);
          if (c.action.set) { Object.assign(data(), c.action.set); persistWork(); renderForm(); schedulePreview(); }
        });
        el.appendChild(b);
      }
      if (c.missing) {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'btn sm'; b.textContent = 'Đến mục thiếu';
        b.addEventListener('click', function () { focusMissing(c.missing); });
        el.appendChild(b);
      }
      box.appendChild(el);
    });
    markInvalid();
  }

  function markInvalid() {
    const t = tpl(), d = data();
    const miss = missingFields(t, d).map(function (f) { return f.key; });
    $$('#form [data-key]').forEach(function (el) {
      el.classList.toggle('invalid', st.showInvalid === true && miss.indexOf(el.getAttribute('data-key')) >= 0);
    });
  }

  function focusMissing(miss) {
    st.showInvalid = true; markInvalid();
    showPane('form');
    const el = $('#form [data-key="' + miss[0].key + '"]');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      const inp = el.matches('input,textarea,select') ? el : el.querySelector('input,textarea,select');
      if (inp) setTimeout(function () { inp.focus(); }, 300);
    }
  }

  /* ================= XEM TRƯỚC ================= */
  let pvTimer = null;
  function schedulePreview() { clearTimeout(pvTimer); pvTimer = setTimeout(renderPreview, 120); }

  function buildDoc() {
    const t = tpl();
    return t.build(filled(t, data()), st.settings);
  }

  function renderPreview() {
    const t = tpl();
    const pages = $('#pages');
    try {
      if (t.custom) pages.innerHTML = customPreviewHTML(t);
      else {
        const r = window.PAGINATE.render(buildDoc(), st.clean, M);
        st.fit = r.level;
        pages.innerHTML = r.html;
      }
    } catch (e) {
      console.error(e);
      pages.innerHTML = '<div class="page"><p style="color:#b00020">Lỗi dựng văn bản: ' + U.esc(e.message) + '</p></div>';
    }
    $('#tpl-code').textContent = codeOf(t, data());
    renderChecks();
    fitZoom();
  }

  const PAGE_PX = 210 / 25.4 * 96;
  function fitZoom() {
    const scroll = $('#preview-scroll'), wrap = $('#pages-wrap'), pages = $('#pages');
    // trang ngang rộng 297 mm: vừa khung theo trang rộng nhất
    const PW = $$('#pages .page.land').length ? 297 / 25.4 * 96 : PAGE_PX;
    if (!scroll.offsetParent && !scroll.clientWidth) return;
    let s;
    if (st.zoom === 'fit') s = Math.min(1.1, Math.max(0.3, (scroll.clientWidth - 24) / PW));
    else s = st.zoom;
    wrap.style.transform = 'scale(' + s + ')';
    wrap.style.width = PW + 'px';
    wrap.style.height = (pages.offsetHeight * s) + 'px';
    wrap.style.marginLeft = Math.max(0, (scroll.clientWidth - PW * s) / 2) + 'px';
    wrap.style.marginRight = '0';
    $('#zoom-val').textContent = st.zoom === 'fit' ? 'Vừa khung' : Math.round(s * 100) + '%';
    st.lastScale = s;
  }

  /* ================= XUẤT WORD / IN ================= */
  function safeName(s) {
    return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D')
      .replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').replace(/( - )+(\s*-\s*)+/g, ' - ').replace(/\s*-\s*$/, '').trim().slice(0, 90);
  }

  async function preflight(actionLabel) {
    const checks = computeChecks();
    const errs = checks.filter(function (c) { return c.level === 'error'; });
    if (errs.length) {
      await dialog('<h3>Cần sửa trước khi ' + U.esc(actionLabel) + '</h3><ul>' + errs.map(function (e) { return '<li>' + U.esc(e.msg) + '</li>'; }).join('') + '</ul>', [{ label: 'Đã hiểu', value: 'ok', primary: true }]);
      return false;
    }
    const miss = missingFields(tpl(), data());
    if (miss.length) {
      const r = await dialog('<h3>Còn ' + miss.length + ' mục chưa nhập</h3><ul>' + miss.map(function (f) { return '<li>' + U.esc(f.label) + '</li>'; }).join('') + '</ul><p class="muted">Nếu vẫn ' + U.esc(actionLabel) + ', các chỗ thiếu sẽ để dấu “……” và được <mark style="background:#fff176">tô vàng</mark> để bổ sung sau.</p>',
        [{ label: 'Quay lại nhập', value: 'back' }, { label: 'Vẫn ' + actionLabel, value: 'go', primary: true }]);
      if (r !== 'go') { if (r === 'back') focusMissing(miss); return false; }
    }
    return true;
  }

  async function exportDocx() {
    const t = tpl();
    if (!(await preflight('xuất file'))) return;
    const btn = $('#btn-docx');
    btn.disabled = true;
    const old = btn.innerHTML;
    btn.textContent = 'Đang tạo file…';
    try {
      const d = filled(t, data());
      let blob;
      if (t.custom) blob = await customExport(t, d);
      else { const doc = buildDoc(); blob = await M.toDocx(Object.assign(doc, { fileTitle: t.title }), { clean: st.clean, fit: window.PAGINATE.render(doc, st.clean, M).level }); }
      const day = U.parseISO(d.ngay_vb) ? U.fmtShort(d.ngay_vb).replace(/\//g, '-') : U.fmtShort(U.todayISO()).replace(/\//g, '-');
      const base = t.fileName ? t.fileName(d) : t.title;
      const name = safeName(codeOf(t, d) + ' - ' + base + ' - ' + day) + (st.clean ? '' : ' (ban huong dan)') + '.docx';
      U.download(blob, name);
      addHistory({ tplId: t.id, code: codeOf(t, d), title: t.title, file: name, soan: (d.nguoi_soan || '').trim(), action: 'Word', data: U.clone(data()) });
      rememberSoan(d.nguoi_soan);
      logStat({ m: codeOf(t, d), ti: t.title, s: soanName(d.nguoi_soan), d: d.doi_tuyen || d.don_vi || '', nd: noiDung(t, d), a: 'word', f: name });
      toast('Đã tạo file: ' + name);
    } catch (e) {
      console.error(e);
      if (/Quy tắc đường kẻ/.test(e.message)) dialog('<h3>Không xuất được file Word</h3><p>' + U.esc(e.message) + '</p><p class="muted">Tải lại trang (Ctrl+F5) rồi thử lại; nếu vẫn lỗi, báo quản trị viên.</p>', [{ label: 'Đã hiểu', value: 'ok', primary: true }]);
      else toast('Không tạo được file Word: ' + e.message, true);
    } finally {
      btn.disabled = false; btn.innerHTML = old;
    }
  }

  function rememberSoan(n) {
    n = soanName(n); if (!n || soanError(n)) return;
    const names = U.store.get('soanNames', []).filter(function (x) { return x !== n; });
    names.unshift(n); U.store.set('soanNames', names.slice(0, 20)); renderDatalists();
  }
  /* ----- Thống kê văn bản (gửi về máy chủ; mất mạng thì xếp hàng gửi sau) ----- */
  const STATS_API = '/api/stats';
  // Nội dung soạn (ghi vào thống kê), VD: "Đơn xin nghỉ phép cho VĐV Nguyễn Văn A, đội tuyển trẻ Judo"
  function noiDung(t, d) {
    const cut = function (x) { return String(x || '').replace(/\s+/g, ' ').trim(); };
    let base = cut(d.trich_yeu) ? cut(d.trich_yeu).replace(/^(V\/v|Về việc)\s*/i, 'V/v ') : cut(t.title).replace(/\s*\([^)]*\)\s*$/, '');
    // người được nói tới: ô "Họ và tên" hoặc danh sách đầu tiên có tên
    let names = [], role = '';
    const fh = (t.fields || []).find(function (f) { return f.key === 'ho_ten' && f.type !== 'people'; });
    if (fh && cut(d.ho_ten)) {
      names = cut(d.ho_ten).split(/\s*,\s*/).filter(Boolean);
      role = /VĐV|vận động viên/i.test(fh.label) ? 'VĐV ' : /HLV|huấn luyện viên/i.test(fh.label) ? 'HLV ' : '';
    } else {
      (t.fields || []).some(function (f) {
        if (f.type !== 'people' || !Array.isArray(d[f.key])) return false;
        const a = d[f.key].map(function (r) { return cut(r.ho_ten || r.vdv || r.ten_vdv); }).filter(Boolean);
        if (a.length) { names = a; role = /VĐV|vận động viên/i.test(f.label) ? 'VĐV ' : /HLV|huấn luyện viên/i.test(f.label) ? 'HLV ' : ''; }
        return a.length > 0;
      });
    }
    if (/^(Kế hoạch|Báo cáo)/i.test(base)) names = []; // kế hoạch, báo cáo: chỉ ghi đội
    let who = '';
    if (names.length) who = role + names.slice(0, 2).join(', ') + (names.length > 2 ? ' và ' + (names.length - 2) + ' người khác' : '');
    const tre = d.cap ? /trẻ/i.test(d.cap) : /đội tuyển trẻ/i.test(String(t.title || '').replace(/\([^)]*\)/g, ''));
    if (who && role) base = base.replace(/\s+(HLV|VĐV)(,?\s*(HLV|VĐV))?$/, ''); // "Đơn xin nghỉ phép VĐV" + "cho VĐV …"
    if (/^Hợp đồng/i.test(base)) base = base.replace(/\s+(HLV|VĐV).*$/, '');
    let doi = cut(d.doi_tuyen);
    if (doi && !/^đội/i.test(doi)) doi = (tre && !/trẻ/i.test(doi) ? 'đội tuyển trẻ ' : 'đội tuyển ') + doi;
    else if (doi) doi = doi.charAt(0).toLowerCase() + doi.slice(1);
    if (!doi && cut(d.don_vi)) doi = cut(d.don_vi);
    const single = !!(fh && cut(d.ho_ten));
    const out = base + (who ? (/^Hợp đồng/i.test(base) ? ' với ' : single ? ' cho ' : ', gồm: ') + who : '') + (doi && base.toLowerCase().indexOf(doi.toLowerCase()) < 0 ? (who && !single ? '; ' : ', ') + doi : '');
    return out.length > 150 ? out.slice(0, 149) + '…' : out;
  }
  function logStat(rec) {
    if (!apiAvailable()) return;
    const q = U.store.get('statsQueue', []);
    q.push(Object.assign({ t: new Date().toISOString(), n: 1 }, rec, { s: String(rec.s || '').trim() }));
    U.store.set('statsQueue', q.slice(-200));
    flushStats();
  }
  let flushing = false;
  async function flushStats() {
    if (flushing || !apiAvailable()) return;
    const q = U.store.get('statsQueue', []);
    if (!q.length) return;
    flushing = true;
    try {
      const batch = q.slice(0, 20);
      const r = await fetch(STATS_API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'log', recs: batch }) });
      if (r.ok) { U.store.set('statsQueue', U.store.get('statsQueue', []).slice(batch.length)); flushing = false; if (q.length > batch.length) flushStats(); else if (HLV) loadStats(); else loadSharedHistory(); return; }
    } catch (e) { /* ngoại tuyến: gửi lại lần sau */ }
    flushing = false;
  }
  window.QLHL_LOGSTAT = logStat;
  window.QLHL_NOIDUNG = noiDung;
  function fmtVN(t) { const d = new Date(t); if (isNaN(d)) return String(t || ''); const z = function (n) { return (n < 10 ? '0' : '') + n; }; return z(d.getDate()) + '/' + z(d.getMonth() + 1) + '/' + d.getFullYear() + ' ' + z(d.getHours()) + ':' + z(d.getMinutes()); }

  // Lịch sử chung: mọi lượt xuất Word / in của tất cả người dùng (đọc từ máy chủ)
  let sharedHist = null, sharedErr = '';
  const shf = { s: '', mo: '' }; // bộ lọc lịch sử chung: người soạn, tháng
  function aggOf(recs) {
    const m = {};
    recs.forEach(function (r) { const k = [r.s || '', r.m || '', r.ti || '', String(r.t || '').slice(0, 7)].join('\u0001'); m[k] = (m[k] || 0) + (r.n || 1); });
    return Object.keys(m).map(function (k) { return k.split('\u0001').concat([m[k]]); });
  }
  function monthVN(m) { return m ? m.slice(5) + '/' + m.slice(0, 4) : ''; }
  async function loadSharedHistory() {
    if (!apiAvailable()) { sharedErr = 'Lịch sử chung chỉ có khi dùng bản trên mạng.'; renderSharedHistory(); return; }
    try {
      const adm = !!st.adminPw;
      const h = { 'Content-Type': 'application/json' }; if (adm) h['x-admin-password'] = st.adminPw;
      const r = await fetch(STATS_API, { method: 'POST', headers: h, body: JSON.stringify({ action: adm ? 'list' : 'recent' }), cache: 'no-store' });
      const j = await r.json().catch(function () { return {}; });
      if (adm && r.status === 401) { adminLogout(); return loadSharedHistory(); }
      if (!r.ok || !j.ok) throw new Error(j.error || 'Không tải được lịch sử chung.');
      if (adm) { j.total = j.recs.length; j.agg = aggOf(j.recs); j.recs = j.recs.slice(0, 300); }
      if (!j.agg) j.agg = aggOf(j.recs || []);
      sharedHist = j; sharedErr = '';
    } catch (e) { sharedErr = e.message || 'Không kết nối được máy chủ.'; }
    renderSharedHistory();
  }
  function renderSharedHistory() {
    const box = $('#history-shared'); if (!box) return;
    if (sharedErr && !sharedHist) { box.innerHTML = '<div class="empty">' + U.esc(sharedErr) + '</div>'; return; }
    if (!sharedHist) { box.innerHTML = '<div class="empty">Đang tải…</div>'; return; }
    const pending = U.store.get('statsQueue', []).length;
    const ACT = { word: 'Xuất Word', 'in': 'In / PDF', loat: 'Hàng loạt' };
    const all = sharedHist.recs || [];
    const adm = !!st.adminPw;
    const agg = sharedHist.agg || [];
    const months = Array.from(new Set(agg.map(function (a) { return a[3]; }).filter(Boolean))).sort().reverse();
    const aggM = agg.filter(function (a) { return !shf.mo || a[3] === shf.mo; });
    const sum = function (rows) { return rows.reduce(function (t, a) { return t + a[4]; }, 0); };
    const byKey = function (rows, f) { const m = {}; rows.forEach(function (a) { const k = f(a); m[k] = (m[k] || 0) + a[4]; }); return Object.keys(m).map(function (k) { return [k, m[k]]; }).sort(function (x, y) { return y[1] - x[1] || x[0].localeCompare(y[0], 'vi'); }); };
    const persons = byKey(agg, function (a) { return a[0] || '(không rõ)'; });
    if (shf.s && !persons.some(function (p) { return p[0] === shf.s; })) shf.s = '';
    const recs = all.filter(function (r) { return (!shf.s || (r.s || '(không rõ)') === shf.s) && (!shf.mo || String(r.t || '').slice(0, 7) === shf.mo); });
    const formName = function (a) { return (a[1] ? a[1] + ' – ' : '') + (a[2] || ''); };
    let summary;
    if (shf.s) {
      const mine = aggM.filter(function (a) { return (a[0] || '(không rõ)') === shf.s; });
      const rows = byKey(mine, formName);
      summary = '<div class="sh-sum"><p><b>' + U.esc(shf.s) + '</b>' + (shf.mo ? ' — tháng ' + monthVN(shf.mo) : '') + ': đã làm <b>' + sum(mine) + '</b> văn bản, ' + rows.length + ' loại.</p>' +
        '<div class="tbl-wrap"><table class="list"><thead><tr><th>STT</th><th>Loại văn bản (biểu mẫu)</th><th class="n">Số văn bản</th></tr></thead><tbody>' +
        (rows.length ? rows.map(function (r, i) { return '<tr><td class="n">' + (i + 1) + '</td><td>' + U.esc(r[0]) + '</td><td class="n"><b>' + r[1] + '</b></td></tr>'; }).join('') : '<tr><td colspan="3" class="muted">Không có văn bản trong thời gian này.</td></tr>') +
        '</tbody></table></div></div>';
    } else {
      const ps = byKey(aggM, function (a) { return a[0] || '(không rõ)'; });
      summary = '<div class="sh-sum"><p>Tổng' + (shf.mo ? ' tháng ' + monthVN(shf.mo) : '') + ': <b>' + sum(aggM) + '</b> văn bản, <b>' + ps.length + '</b> người soạn. Bấm tên để xem chi tiết từng người.</p>' +
        '<div class="tbl-wrap" style="max-height:300px;overflow:auto"><table class="list"><thead><tr><th>STT</th><th>Người soạn</th><th class="n">Số văn bản</th><th>Loại văn bản đã làm</th></tr></thead><tbody>' +
        (ps.length ? ps.map(function (p, i) {
          const kinds = byKey(aggM.filter(function (a) { return (a[0] || '(không rõ)') === p[0]; }), function (a) { return a[1] || a[2] || '?'; });
          return '<tr><td class="n">' + (i + 1) + '</td><td><button type="button" class="linkbtn" data-shs="' + U.esc(p[0]) + '">' + U.esc(p[0]) + '</button></td><td class="n"><b>' + p[1] + '</b></td><td>' + kinds.map(function (k) { return '<span class="badge">' + U.esc(k[0]) + '</span> ' + k[1]; }).join(' &nbsp;') + '</td></tr>';
        }).join('') : '<tr><td colspan="4" class="muted">Chưa có dữ liệu.</td></tr>') + '</tbody></table></div></div>';
    }
    const bar = '<div class="sh-filter"><label>Người soạn <select id="sh-s"><option value="">Tất cả người soạn</option>' +
      persons.map(function (p) { return '<option value="' + U.esc(p[0]) + '"' + (p[0] === shf.s ? ' selected' : '') + '>' + U.esc(p[0]) + ' (' + p[1] + ')</option>'; }).join('') + '</select></label>' +
      '<label>Tháng <select id="sh-mo"><option value="">Tất cả</option>' + months.map(function (m) { return '<option value="' + m + '"' + (m === shf.mo ? ' selected' : '') + '>' + monthVN(m) + '</option>'; }).join('') + '</select></label>' +
      (shf.s || shf.mo ? '<button type="button" class="btn sm" id="sh-clear">Bỏ lọc</button>' : '') + '</div>';
    if (!box.dataset.bound) {
      box.dataset.bound = '1';
      box.addEventListener('change', function (e) { if (e.target.id === 'sh-s') { shf.s = e.target.value; renderSharedHistory(); } else if (e.target.id === 'sh-mo') { shf.mo = e.target.value; renderSharedHistory(); } });
      box.addEventListener('click', function (e) { const b = e.target.closest('[data-shs]'); if (b) { shf.s = b.dataset.shs; renderSharedHistory(); return; } if (e.target.id === 'sh-clear') { shf.s = ''; shf.mo = ''; renderSharedHistory(); } });
    }
    box.innerHTML = (pending ? '<p class="muted">Còn ' + pending + ' lượt trên máy này chưa gửi được lên máy chủ (sẽ tự gửi khi có mạng).</p>' : '') +
      (all.length ? bar + summary + '<h4 class="sh-h">Chi tiết' + (shf.s ? ' — ' + U.esc(shf.s) : '') + (shf.mo ? ' — tháng ' + monthVN(shf.mo) : '') + '</h4>' : '') +
      (recs.length ? '<div class="tbl-wrap" style="max-height:420px;overflow:auto"><table class="list"><thead><tr><th>STT</th><th>Thời gian</th><th>Người soạn</th>' + (adm ? '<th>Nội dung soạn</th>' : '') + '<th>Biểu mẫu</th><th>Hình thức</th>' + (adm ? '<th></th>' : '') + '</tr></thead><tbody>' +
        recs.map(function (r, i) {
          return '<tr><td class="n">' + (i + 1) + '</td><td>' + U.esc(fmtVN(r.t)) + '</td><td>' + U.esc(r.s || '') + '</td>' + (adm ? '<td>' + U.esc(r.nd || r.f || '—') + '</td>' : '') + '<td><span class="badge">' + U.esc(r.m || '') + '</span> ' + U.esc(r.ti || '') + '</td><td>' + U.esc((ACT[r.a] || r.a || '') + ((r.n || 1) > 1 ? ' (' + r.n + ')' : '')) + '</td>' +
            (adm ? '<td class="acts">' + (r.id ? '<button class="btn sm danger" data-sdel="' + i + '">Xoá</button>' : '') + '</td>' : '') + '</tr>';
        }).join('') + '</tbody></table></div>' + (sharedHist.total > all.length ? '<p class="muted">Bảng chi tiết hiện ' + all.length + '/' + sharedHist.total + ' lượt gần nhất' + (shf.s || shf.mo ? ' (lọc còn ' + recs.length + ')' : '') + '; số liệu tổng hợp phía trên tính trên toàn bộ ' + sharedHist.total + ' lượt.</p>' : '')
        : '<div class="empty">' + (all.length ? 'Không có lượt nào khớp bộ lọc trong ' + all.length + ' lượt gần nhất.' : 'Chưa có văn bản nào được xuất.') + '</div>');
  }

  // Bảng thống kê toàn bộ văn bản đã soạn (chỉ quản trị viên)
  async function openStats() {
    if (!apiAvailable()) { toast('Thống kê chỉ có khi dùng bản trên mạng.', true); return; }
    if (!st.adminPw && !(await adminLogin())) return;
    async function load() {
      const r = await fetch(STATS_API, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-admin-password': st.adminPw }, body: JSON.stringify({ action: 'list' }) });
      const j = await r.json().catch(function () { return {}; });
      if (r.status === 401) { adminLogout(); throw new Error('Phiên quản trị hết hạn. Đăng nhập lại.'); }
      if (!r.ok || !j.ok) throw new Error(j.error || 'Không tải được thống kê.');
      return j.recs || [];
    }
    let recs;
    try { recs = await load(); } catch (e) { toast(e.message, true); return; }
    const ACT = { word: 'Xuất Word', 'in': 'In / PDF', loat: 'Hàng loạt' };
    function fmtT(t) { return fmtVN(t); }
    let month = '', person = '', sel = new Set();
    while (true) {
      const months = Array.from(new Set(recs.map(function (r) { return String(r.t).slice(0, 7); }))).sort().reverse();
      const persons = Array.from(new Set(recs.map(function (r) { return r.s || '(không rõ)'; }))).sort(function (a, b) { return a.localeCompare(b, 'vi'); });
      const view = function () { return recs.filter(function (r) { return (!month || String(r.t).slice(0, 7) === month) && (!person || (r.s || '(không rõ)') === person); }); };
      function group(list, key) {
        const m = {};
        list.forEach(function (r) { const k = r[key] || '(không rõ)'; m[k] = (m[k] || 0) + (r.n || 1); });
        return Object.keys(m).map(function (k) { return [k, m[k]]; }).sort(function (a, b) { return b[1] - a[1]; });
      }
      function sumTable(title, rows, head) {
        return '<h4 style="margin:10px 0 4px">' + title + '</h4><div class="tbl-wrap"><table class="list"><thead><tr><th>STT</th><th>' + head + '</th><th>Số văn bản</th></tr></thead><tbody>' +
          (rows.length ? rows.map(function (r, i) { return '<tr><td class="n">' + (i + 1) + '</td><td>' + U.esc(r[0]) + '</td><td class="n">' + r[1] + '</td></tr>'; }).join('') : '<tr><td colspan="3" class="muted">Chưa có dữ liệu.</td></tr>') + '</tbody></table></div>';
      }
      function paint(box) {
        const list = view();
        const total = list.reduce(function (a, r) { return a + (r.n || 1); }, 0);
        box.innerHTML = '<p class="muted">Tổng: <b>' + total + '</b> văn bản (' + list.length + ' lượt).</p>' +
          sumTable('Theo người soạn', group(list, 's'), 'Người soạn') +
          sumTable('Theo biểu mẫu', group(list.map(function (r) { return Object.assign({}, r, { mt: (r.m || '') + ' – ' + (r.ti || '') }); }), 'mt'), 'Biểu mẫu') +
          '<h4 style="margin:10px 0 4px">Chi tiết</h4><div class="tbl-wrap" style="max-height:300px;overflow:auto"><table class="list"><thead><tr><th><input type="checkbox" id="st-all" aria-label="Chọn tất cả"></th><th>STT</th><th>Thời gian</th><th>Người soạn</th><th>Nội dung soạn</th><th>Biểu mẫu</th><th>Đội / đơn vị</th><th>Hình thức</th></tr></thead><tbody>' +
          list.slice(0, 1000).map(function (r, i) {
            return '<tr><td><input type="checkbox" data-sid="' + U.esc(r.id) + '"' + (sel.has(r.id) ? ' checked' : '') + '></td><td class="n">' + (i + 1) + '</td><td>' + U.esc(fmtT(r.t)) + '</td><td>' + U.esc(r.s) + '</td><td>' + U.esc(r.nd || r.f || '') + '</td><td><span class="badge">' + U.esc(r.m) + '</span> ' + U.esc(r.ti) + '</td><td>' + U.esc(r.d || '') + '</td><td>' + U.esc((ACT[r.a] || r.a || '') + ((r.n || 1) > 1 ? ' (' + r.n + ')' : '')) + '</td></tr>';
          }).join('') + '</tbody></table></div>';
      }
      const res = await dialog('<h3>Thống kê văn bản đã soạn</h3>' +
        '<label class="lbl" for="st-month">Tháng</label><select id="st-month"><option value="">Tất cả</option>' + months.map(function (m) { return '<option value="' + m + '"' + (m === month ? ' selected' : '') + '>' + m.slice(5) + '/' + m.slice(0, 4) + '</option>'; }).join('') + '</select>' +
        '<label class="lbl" for="st-person">Người soạn</label><select id="st-person"><option value="">Tất cả</option>' + persons.map(function (p) { return '<option value="' + U.esc(p) + '"' + (p === person ? ' selected' : '') + '>' + U.esc(p) + '</option>'; }).join('') + '</select>' +
        '<div id="st-box"></div>',
        [{ label: 'Đóng', value: 'cancel' }, { label: 'Tải Excel', value: 'xlsx' }, { label: 'Xoá mục đã chọn', value: 'del', danger: true }],
        function (body) {
          const box = body.querySelector('#st-box');
          paint(box);
          body.querySelector('#st-month').addEventListener('change', function (e) { month = e.target.value; sel.clear(); paint(box); });
          body.querySelector('#st-person').addEventListener('change', function (e) { person = e.target.value; sel.clear(); paint(box); });
          box.addEventListener('change', function (e) {
            if (e.target.id === 'st-all') { box.querySelectorAll('[data-sid]').forEach(function (c) { c.checked = e.target.checked; if (c.checked) sel.add(c.dataset.sid); else sel.delete(c.dataset.sid); }); return; }
            const id = e.target.dataset.sid; if (!id) return;
            if (e.target.checked) sel.add(id); else sel.delete(id);
          });
        });
      if (res === 'xlsx') {
        const list = view();
        const rows = [['STT', 'Thời gian', 'Người soạn', 'Nội dung soạn', 'Mã mẫu', 'Biểu mẫu', 'Đội / đơn vị', 'Tên file', 'Hình thức', 'Số văn bản']].concat(list.map(function (r, i) {
          return [String(i + 1), fmtT(r.t), r.s || '', r.nd || '', r.m || '', r.ti || '', r.d || '', r.f || '', ACT[r.a] || r.a || '', String(r.n || 1)];
        }));
        const byS = [['STT', 'Người soạn', 'Số văn bản']].concat(group(list, 's').map(function (r, i) { return [String(i + 1), r[0], String(r[1])]; }));
        U.download(window.XLSX_LITE.write([{ name: 'Chi tiet', rows: rows, widths: [6, 20, 24, 60, 10, 40, 20, 50, 14, 12], header: true, freeze: true }, { name: 'Theo nguoi soan', rows: byS, widths: [6, 30, 14], header: true }, { name: 'Nguoi soan - loai VB', rows: [['STT', 'Người soạn', 'Mã mẫu', 'Biểu mẫu', 'Số văn bản']].concat(group(list.map(function (r) { return Object.assign({}, r, { sk: (r.s || '(không rõ)') + '\u0001' + (r.m || '') + '\u0001' + (r.ti || '') }); }), 'sk').sort(function (x, y) { return x[0].localeCompare(y[0], 'vi') || y[1] - x[1]; }).map(function (r, i) { const k = r[0].split('\u0001'); return [String(i + 1), k[0], k[1], k[2], String(r[1])]; })), widths: [6, 30, 10, 50, 12], header: true }]),
          'Thong ke van ban' + (month ? ' ' + month : '') + '.xlsx');
        continue;
      }
      if (res === 'del') {
        if (!sel.size) { toast('Chưa chọn mục nào.', true); continue; }
        const ok = await dialog('<h3>Xoá ' + sel.size + ' mục thống kê?</h3><p class="muted">Không khôi phục được.</p>', [{ label: 'Huỷ', value: 'cancel' }, { label: 'Xoá', value: 'ok', danger: true }]);
        if (ok !== 'ok') continue;
        try {
          const r = await fetch(STATS_API, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-admin-password': st.adminPw }, body: JSON.stringify({ action: 'delete', ids: Array.from(sel) }) });
          const j = await r.json().catch(function () { return {}; });
          if (!r.ok || !j.ok) throw new Error(j.error || 'Không xoá được.');
          toast('Đã xoá ' + j.n + ' mục.');
          sel.clear(); recs = await load();
        } catch (e) { toast(e.message, true); }
        continue;
      }
      return;
    }
  }

  function addHistory(h) {
    st.history.unshift(Object.assign({ id: U.uid('h'), at: U.nowStamp() }, h));
    st.history = st.history.slice(0, 60);
    U.store.set('history', st.history);
    renderDraftsView();
  }

  async function printDoc() {
    const t = tpl();
    if (!(await preflight('in'))) return;
    const root = $('#print-root');
    const pdoc = t.custom ? null : buildDoc();
    root.innerHTML = t.custom ? customPreviewHTML(t) : window.PAGINATE.render(pdoc, st.clean, M).html;
    if (pdoc) {
      // Quy tắc đường kẻ: kiểm tra trên bản xem trước (cùng nội dung với bản in); thiếu là không in
      const err = M.checkRulesHTML($('#pages'), pdoc) || (root.querySelectorAll('.d-rule').length !== M.expectedRules(pdoc) ? 'Quy tắc đường kẻ: bản in thiếu đường kẻ.' : '');
      if (err) { root.innerHTML = ''; await dialog('<h3>Không in được</h3><p>' + U.esc(err) + '</p><p class="muted">Tải lại trang (Ctrl+F5) rồi thử lại; nếu vẫn lỗi, báo quản trị viên.</p>', [{ label: 'Đã hiểu', value: 'ok', primary: true }]); return; }
    }
    if (HLV) { root.style.display = 'block'; M.enforceLines(root); root.style.display = ''; } // R6 bản HLV: vẽ lại nét bảng bị thiếu trước khi in
    const d = data();
    addHistory({ tplId: t.id, code: codeOf(t, d), title: t.title, file: '(In / PDF) ' + t.title, soan: (d.nguoi_soan || '').trim(), action: 'In', data: U.clone(d) });
    rememberSoan(d.nguoi_soan);
    logStat({ m: codeOf(t, d), ti: t.title, s: soanName(d.nguoi_soan), d: d.doi_tuyen || d.don_vi || '', nd: noiDung(t, filled(t, d)), a: 'in', f: safeName(codeOf(t, d) + ' - ' + (t.fileName ? t.fileName(filled(t, d)) : t.title)) });
    setTimeout(function () { window.print(); }, 50);
  }

  /* ================= BẢN NHÁP ================= */
  async function saveDraft() {
    const t = tpl(), d = data();
    if (!String(d.nguoi_soan || '').trim()) {
      await dialog('<h3>Chưa nhập người soạn</h3><p>Nhập <b>Người soạn văn bản (họ và tên)</b> trước khi lưu nháp. Thông tin này dùng để lưu trữ, thống kê.</p>', [{ label: 'Đã hiểu', value: 'ok', primary: true }]);
      const f = (t.fields || []).find(function (x) { return x.key === 'nguoi_soan'; }); if (f) focusMissing([f]);
      return;
    }
    rememberSoan(d.nguoi_soan);
    const suggested = (t.fileName ? t.fileName(filled(t, d)) : t.title).trim();
    const existing = st.drafts.find(function (x) { return x.id === st.currentDraftId; });
    const r = await dialog('<h3>Lưu bản nháp</h3><label class="lbl" for="draft-name">Tên bản nháp</label><input type="text" id="draft-name" value="' + U.esc(existing ? existing.name : suggested) + '">' +
      (existing ? '<p class="muted">Đang mở từ bản nháp “' + U.esc(existing.name) + '”.</p>' : ''),
      existing ? [{ label: 'Huỷ', value: 'cancel' }, { label: 'Lưu thành bản mới', value: 'new' }, { label: 'Cập nhật bản nháp', value: 'update', primary: true }]
        : [{ label: 'Huỷ', value: 'cancel' }, { label: 'Lưu', value: 'new', primary: true }]);
    if (r === 'cancel') return;
    const name = (($('#draft-name') || {}).value || suggested || t.title).trim();
    if (r === 'update' && existing) {
      Object.assign(existing, { name: name, data: U.clone(d), updatedAt: U.nowStamp(), tplId: t.id, code: t.code, title: t.title, soan: d.nguoi_soan.trim() });
    } else {
      const dr = { id: U.uid('d'), name: name, tplId: t.id, code: t.code, title: t.title, soan: d.nguoi_soan.trim(), data: U.clone(d), updatedAt: U.nowStamp() };
      st.drafts.unshift(dr);
      st.currentDraftId = dr.id;
    }
    if (!U.store.set('drafts', st.drafts)) { toast('Không lưu được: bộ nhớ trình duyệt đầy hoặc bị chặn.', true); return; }
    renderDraftsView();
    toast('Đã lưu bản nháp.');
  }

  function openData(tplId, d, draftId) {
    if (!getTpl(tplId)) { toast('Biểu mẫu của bản nháp không còn tồn tại.', true); return; }
    st.tplId = tplId;
    st.work[tplId] = U.clone(d);
    st.currentDraftId = draftId || null;
    U.store.set('lastTpl', tplId);
    persistWork();
    selectTab('draft');
    renderAll();
  }

  function renderDraftsView() {
    $('#cnt-drafts').textContent = st.drafts.length;
    const dl = $('#drafts-list');
    if (!st.drafts.length) dl.innerHTML = '<div class="empty">Chưa có bản nháp. Bấm “Lưu nháp” khi đang soạn để lưu lại.</div>';
    else {
      const adm = canDelete();
      dl.innerHTML = '<div class="tbl-wrap"><table class="list"><thead><tr><th>STT</th><th>Tên bản nháp</th><th>Biểu mẫu</th><th>Người soạn</th><th>Cập nhật</th><th></th></tr></thead><tbody>' +
        st.drafts.map(function (x, i) {
          const soan = x.soan || (x.data && x.data.nguoi_soan) || '';
          return '<tr><td class="n">' + (i + 1) + '</td><td><b>' + U.esc(x.name) + '</b></td><td><span class="badge">' + U.esc(x.code) + '</span> ' + U.esc(x.title) + '</td><td>' + (soan ? U.esc(soan) : '<span class="muted">—</span>') + '</td><td>' + U.esc(x.updatedAt) + '</td>' +
            '<td class="acts"><button class="btn sm" data-open="' + x.id + '">Mở</button> <button class="btn sm" data-dup="' + x.id + '">Nhân bản</button>' + (adm ? ' <button class="btn sm danger" data-del="' + x.id + '">Xoá</button>' : '') + '</td></tr>';
        }).join('') + '</tbody></table></div>';
    }
    const hl = $('#history-list');
    if (!st.history.length) hl.innerHTML = '<div class="empty">Chưa xuất văn bản nào.</div>';
    else {
      hl.innerHTML = '<div class="tbl-wrap"><table class="list"><thead><tr><th>STT</th><th>Thời gian</th><th>Tên file</th><th>Người soạn</th><th></th></tr></thead><tbody>' +
        st.history.map(function (x, i) {
          const soan = x.soan || (x.data && x.data.nguoi_soan) || '';
          return '<tr><td class="n">' + (i + 1) + '</td><td>' + U.esc(x.at) + '</td><td>' + U.esc(x.file) + '</td><td>' + (soan ? U.esc(soan) : '<span class="muted">—</span>') + '</td><td class="acts"><button class="btn sm" data-hopen="' + x.id + '">Soạn lại</button>' + (canDelete() ? ' <button class="btn sm danger" data-hdel="' + x.id + '">Xoá</button>' : '') + '</td></tr>';
        }).join('') + '</tbody></table></div>' + (canDelete() ? '<div style="margin-top:8px"><button class="btn sm danger" id="btn-clear-history">Xoá lịch sử</button></div>' : '');
    }
  }

  /* ================= BIỂU MẪU WORD TỰ THÊM ================= */
  function humanize(k) { const s = String(k).replace(/_/g, ' ').trim(); return s.charAt(0).toUpperCase() + s.slice(1); }
  function customToTemplate(c) {
    return {
      id: c.id, code: c.code, title: c.title, category: c.category || 'Khác', target: c.target || '', description: c.desc || 'Biểu mẫu Word tự thêm.',
      custom: true, fileKey: c.fileKey, placeholders: c.placeholders || [],
      fields: (c.placeholders || []).filter(function (p) { return p !== 'nguoi_soan'; }).map(function (p) { return { key: p, label: humanize(p), type: /^(ghi_chu|noi_dung|mo_ta)/.test(p) ? 'textarea' : 'text' }; }).concat(window.QLHL_HELPERS.SOAN_FIELDS),
      fileName: function (d) { return c.title; }
    };
  }
  function renderCustomForm(t, d, form) {
    const info = document.createElement('div');
    info.className = 'fgroup';
    info.textContent = 'Các trường trong file Word';
    form.appendChild(info);
    if (!t.fields.some(function (f) { return f.key && f.key !== 'nguoi_soan'; })) {
      const p = document.createElement('p'); p.className = 'full muted';
      p.textContent = 'File này chưa có trường {ten_truong} nào. Mở file Word, gõ các trường dạng {ho_ten}, {doi_tuyen}… rồi “Thay file” trong tab Biểu mẫu.';
      form.appendChild(p);
    }
    t.fields.forEach(function (f) {
      if (f.group) { const g = document.createElement('div'); g.className = 'fgroup'; g.textContent = f.group; form.appendChild(g); return; }
      form.appendChild(fieldEl(f, d, d));
    });
  }
  async function loadCustomParas(t) {
    if (st.customCache[t.id]) return st.customCache[t.id];
    const blob = await U.files.get(t.fileKey);
    if (!blob) throw new Error('Không tìm thấy file gốc của biểu mẫu (có thể đã bị xoá khỏi trình duyệt).');
    const buf = await blob.arrayBuffer();
    const zip = new window.PizZip(buf);
    const xml = zip.file('word/document.xml').asText();
    const paras = xml.split(/<\/w:p>/).map(function (p) {
      return p.replace(/<w:tab\/>/g, '\t').replace(/<w:br\/>/g, '\n').replace(/<[^>]+>/g, '')
        .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
    }).filter(function (s) { return s.trim(); });
    st.customCache[t.id] = { paras: paras, buf: buf };
    return st.customCache[t.id];
  }
  function customPreviewHTML(t) {
    const c = st.customCache[t.id];
    if (!c) {
      loadCustomParas(t).then(function () { schedulePreview(); }).catch(function (e) { $('#pages').innerHTML = '<div class="page"><p style="color:#b00020">' + U.esc(e.message) + '</p></div>'; });
      return '<div class="page"><p>Đang đọc file…</p></div>';
    }
    const d = data();
    return '<div class="page"><p class="muted" style="font-family:var(--font);font-size:10pt;color:#5b6678;border-bottom:1px dashed #ccc;padding-bottom:6pt">Xem trước dạng văn bản thuần (bố cục, phông chữ giữ nguyên như file Word gốc khi xuất).</p>' +
      c.paras.map(function (p) {
        const h = U.esc(p).replace(/\{([^{}\s]+)\}/g, function (m, k) {
          const v = d[k];
          return v && String(v).trim() ? '<b>' + U.esc(v) + '</b>' : '<mark class="d-miss">……</mark>';
        });
        return '<p class="d-p" style="text-align:left;font-size:13pt">' + h.replace(/\n/g, '<br>') + '</p>';
      }).join('') + '</div>';
  }
  async function customExport(t, d) {
    const c = await loadCustomParas(t);
    if (!t.placeholders.length) return new Blob([c.buf], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
    const zip = new window.PizZip(c.buf);
    const doc = new window.docxtemplater(zip, { paragraphLoop: true, linebreaks: true, nullGetter: function () { return '……'; } });
    const vals = {};
    t.placeholders.forEach(function (p) { vals[p] = d[p] && String(d[p]).trim() ? d[p] : '……'; });
    doc.render(vals);
    return doc.getZip().generate({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
  }
  async function detectPlaceholders(buf) {
    const zip = new window.PizZip(buf);
    const names = Object.keys(zip.files).filter(function (n) { return /^word\/(document|header\d*|footer\d*)\.xml$/.test(n); });
    if (!names.length) throw new Error('File không đúng định dạng Word (.docx).');
    const set = [];
    names.forEach(function (n) {
      const text = zip.file(n).asText().replace(/<[^>]+>/g, '');
      const re = /\{([A-Za-z0-9_À-ỹ]+)\}/g;
      let m;
      while ((m = re.exec(text))) { if (set.indexOf(m[1]) < 0) set.push(m[1]); }
    });
    // Kiểm tra file có hợp lệ với bộ thay thế không
    try { new window.docxtemplater(new window.PizZip(buf), { paragraphLoop: true, linebreaks: true }); }
    catch (e) {
      const errs = (e.properties && e.properties.errors || []).map(function (x) { return x.properties && x.properties.explanation; }).filter(Boolean);
      throw new Error('Trường trong file chưa hợp lệ' + (errs.length ? ': ' + errs.slice(0, 3).join('; ') : '') + '. Kiểm tra dấu { } có đóng mở đủ cặp.');
    }
    return set;
  }

  const CUSTOM_CATS = ['Nghỉ phép', 'Tờ trình', 'Công văn', 'Báo cáo', 'Biên bản', 'Khác'];

  // Đoán mã + tên biểu mẫu từ tên file. VD "M05. PHUC DAP DIA PHUONG v1.docx" -> mã "M05", tên "PHUC DAP DIA PHUONG v1"
  function metaFromFileName(name) {
    const base = name.replace(/\.docx$/i, '').trim();
    const m = base.match(/^((?:BM[.\-_ ]?[A-ZĐ]*[.\-_ ]?)?M?\d{1,3}[A-Z]?)[.\s_-]+(.+)$/i);
    if (m) return { code: m[1].replace(/[\s_]+/g, '.').toUpperCase(), title: m[2].trim() };
    return { code: '', title: base };
  }

  // Thêm 1 hoặc nhiều file Word cùng lúc
  async function addCustomFiles(files, common) {
    const list = Array.prototype.slice.call(files || []);
    const ok = [], bad = [];
    let auto = st.customs.length;
    for (const file of list) {
      if (!/\.docx$/i.test(file.name)) { bad.push(file.name + ' (không phải .docx)'); continue; }
      try {
        const buf = await U.readFileAsArrayBuffer(file);
        let ph = [], warn = '';
        try { ph = await detectPlaceholders(buf); } catch (e) { warn = e.message; }
        const guess = metaFromFileName(file.name);
        const meta = {
          code: (list.length === 1 && common.code) || guess.code || ('BM.TT.' + U.num2(++auto)),
          title: (list.length === 1 && common.title) || guess.title,
          category: common.category || 'Khác', target: common.target || '', desc: common.desc || ''
        };
        const id = U.uid('C');
        await U.files.put(id, new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }));
        st.customs.push(Object.assign(meta, { id: id, fileKey: id, placeholders: ph, fileName: file.name, addedAt: U.nowStamp(), warn: warn }));
        ok.push(file.name + (ph.length ? ' – ' + ph.length + ' trường' : ' – không có trường {…}, dùng như file mẫu tải về'));
      } catch (e) { bad.push(file.name + ' (' + e.message + ')'); }
    }
    U.store.set('customs', st.customs);
    renderFormsView();
    if (list.length > 1 || bad.length) {
      await dialog('<h3>Kết quả tải lên</h3>' + (ok.length ? '<p><b>Đã thêm ' + ok.length + ' biểu mẫu:</b></p><ul>' + ok.map(function (x) { return '<li>' + U.esc(x) + '</li>'; }).join('') + '</ul>' : '') +
        (bad.length ? '<p style="color:var(--err)"><b>Không thêm được ' + bad.length + ' file:</b></p><ul>' + bad.map(function (x) { return '<li>' + U.esc(x) + '</li>'; }).join('') + '</ul>' : '') +
        '<p class="muted">Có thể sửa mã, tên từng biểu mẫu bằng nút “Sửa”.</p>', [{ label: 'Đóng', value: 'ok', primary: true }]);
    } else if (ok.length) toast('Đã thêm: ' + ok[0]);
  }

  async function customDialog(existing) {
    const e = existing || {};
    const r = await dialog('<h3>' + (existing ? 'Sửa thông tin biểu mẫu' : 'Thêm biểu mẫu Word (.docx)') + '</h3>' +
      (existing ? '' : '<div><label class="lbl" for="c-file">Chọn 1 hoặc nhiều file Word (.docx) <span class="req">*</span></label><input type="file" id="c-file" multiple accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document">' +
        '<div class="help">Giữ Ctrl (hoặc Shift) để chọn nhiều file. Có thể kéo-thả file vào trang Biểu mẫu. Muốn phần mềm tự tạo ô nhập, trong file gõ trường dạng <b>{ho_ten}</b>, <b>{doi_tuyen}</b>… (không dấu, không khoảng trắng); file không có trường vẫn lưu được để tải về dùng.</div>' +
        '<div class="help" id="c-multi-note" hidden><b>Đang chọn nhiều file:</b> mã và tên lấy tự động theo tên file; nhóm, đơn vị lập, mô tả áp dụng chung.</div></div>') +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><div><label class="lbl" for="c-code">Mã biểu mẫu</label><input type="text" id="c-code" value="' + U.esc(e.code || '') + '" placeholder="Tự lấy theo tên file"></div>' +
      '<div><label class="lbl" for="c-cat">Nhóm</label><select id="c-cat">' + CUSTOM_CATS.map(function (c) { return '<option' + (e.category === c ? ' selected' : '') + '>' + c + '</option>'; }).join('') + '</select></div></div>' +
      '<div><label class="lbl" for="c-title">Tên biểu mẫu</label><input type="text" id="c-title" value="' + U.esc(e.title || '') + '" placeholder="Tự lấy theo tên file"></div>' +
      '<div><label class="lbl" for="c-target">Đơn vị lập</label><input type="text" id="c-target" value="' + U.esc(e.target || '') + '"></div>' +
      '<div><label class="lbl" for="c-desc">Mô tả / hướng dẫn</label><textarea id="c-desc" rows="2">' + U.esc(e.desc || '') + '</textarea></div>',
      [{ label: 'Huỷ', value: 'cancel' }, { label: existing ? 'Lưu' : 'Tải lên', value: 'ok', primary: true }]);
    if (r !== 'ok') return;
    const common = { code: $('#c-code').value.trim(), title: $('#c-title').value.trim(), category: $('#c-cat').value, target: $('#c-target').value.trim(), desc: $('#c-desc').value.trim() };
    if (existing) {
      if (!common.code || !common.title) { toast('Cần nhập Mã và Tên biểu mẫu.', true); return; }
      Object.assign(existing, common);
      U.store.set('customs', st.customs);
      renderFormsView();
      return;
    }
    const files = $('#c-file').files;
    if (!files || !files.length) { toast('Chưa chọn file Word.', true); return; }
    await addCustomFiles(files, common);
  }

  async function replaceCustomFile(c) {
    const r = await dialog('<h3>Thay file cho “' + U.esc(c.title) + '”</h3><p class="muted">File cũ được giữ lại 01 bản để khôi phục nếu cần.</p><input type="file" id="c-file2" accept=".docx">',
      [{ label: 'Huỷ', value: 'cancel' }, { label: 'Thay file', value: 'ok', primary: true }]);
    if (r !== 'ok') return;
    const file = $('#c-file2').files[0];
    if (!file) return;
    try {
      const buf = await U.readFileAsArrayBuffer(file);
      const ph = await detectPlaceholders(buf);
      const old = await U.files.get(c.fileKey);
      if (old) await U.files.put(c.fileKey + '_prev', old);
      await U.files.put(c.fileKey, new Blob([buf]));
      c.placeholders = ph; c.fileName = file.name; c.prevAt = U.nowStamp();
      delete st.customCache[c.id];
      U.store.set('customs', st.customs);
      renderFormsView(); if (st.tplId === c.id) renderAll();
      toast('Đã thay file, nhận diện ' + ph.length + ' trường.');
    } catch (e) { toast(e.message, true); }
  }

  /* ================= TAB BIỂU MẪU ================= */
  function renderFormsView() {
    const cats = ['Tất cả nhóm'].concat(Array.from(new Set(allTemplates().map(function (t) { return t.category; }))));
    const sel = $('#forms-cat');
    const cur = sel.value || 'Tất cả nhóm';
    sel.innerHTML = cats.map(function (c) { return '<option' + (c === cur ? ' selected' : '') + '>' + U.esc(c) + '</option>'; }).join('');
    const q = U.fold($('#forms-search').value);
    const list = allTemplates().filter(function (t) {
      return (cur === 'Tất cả nhóm' || t.category === cur) && (!q || U.fold(t.code + ' ' + (t.codeAlt || '') + ' ' + t.title + ' ' + t.description).indexOf(q) >= 0);
    });
    $('#cnt-forms').textContent = allTemplates().length;
    const grid = $('#forms-grid');
    grid.className = 'form-groups';
    if (!list.length) { grid.innerHTML = '<div class="empty">Không có biểu mẫu phù hợp.</div>'; return; }
    // Nhóm theo nghiệp vụ, thứ tự cố định; trong nhóm sắp theo mã
    const ORDER = ['Nghỉ phép', 'Tờ trình', 'Công văn', 'Báo cáo', 'Biên bản', 'Hợp đồng lao động', 'Công trình, thiết bị'];
    const groups = {};
    list.forEach(function (t) { const g = t.custom ? 'Biểu mẫu Word tự thêm' : (t.category || 'Khác'); (groups[g] = groups[g] || []).push(t); });
    const names = Object.keys(groups).sort(function (x, y) {
      const ix = ORDER.indexOf(x), iy = ORDER.indexOf(y);
      return (ix < 0 ? 99 : ix) - (iy < 0 ? 99 : iy) || x.localeCompare(y, 'vi');
    });
    const collapsed = U.store.get('formsCollapsed', {});
    function actions(t) {
      return '<button class="btn sm primary" data-use="' + U.esc(t.id) + '">Soạn</button>' +
        (t.custom
          ? '<button class="btn sm" data-cdl="' + U.esc(t.id) + '">File gốc</button><button class="btn sm" data-crep="' + U.esc(t.id) + '">Thay file</button><button class="btn sm" data-cedit="' + U.esc(t.id) + '">Sửa</button><button class="btn sm danger" data-cdel="' + U.esc(t.id) + '">Xoá</button>'
          : (t.original ? '<button class="btn sm" data-orig="' + U.esc(t.id) + '" title="File Word gốc của mẫu (giữ nguyên định dạng)">File Word gốc</button>'
            : '<button class="btn sm" data-guide="' + U.esc(t.id) + '" title="File Word trắng kèm mã mẫu, số chỉ dẫn và trang Lưu ý">Mẫu trắng</button>'));
    }
    grid.innerHTML = names.map(function (g) {
      const items = groups[g].slice().sort(function (x, y) { return String(x.code).localeCompare(String(y.code), 'vi', { numeric: true }); });
      const open = q || !collapsed[g];
      return '<details class="fgroup-box" data-group="' + U.esc(g) + '"' + (open ? ' open' : '') + '><summary><span class="gname">' + U.esc(g) + '</span><span class="pill2">' + items.length + '</span></summary>' +
        '<div class="tbl-wrap"><table class="list forms-list"><thead><tr><th>STT</th><th>Mã</th><th>Tên biểu mẫu</th><th>Duyệt/ký</th><th class="acts">Thao tác</th></tr></thead><tbody>' +
        items.map(function (t, i) {
          return '<tr><td class="n">' + (i + 1) + '</td><td class="code"><b>' + U.esc(t.code) + '</b>' + (t.codeAlt ? '<br><b>' + U.esc(t.codeAlt) + '</b>' : '') + '</td>' +
            '<td><div class="t">' + U.esc(t.title) + '</div><div class="muted desc">' + U.esc(t.description || '') +
            (t.custom ? ' — Trường: ' + (t.placeholders.length ? U.esc(t.placeholders.join(', ')) : 'chưa có') : '') + '</div></td>' +
            '<td class="appr">' + U.esc(t.approver || '') + '</td><td class="acts">' + actions(t) + '</td></tr>';
        }).join('') + '</tbody></table></div></details>';
    }).join('');
    $$('#forms-grid details').forEach(function (el) {
      el.addEventListener('toggle', function () {
        if (q) return;
        const c = U.store.get('formsCollapsed', {});
        c[el.dataset.group] = !el.open;
        U.store.set('formsCollapsed', c);
      });
    });
  }

  async function downloadBlank(id) {
    const t = getTpl(id);
    const d = ensureDefaults(t, {});
    Object.keys(d).forEach(function (k) { if (typeof d[k] === 'string' && !/^(loai|nguon|co_so|loai_ngay)$/.test(k)) d[k] = ''; });
    try {
      const blob = await M.toDocx(Object.assign(t.build(d, st.settings), { fileTitle: t.title }), { clean: false });
      U.download(blob, safeName(t.code + ' - ' + t.title + ' (mau trang)') + '.docx');
    } catch (e) { toast('Không tạo được file: ' + e.message, true); }
  }

  /* ================= TAB DANH BẠ ================= */
  const CT_CATS = [
    { id: 'tinh', label: '34 tỉnh, thành phố' },
    { id: 'phong', label: 'Phòng, Ban Trung tâm' },
    { id: 'trungtam', label: 'Trung tâm TDTT' },
    { id: 'doituyen', label: 'Đội tuyển QG' },
    { id: 'liendoan', label: 'Liên đoàn, hiệp hội' },
    { id: 'nganh', label: 'Thể thao ngành' },
    { id: 'khac', label: 'Bổ sung' }
  ];
  st.ctCat = 'tinh';
  function phongBan() {
    const S = st.settings;
    return ['Ban Giám đốc ' + S.tenTrungTam, S.phongQLHL, S.phongHCTH, S.phongNN, S.phongCTTB].concat(lists().ban);
  }
  function ctItems(cat) {
    const base = { phong: phongBan(), trungtam: DATA.trungTamTDTT, doituyen: DATA.doiTuyen, liendoan: DATA.lienDoan, nganh: DATA.theThaoNganh, khac: [] }[cat] || [];
    return base.map(function (x) { return { text: x, builtin: true }; }).concat(st.extras.filter(function (e) { return e.cat === cat; }).map(function (e) { return { text: e.text, id: e.id }; }));
  }
  function hi(text, q) {
    const s = U.esc(text);
    if (!q) return s;
    const f = U.fold(text), i = f.indexOf(q);
    if (i < 0) return s;
    // Độ dài sau khi bỏ dấu giữ nguyên với NFC tiếng Việt thông dụng
    return U.esc(text.slice(0, i)) + '<mark class="hit">' + U.esc(text.slice(i, i + q.length)) + '</mark>' + U.esc(text.slice(i + q.length));
  }
  function renderContacts() {
    const q = U.fold($('#ct-search').value);
    $('#ct-cats').innerHTML = CT_CATS.map(function (c) {
      const n = c.id === 'tinh' ? DATA.tinhThanh.length : ctItems(c.id).length;
      return '<button class="chip' + (st.ctCat === c.id ? ' on' : '') + '" data-cat="' + c.id + '">' + U.esc(c.label) + ' (' + n + ')</button>';
    }).join('');
    const out = $('#ct-list');
    if (st.ctCat === 'tinh') {
      const rows = DATA.tinhThanh.filter(function (t) {
        return !q || U.fold([t.ten, t.so, t.sapNhap, t.ghiChu || '', t.vung, t.loai].concat(t.diaBanCu).join(' ')).indexOf(q) >= 0;
      });
      out.innerHTML = rows.length ? '<div class="tbl-wrap"><table class="list"><thead><tr><th>STT</th><th>Tỉnh, thành phố</th><th>Hợp nhất từ</th><th>Sở phụ trách thể thao</th><th></th></tr></thead><tbody>' +
        rows.map(function (t, i) {
          return '<tr><td class="n">' + (i + 1) + '</td><td><b>' + hi(t.ten, q) + '</b><div class="muted" style="font-size:12px">' + U.esc(t.loai) + ' · ' + U.esc(t.vung) + '</div></td><td>' + hi(t.diaBanCu.join(', '), q) + '<div class="muted" style="font-size:12px">' + U.esc(t.sapNhap) + '</div></td><td>' + hi(t.so, q) + (t.ghiChu ? '<div class="muted" style="font-size:12px">' + U.esc(t.ghiChu) + '</div>' : '') + '</td>' +
            '<td class="acts"><button class="btn sm" data-copy="' + U.esc(t.so) + '">Sao chép</button></td></tr>';
        }).join('') + '</tbody></table></div>' : '<div class="empty">Không tìm thấy kết quả.</div>';
    } else {
      const rows = ctItems(st.ctCat).filter(function (x) { return !q || U.fold(x.text).indexOf(q) >= 0; });
      out.innerHTML = rows.length ? '<div class="tbl-wrap"><table class="list"><thead><tr><th>STT</th><th>Tên</th><th></th></tr></thead><tbody>' +
        rows.map(function (x, i) {
          return '<tr><td class="n">' + (i + 1) + '</td><td>' + hi(x.text, q) + (x.builtin ? '' : ' <span class="badge custom">Bổ sung</span>') + '</td><td class="acts"><button class="btn sm" data-copy="' + U.esc(x.text) + '">Sao chép</button>' +
            (x.id ? ' <button class="btn sm danger" data-ctdel="' + x.id + '">Xoá</button>' : '') + '</td></tr>';
        }).join('') + '</tbody></table></div>' : '<div class="empty">' + (st.ctCat === 'khac' && !q ? 'Chưa có mục bổ sung. Bấm “+ Thêm mục”.' : 'Không tìm thấy kết quả.') + '</div>';
    }
  }
  async function addContact() {
    const r = await dialog('<h3>Thêm mục danh bạ</h3><div><label class="lbl" for="ct-cat">Nhóm</label><select id="ct-cat">' +
      [['so', 'Sở / cơ quan nhận văn bản'], ['trungtam', 'Trung tâm TDTT'], ['doituyen', 'Đội tuyển'], ['liendoan', 'Liên đoàn, hiệp hội'], ['nganh', 'Thể thao ngành'], ['khac', 'Khác']].map(function (o) { return '<option value="' + o[0] + '">' + o[1] + '</option>'; }).join('') +
      '</select></div><div><label class="lbl" for="ct-text">Tên đầy đủ</label><input type="text" id="ct-text"></div>',
      [{ label: 'Huỷ', value: 'cancel' }, { label: 'Thêm', value: 'ok', primary: true }]);
    if (r !== 'ok') return;
    const text = $('#ct-text').value.trim();
    if (!text) return;
    let cat = $('#ct-cat').value;
    if (cat === 'so') cat = 'khac'; // cơ quan nhận văn bản khác: lưu ở nhóm "Bổ sung"
    st.extras.push({ id: U.uid('c'), cat: cat, text: text });
    U.store.set('contacts', st.extras);
    renderDatalists();
    st.ctCat = cat;
    renderContacts();
    toast('Đã thêm vào danh bạ.');
  }

  /* ================= TAB CÀI ĐẶT ================= */
  const SETTINGS_UI = HLV ? [
    { legend: 'Cơ quan ban hành (dòng đầu văn bản)', items: [['capTren', 'Cơ quan chủ quản (in hoa)'], ['donVi', 'Tên đơn vị (in hoa, xuống dòng bằng Enter)', 'textarea'], ['tenTrungTam', 'Tên đơn vị trong nội dung'], ['diaDanh', 'Địa danh ghi ngày tháng']] },
    { legend: 'Tên các phòng (nơi nhận, khối ký duyệt)', items: [['phongQLHL', 'Phòng QLHL&CTCT (đầy đủ)'], ['phongQLHLTat', 'Phòng QLHL&CTCT (khối ký)'], ['phongNN', 'Phòng QL Nuôi dưỡng và YHTT (đầy đủ)'], ['phongNNNgan', 'Phòng QL Nuôi dưỡng và YHTT (trong nội dung)'], ['phongNNTat', 'Phòng QL Nuôi dưỡng và YHTT (khối ký)'], ['phongHCTH', 'Phòng HC-TH (đầy đủ)'], ['phongHCTHTat', 'Phòng HC-TH (khối ký)']] },
    { legend: 'Danh sách Ban quản lý cơ sở', items: [['bans', 'Mỗi dòng một Ban. Nơi khác chọn “Địa điểm khác” khi soạn và tự điền', 'textarea']] },
    { legend: 'Giao diện', items: [['theme', 'Chế độ màu', 'select', [['auto', 'Theo thiết bị'], ['light', 'Sáng'], ['dark', 'Tối']]]] }
  ] : [
    { legend: 'Cơ quan ban hành', items: [['capTren', 'Cơ quan chủ quản (in hoa)'], ['donVi', 'Tên đơn vị (in hoa, xuống dòng bằng Enter)', 'textarea'], ['tenTrungTam', 'Tên đơn vị trong nội dung'], ['diaDanh', 'Địa danh ghi ngày tháng']] },
    { legend: 'Người ký công văn, tờ trình của Trung tâm', items: [['signers', 'Danh sách người ký — mỗi dòng: Quyền hạn | Chức vụ | Họ tên', 'textarea'], ['signerDefault', 'Người ký mặc định (họ tên, có trong danh sách)']] },
    { legend: 'Tên các phòng', items: [['phongQLHL', 'Phòng QLHL&CTCT (đầy đủ)'], ['phongQLHLTat', 'Phòng QLHL&CTCT (khối ký)'], ['phongNN', 'Phòng QL Nuôi dưỡng và YHTT (đầy đủ)'], ['phongNNNgan', 'Phòng QL Nuôi dưỡng và YHTT (trong nội dung)'], ['phongNNTat', 'Phòng QL Nuôi dưỡng và YHTT (khối ký)'], ['phongNNNoiNhan', 'Phòng QL Nuôi dưỡng và YHTT (nơi nhận)'], ['phongCTTB', 'Phòng QL Công trình, thiết bị (đầy đủ)'], ['phongCTTBTat', 'Phòng QL Công trình, thiết bị (khối ký)'], ['maQHNS', 'Mã QHNS (mẫu Phòng QLCT,TB)'], ['phongHCTH', 'Phòng HC-TH (đầy đủ)'], ['phongHCTHTat', 'Phòng HC-TH (khối ký)']] },
    { legend: 'Ký hiệu văn bản', items: [['khCV', 'Công văn của Trung tâm'], ['khTTrTT', 'Tờ trình của Trung tâm'], ['khTTrBHL', 'Tờ trình của Ban huấn luyện'], ['khBC', 'Báo cáo của Ban huấn luyện'], ['khBB', 'Biên bản của Phòng']] },
    { legend: 'Nơi nhận — dòng Lưu', items: [['luu', 'Lưu (VD: VT, QLHL)'], ['nguoiSoan', 'Viết tắt tên người soạn (VD: NVA)'], ['soBanLuu', 'Số bản lưu (VD: 02)']] },
    { legend: 'Căn cứ pháp lý dùng chung', items: [['canCu18', 'Căn cứ chức năng, nhiệm vụ của Trung tâm (QĐ 1584)', 'textarea'], ['canCu282', 'Căn cứ Quy định thành lập đội thể thao quốc gia (QĐ 282)', 'textarea'], ['canCu1115', 'Căn cứ điều kiện tiếp nhận VĐV địa phương (M14)', 'textarea'], ['lienHe', 'Người liên hệ hỗ trợ địa phương (M14)', 'textarea']] },
    { legend: 'Hợp đồng lao động — Bên A', items: [['khHD', 'Ký hiệu hợp đồng'], ['hdDaiDien', 'Người đại diện'], ['hdChucVu', 'Chức vụ'], ['hdKyTen', 'Họ tên ký'], ['hdDiaChi', 'Địa chỉ'], ['hdDienThoai', 'Điện thoại']] },
    { legend: 'Hợp đồng lao động — Căn cứ, mức tiền/ngày (NĐ 349/2025)', items: [['canCuBLLD', 'Căn cứ Bộ luật Lao động', 'textarea'], ['canCuND145', 'Căn cứ Nghị định 145/2020', 'textarea'], ['canCuND349', 'Căn cứ Nghị định 349/2025', 'textarea'],
      ['luongHlvTre', 'HLV đội trẻ (đồng/ngày)'], ['luongHlvTruongTre', 'HLV trưởng đội trẻ'], ['luongHlvTuyen', 'HLV đội tuyển'], ['luongHlvTruongTuyen', 'HLV trưởng đội tuyển'], ['luongVdvTre', 'VĐV đội trẻ'], ['luongVdvTuyen', 'VĐV đội tuyển'],
      ['ngayApDungTuyen', 'Ngày áp dụng mức tiền đội tuyển'], ['dieuLuatVDV', 'Điều luật về đơn phương chấm dứt HĐ (HĐ VĐV)']] },
    { legend: 'Danh sách Ban quản lý cơ sở (Đà Lạt, Cần Thơ, Mũi Né)', items: [['bans', 'Mỗi dòng một Ban. Địa điểm khác (Hải Phòng, An Giang…) không thuộc danh sách: người dùng chọn “Địa điểm khác” và tự điền', 'textarea']] },
    { legend: 'Giao diện', items: [['theme', 'Chế độ màu', 'select', [['auto', 'Theo thiết bị'], ['light', 'Sáng'], ['dark', 'Tối']]]] }
  ];
  function sGet(path) { return path.split('.').reduce(function (o, k) { return o ? o[k] : undefined; }, st.settings); }
  function sSet(path, v) { const ks = path.split('.'); let o = st.settings; for (let i = 0; i < ks.length - 1; i++) o = o[ks[i]]; o[ks[ks.length - 1]] = v; }
  /* ----- Cài đặt chung (máy chủ) ----- */
  const API = '/api/settings';
  st.central = false; st.adminPw = null; st.dirty = false;
  try { st.adminPw = sessionStorage.getItem('qlhl.adminPw') || null; } catch (e) { st.adminPw = null; }
  function apiAvailable() { return /^https?:$/.test(location.protocol); }
  async function loadCentral() {
    if (!apiAvailable()) return;
    try {
      const r = await fetch(API, { cache: 'no-store' });
      if (!r.ok) return;
      const j = await r.json();
      st.central = true;
      st.centralAt = j.updatedAt || null;
      if (j.settings) {
        const theme = st.settings.theme;
        st.settings = mergeSettings(j.settings);
        st.settings.theme = U.store.get('theme', theme || 'auto');
        U.store.set('settings', st.settings);
      }
      renderDatalists(); renderAll(); if (!$('#view-settings').hidden) renderSettings();
    } catch (e) { /* ngoại tuyến: dùng cài đặt đã lưu */ }
  }
  function canEdit() { return !st.central || !!st.adminPw; }
  // Xoá bản nháp, lịch sử, thống kê: chỉ quản trị viên (khi dùng bản trên mạng)
  // Bản HLV: bản nháp, lịch sử lưu riêng trên máy của từng HLV — HLV tự xoá được
  function canDelete() { return HLV ? true : (!apiAvailable() || !!st.adminPw); }
  async function adminLogin() {
    const r = await dialog('<h3>Đăng nhập quản trị</h3><p class="muted">' + (HLV ? 'Chỉ quản trị viên được sửa Cài đặt chung và xoá dữ liệu Thống kê.' : 'Chỉ quản trị viên được sửa Cài đặt chung (áp dụng cho mọi người dùng).') + '</p><label class="lbl" for="adm-pw">Mật khẩu quản trị</label><input type="password" id="adm-pw" autocomplete="current-password">',
      [{ label: 'Huỷ', value: 'cancel' }, { label: 'Đăng nhập', value: 'ok', primary: true }]);
    if (r !== 'ok') return;
    const pw = ($('#adm-pw') || {}).value || '';
    try {
      const res = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-admin-password': pw }, body: JSON.stringify({ action: 'login' }) });
      const j = await res.json().catch(function () { return {}; });
      if (!res.ok || !j.ok) { toast(j.error || 'Đăng nhập không thành công.', true); return; }
      st.adminPw = pw; try { sessionStorage.setItem('qlhl.adminPw', pw); } catch (e) { /* bỏ qua */ }
      renderSettings(); if (HLV) loadStats(); else { renderDraftsView(); loadSharedHistory(); } toast('Đã đăng nhập quản trị.');
      return true;
    } catch (e) { toast('Không kết nối được máy chủ.', true); }
  }
  function adminLogout() {
    st.adminPw = null; try { sessionStorage.removeItem('qlhl.adminPw'); } catch (e) { /* bỏ qua */ }
    renderSettings(); if (HLV) loadStats(); else { renderDraftsView(); sharedHist = null; loadSharedHistory(); } toast('Đã đăng xuất quản trị.');
  }
  async function saveCentral() {
    const s2 = U.clone(st.settings); delete s2.theme;
    try {
      const res = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-admin-password': st.adminPw }, body: JSON.stringify({ action: 'save', settings: s2 }) });
      const j = await res.json().catch(function () { return {}; });
      if (res.status === 401) { adminLogout(); toast('Phiên quản trị hết hạn hoặc sai mật khẩu. Đăng nhập lại.', true); return; }
      if (!res.ok || !j.ok) { toast(j.error || 'Không lưu được.', true); return; }
      st.dirty = false; st.centralAt = j.updatedAt; renderSettings();
      toast('Đã lưu Cài đặt chung — áp dụng cho mọi người dùng (sau khi họ tải lại trang).');
    } catch (e) { toast('Không kết nối được máy chủ.', true); }
  }

  function renderSettings() {
    const f = $('#settings-form');
    const locked = !canEdit();
    let bar = '';
    if (st.central) {
      bar = '<div class="admin-bar ' + (locked ? 'locked' : 'on') + '">' + (locked
        ? '<span>🔒 <b>Cài đặt chung</b> do quản trị viên quản lý — chỉ xem. Cập nhật lần cuối: ' + U.esc(st.centralAt ? new Date(st.centralAt).toLocaleString('vi-VN') : 'chưa có (đang dùng mặc định)') + '.</span><button type="button" class="btn sm primary" data-adm="login">Đăng nhập quản trị</button>'
        : '<span>✏️ Đang sửa <b>Cài đặt chung</b> với quyền quản trị' + (st.dirty ? ' — <b style="color:var(--warn)">có thay đổi chưa lưu</b>' : '') + '.</span><span><button type="button" class="btn sm primary" data-adm="save">Lưu cài đặt chung</button> <button type="button" class="btn sm" data-adm="logout">Đăng xuất</button></span>') + '</div>';
    } else if (apiAvailable()) {
      bar = '<div class="admin-bar locked"><span>Không kết nối được máy chủ cài đặt chung — đang dùng cài đặt lưu trên máy này.</span></div>';
    }
    f.innerHTML = bar + SETTINGS_UI.map(function (g) {
      return '<fieldset><legend>' + U.esc(g.legend) + '</legend>' + g.items.map(function (it) {
        const id = 's-' + it[0].replace('.', '-'), v = sGet(it[0]) || '';
        let input;
        if (it[2] === 'textarea') input = '<textarea id="' + id + '" data-s="' + it[0] + '" rows="3">' + U.esc(v) + '</textarea>';
        else if (it[2] === 'select') input = '<select id="' + id + '" data-s="' + it[0] + '">' + it[3].map(function (o) { return '<option value="' + o[0] + '"' + (v === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>';
        else input = '<input type="text" id="' + id + '" data-s="' + it[0] + '" value="' + U.esc(v) + '">';
        return '<div><label class="lbl" for="' + id + '">' + U.esc(it[1]) + '</label>' + input + '</div>';
      }).join('') + '</fieldset>';
    }).join('');
    // khoá các ô (trừ Giao diện — tuỳ chọn riêng từng máy)
    $$('#settings-form [data-s]').forEach(function (el) { if (el.dataset.s !== 'theme') el.disabled = locked; });
    $('#btn-reset-settings').hidden = locked;
  }

  /* ================= SAO LƯU / KHÔI PHỤC ================= */
  function blobToB64(blob) {
    return new Promise(function (res) { const r = new FileReader(); r.onload = function () { res(String(r.result).split(',')[1]); }; r.readAsDataURL(blob); });
  }
  async function backup() {
    const files = {};
    for (const c of st.customs) {
      const b = await U.files.get(c.fileKey);
      if (b) files[c.fileKey] = await blobToB64(b);
    }
    const payload = { app: 'qlhl-soan-thao', version: 2, at: new Date().toISOString(), settings: st.settings, work: st.work, drafts: st.drafts, history: st.history, customs: st.customs, contacts: st.extras, files: files };
    U.download(new Blob([JSON.stringify(payload)], { type: 'application/json' }), 'Sao luu soan thao QLHL ' + U.fmtShort(U.todayISO()).replace(/\//g, '-') + '.json');
    toast('Đã tạo file sao lưu.');
  }
  async function restore(file) {
    try {
      const p = JSON.parse(await U.readFileAsText(file));
      if (p.app !== 'qlhl-soan-thao') throw new Error('File không phải bản sao lưu của phần mềm này.');
      const r = await dialog('<h3>Khôi phục dữ liệu</h3><p>Bản sao lưu lúc <b>' + U.esc(new Date(p.at).toLocaleString('vi-VN')) + '</b>: ' + (p.drafts || []).length + ' bản nháp, ' + (p.customs || []).length + ' biểu mẫu tự thêm.</p><p class="muted">Dữ liệu hiện tại trên máy này sẽ được thay thế.</p>',
        [{ label: 'Huỷ', value: 'cancel' }, { label: 'Khôi phục', value: 'ok', primary: true }]);
      if (r !== 'ok') return;
      for (const k of Object.keys(p.files || {})) {
        const bin = atob(p.files[k]); const arr = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
        await U.files.put(k, new Blob([arr]));
      }
      if (!st.central) st.settings = mergeSettings(p.settings); st.work = p.work || {}; st.drafts = p.drafts || []; st.history = p.history || []; st.customs = p.customs || []; st.extras = p.contacts || [];
      U.store.set('settings', st.settings); U.store.set('work', st.work); U.store.set('drafts', st.drafts); U.store.set('history', st.history); U.store.set('customs', st.customs); U.store.set('contacts', st.extras);
      st.customCache = {};
      applyTheme(); renderDatalists(); renderAll(); renderFormsView(); renderDraftsView(); renderSettings(); renderContacts();
      toast('Đã khôi phục dữ liệu.');
    } catch (e) { toast('Không khôi phục được: ' + e.message, true); }
  }

  /* ================= HƯỚNG DẪN SOP ================= */
  function showHelp() {
    if (HLV) return showHelpHlv();
    const S = st.settings;
    dialog('<div class="help"><h3>Hướng dẫn soạn thảo theo SOP – QLHL</h3>' +
      '<div class="sec"><h4>1. Chọn đúng mẫu đơn nghỉ phép</h4><ul>' +
      '<li><b>M01</b> – VĐV nghỉ hơn 03 ngày: Ban Giám đốc phê duyệt.</li>' +
      '<li><b>M02</b> – VĐV nghỉ 01 – 03 ngày: Trưởng phòng QLHL&amp;CTCT phê duyệt.</li>' +
      '<li><b>M03</b> – HLV nghỉ 01 – 02 ngày: Trưởng phòng QLHL&amp;CTCT phê duyệt.</li>' +
      '<li><b>M04</b> – HLV nghỉ từ 03 ngày: Ban Giám đốc phê duyệt.</li>' +
      '</ul><p class="muted">Phần mềm tự tính số ngày và gợi ý chuyển đúng mẫu.</p></div>' +
      '<div class="sec"><h4>2. Đội tập huấn tại Thủ Đức hay tại các Ban</h4><p>Các Ban: Đà Lạt, Cần Thơ, Mũi Né. Đội tại các Ban hoặc địa điểm khác dùng M12 (giao hữu), M07 (quan sát giải); đội tại Thủ Đức dùng M06, M09. Bấm nút <b>“Đội tập huấn tại”</b> để chuyển, rồi chọn Ban; nơi khác (Hải Phòng, An Giang…) chọn <b>“Địa điểm khác”</b> và tự điền đơn vị tiếp nhận. Nơi nhận và khối ký tự đổi từ ' + U.esc(S.phongNNNgan) + ' sang đơn vị đã chọn.</p></div>' +
      '<div class="sec"><h4>3. Số, ký hiệu và bản chính thức</h4><p>Mã M01, M02… chỉ dùng quản lý trong SOP. Để trống ô <b>Số văn bản</b> cho Văn thư cấp số. Chọn <b>Bản chính thức</b> để tự xoá mã biểu mẫu, các số chỉ dẫn (1), (2)… và trang Lưu ý.</p></div>' +
      '<div class="sec"><h4>4. Chỗ thiếu thông tin</h4><p>Ô có dấu <span class="req">*</span> là bắt buộc. Chỗ chưa nhập hiển thị “……” và được <mark style="background:#fff176">tô vàng</mark> để bổ sung trước khi trình ký.</p></div>' +
      '<div class="sec"><h4>5. Lưu và chuyển máy</h4><p>Dữ liệu tự lưu trên máy đang dùng. Dùng <b>Lưu nháp</b> (Ctrl+S) để soạn tiếp; dùng <b>Sao lưu / Khôi phục</b> để chuyển giữa máy tính và điện thoại.</p></div>' +
      '<div class="sec"><h4>6. Hợp đồng lao động hàng loạt</h4><p>Chọn một mẫu Hợp đồng lao động → bấm <b>“Tạo hàng loạt từ Excel”</b> → tải file Excel mẫu, điền mỗi người một dòng → tải file lên. Phần mềm tự chọn đúng mẫu HĐ-M1…M8 (theo vai trò, cấp đội, HLV trưởng, tuổi VĐV), kiểm tra thiếu thông tin và xuất 1 file .zip chứa toàn bộ hợp đồng kèm bảng danh sách.</p></div>' +
      '<div class="sec"><h4>7. Đọc Quyết định tập huấn</h4><p>Ở mẫu M05 bấm <b>“Đọc từ công văn đề nghị”</b> để lấy đơn vị đề nghị, số, ngày công văn, tên VĐV, môn, thời gian, nội dung xin về. Ở mẫu M10, M11, M14 bấm <b>“Đọc từ Quyết định (PDF/ảnh)”</b>, chọn file PDF hoặc ảnh chụp QĐ. Phần mềm tự lấy số, ngày QĐ, đội tuyển, thời gian, danh sách HLV, VĐV; Anh/Chị kiểm tra, sửa rồi bấm “Điền vào mẫu”. File chỉ đọc trên máy, không gửi lên mạng. Ảnh chụp nên thẳng, đủ sáng, rõ chữ.</p></div>' +
      '<div class="sec"><h4>8. Hỗ trợ</h4><p>Điện thoại: <a href="tel:0379550647"><b>037.955.0647</b></a> · Email: <a href="mailto:kietkhtt@gmail.com"><b>kietkhtt@gmail.com</b></a></p></div></div>',
      [{ label: 'Đã hiểu', value: 'ok', primary: true }]);
  }

  /* ================= HƯỚNG DẪN (dành cho HLV) ================= */
  function showHelpHlv() {
    dialog('<div class="help"><h3>Hướng dẫn nhanh</h3>' +
      '<div class="sec"><h4>1. Chọn biểu mẫu</h4><p>Ở tab <b>Biểu mẫu</b>, bấm <b>Soạn</b> ở mẫu cần dùng; phần soạn thảo mở ngay bên dưới. Bấm <b>“Danh mục biểu mẫu”</b> để quay lại.</p><ul>' +
      '<li><b>HLV xin nghỉ phép</b>: 01 – 02 ngày dùng <b>M03</b> (Trưởng phòng QLHL&amp;CTCT duyệt); từ 03 ngày dùng <b>M04</b> (Ban Giám đốc duyệt).</li>' +
      '<li><b>VĐV xin nghỉ phép</b>: 01 – 03 ngày dùng <b>M02</b> (Trưởng phòng QLHL&amp;CTCT duyệt); hơn 03 ngày dùng <b>M01</b> (Ban Giám đốc duyệt).</li>' +
      '<li><b>Thi đấu giao hữu</b>: đội tại Thủ Đức dùng <b>M06</b>, đội tại các Ban dùng <b>M12</b>.</li>' +
      '<li><b>Đi quan sát giải</b>: đội tại Thủ Đức dùng <b>M09</b>, đội tại các Ban dùng <b>M07</b>.</li>' +
      '<li><b>Tập ngày Lễ, Chủ nhật</b>: <b>M08</b> (nộp kèm giáo án). <b>Báo cáo kết quả giải</b>: <b>M13</b>.</li>' +
      '</ul><p class="muted">Nhập ngày nghỉ xong, phần mềm tự đếm số ngày và nhắc nếu cần đổi mẫu.</p></div>' +
      '<div class="sec"><h4>2. Điền và kiểm tra</h4><p>Ô có dấu <span class="req">*</span> là bắt buộc. Chỗ chưa nhập hiện “……” và <mark style="background:#fff176">tô vàng</mark> trong bản xem trước. Trên điện thoại, bấm <b>Xem trước</b> để xem văn bản khổ A4. Thông tin đang nhập tự lưu trên máy.</p></div>' +
      '<div class="sec"><h4>3. Xuất văn bản, ký và trình</h4><p>Bấm <b>Xuất Word</b> hoặc <b>In / PDF</b>. Để <b>Bản chính thức</b> được chọn để tự xoá mã mẫu và số chỉ dẫn. Ký tên rồi trình theo đúng thứ tự khối ký trên văn bản. Mỗi lần xuất được ghi vào tab <b>Thống kê</b>.</p></div>' +
      '<div class="sec"><h4>4. Thống kê, Cài đặt</h4><p>Mọi người xem được; chỉ quản trị viên (đăng nhập bằng mật khẩu) được sửa Cài đặt và xoá dữ liệu Thống kê.</p></div>' +
      '<div class="sec"><h4>5. Hỗ trợ</h4><p>Phòng Quản lý huấn luyện và Công tác chính trị · Điện thoại: <a href="tel:0379550647"><b>037.955.0647</b></a></p></div></div>',
      [{ label: 'Đã hiểu', value: 'ok', primary: true }]);
  }
  /* ================= TAB THỐNG KÊ ================= */
  // Ai cũng xem được (300 lượt gần nhất); quản trị viên xem toàn bộ, tải Excel, xoá.
  const statsSt = { recs: null, err: '', month: '', sel: new Set(), loading: false };
  const ACT_NAME = { word: 'Xuất Word', 'in': 'In / PDF', loat: 'Hàng loạt' };
  async function loadStats() {
    if ($('#view-stats').hidden && statsSt.recs === null) return; // chỉ tải khi mở tab
    if (!apiAvailable()) { statsSt.err = 'Thống kê chỉ có khi dùng bản trên mạng.'; renderStats(); return; }
    statsSt.loading = true; renderStats();
    try {
      const adm = !!st.adminPw;
      const h = { 'Content-Type': 'application/json' }; if (adm) h['x-admin-password'] = st.adminPw;
      const r = await fetch(STATS_API, { method: 'POST', headers: h, body: JSON.stringify({ action: adm ? 'list' : 'recent' }), cache: 'no-store' });
      const j = await r.json().catch(function () { return {}; });
      if (adm && r.status === 401) { st.adminPw = null; try { sessionStorage.removeItem('qlhl.adminPw'); } catch (e) { /* bỏ qua */ } toast('Phiên quản trị hết hạn. Đăng nhập lại.', true); return loadStats(); }
      if (!r.ok || !j.ok) throw new Error(j.error || 'Không tải được thống kê.');
      statsSt.recs = j.recs || []; statsSt.total = adm ? statsSt.recs.length : (j.total || statsSt.recs.length); statsSt.err = '';
    } catch (e) { statsSt.err = e.message || 'Không kết nối được máy chủ.'; }
    statsSt.loading = false; statsSt.sel.clear(); renderStats();
  }
  function statsView() { const m = statsSt.month; return (statsSt.recs || []).filter(function (r) { return !m || String(r.t).slice(0, 7) === m; }); }
  function statsGroup(list, key) {
    const m = {};
    list.forEach(function (r) { const k = (typeof key === 'function' ? key(r) : r[key]) || '(không rõ)'; m[k] = (m[k] || 0) + (r.n || 1); });
    return Object.keys(m).map(function (k) { return [k, m[k]]; }).sort(function (a, b) { return b[1] - a[1]; });
  }
  function statsTable(title, rows, head) {
    return '<section class="st-card"><h3>' + title + '</h3><div class="tbl-wrap"><table class="list"><thead><tr><th>STT</th><th>' + head + '</th><th class="n">Số VB</th></tr></thead><tbody>' +
      (rows.length ? rows.map(function (r, i) { return '<tr><td class="n">' + (i + 1) + '</td><td>' + U.esc(r[0]) + '</td><td class="n"><b>' + r[1] + '</b></td></tr>'; }).join('') : '<tr><td colspan="3" class="muted">Chưa có dữ liệu.</td></tr>') + '</tbody></table></div></section>';
  }
  function renderStats() {
    const adm = !!st.adminPw;
    $('#stats-actions').innerHTML = (adm
      ? '<span class="adm-on">Đang đăng nhập quản trị</span><button class="btn" data-st="xlsx">Tải Excel</button><button class="btn danger" data-st="del">Xoá mục đã chọn</button><button class="btn" data-st="logout">Đăng xuất</button>'
      : '<button class="btn" data-st="reload">Tải lại</button><button class="btn primary" data-st="login">Đăng nhập quản trị</button>');
    const box = $('#stats-body');
    if (statsSt.loading && !statsSt.recs) { box.innerHTML = '<div class="empty">Đang tải…</div>'; return; }
    if (statsSt.err && !statsSt.recs) { box.innerHTML = '<div class="empty">' + U.esc(statsSt.err) + '</div>'; return; }
    const all = statsSt.recs || [];
    const months = Array.from(new Set(all.map(function (r) { return String(r.t).slice(0, 7); }))).sort().reverse();
    const list = statsView();
    const total = list.reduce(function (a, r) { return a + (r.n || 1); }, 0);
    const people = statsGroup(list, 's').length, teams = statsGroup(list, 'd').length;
    box.innerHTML =
      '<div class="st-filter"><label class="lbl" for="st-month">Tháng</label><select id="st-month"><option value="">Tất cả</option>' +
      months.map(function (m) { return '<option value="' + m + '"' + (m === statsSt.month ? ' selected' : '') + '>Tháng ' + m.slice(5) + '/' + m.slice(0, 4) + '</option>'; }).join('') + '</select>' +
      (!adm && statsSt.total > all.length ? '<span class="muted">Đang hiện ' + all.length + ' lượt gần nhất / ' + statsSt.total + '. Quản trị viên xem được toàn bộ.</span>' : '') + '</div>' +
      '<div class="st-kpis"><div class="kpi"><b>' + total + '</b><span>văn bản</span></div><div class="kpi"><b>' + people + '</b><span>người soạn</span></div><div class="kpi"><b>' + teams + '</b><span>đội / đơn vị</span></div></div>' +
      '<div class="st-grid">' +
      statsTable('Theo biểu mẫu', statsGroup(list, function (r) { return (r.m || '') + ' – ' + (r.ti || ''); }), 'Biểu mẫu') +
      statsTable('Theo đội', statsGroup(list, 'd'), 'Đội / đơn vị') +
      statsTable('Theo người soạn', statsGroup(list, 's'), 'Người soạn') +
      '</div>' +
      '<section class="st-card"><h3>Chi tiết</h3><div class="tbl-wrap st-detail"><table class="list"><thead><tr>' + (adm ? '<th><input type="checkbox" id="st-all" aria-label="Chọn tất cả"></th>' : '') +
      '<th>STT</th><th>Thời gian</th><th>Người soạn</th>' + (adm ? '<th>Nội dung soạn</th>' : '') + '<th>Biểu mẫu</th><th>Đội / đơn vị</th><th>Hình thức</th></tr></thead><tbody>' +
      (list.length ? list.slice(0, 1000).map(function (r, i) {
        return '<tr>' + (adm ? '<td><input type="checkbox" data-sid="' + U.esc(r.id) + '"' + (statsSt.sel.has(r.id) ? ' checked' : '') + '></td>' : '') +
          '<td class="n">' + (i + 1) + '</td><td>' + U.esc(fmtVN(r.t)) + '</td><td>' + U.esc(r.s || '') + '</td>' + (adm ? '<td>' + U.esc(r.nd || r.f || '') + '</td>' : '') + '<td><span class="badge">' + U.esc(r.m || '') + '</span> ' + U.esc(r.ti || '') + '</td><td>' + U.esc(r.d || '') + '</td><td>' + U.esc((ACT_NAME[r.a] || r.a || '') + ((r.n || 1) > 1 ? ' (' + r.n + ')' : '')) + '</td></tr>';
      }).join('') : '<tr><td colspan="' + (adm ? 8 : 6) + '" class="muted">Chưa có văn bản nào' + (statsSt.month ? ' trong tháng này' : '') + '.</td></tr>') +
      '</tbody></table></div></section>';
  }
  async function statsAction(k) {
    if (k === 'reload') return loadStats();
    if (k === 'login') { if (await adminLogin()) loadStats(); return; }
    if (k === 'logout') return adminLogout();
    if (k === 'xlsx') {
      const list = statsView();
      const rows = [['STT', 'Thời gian', 'Người soạn', 'Nội dung soạn', 'Mã mẫu', 'Biểu mẫu', 'Đội / đơn vị', 'Tên file', 'Hình thức', 'Số văn bản']].concat(list.map(function (r, i) {
        return [String(i + 1), fmtVN(r.t), r.s || '', r.nd || '', r.m || '', r.ti || '', r.d || '', r.f || '', ACT_NAME[r.a] || r.a || '', String(r.n || 1)];
      }));
      const byS = [['STT', 'Người soạn', 'Số văn bản']].concat(statsGroup(list, 's').map(function (r, i) { return [String(i + 1), r[0], String(r[1])]; }));
      const byD = [['STT', 'Đội / đơn vị', 'Số văn bản']].concat(statsGroup(list, 'd').map(function (r, i) { return [String(i + 1), r[0], String(r[1])]; }));
      U.download(window.XLSX_LITE.write([{ name: 'Chi tiet', rows: rows, widths: [6, 18, 24, 60, 10, 40, 20, 50, 14, 12], header: true, freeze: true }, { name: 'Theo nguoi soan', rows: byS, widths: [6, 30, 14], header: true }, { name: 'Theo doi', rows: byD, widths: [6, 30, 14], header: true }]),
        'Thong ke van ban HLV' + (statsSt.month ? ' ' + statsSt.month : '') + '.xlsx');
      return;
    }
    if (k === 'del') {
      const ids = Array.from(statsSt.sel);
      if (!ids.length) { toast('Chưa chọn mục nào.', true); return; }
      const ok = await dialog('<h3>Xoá ' + ids.length + ' mục thống kê?</h3><p class="muted">Không khôi phục được.</p>', [{ label: 'Huỷ', value: 'cancel' }, { label: 'Xoá', value: 'ok', danger: true }]);
      if (ok !== 'ok') return;
      try {
        const r = await fetch(STATS_API, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-admin-password': st.adminPw }, body: JSON.stringify({ action: 'delete', ids: ids }) });
        const j = await r.json().catch(function () { return {}; });
        if (!r.ok || !j.ok) throw new Error(j.error || 'Không xoá được.');
        toast('Đã xoá ' + j.n + ' mục.'); loadStats();
      } catch (e) { toast(e.message, true); }
    }
  }
  function bindHlv() {
    $('#btn-back').addEventListener('click', function () { selectTab('forms'); });
    $('#stats-actions').addEventListener('click', function (e) { const b = e.target.closest('[data-st]'); if (b) statsAction(b.dataset.st); });
    $('#stats-body').addEventListener('change', function (e) {
      if (e.target.id === 'st-month') { statsSt.month = e.target.value; statsSt.sel.clear(); renderStats(); return; }
      if (e.target.id === 'st-all') { $$('#stats-body [data-sid]').forEach(function (c) { c.checked = e.target.checked; if (c.checked) statsSt.sel.add(c.dataset.sid); else statsSt.sel.delete(c.dataset.sid); }); return; }
      const id = e.target.dataset.sid; if (!id) return;
      if (e.target.checked) statsSt.sel.add(id); else statsSt.sel.delete(id);
    });
  }
  /* ================= ĐIỀU HƯỚNG ================= */
  function selectTab(name) {
    const tabName = name === 'draft' ? 'forms' : name; // màn hình soạn thảo thuộc mục Biểu mẫu
    $$('.tabs [role=tab]').forEach(function (b) { b.setAttribute('aria-selected', b.dataset.tab === tabName ? 'true' : 'false'); });
    $$('.view').forEach(function (v) { v.hidden = v.id !== 'view-' + name; });
    if (name === 'forms') renderFormsView();
    if (name === 'contacts') renderContacts();
    if (name === 'drafts') { renderDraftsView(); renderSharedHistory(); loadSharedHistory(); }
    if (name === 'stats' && HLV) { renderStats(); loadStats(); }
    if (name === 'settings') renderSettings();
    if (name === 'draft') setTimeout(fitZoom, 0);
    try { history.replaceState(null, '', '#' + name); } catch (e) { /* bỏ qua */ }
    window.scrollTo(0, 0);
  }
  function showPane(which) {
    $('.workspace').classList.toggle('show-preview', which === 'preview');
    $$('.mobile-switch button').forEach(function (b) { b.classList.toggle('on', b.dataset.pane === which); });
    if (which === 'preview') setTimeout(fitZoom, 0);
  }

  function renderAll() {
    st.showInvalid = false;
    renderPicker();
    renderForm();
    renderPreview();
    $('#clean').checked = st.clean;
  }

  /* ================= GẮN SỰ KIỆN ================= */
  function bind() {
    $$('.tabs [role=tab], .bottom-nav [data-tab]').forEach(function (b) { b.addEventListener('click', function () { selectTab(b.dataset.tab); }); });
    if (HLV) bindHlv(); else $('#btn-back-forms').addEventListener('click', function () { selectTab('forms'); });
    $$('.mobile-switch button').forEach(function (b) { b.addEventListener('click', function () { showPane(b.dataset.pane); }); });

    $('#tpl-btn').addEventListener('click', function () { openPicker($('#tpl-pop').hidden); });
    $('#tpl-search').addEventListener('input', function (e) { renderTplList(e.target.value); });
    $('#tpl-search').addEventListener('keydown', function (e) {
      const items = $$('#tpl-list .combo-item');
      if (e.key === 'Escape') { openPicker(false); $('#tpl-btn').focus(); }
      if (e.key === 'Enter' && items.length) { e.preventDefault(); switchTemplate(items[0].dataset.id); }
      if (e.key === 'ArrowDown' && items.length) { e.preventDefault(); items[0].focus(); }
    });
    $('#tpl-list').addEventListener('click', function (e) { const b = e.target.closest('.combo-item'); if (b) switchTemplate(b.dataset.id); });
    $('#tpl-list').addEventListener('keydown', function (e) {
      const items = $$('#tpl-list .combo-item'), i = items.indexOf(document.activeElement);
      if (e.key === 'ArrowDown' && i < items.length - 1) { e.preventDefault(); items[i + 1].focus(); }
      if (e.key === 'ArrowUp') { e.preventDefault(); (i > 0 ? items[i - 1] : $('#tpl-search')).focus(); }
      if (e.key === 'Escape') { openPicker(false); $('#tpl-btn').focus(); }
    });
    document.addEventListener('click', function (e) { if (!e.target.closest('.combo')) openPicker(false); });

    $('#form').addEventListener('submit', function (e) { e.preventDefault(); });
    $('#btn-sample').addEventListener('click', async function () {
      const t = tpl();
      if (!t.sample) { toast('Biểu mẫu này chưa có dữ liệu mẫu.'); return; }
      const d = data();
      const hasData = Object.keys(d).some(function (k) { return !isEmpty(d[k]) && t.fields.some(function (f) { return f.key === k && f.default === undefined && !f.defaultToday; }); });
      if (hasData) {
        const r = await dialog('<h3>Điền dữ liệu mẫu?</h3><p>Dữ liệu ví dụ sẽ ghi đè các ô đang nhập của biểu mẫu này.</p>', [{ label: 'Huỷ', value: 'cancel' }, { label: 'Điền', value: 'ok', primary: true }]);
        if (r !== 'ok') return;
      }
      const s = U.clone(t.sample);
      ['ngay_qd', 'tu_ngay', 'ngay_cv_den', 'ngay_qd_thoi', 'ttr_ngay'].forEach(function (k) { if (t.fields.some(function (f) { return f.key === k; }) && !s[k]) s[k] = U.todayISO(); });
      if (t.fields.some(function (f) { return f.key === 'den_ngay'; }) && !s.den_ngay) { const x = new Date(); x.setDate(x.getDate() + 2); s.den_ngay = U.toISO(x); }
      if (t.fields.some(function (f) { return f.key === 'ngay_tap'; })) { const x = new Date(); x.setDate(x.getDate() + ((7 - x.getDay()) % 7 || 7)); s.ngay_tap = [U.toISO(x)]; }
      st.work[t.id] = Object.assign(ensureDefaults(t, {}), s);
      persistWork(); renderAll();
      toast('Đã điền dữ liệu mẫu — nhớ thay bằng thông tin thật.');
    });
    $('#btn-clear').addEventListener('click', async function () {
      const r = await dialog('<h3>Làm mới biểu mẫu?</h3><p>Xoá toàn bộ thông tin đang nhập của biểu mẫu <b>' + U.esc(tpl().code) + '</b>. Bản nháp đã lưu không bị ảnh hưởng.</p>', [{ label: 'Huỷ', value: 'cancel' }, { label: 'Làm mới', value: 'ok', danger: true }]);
      if (r !== 'ok') return;
      st.work[tpl().id] = {}; st.currentDraftId = null; persistWork(); renderAll();
    });

    $('#clean').addEventListener('change', function (e) { st.clean = e.target.checked; U.store.set('clean', st.clean); schedulePreview(); });
    $('#btn-docx').addEventListener('click', exportDocx);
    $('#btn-print').addEventListener('click', printDoc);
    $('#btn-save').addEventListener('click', saveDraft);
    $('#zoom-in').addEventListener('click', function () { st.zoom = Math.min(1.6, Math.round(((st.zoom === 'fit' ? st.lastScale : st.zoom) + 0.1) * 10) / 10); fitZoom(); });
    $('#zoom-out').addEventListener('click', function () { st.zoom = Math.max(0.3, Math.round(((st.zoom === 'fit' ? st.lastScale : st.zoom) - 0.1) * 10) / 10); fitZoom(); });
    $('#zoom-val').addEventListener('click', function () { st.zoom = 'fit'; fitZoom(); });
    window.addEventListener('resize', function () { clearTimeout(st.rz); st.rz = setTimeout(fitZoom, 100); });

    // Phím tắt
    document.addEventListener('keydown', function (e) {
      if (!HLV && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); if (!$('#view-draft').hidden) saveDraft(); }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'p' && !$('#view-draft').hidden) { e.preventDefault(); printDoc(); }
    });

    // Biểu mẫu
    $('#forms-search').addEventListener('input', renderFormsView);
    $('#forms-cat').addEventListener('change', renderFormsView);
    $('#btn-add-custom').addEventListener('click', function () { customDialog(null); });
    $('#forms-grid').addEventListener('click', async function (e) {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.use) { switchTemplate(b.dataset.use); selectTab('draft'); }
      if (b.dataset.guide) downloadBlank(b.dataset.guide);
      if (b.dataset.orig) {
        const t = getTpl(b.dataset.orig);
        try {
          const res = await fetch(t.original);
          if (!res.ok) throw new Error('HTTP ' + res.status);
          U.download(await res.blob(), safeName(t.code + ' - ' + t.title) + '.docx');
        } catch (e) { toast('Không tải được file gốc (' + e.message + ').', true); }
      }
      const c = st.customs.find(function (x) { return x.id === (b.dataset.cdl || b.dataset.crep || b.dataset.cedit || b.dataset.cdel); });
      if (!c) return;
      if (b.dataset.cdl) { const blob = await U.files.get(c.fileKey); if (blob) U.download(blob, c.fileName || (safeName(c.title) + '.docx')); else toast('Không tìm thấy file.', true); }
      if (b.dataset.crep) replaceCustomFile(c);
      if (b.dataset.cedit) customDialog(c);
      if (b.dataset.cdel) {
        const r = await dialog('<h3>Xoá biểu mẫu?</h3><p>Xoá “' + U.esc(c.code + ' ' + c.title) + '” khỏi máy này. Không thể hoàn tác.</p>', [{ label: 'Huỷ', value: 'cancel' }, { label: 'Xoá', value: 'ok', danger: true }]);
        if (r !== 'ok') return;
        st.customs = st.customs.filter(function (x) { return x !== c; });
        U.store.set('customs', st.customs);
        try { await U.files.del(c.fileKey); await U.files.del(c.fileKey + '_prev'); } catch (er) { /* bỏ qua */ }
        if (st.tplId === c.id) { st.tplId = BUILTIN[0].id; renderAll(); }
        renderFormsView();
      }
    });

    // Danh bạ
    $('#ct-search').addEventListener('input', function () {
      const q = U.fold($('#ct-search').value);
      if (q && st.ctCat !== 'tinh') {
        // tự chuyển sang nhóm có kết quả nếu nhóm hiện tại không có
        const has = ctItems(st.ctCat).some(function (x) { return U.fold(x.text).indexOf(q) >= 0; });
        if (!has) { const alt = CT_CATS.find(function (c) { return c.id === 'tinh' ? DATA.tinhThanh.some(function (t) { return U.fold([t.ten, t.so].concat(t.diaBanCu).join(' ')).indexOf(q) >= 0; }) : ctItems(c.id).some(function (x) { return U.fold(x.text).indexOf(q) >= 0; }); }); if (alt) st.ctCat = alt.id; }
      }
      renderContacts();
    });
    $('#ct-cats').addEventListener('click', function (e) { const b = e.target.closest('[data-cat]'); if (b) { st.ctCat = b.dataset.cat; renderContacts(); } });
    $('#ct-list').addEventListener('click', async function (e) {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.copy) { const ok = await U.copyText(b.dataset.copy); toast(ok ? 'Đã sao chép: ' + b.dataset.copy : 'Không sao chép được', !ok); }
      if (b.dataset.ctdel) { st.extras = st.extras.filter(function (x) { return x.id !== b.dataset.ctdel; }); U.store.set('contacts', st.extras); renderDatalists(); renderContacts(); }
    });
    $('#btn-add-contact').addEventListener('click', addContact);
    $('#btn-help').addEventListener('click', showHelp);
    $('#btn-batch').addEventListener('click', function () { window.QLHL_BATCH.open(window.QLHL_APP); });
    $('#btn-qd').addEventListener('click', function () { window.QLHL_QD.open(window.QLHL_APP); });
    $('#btn-file').addEventListener('click', function () { window.QLHL_FILEIMPORT.open(window.QLHL_APP); });
    $$('#btn-khhl, #btn-khhl-forms').forEach(function (b) { b.addEventListener('click', function () { window.QLHL_KHHL.open(window.QLHL_APP); }); });
    $('#dlg').addEventListener('change', function (e) {
      if (e.target.id === 'c-file') { const n = $('#c-multi-note'); if (n) n.hidden = e.target.files.length < 2; }
    });
    // Kéo-thả file Word vào tab Biểu mẫu
    const fv = $('#view-forms');
    if (!HLV) ['dragenter', 'dragover'].forEach(function (ev) { fv.addEventListener(ev, function (e) { e.preventDefault(); fv.classList.add('dropping'); }); });
    if (!HLV) ['dragleave', 'drop'].forEach(function (ev) { fv.addEventListener(ev, function (e) { e.preventDefault(); if (ev === 'drop' || e.target === fv) fv.classList.remove('dropping'); }); });
    if (!HLV) fv.addEventListener('drop', function (e) { const fs = e.dataTransfer && e.dataTransfer.files; if (fs && fs.length) addCustomFiles(fs, { category: 'Khác' }); });

    // Bản nháp
    if ($('#view-drafts')) $('#view-drafts').addEventListener('click', async function (e) {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.open) { const x = st.drafts.find(function (y) { return y.id === b.dataset.open; }); if (x) { openData(x.tplId, x.data, x.id); toast('Đã mở bản nháp “' + x.name + '”.'); } }
      if (b.dataset.dup) { const x = st.drafts.find(function (y) { return y.id === b.dataset.dup; }); if (x) { const c = U.clone(x); c.id = U.uid('d'); c.name = x.name + ' (bản sao)'; c.updatedAt = U.nowStamp(); st.drafts.unshift(c); U.store.set('drafts', st.drafts); renderDraftsView(); } }
      if (b.id === 'btn-stats') { openStats(); return; }
      if (b.id === 'btn-hist-reload') { flushStats(); loadSharedHistory(); return; }
      if (b.dataset.sdel != null && b.dataset.sdel !== undefined && st.adminPw) {
        const r0 = (sharedHist && sharedHist.recs || [])[+b.dataset.sdel]; if (!r0 || !r0.id) return;
        const ok = await dialog('<h3>Xoá lượt này khỏi lịch sử chung?</h3><p>' + U.esc(fmtVN(r0.t) + ' — ' + (r0.s || '') + ' — ' + (r0.f || r0.ti || r0.m || '')) + '</p><p class="muted">Không khôi phục được.</p>', [{ label: 'Huỷ', value: 'cancel' }, { label: 'Xoá', value: 'ok', danger: true }]);
        if (ok !== 'ok') return;
        try {
          const r = await fetch(STATS_API, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-admin-password': st.adminPw }, body: JSON.stringify({ action: 'delete', ids: [r0.id] }) });
          const j = await r.json().catch(function () { return {}; });
          if (!r.ok || !j.ok) throw new Error(j.error || 'Không xoá được.');
          sharedHist.recs = sharedHist.recs.filter(function (x) { return x !== r0; }); sharedHist.total = Math.max(0, (sharedHist.total || 1) - 1);
          renderSharedHistory(); toast('Đã xoá.');
        } catch (e) { toast(e.message, true); }
        return;
      }
      if ((b.dataset.del || b.dataset.hdel || b.id === 'btn-clear-history') && !canDelete()) { toast('Chỉ quản trị viên được xoá. Đăng nhập quản trị ở tab Cài đặt.', true); return; }
      if (b.dataset.del) {
        const x = st.drafts.find(function (y) { return y.id === b.dataset.del; });
        const r = await dialog('<h3>Xoá bản nháp?</h3><p>“' + U.esc(x.name) + '”</p>', [{ label: 'Huỷ', value: 'cancel' }, { label: 'Xoá', value: 'ok', danger: true }]);
        if (r !== 'ok') return;
        st.drafts = st.drafts.filter(function (y) { return y !== x; }); U.store.set('drafts', st.drafts);
        if (st.currentDraftId === x.id) st.currentDraftId = null;
        renderDraftsView();
      }
      if (b.dataset.hopen) { const x = st.history.find(function (y) { return y.id === b.dataset.hopen; }); if (x) { openData(x.tplId, x.data, null); toast('Đã mở lại dữ liệu của văn bản đã xuất.'); } }
      if (b.dataset.hdel) {
        const x = st.history.find(function (y) { return y.id === b.dataset.hdel; }); if (!x) return;
        const ok = await dialog('<h3>Xoá dòng lịch sử này?</h3><p>' + U.esc(x.at + ' — ' + x.file) + '</p>', [{ label: 'Huỷ', value: 'cancel' }, { label: 'Xoá', value: 'ok', danger: true }]);
        if (ok !== 'ok') return;
        st.history = st.history.filter(function (y) { return y !== x; }); U.store.set('history', st.history); renderDraftsView();
        return;
      }
      if (b.id === 'btn-clear-history') {
        const r = await dialog('<h3>Xoá toàn bộ lịch sử xuất văn bản?</h3>', [{ label: 'Huỷ', value: 'cancel' }, { label: 'Xoá', value: 'ok', danger: true }]);
        if (r === 'ok') { st.history = []; U.store.set('history', st.history); renderDraftsView(); }
      }
    });
    $('#btn-backup').addEventListener('click', backup);
    $('#restore-file').addEventListener('change', function (e) { const f = e.target.files[0]; if (f) restore(f); e.target.value = ''; });

    // Cài đặt
    $('#settings-form').addEventListener('input', function (e) {
      const k = e.target.dataset.s; if (!k) return;
      if (k !== 'theme' && !canEdit()) return;
      sSet(k, e.target.value);
      U.store.set('settings', st.settings);
      if (k === 'theme') { U.store.set('theme', e.target.value); applyTheme(); }
      else if (st.central && !st.dirty) { st.dirty = true; renderSettings(); const el = $('#settings-form [data-s="' + k + '"]'); if (el) { el.focus(); try { const n = el.value.length; el.setSelectionRange(n, n); } catch (er) { /* bỏ qua */ } } }
      if (k === 'bans') renderDatalists();
      schedulePreview();
    });
    $('#settings-form').addEventListener('click', function (e) {
      const b = e.target.closest('[data-adm]'); if (!b) return;
      if (b.dataset.adm === 'login') adminLogin();
      if (b.dataset.adm === 'logout') adminLogout();
      if (b.dataset.adm === 'save') saveCentral();
    });
    window.addEventListener('beforeunload', function (e) { if (st.dirty && st.adminPw) { e.preventDefault(); e.returnValue = ''; } });
    $('#btn-reset-settings').addEventListener('click', async function () {
      if (!canEdit()) return;
      const r = await dialog('<h3>Khôi phục cài đặt mặc định?</h3>', [{ label: 'Huỷ', value: 'cancel' }, { label: 'Khôi phục', value: 'ok', danger: true }]);
      if (r !== 'ok') return;
      st.settings = mergeSettings(null); U.store.set('settings', st.settings); if (st.central) st.dirty = true; applyTheme(); renderSettings(); renderDatalists(); schedulePreview();
      toast('Đã khôi phục cài đặt mặc định.');
    });

    window.addEventListener('afterprint', function () { $('#print-root').innerHTML = ''; });
  }

  /* ================= KHỞI ĐỘNG ================= */
  function init() {
    if (!getTpl(st.tplId)) st.tplId = BUILTIN[0].id;
    applyTheme();
    renderDatalists();
    bind();
    renderAll();
    renderFormsView();
    renderDraftsView();
    const h = (location.hash || '').slice(1);
    selectTab((HLV ? ['draft', 'forms', 'stats', 'settings'] : ['draft', 'forms', 'contacts', 'drafts', 'settings']).indexOf(h) >= 0 ? h : 'forms');
    loadCentral();
    setTimeout(flushStats, 3000);
    if (!window.docx) toast('Không tải được thư viện xuất Word. Kiểm tra thư mục vendor/.', true);
  }
  // Cho phép kiểm thử tự động
  // Phông chữ tải xong thì chia trang lại cho chính xác
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { schedulePreview(); });
  window.QLHL_APP = { afterImport: function () { autoRecipients(tpl(), data(), null); persistWork(); renderForm(); schedulePreview(); }, st: st, getTpl: getTpl, dialog: dialog, toast: toast, ensureDefaults: ensureDefaults, safeName: safeName, addHistory: addHistory, switchTemplate: switchTemplate, buildDoc: buildDoc, data: data, filled: filled, missingFields: missingFields, computeChecks: computeChecks, M: M, soFromUnit: soFromUnit, selectTab: selectTab, focusMissing: focusMissing };
  void H;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
