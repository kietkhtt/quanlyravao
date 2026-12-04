/* Kiểm thử QUY TẮC ĐƯỜNG KẺ cho toàn bộ biểu mẫu (chạy trước mỗi lần cập nhật phần mềm).
   Cách chạy (máy có Node.js + Playwright):  node tests/duong-ke.test.js
   Với từng biểu mẫu (dữ liệu mẫu, bản chính thức và bản hướng dẫn):
   - File Word: số shape đường kẻ = số đường kẻ quy định; mỗi shape dài > 0; không còn đoạn giữ chỗ.
   - Bản xem trước / bản in: đủ số đường kẻ, mỗi đường có độ dài và nét kẻ thấy được (kể cả khi in). */
const path = require('path');
const { chromium } = require('playwright');

const INDEX = 'file://' + path.resolve(__dirname, '..', 'index.html') + '#draft';

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1300, height: 1000 } });
  const errors = [];
  page.on('pageerror', e => errors.push('Lỗi trang: ' + e.message));
  await page.goto(INDEX);
  await page.waitForTimeout(800);
  const ids = await page.evaluate(() => window.QLHL_TEMPLATES.map(t => t.id));
  let fail = 0;
  for (const id of ids) {
    const r = await page.evaluate(async (id) => {
      const A = window.QLHL_APP, M = A.M;
      A.st.work = {};
      A.switchTemplate(id);
      const t = A.getTpl(id);
      Object.assign(A.data(), JSON.parse(JSON.stringify(t.sample || {})), { nguoi_soan: 'Kiểm thử' });
      A.switchTemplate(id);
      await new Promise(res => setTimeout(res, 300));
      const out = [];
      for (const clean of [true, false]) {
        const doc = A.buildDoc();
        const exp = M.expectedRules(doc);
        const fit = window.PAGINATE.render(doc, clean, M).level;
        let shapes = -1, msg = '';
        try {
          const blob = await M.toDocx(doc, { clean, fit });
          const zip = new window.PizZip(await blob.arrayBuffer());
          const xml = zip.file('word/document.xml').asText();
          shapes = (xml.match(/<a:prstGeom prst="line">/g) || []).length;
          if (/<wp:extent cx="0"/.test(xml)) msg = 'có shape dài 0';
        } catch (e) { msg = e.message; }
        out.push({ clean, exp, shapes, msg });
      }
      const html = M.checkRulesHTML(document.getElementById('pages'), A.buildDoc());
      return { out, html };
    }, id);
    const bad = r.out.filter(x => x.msg || x.shapes !== x.exp);
    const ok = !bad.length && !r.html;
    if (!ok) fail++;
    console.log((ok ? 'ĐẠT ' : 'LỖI ') + id.padEnd(5) + ' | Word: ' + r.out.map(x => (x.clean ? 'chính thức ' : 'hướng dẫn ') + x.shapes + '/' + x.exp + (x.msg ? ' (' + x.msg + ')' : '')).join(', ') + ' | Bản in: ' + (r.html || 'đủ đường kẻ'));
  }
  // Bản in thật: giả lập chế độ in, đường kẻ vẫn có nét
  const printOk = await page.evaluate(() => {
    const el = document.querySelector('#pages .d-rule');
    return !!el && parseFloat(getComputedStyle(el).borderTopWidth) > 0;
  });
  await page.emulateMedia({ media: 'print' });
  const printOk2 = await page.evaluate(() => Array.from(document.querySelectorAll('.d-rule')).every(el => getComputedStyle(el).borderTopStyle === 'solid'));
  console.log('Chế độ in: ' + (printOk && printOk2 ? 'ĐẠT' : 'LỖI'));
  if (!printOk || !printOk2) fail++;
  if (errors.length) { console.log(errors.join('\n')); fail++; }
  console.log(fail ? '==> CÓ ' + fail + ' LỖI — không được cập nhật phần mềm.' : '==> TẤT CẢ ĐẠT quy tắc đường kẻ.');
  await browser.close();
  process.exit(fail ? 1 : 0);
})();
