import { randomBytes } from 'node:crypto'
import { crc32 } from 'node:zlib'

/** 不压缩的 zip，足够拼出一个 Excel 文件。 */
function zip(files: Record<string, string>) {
  const body: Buffer[] = []
  const index: Buffer[] = []
  let offset = 0
  for (const [name, text] of Object.entries(files)) {
    const data = Buffer.from(text)
    const common = Buffer.alloc(26)
    common.writeUInt16LE(20, 0)
    common.writeUInt16LE(0x21, 8) // 1980-01-01
    common.writeUInt32LE(crc32(data), 10)
    common.writeUInt32LE(data.length, 14)
    common.writeUInt32LE(data.length, 18)
    common.writeUInt16LE(name.length, 22)
    const position = Buffer.alloc(14)
    position.writeUInt32LE(offset, 10)
    const entry = [Buffer.from('PK\x03\x04'), common, Buffer.from(name), data]
    body.push(...entry)
    index.push(Buffer.from('PK\x01\x02\x14\x00'), common, position, Buffer.from(name))
    offset += entry.reduce((sum, part) => sum + part.length, 0)
  }
  const size = index.reduce((sum, part) => sum + part.length, 0)
  const end = Buffer.alloc(18)
  end.writeUInt16LE(Object.keys(files).length, 4)
  end.writeUInt16LE(Object.keys(files).length, 6)
  end.writeUInt32LE(size, 8)
  end.writeUInt32LE(offset, 12)
  return Buffer.concat([...body, ...index, Buffer.from('PK\x05\x06'), end])
}

const ns = 'http://schemas.openxmlformats.org'
const office = `${ns}/officeDocument/2006/relationships`
const xml = '<?xml version="1.0" encoding="UTF-8"?>'

/** 只有一张表的 Excel 文件，第一行是表头。 */
export function spreadsheet(rows: Record<string, string | number>[]) {
  const header = Object.keys(rows[0])
  const lines = [header, ...rows.map((row) => header.map((name) => row[name]))].map(
    (cells, row) =>
      `<row r="${row + 1}">${cells
        .map(
          (cell, column) =>
            `<c r="${String.fromCharCode(65 + column)}${row + 1}" t="inlineStr"><is><t>${cell}</t></is></c>`
        )
        .join('')}</row>`
  )
  return {
    name: 'import.xlsx',
    mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    buffer: zip({
      '[Content_Types].xml': `${xml}<Types xmlns="${ns}/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>`,
      '_rels/.rels': `${xml}<Relationships xmlns="${ns}/package/2006/relationships"><Relationship Id="rId1" Type="${office}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
      'xl/workbook.xml': `${xml}<workbook xmlns="${ns}/spreadsheetml/2006/main" xmlns:r="${office}"><sheets><sheet name="Sheet1" sheetId="1" r:id="rId1"/></sheets></workbook>`,
      'xl/_rels/workbook.xml.rels': `${xml}<Relationships xmlns="${ns}/package/2006/relationships"><Relationship Id="rId1" Type="${office}/worksheet" Target="worksheets/sheet1.xml"/></Relationships>`,
      'xl/worksheets/sheet1.xml': `${xml}<worksheet xmlns="${ns}/spreadsheetml/2006/main"><sheetData>${lines.join('')}</sheetData></worksheet>`
    })
  }
}

/** 一张 1×1 的图片，后面补随机内容凑到指定大小。 */
export const picture = (name: string, bytes = 0) => ({
  name,
  mimeType: 'image/png',
  buffer: Buffer.concat([
    Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
      'base64'
    ),
    randomBytes(bytes)
  ])
})
