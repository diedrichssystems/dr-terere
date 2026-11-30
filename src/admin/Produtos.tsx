// Produtos e estoque: o catálogo do site somado às mercadorias do sistema de nota fiscal
// (importadas por planilha), com preço, custo, estoque, estoque mínimo e o desempenho no período.
import { FormEvent, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { CATS, ITENS, catNome, foto } from '../data/catalogo'
import { Carregando, Erro, Gaveta, Numero, Periodo, Selo, Topo, baixarCsv, baixarXlsx, quando, semAcento, useCarregar, usePeriodo } from './comum'
import { fonte } from './fonte'
import { Barras, Quadro, fmtN, fmtR } from './graficos'
import Importar from './Importar'
import { abaixoDoMinimo, ehManual, minimoDe, sugestaoCompra, type Pedido, type Produto } from './tipos'

type Situacao = 'todos' | 'vendidos' | 'sem' | 'baixo' | 'fora' | 'pers' | 'nf'
type Ordem = 'vendidos' | 'faturamento' | 'vistos' | 'estoque' | 'preco' | 'nome'
type Linha = Produto & { qtd: number; fat: number; nPed: number; ia: number; manual: number; vistos: number; whats: number; pedidos: Pedido[] }

export const nomeCategoria = (c: string) => catNome(c) || (c === 'sem-categoria' ? 'Sem categoria' : c)
const noSite = (id: string) => ITENS.some((i) => i.id === id)

export function FotoProduto({ p, grande }: { p: { id: string; nome: string }; grande?: boolean }) {
  if (noSite(p.id)) return <img className={grande ? 'adm-gaveta-foto' : undefined} src={foto(p.id, true)} alt="" loading="lazy" />
  const ini = p.nome.split(/\s+/).filter(Boolean).slice(0, 2).map((x) => x[0]).join('').toUpperCase()
  return <span className={`adm-foto-sem ${grande ? 'adm-gaveta-foto' : ''}`} aria-hidden>{ini}</span>
}

/** Colunas que a importação reconhece: exportar e importar usam o mesmo formato. */
const CABECALHO = ['Código', 'Descrição', 'EAN', 'NCM', 'Unidade', 'Categoria', 'Preço de custo', 'Preço de venda', 'Estoque', 'Estoque mínimo', 'À venda', 'Personalizável']
const linhaPlanilha = (p: Produto) => [p.codigo ?? '', p.nome, p.ean ?? '', p.ncm ?? '', p.unidade ?? 'UN', nomeCategoria(p.categoria), p.custo ?? '', p.preco || '', p.estoque ?? 'sob encomenda', p.estoque_minimo ?? '', p.ativo ? 'sim' : 'não', p.personalizavel ? 'sim' : 'não']

export default function Produtos() {
  const { dias } = usePeriodo()
  const r = useCarregar(() => Promise.all([fonte.produtos(), fonte.pedidos(), fonte.resumo(dias)]), [dias])
  const [busca, setBusca] = useState('')
  const [cat, setCat] = useState('')
  const [sit, setSit] = useState<Situacao>('todos')
  const [ordem, setOrdem] = useState<Ordem>('vendidos')
  const [aberto, setAberto] = useState<string | null>(null)
  const [importando, setImportando] = useState(false)
  const [aviso, setAviso] = useState('')

  const linhas = useMemo<Linha[]>(() => {
    if (!r.dados) return []
    const [produtos, pedidos, res] = r.dados
    const desde = new Date(); desde.setHours(0, 0, 0, 0); desde.setDate(desde.getDate() - (dias - 1))
    const ini = desde.toISOString()
    return produtos.map((p) => {
      const l: Linha = { ...p, qtd: 0, fat: 0, nPed: 0, ia: 0, manual: 0, vistos: 0, whats: 0, pedidos: [] }
      for (const ped of pedidos) {
        const its = ped.itens.filter((i) => i.produto_id === p.id)
        if (!its.length) continue
        l.pedidos.push(ped)
        if (ped.criado_em < ini || ped.status === 'cancelado') continue
        const q = its.reduce((s, i) => s + i.quantidade, 0)
        l.qtd += q; l.nPed++; l.fat += its.reduce((s, i) => s + i.quantidade * i.valor_unitario, 0)
        if (ehManual(ped)) l.manual += q; else l.ia += q
      }
      const v = res.produtos.find((x) => x.id === p.id)
      l.vistos = v?.vistos ?? 0; l.whats = v?.whatsapp ?? 0
      return l
    })
  }, [r.dados, dias])

  const lista = useMemo(() => {
    const q = semAcento(busca.trim())
    const l = linhas.filter((p) => (!cat || p.categoria === cat) &&
      (sit === 'todos' || (sit === 'vendidos' && p.qtd > 0) || (sit === 'sem' && p.estoque === 0) || (sit === 'baixo' && abaixoDoMinimo(p)) || (sit === 'fora' && !p.ativo) || (sit === 'pers' && p.personalizavel) || (sit === 'nf' && !noSite(p.id))) &&
      (!q || semAcento(`${p.nome} ${nomeCategoria(p.categoria)} ${p.codigo ?? ''} ${p.ean ?? ''}`).includes(q)))
    const f: Record<Ordem, (a: Linha, b: Linha) => number> = {
      vendidos: (a, b) => b.qtd - a.qtd, faturamento: (a, b) => b.fat - a.fat, vistos: (a, b) => b.vistos - a.vistos,
      estoque: (a, b) => (a.estoque ?? 1e9) - (b.estoque ?? 1e9), preco: (a, b) => b.preco - a.preco, nome: (a, b) => a.nome.localeCompare(b.nome),
    }
    return l.sort(f[ordem])
  }, [linhas, busca, cat, sit, ordem])

  if (r.erro) return <><Topo titulo="Produtos e estoque"><Periodo /></Topo><Erro msg={r.erro} tentar={r.recarregar} /></>
  if (!r.dados) return <><Topo titulo="Produtos e estoque"><Periodo /></Topo><Carregando /></>

  const ativos = linhas.filter((p) => p.ativo)
  const sem = linhas.filter((p) => p.estoque === 0)
  const baixo = linhas.filter(abaixoDoMinimo)
  const valorEstoque = linhas.reduce((s, p) => s + (p.estoque ?? 0) * (p.custo ?? 0), 0)
  const valorVenda = linhas.reduce((s, p) => s + (p.estoque ?? 0) * p.preco, 0)
  const porCat = CATS.map((c) => ({ nome: c.nome, n: linhas.filter((p) => p.categoria === c.id).reduce((s, p) => s + p.fat, 0) })).filter((c) => c.n > 0).sort((a, b) => b.n - a.n)
  const iaQtd = linhas.reduce((s, p) => s + p.ia, 0), manQtd = linhas.reduce((s, p) => s + p.manual, 0)
  const sel = linhas.find((p) => p.id === aberto) ?? null
  const SITS: [Situacao, string, number][] = [
    ['todos', 'Todos', linhas.length], ['baixo', 'Abaixo do mínimo', baixo.length], ['sem', 'Sem estoque', sem.length],
    ['vendidos', 'Vendidos no período', linhas.filter((p) => p.qtd > 0).length], ['fora', 'Fora de venda', linhas.filter((p) => !p.ativo).length],
    ['pers', 'Personalizáveis', linhas.filter((p) => p.personalizavel).length], ['nf', 'Só no sistema da nota', linhas.filter((p) => !noSite(p.id)).length],
  ]
  const exportar = (tipo: 'xlsx' | 'csv') => {
    const l = [CABECALHO, ...lista.map(linhaPlanilha)]
    if (tipo === 'xlsx') baixarXlsx('produtos-dr-terere', l, 'Produtos'); else baixarCsv('produtos-dr-terere', l)
  }
  const reposicao = [...sem, ...baixo].filter((p) => p.ativo)
  const exportarReposicao = () => baixarXlsx('reposicao-dr-terere', [
    ['Código', 'Descrição', 'EAN', 'Unidade', 'Estoque', 'Estoque mínimo', 'Comprar', 'Custo unitário', 'Custo total'],
    ...reposicao.map((p) => [p.codigo ?? '', p.nome, p.ean ?? '', p.unidade ?? 'UN', p.estoque ?? 0, minimoDe(p), sugestaoCompra(p), p.custo ?? '', p.custo ? Math.round(p.custo * sugestaoCompra(p) * 100) / 100 : '']),
  ], 'Reposição')

  return (
    <div className="adm-pagina" key={dias}>
      <Topo titulo="Produtos e estoque" sub="Catálogo do site e mercadorias do sistema da nota fiscal, com preço, custo e estoque">
        <Periodo />
        <button className="adm-btn adm-btn-escuro" onClick={() => setImportando(true)}>Importar planilha</button>
      </Topo>
      {aviso && <div className="adm-aviso adm-aviso-ok" role="status"><i />{aviso}<button className="adm-link" onClick={() => setAviso('')}>Fechar</button></div>}

      <div className="adm-nums">
        <Numero rotulo="Valor em estoque (custo)" atual={valorEstoque} formato={fmtR} nota={`${fmtR(valorVenda)} a preço de venda`} destaque />
        <Numero rotulo="Produtos à venda" atual={ativos.length} nota={`${fmtN(linhas.length)} cadastrados`} />
        <Numero rotulo="Abaixo do mínimo" atual={baixo.length} nota={baixo.length ? 'hora de repor' : 'tudo acima do mínimo'} />
        <Numero rotulo="Sem estoque" atual={sem.length} />
        <Numero rotulo="Unidades vendidas" atual={iaQtd + manQtd} nota={`${fmtN(iaQtd)} pelo agente · ${fmtN(manQtd)} à mão`} />
      </div>

      <div className="adm-grade-2 adm-grade-larga">
        <Quadro titulo="Repor estoque" sub="Sem estoque ou no estoque mínimo. A sugestão leva cada um ao dobro do mínimo."
          acao={reposicao.length > 0 && <button className="adm-link" onClick={exportarReposicao}>Baixar lista de compra (Excel)</button>}>
          {reposicao.length === 0 ? <p className="adm-vazio">Estoque em dia.</p> : (
            <ul className="adm-atencao">
              {reposicao.slice(0, 7).map((p) => (
                <li key={p.id}><button onClick={() => setAberto(p.id)}>
                  <FotoProduto p={p} /><span className="adm-atencao-t"><b>{p.nome}</b><small>{p.codigo ? `Cód. ${p.codigo} · ` : ''}mínimo {minimoDe(p)} {p.unidade ?? 'UN'}</small></span>
                  <span className="adm-atencao-d"><Estoque p={p} /><small>comprar {fmtN(sugestaoCompra(p))}</small></span>
                </button></li>
              ))}
              {reposicao.length > 7 && <li className="adm-atencao-mais"><button onClick={() => setSit('baixo')}>Ver todos os {reposicao.length} →</button></li>}
            </ul>
          )}
        </Quadro>
        <Quadro titulo="Faturamento por categoria" sub={`Últimos ${dias} dias`}>
          <Barras itens={porCat.slice(0, 7).map((c) => ({ nome: c.nome, n: c.n }))} formato={fmtR} />
        </Quadro>
      </div>

      <div className="adm-filtros">
        <div className="adm-chips" role="tablist" aria-label="Situação">
          {SITS.map(([id, nome, n]) => <button key={id} role="tab" aria-selected={sit === id} className={sit === id ? 'on' : ''} onClick={() => setSit(id)}>{nome} <small>{n}</small></button>)}
        </div>
        <div className="adm-filtros-l adm-filtros-prod">
          <input className="adm-input" type="search" placeholder="Buscar nome, código ou código de barras" value={busca} onChange={(e) => setBusca(e.target.value)} aria-label="Buscar produto" />
          <select className="adm-input" value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Categoria">
            <option value="">Todas as categorias</option>
            {CATS.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
          </select>
          <select className="adm-input" value={ordem} onChange={(e) => setOrdem(e.target.value as Ordem)} aria-label="Ordenar">
            <option value="vendidos">Mais vendidos</option><option value="faturamento">Maior faturamento</option><option value="estoque">Menor estoque</option>
            <option value="vistos">Mais vistos no site</option><option value="preco">Maior preço</option><option value="nome">Nome (A–Z)</option>
          </select>
          <button className="adm-btn" onClick={() => exportar('xlsx')} disabled={!lista.length}>Exportar Excel</button>
          <button className="adm-btn" onClick={() => exportar('csv')} disabled={!lista.length}>CSV</button>
        </div>
      </div>

      <section className="adm-card adm-card-tab">
        {lista.length === 0 ? <p className="adm-vazio">Nenhum produto com esses filtros.</p> : (
          <>
            <p className="adm-total">{fmtN(lista.length)} produtos</p>
            <table className="adm-tab adm-tab-produtos">
              <thead><tr><th>Produto</th><th className="dir">Custo</th><th className="dir">Preço</th><th>Estoque</th><th className="dir">Vendidos</th><th className="dir">Faturamento</th><th>Agente × manual</th></tr></thead>
              <tbody>
                {lista.slice(0, 400).map((p) => (
                  <tr key={p.id} onClick={() => setAberto(p.id)} tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && setAberto(p.id)} className={p.ativo ? '' : 'adm-tr-fora'}>
                    <td className="adm-td-prod"><FotoProduto p={p} /><span><b>{p.nome}</b><small>{[p.codigo && `Cód. ${p.codigo}`, nomeCategoria(p.categoria), !p.ativo && 'fora de venda'].filter(Boolean).join(' · ')}</small></span></td>
                    <td className="dir">{p.custo ? fmtR(p.custo) : '–'}</td>
                    <td className="dir">{p.preco ? fmtR(p.preco) : '–'}{p.preco && p.custo ? <small>margem {Math.round(((p.preco - p.custo) / p.preco) * 100)}%</small> : null}</td>
                    <td><Estoque p={p} mostrarMinimo /></td>
                    <td className="dir"><b>{fmtN(p.qtd)}</b><small>{p.nPed} pedidos</small></td>
                    <td className="dir">{fmtR(p.fat)}</td>
                    <td><Divisao ia={p.ia} manual={p.manual} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
      </section>

      {sel && <Editar p={sel} dias={dias} fechar={() => setAberto(null)} salvo={() => r.recarregar()} />}
      {importando && <Importar produtos={r.dados[0]} fechar={() => setImportando(false)}
        concluido={(n) => { setImportando(false); setAviso(n ? `Importação concluída: ${fmtN(n)} produtos gravados.` : 'Nada mudou: a planilha tem os mesmos dados do painel.'); r.recarregar() }} />}
    </div>
  )
}

function Estoque({ p, mostrarMinimo }: { p: Produto; mostrarMinimo?: boolean }) {
  if (p.estoque === null) return <span className="adm-estoque enc">Sob encomenda</span>
  const un = (p.unidade ?? 'UN').toLowerCase()
  const min = mostrarMinimo ? <small>mín. {minimoDe(p)}</small> : null
  if (p.estoque === 0) return <span className="adm-estoque-c"><span className="adm-estoque sem">Sem estoque</span>{min}</span>
  return <span className="adm-estoque-c"><span className={`adm-estoque ${abaixoDoMinimo(p) ? 'baixo' : ''}`}>{fmtN(p.estoque)} {un}</span>{min}</span>
}

function Divisao({ ia, manual }: { ia: number; manual: number }) {
  const t = ia + manual
  if (!t) return <span className="adm-muted">–</span>
  return (
    <span className="adm-divisao" title={`${ia} pelo agente · ${manual} à mão`}>
      <span className="adm-divisao-barra"><i className="s-ia" style={{ flexGrow: ia }} /><i className="s-outros" style={{ flexGrow: manual }} /></span>
      <small>{Math.round((ia / t) * 100)}% agente</small>
    </span>
  )
}

function Editar({ p, dias, fechar, salvo }: { p: Linha; dias: number; fechar: () => void; salvo: () => void }) {
  const [f, setF] = useState({
    preco: p.preco ? String(p.preco) : '', custo: p.custo ? String(p.custo) : '', estoque: p.estoque === null ? '' : String(p.estoque),
    minimo: p.estoque_minimo == null ? '' : String(p.estoque_minimo), encomenda: p.estoque === null, ativo: p.ativo, personalizavel: p.personalizavel,
    codigo: p.codigo ?? '', ean: p.ean ?? '', ncm: p.ncm ?? '', unidade: p.unidade ?? 'UN', ajuste: '',
  })
  const [salvando, setSalvando] = useState(false)
  const [ok, setOk] = useState(false)
  const set = (k: keyof typeof f, v: string | boolean) => { setF((x) => ({ ...x, [k]: v })); setOk(false) }
  const salvar = async (e?: FormEvent) => {
    e?.preventDefault(); setSalvando(true); setOk(false)
    try {
      await fonte.salvarProduto({
        id: p.id, nome: p.nome, categoria: p.categoria, preco: Number(f.preco) || 0, custo: f.custo ? Number(f.custo) : undefined,
        estoque: f.encomenda ? null : Math.max(0, Math.round(Number(f.estoque) || 0)), estoque_minimo: f.minimo === '' ? null : Math.max(0, Math.round(Number(f.minimo))),
        ativo: f.ativo, personalizavel: f.personalizavel, codigo: f.codigo || undefined, ean: f.ean || undefined, ncm: f.ncm || undefined, unidade: f.unidade || 'UN',
      })
      setOk(true); salvo()
    } finally { setSalvando(false) }
  }
  const ajustar = (sinal: 1 | -1) => {
    const n = Math.round(Number(f.ajuste) || 0); if (!n) return
    setF((x) => ({ ...x, estoque: String(Math.max(0, (Number(x.estoque) || 0) + sinal * n)), ajuste: '' })); setOk(false)
  }
  const margem = Number(f.preco) && Number(f.custo) ? Math.round(((Number(f.preco) - Number(f.custo)) / Number(f.preco)) * 100) : null
  return (
    <Gaveta fechar={fechar} titulo={<div className="adm-gaveta-tit"><FotoProduto p={p} grande /><div><h2>{p.nome}</h2><p className="adm-gaveta-s">{[nomeCategoria(p.categoria), p.codigo && `Cód. ${p.codigo}`, !noSite(p.id) && 'só no sistema da nota'].filter(Boolean).join(' · ')}</p></div></div>}
      rodape={<>{ok && <span className="adm-salvo">Salvo</span>}<button form="produto" className="adm-btn adm-btn-escuro" disabled={salvando}>{salvando ? 'Salvando…' : 'Salvar alterações'}</button></>}>
      <div className="adm-mini-nums">
        <div><span>Vendidos ({dias} dias)</span><b>{fmtN(p.qtd)}</b></div>
        <div><span>Faturamento</span><b>{fmtR(p.fat)}</b></div>
        <div><span>Vistos no site</span><b>{fmtN(p.vistos)}</b></div>
      </div>
      <form id="produto" className="adm-form" onSubmit={salvar}>
        <h3 className="adm-sub adm-sub-topo">Estoque</h3>
        <div className="adm-form-2">
          <label className="adm-campo"><span>Estoque atual</span><input className="adm-input" type="number" min={0} value={f.estoque} disabled={f.encomenda} onChange={(e) => set('estoque', e.target.value)} placeholder={f.encomenda ? 'Sob encomenda' : '0'} /></label>
          <label className="adm-campo"><span>Estoque mínimo</span><input className="adm-input" type="number" min={0} value={f.minimo} disabled={f.encomenda} onChange={(e) => set('minimo', e.target.value)} placeholder="5" /></label>
        </div>
        {!f.encomenda && (
          <div className="adm-ajuste">
            <span>Movimentar</span>
            <input className="adm-input adm-input-mini" type="number" min={1} value={f.ajuste} onChange={(e) => set('ajuste', e.target.value)} placeholder="Qtd." aria-label="Quantidade para movimentar" />
            <button type="button" className="adm-btn" onClick={() => ajustar(1)}>+ Entrada</button>
            <button type="button" className="adm-btn" onClick={() => ajustar(-1)}>− Saída</button>
          </div>
        )}
        <label className="adm-check"><input type="checkbox" checked={f.encomenda} onChange={(e) => set('encomenda', e.target.checked)} /> Sob encomenda (não controlar estoque)</label>

        <h3 className="adm-sub">Preço</h3>
        <div className="adm-form-2">
          <label className="adm-campo"><span>Preço de custo (R$)</span><input className="adm-input" type="number" min={0} step="0.01" value={f.custo} onChange={(e) => set('custo', e.target.value)} /></label>
          <label className="adm-campo"><span>Preço de venda (R$){margem !== null && <em className="adm-margem"> · margem {margem}%</em>}</span><input className="adm-input" type="number" min={0} step="0.01" value={f.preco} onChange={(e) => set('preco', e.target.value)} /></label>
        </div>

        <h3 className="adm-sub">Dados da nota fiscal</h3>
        <div className="adm-form-2">
          <label className="adm-campo"><span>Código</span><input className="adm-input" value={f.codigo} onChange={(e) => set('codigo', e.target.value)} /></label>
          <label className="adm-campo"><span>Código de barras (EAN)</span><input className="adm-input" inputMode="numeric" value={f.ean} onChange={(e) => set('ean', e.target.value)} /></label>
          <label className="adm-campo"><span>NCM</span><input className="adm-input" inputMode="numeric" value={f.ncm} onChange={(e) => set('ncm', e.target.value)} /></label>
          <label className="adm-campo"><span>Unidade</span><input className="adm-input" value={f.unidade} onChange={(e) => set('unidade', e.target.value.toUpperCase())} maxLength={6} /></label>
        </div>
        <label className="adm-check"><input type="checkbox" checked={f.ativo} onChange={(e) => set('ativo', e.target.checked)} /> À venda (o agente de IA pode oferecer)</label>
        <label className="adm-check"><input type="checkbox" checked={f.personalizavel} onChange={(e) => set('personalizavel', e.target.checked)} /> Aceita gravação a laser</label>
      </form>

      <h3 className="adm-sub">Vendas do período</h3>
      <div className="adm-divisao-grande"><Divisao ia={p.ia} manual={p.manual} /><span><i className="s-ia" />{fmtN(p.ia)} pelo agente de IA</span><span><i className="s-outros" />{fmtN(p.manual)} registrados à mão</span></div>

      <h3 className="adm-sub">Últimos pedidos com este produto</h3>
      {p.pedidos.length === 0 ? <p className="adm-vazio">Nenhum pedido ainda.</p> : (
        <ul className="adm-lista adm-lista-compacta">
          {p.pedidos.slice(0, 8).map((ped) => {
            const it = ped.itens.find((i) => i.produto_id === p.id)!
            return (
              <li key={ped.id}>
                <Link to={`/admin/pedidos?id=${ped.id}`}>
                  <span className="adm-lista-c"><b>{ped.cliente_nome} · #{ped.numero}</b><small>{it.quantidade}× por {fmtR(it.valor_unitario)} · {quando(ped.criado_em)} · {ehManual(ped) ? 'Manual' : 'Agente IA'}</small></span>
                  <span className="adm-lista-s"><Selo status={ped.status} /></span>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
      {p.pedidos.length > 0 && <Link className="adm-link adm-link-bloco" to={`/admin/pedidos?produto=${p.id}`}>Ver todos os pedidos deste produto →</Link>}
    </Gaveta>
  )
}
