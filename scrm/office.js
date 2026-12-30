// Package the simulated reports locally as Office Open XML. Store each ZIP
// entry uncompressed so the demo can run offline without a ZIP dependency.
function archive(files) {
  const encoder = new TextEncoder();
  const parts = [];
  const directory = [];
  let offset = 0;
  function header(size, signature) {
    const view = new DataView(new ArrayBuffer(size));
    view.setUint32(0, signature, true);
    return view;
  }
  for (const [path, xml] of Object.entries(files)) {
    const name = encoder.encode(path);
    const bytes = encoder.encode(xml);
    let crc = -1;
    for (const byte of bytes) {
      crc ^= byte;
      for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
    const local = header(30, 0x04034b50);
    local.setUint16(4, 20, true);
    local.setUint16(12, 0x5821, true);
    local.setUint32(14, ~crc, true);
    local.setUint32(18, bytes.length, true);
    local.setUint32(22, bytes.length, true);
    local.setUint16(26, name.length, true);
    parts.push(local, name, bytes);
    const entry = header(46, 0x02014b50);
    entry.setUint16(4, 20, true);
    new Uint8Array(entry.buffer,6,26).set(new Uint8Array(local.buffer,4));
    entry.setUint32(42, offset, true);
    directory.push(entry, name);
    offset += 30 + name.length + bytes.length;
  }
  const end = header(22, 0x06054b50);
  end.setUint16(8, directory.length / 2, true);
  end.setUint16(10, directory.length / 2, true);
  end.setUint32(12, directory.reduce((total,item) => total + item.byteLength, 0), true);
  end.setUint32(16, offset, true);
  return new Blob([...parts, ...directory, end]);
}

const officeNS = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const excelNS = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
function xmlText(value) {
  return String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
}
function relationships(items) {
  return '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    items.map(([type,path],i) => `<Relationship Id="rId${i+1}" Type="${officeNS}/${type}" Target="${path}"/>`).join('') +
    '</Relationships>';
}
function worksheet({widths,rows}, index) {
  const columns = widths.map((width,i) => `<col min="${i+1}" max="${i+1}" width="${width}" customWidth="1"/>`);
  const body = rows.map((row,r) => {
    const cells = row.map((value,c) => {
      const ref = String.fromCharCode(65+c) + (r+1);
      if (index !== 2 && r && !c) {
        const serial = Date.parse(value) / 86400000 + 25569;
        return `<c r="${ref}" s="${index+2}"><v>${serial}</v></c>`;
      }
      if (typeof value === 'number') return `<c r="${ref}" s="4"><v>${value}</v></c>`;
      return `<c r="${ref}" t="inlineStr" s="${!r && index !== 2 ? 1 : 0}"><is><t>${xmlText(value)}</t></is></c>`;
    });
    return `<row r="${r+1}">${cells.join('')}</row>`;
  });
  const frozen = '<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>';
  const table = '<tableParts count="1"><tablePart r:id="rId1"/></tableParts>';
  return `<worksheet xmlns="${excelNS}" xmlns:r="${officeNS}">${index === 2 ? '' : frozen}
    <cols>${columns.join('')}</cols><sheetData>${body.join('')}</sheetData>${index === 1 ? table : ''}</worksheet>`;
}

function excelFiles(sheets, add, files) {
  const entries = sheets.map((sheet,i) => {
    add('xl/worksheets/sheet' + (i+1) + '.xml', 'spreadsheetml.worksheet', worksheet(sheet,i));
    return `<sheet name="${sheet.name}" sheetId="${i+1}" r:id="rId${i+1}"/>`;
  });
  add('xl/workbook.xml','spreadsheetml.sheet.main',
    `<workbook xmlns="${excelNS}" xmlns:r="${officeNS}"><sheets>${entries.join('')}</sheets></workbook>`);
  files['xl/_rels/workbook.xml.rels'] = relationships([
    ...sheets.map((sheet,i) => ['worksheet','worksheets/sheet' + (i+1) + '.xml']), ['styles','styles.xml']
  ]);
  add('xl/styles.xml','spreadsheetml.styles', `<styleSheet xmlns="${excelNS}">
    <numFmts count="2"><numFmt numFmtId="164" formatCode="yyyy/mm/dd"/><numFmt numFmtId="165" formatCode="yyyy/m/d"/></numFmts>
    <fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><color rgb="FFFFFFFF"/><sz val="11"/><name val="Calibri"/></font></fonts>
    <fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>
    <fill><patternFill patternType="solid"><fgColor rgb="FF1F4E78"/></patternFill></fill></fills>
    <borders count="1"><border/></borders>
    <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
    <cellXfs count="5"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
      <xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFill="1" applyFont="1" applyAlignment="1"><alignment horizontal="center"/></xf>
      ${[164,165,3].map(id => '<xf numFmtId="' + id + '" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>').join('')}
    </cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`);
  const range = 'A1:E' + sheets[1].rows.length;
  const fields = sheets[1].rows[0].map((title,i) => `<tableColumn id="${i+1}" name="${title}"/>`);
  add('xl/tables/table1.xml','spreadsheetml.table', `<table xmlns="${excelNS}" id="1" name="DailyStoreGroupReach" displayName="DailyStoreGroupReach" ref="${range}" totalsRowShown="0">
    <autoFilter ref="${range}"/><tableColumns count="5">${fields.join('')}</tableColumns>
    <tableStyleInfo name="TableStyleMedium2" showRowStripes="1"/></table>`);
  files['xl/worksheets/_rels/sheet2.xml.rels'] = relationships([['table','../tables/table1.xml']]);
}

function saveOffice(data, word) {
  const files = {};
  const overrides = [];
  function add(path,type,xml) {
    files[path] = xml;
    overrides.push(`<Override PartName="/${path}" ContentType="application/vnd.openxmlformats-officedocument.${type}+xml"/>`);
  }
  if (word) {
    const paragraphs = data.paragraphs.map(text => '<w:p><w:r><w:t>' + xmlText(text) + '</w:t></w:r></w:p>');
    add('word/document.xml','wordprocessingml.document.main',
      `<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${paragraphs.join('')}</w:body></w:document>`);
  } else {
    excelFiles(data.sheets,add,files);
  }
  files['_rels/.rels'] = relationships([['officeDocument',word ? 'word/document.xml' : 'xl/workbook.xml']]);
  files['[Content_Types].xml'] = `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
    <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
    <Default Extension="xml" ContentType="application/xml"/>${overrides.join('')}</Types>`;
  const link = document.createElement('a');
  link.href = URL.createObjectURL(archive(files));
  link.download = word ? 'Customer reach.docx' : 'Daily reach.xlsx';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 5000);
}
