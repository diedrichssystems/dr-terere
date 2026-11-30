// Importação da planilha de produtos do sistema de nota fiscal (.xlsx ou .csv).
// Reconhece as colunas pelo nome, deixa ajustar, mostra a prévia e só grava depois da confirmação.
import { ChangeEvent, useMemo, useState } from 'react'
import { CATS } from '../data/catalogo'
import { Gaveta, semAcento } from './comum'
import { fonte } from './fonte'
import { fmtN, fmtR } from './graficos'
import { lerPlanilha, numero } from './planilha'
import type { Produto } from './tipos'

type Campo = 'codigo' | 'nome' | 'ean' | 'ncm' | 'unidade' | 'categoria' | 'custo' | 'preco' | 'estoque' | 'estoque_minimo'
const CAMPOS: { id: Campo; nome: string; dicas: string[] }[] = [
  { id: 'codigo', nome: 'Código', dicas: ['codigo', 'cod', 'codigo interno', 'cod produto', 'codigo produto', 'sku', 'referencia', 'ref'] },
  { id: 'nome', nome: 'Descrição / nome', dicas: ['descricao', 'produto', 'nome', 'mercadoria', 'item', 'descricao do produto', 'nome do produto'] },
  { id: 'ean', nome: 'Código de barras (EAN)', dicas: ['ean', 'gtin', 'codigo de barras', 'cod barras', 'barras', 'ean13'] },
  { id: 'ncm', nome: 'NCM', dicas: ['ncm', 'cod ncm'] },
  { id: 'unidade', nome: 'Unidade', dicas: ['unidade', 'un', 'und', 'unid', 'unidade medida', 'um'] },
  { id: 'categoria', nome: 'Categoria / grupo', dicas: ['categoria', 'grupo', 'familia', 'departamento', 'secao', 'subgrupo'] },
  { id: 'custo', nome: 'Preço de custo', dicas: ['custo', 'preco de custo', 'preco custo', 'valor custo', 'vl custo', 'pr custo', 'custo unitario'] },
  { id: 'preco', nome: 'Preço de venda', dicas: ['preco', 'preco de venda', 'preco venda', 'valor venda', 'vl venda', 'pr venda', 'valor', 'valor unitario', 'venda'] },
  { id: 'estoque', nome: 'Estoque atual', dicas: ['estoque', 'saldo', 'estoque atual', 'saldo atual', 'qtd', 'qtde', 'quantidade', 'qtd estoque', 'saldo estoque'] },
  { id: 'estoque_minimo', nome: 'Estoque mínimo', dicas: ['estoque minimo', 'minimo', 'est minimo', 'est min', 'qtd minima', 'estoque min', 'estq minimo'] },
]
// ordem de reconhecimento: os nomes mais específicos primeiro ("estoque mínimo" antes de "estoque")
const ORDEM: Campo[] = ['estoque_minimo', 'ean', 'custo', 'ncm', 'nome', 'codigo', 'unidade', 'categoria', 'preco', 'estoque']
const norm = (s: string) => semAcento(s).replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim()
const chaveNome = (s: string) => norm(s).replace(/ /g, '')

function reconhecer(cab: string[]): Partial<Record<Campo, number>> {
  const m: Partial<Record<Campo, number>> = {}, usadas = new Set<number>()
  for (const modo of ['igual', 'contem'] as const)
    for (const id of ORDEM) {
      if (m[id] !== undefined) continue
      const dicas = CAMPOS.find((c) => c.id === id)!.dicas
      const i = cab.findIndex((h, k) => !usadas.has(k) && dicas.some((d) => (modo === 'igual' ? norm(h) === d : norm(h).startsWith(d + ' ') || norm(h).endsWith(' ' + d))))
      if (i >= 0) { m[id] = i; usadas.add(i) }
    }
  return m
}

type Acao = { tipo: 'atualizar' | 'novo' | 'ignorar'; produto?: Produto; antes?: Produto; motivo?: string }

export default function Importar({ produtos, fechar, concluido }: { produtos: Produto[]; fechar: () => void; concluido: (n: number) => void }) {
  const [arquivo, setArquivo] = useState('')
  const [linhas, setLinhas] = useState<string[][]>([])
  const [cabIdx, setCabIdx] = useState(0)
  const [mapa, setMapa] = useState<Partial<Record<Campo, number>>>({})
  const [op, setOp] = useState({ criar: true, preco: true, custo: true, estoque: true, minimo: true, fiscais: true })
  const [erro, setErro] = useState('')
  const [lendo, setLendo] = useState(false)
  const [gravando, setGravando] = useState(false)

  const escolher = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]; if (!f) return
    setErro(''); setLendo(true)
    try {
      const l = await lerPlanilha(f)
      if (l.length < 2) throw new Error('A planilha está vazia ou só tem o cabeçalho.')
      // cabeçalho = primeira das 10 primeiras linhas que reconhece 2 colunas ou mais
      let ci = 0, melhor = -1
      l.slice(0, 10).forEach((row, i) => { const n = Object.keys(reconhecer(row)).length; if (n > melhor) { melhor = n; ci = i } })
      setArquivo(f.name); setLinhas(l); setCabIdx(ci); setMapa(reconhecer(l[ci]))
    } catch (x) { setErro(String((x as Error).message)); setLinhas([]) } finally { setLendo(false); e.target.value = '' }
  }

  const cab = linhas[cabIdx] ?? []
  const acoes = useMemo<Acao[]>(() => {
    if (!linhas.length || mapa.nome === undefined && mapa.codigo === undefined) return []
    const porCod = new Map(produtos.filter((p) => p.codigo).map((p) => [norm(p.codigo!), p]))
    const porEan = new Map(produtos.filter((p) => p.ean).map((p) => [p.ean!.replace(/\D/g, ''), p]))
    const porNome = new Map(produtos.map((p) => [chaveNome(p.nome), p]))
    const val = (row: string[], c: Campo) => (mapa[c] === undefined ? undefined : (row[mapa[c]!] ?? '').trim() || undefined)
    return linhas.slice(cabIdx + 1).map((row): Acao => {
      const nome = val(row, 'nome'), codigo = val(row, 'codigo'), ean = val(row, 'ean')?.replace(/\D/g, '')
      if (!nome && !codigo) return { tipo: 'ignorar', motivo: 'sem nome e sem código' }
      const antes = (codigo && porCod.get(norm(codigo))) || (ean && porEan.get(ean)) || (nome && porNome.get(chaveNome(nome))) || undefined
      if (!antes && !op.criar) return { tipo: 'ignorar', motivo: 'produto novo (criação desligada)' }
      if (!antes && !nome) return { tipo: 'ignorar', motivo: 'produto novo sem descrição' }
      const catTxt = val(row, 'categoria')
      const cat = catTxt ? CATS.find((c) => norm(c.nome) === norm(catTxt) || c.id === norm(catTxt))?.id ?? catTxt : undefined
      const base: Produto = antes ? { ...antes } : {
        id: `nf-${chaveNome(codigo || nome!).slice(0, 60)}`, nome: nome!, categoria: cat ?? 'sem-categoria', preco: 0, estoque: 0, ativo: true, personalizavel: false, unidade: 'UN',
      }
      const p = { ...base }
      const num = (c: Campo) => numero(val(row, c))
      if (op.fiscais || !antes) { if (codigo) p.codigo = codigo; if (ean) p.ean = ean; const ncm = val(row, 'ncm'); if (ncm) p.ncm = ncm.replace(/\D/g, ''); const un = val(row, 'unidade'); if (un) p.unidade = un.toUpperCase().slice(0, 6) }
      if (!antes && cat) p.categoria = cat
      if (op.preco && num('preco') !== undefined) p.preco = Math.round(num('preco')! * 100) / 100
      if (op.custo && num('custo') !== undefined) p.custo = Math.round(num('custo')! * 100) / 100
      if (op.estoque && num('estoque') !== undefined) p.estoque = Math.max(0, Math.round(num('estoque')!))
      if (op.minimo && num('estoque_minimo') !== undefined) p.estoque_minimo = Math.max(0, Math.round(num('estoque_minimo')!))
      return { tipo: antes ? 'atualizar' : 'novo', produto: p, antes }
    })
  }, [linhas, cabIdx, mapa, op, produtos])

  const conta = (t: Acao['tipo']) => acoes.filter((a) => a.tipo === t).length
  const mudou = (a: Acao) => a.antes && a.produto && (['preco', 'custo', 'estoque', 'estoque_minimo', 'codigo', 'ean', 'ncm', 'unidade'] as const).some((k) => a.antes![k] !== a.produto![k])
  const gravar = async () => {
    const l = acoes.filter((a) => a.produto && (a.tipo === 'novo' || mudou(a))).map((a) => a.produto!)
    setGravando(true); setErro('')
    try { await fonte.salvarProdutos(l); concluido(l.length) } catch (x) { setErro(String((x as Error).message)) } finally { setGravando(false) }
  }
  const alteram = acoes.filter((a) => a.tipo === 'atualizar' && mudou(a)).length
  const semNada = !acoes.length || (conta('novo') + alteram === 0)

  return (
    <Gaveta fechar={fechar} titulo={<div><h2>Importar planilha</h2><p className="adm-gaveta-s">Produtos, preços e estoque do sistema de nota fiscal (.xlsx ou .csv).</p></div>}
      rodape={linhas.length ? <><span className="adm-total-form">{fmtN(conta('novo'))} novos · {fmtN(alteram)} alterados</span><button className="adm-btn adm-btn-escuro" disabled={gravando || semNada} onClick={gravar}>{gravando ? 'Gravando…' : 'Confirmar importação'}</button></> : undefined}>
      <label className="adm-arquivo">
        <input type="file" accept=".xlsx,.csv,.txt,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,.xls" onChange={escolher} />
        <b>{lendo ? 'Lendo a planilha…' : arquivo ? `Arquivo: ${arquivo}` : 'Escolher arquivo'}</b>
        <small>{arquivo ? 'Clique para trocar de arquivo' : 'Exporte os produtos no sistema de nota fiscal e escolha o arquivo aqui. Excel (.xlsx) ou CSV.'}</small>
      </label>
      {erro && <p className="adm-form-erro" role="alert">{erro}</p>}

      {linhas.length > 0 && <>
        <h3 className="adm-sub">Colunas da planilha</h3>
        <p className="adm-nota adm-nota-topo">Reconhecemos as colunas pelo nome. Confira e ajuste o que estiver errado. Linha do cabeçalho:{' '}
          <select className="adm-input adm-input-mini" value={cabIdx} onChange={(e) => { const i = Number(e.target.value); setCabIdx(i); setMapa(reconhecer(linhas[i])) }}>
            {linhas.slice(0, 10).map((_, i) => <option key={i} value={i}>{i + 1}</option>)}
          </select></p>
        <div className="adm-mapa">
          {CAMPOS.map((c) => (
            <label key={c.id} className="adm-campo">
              <span>{c.nome}{(c.id === 'nome') && ' *'}</span>
              <select className="adm-input" value={mapa[c.id] ?? ''} onChange={(e) => setMapa({ ...mapa, [c.id]: e.target.value === '' ? undefined : Number(e.target.value) })}>
                <option value="">Não importar</option>
                {cab.map((h, i) => <option key={i} value={i}>{h || `Coluna ${i + 1}`}</option>)}
              </select>
            </label>
          ))}
        </div>

        <h3 className="adm-sub">O que atualizar</h3>
        <div className="adm-opcoes">
          {([['estoque', 'Estoque atual'], ['minimo', 'Estoque mínimo'], ['preco', 'Preço de venda'], ['custo', 'Preço de custo'], ['fiscais', 'Código, EAN, NCM e unidade'], ['criar', 'Criar produtos que ainda não existem']] as const).map(([k, n]) => (
            <label key={k} className="adm-check"><input type="checkbox" checked={op[k]} onChange={(e) => setOp({ ...op, [k]: e.target.checked })} /> {n}</label>
          ))}
        </div>

        <h3 className="adm-sub">Prévia</h3>
        <div className="adm-mini-nums">
          <div><span>Já existem (com mudança)</span><b>{fmtN(alteram)}</b></div>
          <div><span>Novos</span><b>{fmtN(conta('novo'))}</b></div>
          <div><span>Ignorados</span><b>{fmtN(conta('ignorar'))}</b></div>
        </div>
        <div className="adm-tabela-rola adm-previa">
          <table className="adm-tab">
            <thead><tr><th>Ação</th><th>Produto</th><th className="dir">Estoque</th><th className="dir">Preço</th></tr></thead>
            <tbody>{acoes.slice(0, 80).map((a, i) => (
              <tr key={i}>
                <td><span className={`adm-acao ${a.tipo}`}>{a.tipo === 'novo' ? 'Novo' : a.tipo === 'atualizar' ? (mudou(a) ? 'Atualizar' : 'Sem mudança') : 'Ignorar'}</span></td>
                <td>{a.produto?.nome ?? '–'}<small>{a.produto?.codigo ? `Cód. ${a.produto.codigo}` : a.motivo}</small></td>
                <td className="dir">{a.produto ? <Troca de={a.antes?.estoque} para={a.produto.estoque} /> : '–'}</td>
                <td className="dir">{a.produto ? <Troca de={a.antes?.preco} para={a.produto.preco} dinheiro /> : '–'}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
        {acoes.length > 80 && <p className="adm-nota">Mostrando 80 de {fmtN(acoes.length)} linhas. A importação vale para todas.</p>}
      </>}
    </Gaveta>
  )
}

function Troca({ de, para, dinheiro }: { de?: number | null; para?: number | null; dinheiro?: boolean }) {
  const f = (v?: number | null) => (v === null || v === undefined ? 'sob enc.' : dinheiro ? fmtR(v) : fmtN(v))
  if (de === undefined || de === para) return <>{f(para)}</>
  return <span className="adm-troca"><s>{f(de)}</s> {f(para)}</span>
}
