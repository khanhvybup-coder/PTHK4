const path = require('path');

const maxFileBytes = 4 * 1024 * 1024;
const maxImportRows = 200;
const allowedExtensions = new Set(['.xlsx', '.xls', '.docx', '.doc', '.pdf', '.csv', '.tsv', '.txt']);

function plainText(html) {
  return String(html || '')
    .replace(/<br\s*\/?\s*>/gi, ' ')
    .replace(/<[^>]*>/g, '')
    .replace(/&(#x[0-9a-f]+|#[0-9]+|amp|lt|gt|quot|apos|nbsp);/gi, (_match, entity) => {
      const known = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
      const lower = entity.toLowerCase();
      if (known[lower]) return known[lower];
      const code = lower.startsWith('#x') ? parseInt(lower.slice(2), 16) : parseInt(lower.slice(1), 10);
      return Number.isInteger(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '';
    })
    .replace(/\s+/g, ' ')
    .trim();
}

function textRows(text, extension) {
  const Papa = require('papaparse');
  const normalized = String(text || '').replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  const lines = normalized.split('\n').filter((line) => line.trim());
  if (!lines.length) return [];
  const first = lines[0];
  const delimiter = extension === '.tsv' ? '\t' : ['\t', ';', '|', ','].find((candidate) => first.includes(candidate));
  if (delimiter) {
    const parsed = Papa.parse(normalized, { delimiter, skipEmptyLines: 'greedy' });
    if (parsed.errors.length) throw new Error(`Tệp có dòng CSV không hợp lệ: ${parsed.errors[0].message}`);
    return parsed.data;
  }
  return lines.map((line) => line.split(/\s{2,}/).map((cell) => cell.trim()));
}

function normalizeHeader(value) {
  return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/gi, 'd').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

function headerColumn(value) {
  const text = normalizeHeader(value);
  if (/^(stt|so thu tu|ma|ma phuong tien|ma thiet bi)$/.test(text)) return 'ignore';
  if (/^(phuong tien|thiet bi|ten phuong tien|ten thiet bi|ten tai san)$/.test(text)) return 'name';
  if (/^(loai phuong tien|loai thiet bi|nhom phuong tien|nhom thiet bi|phan loai)$/.test(text)) return 'category';
  if (/^(model hang san xuat xuat xu|model hang sx xuat xu|thong so model hang san xuat xuat xu)$/.test(text)) return 'model';
  if (/^(model|hang san xuat|hang sx|xuat xu|nguon goc)$/.test(text)) return 'modelPart';
  if (/^(phong|phong thuc hanh|vi tri|dia diem)$/.test(text)) return 'room';
  if (/^(tong|so luong|so luong tong|tong so luong|sl|so luong hien co)$/.test(text)) return 'qty';
  if (/^(tinh trang|trang thai|tinh trang phuong tien)$/.test(text)) return 'status';
  return '';
}

function rowsFromMatrix(matrix, sheetName = '', { skipWithoutHeader = false } = {}) {
  const nonEmpty = matrix.map((cells, index) => ({ cells: Array.isArray(cells) ? cells.map((value) => String(value ?? '').trim()) : [], sourceRow: index + 1 }))
    .filter((row) => row.cells.some(Boolean));
  if (!nonEmpty.length) return [];
  const headerIndex = nonEmpty.findIndex((row) => {
    const keys = row.cells.map(headerColumn);
    return keys.includes('name') && (keys.includes('model') || keys.includes('modelPart')) && keys.includes('room') && keys.includes('qty') && keys.includes('status');
  });
  if (headerIndex < 0) {
    if (skipWithoutHeader) return [];
    throw new Error(`${sheetName || 'Tệp'} cần có hàng tiêu đề: Phương tiện, Model/Hãng sản xuất/Xuất xứ, Phòng, Tổng, Tình trạng.`);
  }
  const headers = nonEmpty[headerIndex].cells.map(headerColumn);
  const dataRows = nonEmpty.slice(headerIndex + 1);
  return dataRows.map(({ cells, sourceRow }) => {
    const value = (key) => cells[headers.indexOf(key)] || '';
    const modelParts = headers.flatMap((key, index) => key === 'modelPart' && cells[index] ? [cells[index]] : []);
    return {
      sourceRow,
      sheetName,
      name: value('name'),
      category: value('category'),
      model: value('model') || modelParts.join(' - '),
      room: value('room'),
      qty: value('qty'),
      status: value('status')
    };
  }).filter((row) => row.name || row.category || row.model || row.room || row.qty || row.status);
}

async function parseEquipmentFile(buffer, filename) {
  if (!Buffer.isBuffer(buffer) || !buffer.length) throw new Error('Tệp tải lên rỗng.');
  if (buffer.length > maxFileBytes) throw new Error('Tệp không được vượt quá 4 MB.');
  const extension = path.extname(String(filename || '').toLowerCase());
  if (!allowedExtensions.has(extension)) throw new Error('Chỉ hỗ trợ Excel (.xlsx, .xls), Word (.docx, .doc), PDF có văn bản, CSV và TXT.');
  let rows = [];
  if (extension === '.xlsx' || extension === '.xls') {
    const XLSX = require('@e965/xlsx');
    const workbook = XLSX.read(buffer, { type: 'buffer', cellText: true, cellDates: false });
    for (const sheetName of workbook.SheetNames) {
      const matrix = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName], { header: 1, blankrows: false, defval: '' });
      if (matrix.length) rows.push(...rowsFromMatrix(matrix, sheetName, { skipWithoutHeader: true }));
    }
  } else if (extension === '.docx') {
    const mammoth = require('mammoth');
    const { value } = await mammoth.convertToHtml({ buffer });
    const tables = [...value.matchAll(/<table\b[^>]*>([\s\S]*?)<\/table>/gi)];
    if (tables.length) {
      for (const [index, table] of tables.entries()) {
        const matrix = [...table[1].matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)]
          .map((row) => [...row[1].matchAll(/<(?:td|th)\b[^>]*>([\s\S]*?)<\/(?:td|th)>/gi)].map((cell) => plainText(cell[1])));
        if (matrix.length) rows.push(...rowsFromMatrix(matrix, `Bảng ${index + 1}`, { skipWithoutHeader: true }));
      }
    } else {
      const raw = await mammoth.extractRawText({ buffer });
      rows = rowsFromMatrix(textRows(raw.value, '.txt'), 'Văn bản');
    }
  } else if (extension === '.doc') {
    const WordExtractor = require('word-extractor');
    const doc = await new WordExtractor().extract(buffer);
    rows = rowsFromMatrix(textRows(doc.getBody(), '.txt'), 'Word');
  } else if (extension === '.pdf') {
    const pdf = require('pdf-parse');
    const extracted = await pdf(buffer, {
      pagerender: async (page) => {
        const content = await page.getTextContent({ normalizeWhitespace: true });
        const lines = [];
        for (const item of content.items) {
          if (!item.str?.trim()) continue;
          const x = Number(item.transform?.[4]) || 0;
          const y = Number(item.transform?.[5]) || 0;
          let line = lines.find((entry) => Math.abs(entry.y - y) < 2);
          if (!line) { line = { y, items: [] }; lines.push(line); }
          line.items.push({ x, end: x + (Number(item.width) || 0), text: item.str.trim() });
        }
        return lines.sort((a, b) => b.y - a.y).map((line) => {
          let end = null;
          return line.items.sort((a, b) => a.x - b.x).map((item) => {
            const separator = end == null ? '' : item.x - end > 12 ? '\t' : ' ';
            end = item.end;
            return separator + item.text;
          }).join('');
        }).join('\n');
      }
    });
    if (!extracted.text?.trim()) throw new Error('PDF không có lớp chữ để đọc. Hãy xuất PDF có văn bản hoặc dùng Excel/Word.');
    rows = rowsFromMatrix(textRows(extracted.text, '.tsv'), 'PDF');
  } else {
    rows = rowsFromMatrix(textRows(buffer.toString('utf8'), extension), 'Văn bản');
  }
  if (!rows.length) throw new Error('Không tìm thấy bảng có các cột Phương tiện, Model/Hãng sản xuất/Xuất xứ, Phòng, Tổng và Tình trạng.');
  if (rows.length > maxImportRows) throw new Error(`Tệp có ${rows.length} dòng. Mỗi lần chỉ nhập tối đa ${maxImportRows} dòng.`);
  return { filename: path.basename(filename), rows };
}

module.exports = { parseEquipmentFile, rowsFromMatrix, maxFileBytes, maxImportRows };
