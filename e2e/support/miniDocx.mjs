/**
 * A minimal `.docx` fixture, built as bytes — no dependency, no committed binary. Mirrors
 * `src-tauri/tests/fixtures_docx.rs::image_unsupported_mime`'s hand-built zip: `read_docx`
 * only opens `word/document.xml`, `word/_rels/document.xml.rels` and `word/media/*`, so
 * `[Content_Types].xml`/`_rels/.rels` are omitted on purpose.
 */

/** 1×1 PNG, same bytes as `fixtures_docx.rs::TINY_PNG`. */
const TINY_PNG = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
  0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01, 0x08, 0x02, 0x00, 0x00, 0x00, 0x90, 0x77, 0x53,
  0xde, 0x00, 0x00, 0x00, 0x0c, 0x49, 0x44, 0x41, 0x54, 0x08, 0xd7, 0x63, 0xf8, 0xcf, 0xc0, 0x00,
  0x00, 0x03, 0x01, 0x01, 0x00, 0x18, 0xdd, 0x8d, 0xb0, 0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e,
  0x44, 0xae, 0x42, 0x60, 0x82,
])

let crcTable
function crc32(buf) {
  if (crcTable === undefined) {
    crcTable = new Uint32Array(256)
    for (let n = 0; n < 256; n += 1) {
      let c = n
      for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
      crcTable[n] = c >>> 0
    }
  }
  let crc = 0xffffffff
  for (const byte of buf) crc = crcTable[(crc ^ byte) & 0xff] ^ (crc >>> 8)
  return (crc ^ 0xffffffff) >>> 0
}

/** A STORE-only (uncompressed) zip — entries: `[{ name, data: Buffer }]`. */
function buildStoreZip(entries) {
  const localParts = []
  const centralParts = []
  let offset = 0

  for (const { name, data } of entries) {
    const nameBuf = Buffer.from(name, 'utf8')
    const crc = crc32(data)

    const local = Buffer.alloc(30)
    local.writeUInt32LE(0x04034b50, 0)
    local.writeUInt16LE(20, 4)
    local.writeUInt16LE(0, 6)
    local.writeUInt16LE(0, 8)
    local.writeUInt16LE(0, 10)
    local.writeUInt16LE(0x21, 12)
    local.writeUInt32LE(crc, 14)
    local.writeUInt32LE(data.length, 18)
    local.writeUInt32LE(data.length, 22)
    local.writeUInt16LE(nameBuf.length, 26)
    local.writeUInt16LE(0, 28)
    localParts.push(local, nameBuf, data)

    const central = Buffer.alloc(46)
    central.writeUInt32LE(0x02014b50, 0)
    central.writeUInt16LE(20, 4)
    central.writeUInt16LE(20, 6)
    central.writeUInt16LE(0, 8)
    central.writeUInt16LE(0, 10)
    central.writeUInt16LE(0, 12)
    central.writeUInt16LE(0x21, 14)
    central.writeUInt32LE(crc, 16)
    central.writeUInt32LE(data.length, 20)
    central.writeUInt32LE(data.length, 24)
    central.writeUInt16LE(nameBuf.length, 28)
    central.writeUInt16LE(0, 30)
    central.writeUInt16LE(0, 32)
    central.writeUInt16LE(0, 34)
    central.writeUInt16LE(0, 36)
    central.writeUInt32LE(0, 38)
    central.writeUInt32LE(offset, 42)
    centralParts.push(central, nameBuf)

    offset += local.length + nameBuf.length + data.length
  }

  const centralStart = offset
  const centralBuf = Buffer.concat(centralParts)
  const eocd = Buffer.alloc(22)
  eocd.writeUInt32LE(0x06054b50, 0)
  eocd.writeUInt16LE(0, 4)
  eocd.writeUInt16LE(0, 6)
  eocd.writeUInt16LE(entries.length, 8)
  eocd.writeUInt16LE(entries.length, 10)
  eocd.writeUInt32LE(centralBuf.length, 12)
  eocd.writeUInt32LE(centralStart, 16)
  eocd.writeUInt16LE(0, 20)

  return Buffer.concat([...localParts, centralBuf, eocd])
}

/**
 * A `.docx` with one paragraph of text, one image-only paragraph, one paragraph of text —
 * `core::docx::read_docx` anchors the image after the first paragraph's segment (same shape
 * as `fixtures_docx.rs::image_png`, proven in `docx_contract.rs`).
 */
export function buildDocxWithImageAfterFirstParagraph(extraParagraphs = 0) {
  const extra = Array.from(
    { length: extraParagraphs },
    (_, i) => `    <w:p><w:r><w:t>Doan them ${i + 1}.</w:t></w:r></w:p>\n`,
  ).join('')
  const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"
            xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"
            xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <w:body>
    <w:p><w:r><w:t>Doan truoc anh.</w:t></w:r></w:p>
    <w:p><w:r><w:drawing><a:graphic><a:graphicData><a:blip r:embed="rId1"/></a:graphicData></a:graphic></w:drawing></w:r></w:p>
    <w:p><w:r><w:t>Doan sau anh.</w:t></w:r></w:p>
${extra}  </w:body>
</w:document>`

  const relsXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/image1.png"/>
</Relationships>`

  return buildStoreZip([
    { name: 'word/document.xml', data: Buffer.from(documentXml, 'utf8') },
    { name: 'word/_rels/document.xml.rels', data: Buffer.from(relsXml, 'utf8') },
    { name: 'word/media/image1.png', data: TINY_PNG },
  ])
}

function documentZip(bodyXml) {
  const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
${bodyXml}  </w:body>
</w:document>`
  return buildStoreZip([{ name: 'word/document.xml', data: Buffer.from(documentXml, 'utf8') }])
}

const paragraphXml = (text) => `    <w:p><w:r><w:t>${text}</w:t></w:r></w:p>\n`

/** A `.docx` of paragraphs only, no table. */
export function buildPlainDocx(paragraphs = ['Doan mot khong bang.', 'Doan hai ket thuc cau nay.']) {
  return documentZip(paragraphs.map(paragraphXml).join(''))
}

const runsXml = (text) =>
  (Array.isArray(text) ? text : [text]).map((part) => `<w:t>${part}</w:t>`).join('<w:br/>')

/**
 * A `.docx` whose whole text sits in one table; `rows` is `[[source, target], …]`. A cell is a
 * string, or an array of paragraphs; a paragraph is a string, or an array of lines joined by `w:br`.
 */
export function buildDocxWithTable(rows) {
  const cell = (content) => {
    const paragraphs = Array.isArray(content) ? content : [content]
    const xml = paragraphs.map((p) => `<w:p><w:r>${runsXml(p)}</w:r></w:p>`).join('')
    return `<w:tc><w:tcPr><w:tcW w:w="2400" w:type="dxa"/></w:tcPr>${xml}</w:tc>`
  }
  const grid = `<w:tblGrid>${rows[0].map(() => '<w:gridCol w:w="2400"/>').join('')}</w:tblGrid>`
  const body = rows.map((row) => `<w:tr>${row.map(cell).join('')}</w:tr>`).join('')
  return documentZip(`    <w:tbl><w:tblPr/>${grid}${body}</w:tbl>\n`)
}
