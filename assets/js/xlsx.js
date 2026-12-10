/* Đọc / ghi Excel (.xlsx) tối giản, dùng PizZip — không cần thư viện ngoài.
   - XLSX.write(sheets) -> Blob .xlsx  (sheets: [{name, rows:[[...]], widths:[...], header:true, freeze:true}])
   - XLSX.read(arrayBuffer) -> mảng dòng (mỗi dòng là mảng ô) của sheet đầu tiên; ô ngày trả về {date: Date}. */
(function () {
  'use strict';
  const X = {};

  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
  }
  function colName(i) { let s = ''; i++; while (i > 0) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; }
  function colIndex(ref) { const m = /^([A-Z]+)/.exec(ref); let n = 0; for (const ch of m[1]) n = n * 26 + (ch.charCodeAt(0) - 64); return n - 1; }

  X.write = function (sheets) {
    const zip = new window.PizZip();
    zip.file('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
      sheets.map(function (s, i) { return '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'; }).join('') + '</Types>');
    zip.file('_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>');
    zip.file('xl/workbook.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>' +
      sheets.map(function (s, i) { return '<sheet name="' + esc(s.name) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>'; }).join('') + '</sheets></workbook>');
    zip.file('xl/_rels/workbook.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      sheets.map(function (s, i) { return '<Relationship Id="rId' + (i + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>'; }).join('') +
      '<Relationship Id="rId' + (sheets.length + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>');
    // 0: thường; 1: tiêu đề đậm, viền, xuống dòng; 2: ô có viền, định dạng văn bản (@); 3: chữ đậm
    zip.file('xl/styles.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
      '<fonts count="2"><font><sz val="12"/><name val="Times New Roman"/></font><font><b/><sz val="12"/><name val="Times New Roman"/></font></fonts>' +
      '<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>' +
      '<borders count="2"><border/><border><left style="thin"/><right style="thin"/><top style="thin"/><bottom style="thin"/></border></borders>' +
      '<cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="4"><xf/>' +
      '<xf fontId="1" borderId="1" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>' +
      '<xf numFmtId="49" borderId="1" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>' +
      '<xf fontId="1" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>');
    sheets.forEach(function (s, i) {
      const rows = s.rows.map(function (row, r) {
        const style = (s.header && r === 0) ? 1 : (s.boldRows && s.boldRows.indexOf(r) >= 0 ? 3 : (s.grid ? 2 : 0));
        return '<row r="' + (r + 1) + '">' + row.map(function (v, c) {
          return '<c r="' + colName(c) + (r + 1) + '" s="' + style + '" t="inlineStr"><is><t xml:space="preserve">' + esc(v) + '</t></is></c>';
        }).join('') + '</row>';
      });
      // thêm sẵn dòng trống có viền/định dạng văn bản để nhập
      if (s.grid && s.blankRows) {
        const n = s.rows[0].length;
        for (let r = s.rows.length; r < s.rows.length + s.blankRows; r++) {
          let cells = '';
          for (let c = 0; c < n; c++) cells += '<c r="' + colName(c) + (r + 1) + '" s="2"/>';
          rows.push('<row r="' + (r + 1) + '">' + cells + '</row>');
        }
      }
      const cols = s.widths ? '<cols>' + s.widths.map(function (w, c) { return '<col min="' + (c + 1) + '" max="' + (c + 1) + '" width="' + w + '" customWidth="1"' + (s.grid ? ' style="2"' : '') + '/>'; }).join('') + '</cols>' : '';
      const views = s.freeze ? '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>' : '';
      zip.file('xl/worksheets/sheet' + (i + 1) + '.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' + views + cols + '<sheetData>' + rows.join('') + '</sheetData></worksheet>');
    });
    return zip.generate({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  };

  function parseXml(text) { return new DOMParser().parseFromString(text, 'application/xml'); }
  function byTag(node, tag) { return Array.prototype.slice.call(node.getElementsByTagNameNS('*', tag)); }
  function textOf(node) { return byTag(node, 't').map(function (t) { return t.textContent; }).join(''); }

  X.read = function (buf, opt) {
    const zip = new window.PizZip(buf);
    const wbRels = zip.file('xl/_rels/workbook.xml.rels');
    const wb = zip.file('xl/workbook.xml');
    if (!wb) throw new Error('File không phải Excel .xlsx hợp lệ.');
    // sheet đầu tiên theo thứ tự trong workbook
    const first = byTag(parseXml(wb.asText()), 'sheet')[(opt && opt.index) || 0];
    let path = 'xl/worksheets/sheet1.xml';
    if (first && wbRels) {
      const rid = first.getAttribute('r:id') || first.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id');
      const rel = byTag(parseXml(wbRels.asText()), 'Relationship').find(function (r) { return r.getAttribute('Id') === rid; });
      if (rel) path = 'xl/' + rel.getAttribute('Target').replace(/^\/?xl\//, '').replace(/^\//, '');
    }
    const shared = zip.file('xl/sharedStrings.xml') ? byTag(parseXml(zip.file('xl/sharedStrings.xml').asText()), 'si').map(textOf) : [];
    // định dạng ngày theo style
    const dateStyles = {};
    if (zip.file('xl/styles.xml')) {
      const st = parseXml(zip.file('xl/styles.xml').asText());
      const custom = {};
      byTag(st, 'numFmt').forEach(function (f) { custom[f.getAttribute('numFmtId')] = f.getAttribute('formatCode') || ''; });
      const xfs = byTag(st, 'cellXfs')[0];
      if (xfs) byTag(xfs, 'xf').forEach(function (xf, i) {
        const id = +xf.getAttribute('numFmtId');
        const code = custom[id] || '';
        if ((id >= 14 && id <= 22) || (id >= 45 && id <= 47) || /[dmy]/i.test(code.replace(/"[^"]*"/g, '').replace(/\[[^\]]*\]/g, ''))) dateStyles[i] = true;
      });
    }
    const sheetFile = zip.file(path);
    if (!sheetFile) throw new Error('Không đọc được trang tính đầu tiên.');
    const doc = parseXml(sheetFile.asText());
    const out = [];
    byTag(doc, 'row').forEach(function (row) {
      const r = (+row.getAttribute('r') || out.length + 1) - 1;
      const arr = [];
      byTag(row, 'c').forEach(function (c) {
        const ref = c.getAttribute('r');
        const ci = ref ? colIndex(ref) : arr.length;
        const t = c.getAttribute('t'), s = +c.getAttribute('s');
        const vEl = byTag(c, 'v')[0];
        let val = '';
        if (t === 's') val = shared[+(vEl && vEl.textContent)] || '';
        else if (t === 'inlineStr') val = textOf(c);
        else if (t === 'b') val = vEl && vEl.textContent === '1' ? 'TRUE' : 'FALSE';
        else if (vEl) {
          val = vEl.textContent;
          if (t !== 'str' && t !== 'e' && dateStyles[s] && !isNaN(+val)) {
            const ms = Math.round((+val - 25569) * 86400000);
            const d = new Date(ms);
            val = { date: new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) };
          }
        }
        arr[ci] = val;
      });
      out[r] = arr;
    });
    return out.map(function (r) { return r || []; });
  };

  // Đọc mọi trang tính: [{name, rows}]
  X.readAll = function (buf) {
    const zip = new window.PizZip(buf);
    const wb = zip.file('xl/workbook.xml');
    if (!wb) throw new Error('File không phải Excel .xlsx hợp lệ.');
    return byTag(parseXml(wb.asText()), 'sheet').map(function (sh, i) {
      let rows = [];
      try { rows = X.read(buf, { index: i }); } catch (e) { rows = []; }
      return { name: sh.getAttribute('name') || ('Sheet' + (i + 1)), rows: rows };
    });
  };

  // Đọc CSV (dấu phẩy hoặc chấm phẩy, có ngoặc kép)
  X.readCSV = function (text) {
    text = text.replace(/^﻿/, '');
    const firstLine = text.split(/\r?\n/)[0] || '';
    const sep = (firstLine.split(';').length > firstLine.split(',').length) ? ';' : (firstLine.indexOf('\t') >= 0 ? '\t' : ',');
    const rows = []; let row = [], cur = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (q) { if (ch === '"') { if (text[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; }
      else if (ch === '"') q = true;
      else if (ch === sep) { row.push(cur); cur = ''; }
      else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cur); rows.push(row); row = []; cur = ''; }
      else cur += ch;
    }
    if (cur || row.length) { row.push(cur); rows.push(row); }
    return rows;
  };

  window.XLSX_LITE = X;
})();
