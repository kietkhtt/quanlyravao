/* Chia trang bản xem trước theo khổ A4 thật (giống Word):
   - đoạn văn dài được tách giữa 2 trang (giữ tối thiểu 2 dòng mỗi phía);
   - bảng danh sách tách theo hàng, lặp lại hàng tiêu đề;
   - khối ký luôn đi cùng "Trân trọng" và vài dòng nội dung cuối, không đứng một mình;
   - tự chọn mức co giãn nhẹ (khoảng cách đoạn, giãn dòng) để văn bản không thừa một trang gần trống. */
(function () {
  'use strict';
  const MM = 96 / 25.4;
  const CONTENT_H = (297 - 40) * MM; // lề trên 20 mm, lề dưới 20 mm
  const LAND_H = (210 - 40) * MM;    // trang ngang
  function contentH(page) { return page.classList.contains('land') ? LAND_H : CONTENT_H; }
  const EPS = 1.5;

  function flowKids(page) {
    return Array.prototype.filter.call(page.children, function (el) { return getComputedStyle(el).position !== 'absolute'; });
  }
  function bottomOf(el) {
    const cs = getComputedStyle(el);
    return el.offsetTop + el.offsetHeight + (parseFloat(cs.marginBottom) || 0) * 0; // phần lề dưới được phép tràn
  }
  function lineH(el) { const v = parseFloat(getComputedStyle(el).lineHeight); return isFinite(v) && v > 0 ? v : 18; }
  function isKeepNext(el) { return el && el.classList && (el.classList.contains('kn') || el.classList.contains('kn2')); }

  // Tách đoạn văn bằng 2 khung cắt: phần đầu (k dòng) ở trang trước, phần còn lại ở trang sau
  function splitPara(p, k) {
    const lh = lineH(p);
    const mb = getComputedStyle(p).marginBottom;
    const w1 = document.createElement('div');
    w1.className = 'd-split';
    w1.style.cssText = 'height:' + (k * lh) + 'px;overflow:hidden';
    const w2 = document.createElement('div');
    w2.className = 'd-split' + (p.classList.contains('kn') ? ' kn' : '');
    w2.style.cssText = 'overflow:hidden;margin-bottom:' + mb;
    const clone = p.cloneNode(true);
    clone.classList.remove('kn', 'kn2');
    clone.style.marginTop = (-k * lh) + 'px';
    clone.style.marginBottom = '0';
    p.parentNode.insertBefore(w1, p);
    p.parentNode.insertBefore(w2, p.nextSibling);
    p.style.marginBottom = '0';
    p.classList.remove('kn', 'kn2');
    w1.appendChild(p);
    w2.appendChild(clone);
    return w2;
  }
  function linesOf(p) { return Math.round(p.offsetHeight / lineH(p)); }

  // Tách bảng: các hàng từ vị trí idx chuyển sang bảng mới (lặp lại tiêu đề)
  function splitTable(tb, idx) {
    const rows = tb.tBodies[0] ? Array.prototype.slice.call(tb.tBodies[0].rows) : [];
    const nt = tb.cloneNode(false);
    if (tb.querySelector('colgroup')) nt.appendChild(tb.querySelector('colgroup').cloneNode(true));
    if (tb.tHead) nt.appendChild(tb.tHead.cloneNode(true));
    const body = document.createElement('tbody');
    rows.slice(idx).forEach(function (r) { body.appendChild(r); });
    nt.appendChild(body);
    tb.parentNode.insertBefore(nt, tb.nextSibling);
    tb.style.marginBottom = '0';
    return nt;
  }

  function newPageAfter(page) {
    const np = document.createElement('div');
    np.className = page.className.replace(/\bcont\b/, '').trim() + ' cont';
    page.parentNode.insertBefore(np, page.nextSibling);
    return np;
  }

  function paginate(root) {
    let guard = 0;
    let page = root.querySelector('.page');
    while (page && guard++ < 200) {
      const padTop = parseFloat(getComputedStyle(page).paddingTop) || 0;
      const limit = padTop + contentH(page) + EPS;
      const kids = flowKids(page);
      let ci = kids.findIndex(function (el) { return bottomOf(el) > limit; });
      if (ci < 0) { page = page.nextElementSibling; continue; }
      let el = kids[ci];
      let start = el; // phần tử đầu tiên chuyển sang trang sau
      // 1) Đoạn văn: tách theo dòng
      if (el.tagName === 'P' && el.classList.contains('d-p')) {
        const lh = lineH(el), n = linesOf(el);
        const fit = Math.floor((limit - el.offsetTop - EPS) / lh);
        if (n >= 4 && fit >= 2 && n - fit >= 2) start = splitPara(el, fit);
        else if (n >= 3 && fit >= 2 && n - fit < 2 && n - 2 >= 2) start = splitPara(el, n - 2);
      } else if (el.tagName === 'TABLE' && el.classList.contains('d-table') && el.tBodies[0]) {
        // 2) Bảng: tách theo hàng
        const rows = Array.prototype.slice.call(el.tBodies[0].rows);
        const ri = rows.findIndex(function (r) { return el.offsetTop + r.offsetTop + r.offsetHeight > limit; });
        if (ri > 0) start = splitTable(el, ri);
      }
      // 3) Giữ liền: tiêu đề, "Trân trọng", dòng ngày ký… đi cùng phần tiếp theo
      let prev = start.previousElementSibling;
      while (prev && isKeepNext(prev) && flowKids(page).indexOf(prev) > 0) {
        if (prev.tagName === 'P' && prev.classList.contains('kn2') && linesOf(prev) >= 4) { start = splitPara(prev, linesOf(prev) - 2); break; }
        start = prev; prev = start.previousElementSibling;
      }
      // Khối ký kéo theo dòng cuối của bảng ngay phía trên (không để chữ ký đứng một mình)
      if (prev && prev.classList.contains('kn-last') && prev.tBodies && prev.tBodies[0] && /d-sign/.test(start.className)) {
        const rws = prev.tBodies[0].rows;
        if (rws.length >= 2) start = splitTable(prev, rws.length - 1);
        else if (flowKids(page).indexOf(prev) > 0) start = prev;
      }
      // sau khi kéo theo bảng: tiêu đề mục ngay trên bảng cũng đi cùng
      prev = start.previousElementSibling;
      while (prev && isKeepNext(prev) && flowKids(page).indexOf(prev) > 0) { start = prev; prev = start.previousElementSibling; }
      const all = flowKids(page);
      const si = all.indexOf(start);
      if (si <= 0) { page = page.nextElementSibling; continue; } // không thể đẩy cả trang: để nguyên
      const np = newPageAfter(page);
      all.slice(si).forEach(function (x) { np.appendChild(x); });
      page = np;
    }
    return root.querySelectorAll('.page').length;
  }

  // Thống kê sau khi chia trang: số trang và độ đầy trang cuối của từng phần (giữa các ngắt trang cứng)
  function stats(root) {
    const pages = root.querySelectorAll('.page');
    return { pages: pages.length };
  }

  // Dựng HTML với mức co giãn phù hợp nhất; trả về {level, html, pages}
  function render(doc, clean, M) {
    const box = document.createElement('div');
    box.className = 'doc';
    box.style.cssText = 'position:absolute;left:-10000px;top:0;width:210mm;visibility:hidden;pointer-events:none';
    document.body.appendChild(box);
    try {
      let best = null;
      for (let lv = 0; lv < M.FIT_LEVELS; lv++) {
        box.innerHTML = M.toHTML(doc, { clean: clean, fit: lv });
        paginate(box);
        const s = stats(box);
        if (!best) best = { level: lv, pages: s.pages, html: box.innerHTML };
        else if (s.pages < best.pages) { best = { level: lv, pages: s.pages, html: box.innerHTML }; break; }
        if (lv === 0 && !hasLoose(box)) break; // trang cuối không lỏng: giữ chuẩn
      }
      return best;
    } finally { box.remove(); }
  }
  // Trang cuối của một phần chỉ có ít nội dung (dưới 40% trang) -> nên thử co giãn
  function hasLoose(root) {
    return Array.prototype.some.call(root.querySelectorAll('.page.cont'), function (p) {
      const kids = flowKids(p);
      if (!kids.length) return false;
      const used = bottomOf(kids[kids.length - 1]) - (parseFloat(getComputedStyle(p).paddingTop) || 0);
      return used < contentH(p) * 0.4;
    });
  }

  window.PAGINATE = { paginate: paginate, render: render };
})();
