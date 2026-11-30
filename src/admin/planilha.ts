// Planilhas sem biblioteca: lê .xlsx e .csv (inclusive CSV do Windows em ANSI, com ; ou ,)
// e gera .xlsx e .csv que abrem direto no Excel. O .xls antigo não é lido: salve como .xlsx ou CSV.

export type Celula = string | number | undefined | null
const hoje = () => new Date().toISOString().slice(0, 10)

function baixar(blob: Blob, arquivo: string) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = arquivo
  document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}

/** CSV com ; (padrão do Excel em português) e BOM para os acentos. */
export function baixarCsv(nome: string, linhas: Celula[][]) {
  const txt = '﻿' + linhas.map((l) => l.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(';')).join('\r\n')
  baixar(new Blob([txt], { type: 'text/csv;charset=utf-8' }), `${nome}-${hoje()}.csv`)
}

// ---------- XLSX: escrita (zip sem compressão) ----------
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0 } return t })()
const crc32 = (b: Uint8Array) => { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0 }

function zip(arquivos: { nome: string; dados: Uint8Array }[]) {
  const enc = new TextEncoder(), partes: Uint8Array[] = [], central: Uint8Array[] = []
  let pos = 0
  for (const f of arquivos) {
    const nome = enc.encode(f.nome), crc = crc32(f.dados), n = f.dados.length
    const loc = new DataView(new ArrayBuffer(30))
    loc.setUint32(0, 0x04034b50, true); loc.setUint16(4, 20, true); loc.setUint16(6, 0x0800, true); loc.setUint16(8, 0, true)
    loc.setUint32(14, crc, true); loc.setUint32(18, n, true); loc.setUint32(22, n, true); loc.setUint16(26, nome.length, true)
    const cen = new DataView(new ArrayBuffer(46))
    cen.setUint32(0, 0x02014b50, true); cen.setUint16(4, 20, true); cen.setUint16(6, 20, true); cen.setUint16(8, 0x0800, true)
    cen.setUint32(16, crc, true); cen.setUint32(20, n, true); cen.setUint32(24, n, true); cen.setUint16(28, nome.length, true); cen.setUint32(42, pos, true)
    partes.push(new Uint8Array(loc.buffer), nome, f.dados)
    central.push(new Uint8Array(cen.buffer), nome)
    pos += 30 + nome.length + n
  }
  const tamCentral = central.reduce((s, b) => s + b.length, 0)
  const fim = new DataView(new ArrayBuffer(22))
  fim.setUint32(0, 0x06054b50, true); fim.setUint16(8, arquivos.length, true); fim.setUint16(10, arquivos.length, true)
  fim.setUint32(12, tamCentral, true); fim.setUint32(16, pos, true)
  return new Blob([...partes, ...central, new Uint8Array(fim.buffer)] as BlobPart[], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' })
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const coluna = (i: number) => { let s = ''; i++; while (i) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26) } return s }

/** Planilha Excel (.xlsx) com a primeira linha em negrito e congelada. */
export function baixarXlsx(nome: string, linhas: Celula[][], aba = 'Planilha') {
  const enc = new TextEncoder()
  const larg = (linhas[0] ?? []).map((_, c) => Math.min(60, Math.max(8, ...linhas.slice(0, 200).map((l) => String(l[c] ?? '').length + 2))))
  const rows = linhas.map((l, r) => `<row r="${r + 1}">${l.map((v, c) => {
    const ref = `${coluna(c)}${r + 1}`, s = r === 0 ? ' s="1"' : ''
    if (v === undefined || v === null || v === '') return ''
    if (typeof v === 'number' && Number.isFinite(v)) return `<c r="${ref}"${s}><v>${v}</v></c>`
    return `<c r="${ref}" t="inlineStr"${s}><is><t xml:space="preserve">${esc(String(v))}</t></is></c>`
  }).join('')}</row>`).join('')
  const sheet = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${larg.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${rows}</sheetData></worksheet>`
  const arquivos = [
    ['[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>'],
    ['_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
    ['xl/workbook.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="${esc(aba.slice(0, 31))}" sheetId="1" r:id="rId1"/></sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'],
    ['xl/styles.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="2"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>'],
    ['xl/worksheets/sheet1.xml', sheet],
  ].map(([n, x]) => ({ nome: n, dados: enc.encode(x) }))
  baixar(zip(arquivos), `${nome}-${hoje()}.xlsx`)
}

// ---------- leitura ----------
async function inflar(dados: Uint8Array) {
  const ds = new DecompressionStream('deflate-raw')
  return new Uint8Array(await new Response(new Blob([dados as BlobPart]).stream().pipeThrough(ds)).arrayBuffer())
}

async function unzip(buf: ArrayBuffer) {
  const v = new DataView(buf), u = new Uint8Array(buf), dec = new TextDecoder()
  let fim = -1
  for (let i = buf.byteLength - 22; i >= Math.max(0, buf.byteLength - 66000); i--) if (v.getUint32(i, true) === 0x06054b50) { fim = i; break }
  if (fim < 0) throw new Error('Arquivo .xlsx inválido.')
  const n = v.getUint16(fim + 10, true)
  let p = v.getUint32(fim + 16, true)
  const out = new Map<string, () => Promise<string>>()
  for (let k = 0; k < n; k++) {
    if (v.getUint32(p, true) !== 0x02014b50) break
    const metodo = v.getUint16(p + 10, true), tam = v.getUint32(p + 20, true)
    const nl = v.getUint16(p + 28, true), el = v.getUint16(p + 30, true), cl = v.getUint16(p + 32, true), local = v.getUint32(p + 42, true)
    const nome = dec.decode(u.subarray(p + 46, p + 46 + nl))
    const ini = local + 30 + v.getUint16(local + 26, true) + v.getUint16(local + 28, true)
    const bruto = u.subarray(ini, ini + tam)
    out.set(nome, async () => dec.decode(metodo === 8 ? await inflar(bruto) : bruto))
    p += 46 + nl + el + cl
  }
  return out
}

const idxColuna = (ref: string) => { let n = 0; for (const ch of ref.replace(/\d+/g, '')) n = n * 26 + (ch.charCodeAt(0) - 64); return n - 1 }

async function lerXlsx(buf: ArrayBuffer): Promise<string[][]> {
  const z = await unzip(buf)
  const xml = (s: string) => new DOMParser().parseFromString(s, 'application/xml')
  const textoDe = (el: Element) => [...el.getElementsByTagName('t')].map((t) => t.textContent ?? '').join('')
  const compart = z.get('xl/sharedStrings.xml') ? [...xml(await z.get('xl/sharedStrings.xml')!()).getElementsByTagName('si')].map(textoDe) : []
  // primeira aba do arquivo
  let caminho = 'xl/worksheets/sheet1.xml'
  try {
    const wb = xml(await z.get('xl/workbook.xml')!())
    const rid = wb.getElementsByTagName('sheet')[0]?.getAttribute('r:id')
    const rels = xml(await z.get('xl/_rels/workbook.xml.rels')!())
    const alvo = [...rels.getElementsByTagName('Relationship')].find((r) => r.getAttribute('Id') === rid)?.getAttribute('Target')
    if (alvo) caminho = alvo.startsWith('/') ? alvo.slice(1) : `xl/${alvo.replace(/^\.\//, '')}`
  } catch { /* usa sheet1 */ }
  const ler = z.get(caminho) ?? [...z.entries()].find(([k]) => k.startsWith('xl/worksheets/'))?.[1]
  if (!ler) throw new Error('Não achei nenhuma aba na planilha.')
  const doc = xml(await ler())
  const linhas: string[][] = []
  for (const row of doc.getElementsByTagName('row')) {
    const l: string[] = []
    let auto = 0
    for (const c of row.getElementsByTagName('c')) {
      const r = c.getAttribute('r'); const i = r ? idxColuna(r) : auto; auto = i + 1
      const t = c.getAttribute('t'), v = c.getElementsByTagName('v')[0]?.textContent ?? ''
      l[i] = t === 's' ? compart[Number(v)] ?? '' : t === 'inlineStr' ? textoDe(c) : v
    }
    linhas.push(Array.from(l, (x) => x ?? ''))
  }
  return linhas
}

function lerCsv(txt: string): string[][] {
  txt = txt.replace(/^﻿/, '')
  const primeira = txt.split(/\r?\n/, 1)[0] ?? ''
  const sep = [';', '\t', ','].map((s) => [s, primeira.split(s).length] as const).sort((a, b) => b[1] - a[1])[0][0]
  const linhas: string[][] = []
  let l: string[] = [], campo = '', aspas = false
  for (let i = 0; i < txt.length; i++) {
    const ch = txt[i]
    if (aspas) {
      if (ch === '"') { if (txt[i + 1] === '"') { campo += '"'; i++ } else aspas = false } else campo += ch
    } else if (ch === '"') aspas = true
    else if (ch === sep) { l.push(campo); campo = '' }
    else if (ch === '\n' || ch === '\r') { if (ch === '\r' && txt[i + 1] === '\n') i++; l.push(campo); linhas.push(l); l = []; campo = '' }
    else campo += ch
  }
  if (campo || l.length) { l.push(campo); linhas.push(l) }
  return linhas
}

/** Lê .xlsx ou .csv e devolve as linhas (sem as totalmente vazias). */
export async function lerPlanilha(arquivo: File): Promise<string[][]> {
  const buf = await arquivo.arrayBuffer()
  const ext = arquivo.name.toLowerCase().split('.').pop()
  if (ext === 'xls') throw new Error('Arquivo .xls (formato antigo). No Excel, use "Salvar como" → Pasta de Trabalho do Excel (.xlsx) ou CSV e tente de novo.')
  let linhas: string[][]
  if (ext === 'xlsx' || new Uint8Array(buf.slice(0, 2)).join() === '80,75') linhas = await lerXlsx(buf)
  else {
    let txt: string
    try { txt = new TextDecoder('utf-8', { fatal: true }).decode(buf) } catch { txt = new TextDecoder('windows-1252').decode(buf) } // CSV do Windows
    linhas = lerCsv(txt)
  }
  return linhas.map((l) => l.map((c) => String(c ?? '').trim())).filter((l) => l.some(Boolean))
}

/** Número no formato brasileiro ou internacional: "1.234,56", "1234.56", "R$ 12,90". */
export function numero(s: string | undefined): number | undefined {
  if (s === undefined) return undefined
  let t = String(s).replace(/[^\d,.-]/g, '')
  if (!t || t === '-' ) return undefined
  const v = t.lastIndexOf(','), p = t.lastIndexOf('.')
  if (v > p) t = t.replace(/\./g, '').replace(',', '.')
  else if (p > v && v >= 0) t = t.replace(/,/g, '')
  else if (p >= 0 && v < 0 && /^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '') // 1.234 = mil
  const n = Number(t)
  return Number.isFinite(n) ? n : undefined
}
