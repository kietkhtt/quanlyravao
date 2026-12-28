/* Phiên bản dành cho Huấn luyện viên:
   - chỉ giữ các biểu mẫu do HLV, VĐV / Ban huấn luyện lập (M01–M04, M06–M09, M12, M13, M17–M28);
   - "Việc cần làm" trên Trang chủ: HLV chọn theo công việc, phần mềm tự chọn đúng mã mẫu;
   - Hồ sơ HLV (họ tên, đội, nơi tập huấn, QĐ tập huấn, danh sách đội) tự điền vào mọi mẫu. */
(function () {
  'use strict';
  const U = window.U;
  const ALL = window.QLHL_TEMPLATES || [];
  const KEEP = ['M03', 'M04', 'M02', 'M01', 'M06', 'M12', 'M09', 'M07', 'M08', 'M13',
    'M17', 'M18', 'M19', 'M26', 'M20', 'M21', 'M22', 'M23', 'M24', 'M25', 'M27', 'M28'];
  const T = KEEP.map(function (id) { return ALL.find(function (t) { return t.id === id; }); }).filter(Boolean);
  // Đơn nghỉ phép VĐV: ô họ tên gợi ý từ danh sách VĐV trong hồ sơ đội
  T.forEach(function (t) {
    if (t.target !== 'Vận động viên') return;
    t.fields = t.fields.map(function (f) {
      return f.key === 'ho_ten' ? Object.assign({}, f, { list: 'roster-vdv', help: 'Gõ hoặc chọn VĐV từ danh sách đội (khai ở Hồ sơ đội).' }) : f;
    });
  });
  window.QLHL_TEMPLATES = T;

  /* ---------- Việc cần làm (Trang chủ) ---------- */
  // pick(profile) trả về mã mẫu đúng theo hồ sơ (nơi tập huấn)
  const TASKS = [
    {
      id: 'nghi-phep', icon: 'leave', title: 'Xin nghỉ phép',
      lead: 'Đơn nghỉ phép của HLV hoặc VĐV. Chọn theo người xin nghỉ và số ngày nghỉ:',
      choices: [
        { id: 'M03', who: 'HLV', label: 'HLV nghỉ 01 – 02 ngày', approver: 'Trưởng phòng QLHL&CTCT duyệt' },
        { id: 'M04', who: 'HLV', label: 'HLV nghỉ từ 03 ngày', approver: 'Ban Giám đốc duyệt' },
        { id: 'M02', who: 'VĐV', label: 'VĐV nghỉ 01 – 03 ngày', approver: 'Trưởng phòng QLHL&CTCT duyệt' },
        { id: 'M01', who: 'VĐV', label: 'VĐV nghỉ hơn 03 ngày', approver: 'Ban Giám đốc duyệt' }
      ],
      prep: ['Người xin nghỉ', 'Ngày nghỉ, lý do nghỉ'],
      tip: 'Nhập ngày nghỉ xong, phần mềm tự đếm số ngày và nhắc nếu cần đổi mẫu.'
    },
    {
      id: 'giao-huu', icon: 'match', title: 'Đưa đội đi thi đấu giao hữu',
      lead: 'Tờ trình xin chủ trương cho đội đi thi đấu giao hữu.',
      pick: function (p) { return p.co_so === 'ban' ? 'M12' : 'M06'; },
      approver: 'Ban Giám đốc',
      prep: ['Số, ngày QĐ tập huấn', 'Thời gian, địa điểm, phương tiện', 'Danh sách HLV, VĐV đi giao hữu'],
      tip: 'Giữ nguyên chế độ tiền lương, tiền ăn chỉ áp dụng khi đi không quá 06 ngày.'
    },
    {
      id: 'quan-sat', icon: 'eye', title: 'Đi quan sát giải',
      lead: 'Tờ trình cử HLV đi quan sát, đánh giá VĐV, phát hiện nhân tố mới.',
      pick: function (p) { return p.co_so === 'ban' ? 'M07' : 'M09'; },
      approver: 'Ban Giám đốc',
      prep: ['Tên giải, số Điều lệ giải', 'Thời gian, địa điểm', 'HLV đi quan sát'],
      tip: 'Từ 02 HLV trở lên, phần mềm tự lập trang danh sách kèm theo.'
    },
    {
      id: 'le-cn', icon: 'calendar', title: 'Tập luyện ngày Lễ, Chủ nhật',
      lead: 'Tờ trình xin tập luyện và hưởng chấm công ngày Lễ, Chủ nhật để chuẩn bị giải.',
      id1: 'M08', approver: 'Ban Giám đốc',
      prep: ['Số, ngày QĐ cử đội tham dự giải', 'Các ngày tập', 'Danh sách HLV, VĐV', 'Giáo án (nộp kèm, tự chuẩn bị)'],
      tip: 'Phần mềm cảnh báo nếu ngày đã chọn không phải Chủ nhật.'
    },
    {
      id: 'bao-cao', icon: 'medal', title: 'Báo cáo kết quả sau giải',
      lead: 'Báo cáo kết quả cá nhân, đồng đội và đánh giá chuyên môn sau giải.',
      id1: 'M13', approver: 'Phòng QLHL&CTCT ký xác nhận',
      prep: ['Thành phần tham dự', 'Kết quả từng nội dung', 'Nhận định chuyên môn, đề xuất'],
      tip: 'Tổng số huy chương được tự cộng từ 2 bảng kết quả.'
    }
  ];

  /* ---------- Hồ sơ HLV ---------- */
  const PROFILE_KEY = 'profile';
  function profile() { return U.store.get(PROFILE_KEY, {}) || {}; }
  function saveProfile(p) { return U.store.set(PROFILE_KEY, p); }
  // Trường trong biểu mẫu <- thông tin hồ sơ (chỉ điền khi ô chưa từng được nhập)
  const MAP = {
    ho_ten: 'ho_ten', ten_hlv: 'ho_ten', nguoi_soan: 'ho_ten',
    doi_tuyen: 'doi_tuyen', so_qd: 'so_qd', ngay_qd: 'ngay_qd', th_tu: 'th_tu', th_den: 'th_den',
    co_so: 'co_so', ten_ban: 'ten_ban'
  };
  function prefill(t, d) {
    const p = profile();
    const forVdv = t.target === 'Vận động viên';
    (t.fields || []).forEach(function (f) {
      if (!f.key || d[f.key] !== undefined) return;
      if (forVdv && f.key === 'ho_ten') return; // đơn VĐV: không điền tên HLV vào ô người xin nghỉ
      const src = MAP[f.key];
      if (!src) return;
      const v = p[src];
      if (v == null || v === '') return;
      if (f.key === 'ten_ban' && p.co_so !== 'ban') return;
      d[f.key] = v;
    });
    return d;
  }
  function roster() { return (profile().roster || []).filter(function (r) { return r && String(r.ho_ten || '').trim(); }); }
  function isCoachRole(s) { return /hlv|huấn luyện|huan luyen/i.test(String(s || '')); }

  window.HLV = { TASKS: TASKS, profile: profile, saveProfile: saveProfile, prefill: prefill, roster: roster, isCoachRole: isCoachRole };
})();
