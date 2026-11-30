import { FormEvent, useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ITENS } from '../data/catalogo'
import { Avatar, Carregando, Erro, Gaveta, OrigemTag, Periodo, Prazo, Selo, Topo, baixarCsv, quando, semAcento, soDigitos, useCarregar, usePeriodo } from './comum'
import { fonte } from './fonte'
import { fmtN, fmtR } from './graficos'
import { CONVERSA, EM_ABERTO, ORIGENS, STATUS, ehManual, prazoInfo, type ItemPedido, type NovoPedido, type Origem, type Pedido, type Produto, type Status, statusNome, totalItens } from './tipos'

type Canal = 'todos' | 'ia' | 'manual'
type Ordem = 'recentes' | 'valor' | 'prazo'

export default function Pedidos() {
  const { dias } = usePeriodo()
  const [params, setParams] = useSearchParams()
  const aberto = params.get('id')
  const [canal, setCanal] = useState<Canal>(() => (params.get('canal') as Canal) || 'todos')
  const [filtro, setFiltro] = useState<'abertos' | Status | 'todos'>('abertos')
  const [origem, setOrigem] = useState<Origem | ''>('')
  const [produto, setProduto] = useState(() => params.get('produto') ?? '')
  const [busca, setBusca] = useState(() => params.get('busca') ?? '')
  const [ordem, setOrdem] = useState<Ordem>('recentes')
  const [soAtrasados, setSoAtrasados] = useState(false)
  const [novo, setNovo] = useState(false)
  const r = useCarregar(() => fonte.pedidos(), [])

  const desde = useMemo(() => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (dias - 1)); return d.toISOString() }, [dias])
  const todos = r.dados ?? []
  const doCanal = (p: Pedido) => canal === 'todos' || (canal === 'ia' ? !ehManual(p) : ehManual(p))
  const noStatus = (p: Pedido) => filtro === 'todos' ? p.criado_em >= desde : filtro === 'abertos' ? EM_ABERTO.includes(p.status) : p.status === filtro && (EM_ABERTO.includes(filtro) || p.criado_em >= desde)

  const lista = useMemo(() => {
    const q = semAcento(busca.trim())
    const l = todos.filter((p) => doCanal(p) && noStatus(p) &&
      (!origem || p.origem === origem) &&
      (!produto || p.itens.some((i) => i.produto_id === produto)) &&
      (!soAtrasados || (prazoInfo(p)?.dias ?? 0) < 0) &&
      (!q || semAcento(`${p.numero} ${p.cliente_nome} ${p.empresa ?? ''} ${p.cliente_cidade ?? ''} ${p.itens.map((i) => i.nome).join(' ')}`).includes(q) || (soDigitos(q) && soDigitos(p.cliente_telefone).includes(soDigitos(q)))))
    if (ordem === 'valor') l.sort((a, b) => b.valor_total - a.valor_total)
    if (ordem === 'prazo') l.sort((a, b) => (a.prazo ?? '9999').localeCompare(b.prazo ?? '9999'))
    return l
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [r.dados, canal, filtro, origem, produto, busca, ordem, soAtrasados, desde])

  // resumo do período por canal (sem os outros filtros)
  const periodo = todos.filter((p) => p.criado_em >= desde)
  const soma = (l: Pedido[]) => l.filter((p) => p.status !== 'cancelado').reduce((s, p) => s + p.valor_total, 0)
  const ia = periodo.filter((p) => !ehManual(p)), manuais = periodo.filter(ehManual)
  const atrasados = todos.filter((p) => (prazoInfo(p)?.dias ?? 0) < 0)
  const conta = (s: Status) => todos.filter((p) => doCanal(p) && p.status === s && (EM_ABERTO.includes(s) || p.criado_em >= desde)).length
  const abrir = (id: string | null) => { const n = new URLSearchParams(params); if (id) n.set('id', id); else n.delete('id'); setParams(n) }
  const sel = todos.find((p) => p.id === aberto) ?? null
  const produtosUsados = useMemo(() => ITENS.filter((i) => todos.some((p) => p.itens.some((x) => x.produto_id === i.id))).sort((a, b) => a.nome.localeCompare(b.nome)), [todos])
  const ticket = (l: Pedido[]) => { const v = l.filter((p) => p.status !== 'cancelado'); return v.length ? soma(v) / v.length : 0 }

  const csv = () => baixarCsv('pedidos-dr-terere', [
    ['Número', 'Data', 'Cliente', 'Telefone', 'Cidade', 'Empresa', 'Origem', 'Tipo', 'Via site', 'Status', 'Prazo', 'Itens', 'Valor'],
    ...lista.map((p) => [p.numero, new Date(p.criado_em).toLocaleString('pt-BR'), p.cliente_nome, p.cliente_telefone, p.cliente_cidade, p.empresa,
      ORIGENS.find((o) => o.id === p.origem)?.nome, ehManual(p) ? 'Manual' : 'Agente IA', p.veio_do_site ? 'sim' : 'não', statusNome(p.status),
      p.prazo ? new Date(`${p.prazo}T12:00:00`).toLocaleDateString('pt-BR') : '', p.itens.map((i) => `${i.quantidade}x ${i.nome}`).join(' | '), p.valor_total.toFixed(2).replace('.', ',')]),
  ])

  return (
    <>
      <Topo titulo="Pedidos" sub="Do agente de IA e os registrados à mão pelo atendente e no balcão">
        <Periodo />
        <button className="adm-btn adm-btn-escuro" onClick={() => setNovo(true)}>+ Novo pedido</button>
      </Topo>

      {r.dados && (
        <div className="adm-canais">
          <button className={canal === 'todos' ? 'on' : ''} onClick={() => setCanal('todos')} aria-pressed={canal === 'todos'}>
            <span>Todos os pedidos</span><b>{fmtN(periodo.length)}</b><small>{fmtR(soma(periodo))} em {dias} dias</small>
          </button>
          <button className={canal === 'ia' ? 'on' : ''} onClick={() => setCanal('ia')} aria-pressed={canal === 'ia'}>
            <span><i className="s-ia" />Feitos pelo agente de IA</span><b>{fmtN(ia.length)}</b><small>{fmtR(soma(ia))} · ticket {fmtR(ticket(ia))}</small>
          </button>
          <button className={canal === 'manual' ? 'on' : ''} onClick={() => setCanal('manual')} aria-pressed={canal === 'manual'}>
            <span><i className="s-outros" />Registrados à mão</span><b>{fmtN(manuais.length)}</b><small>{fmtR(soma(manuais))} · ticket {fmtR(ticket(manuais))}</small>
          </button>
          <button className={`adm-canal-alerta ${soAtrasados ? 'on' : ''}`} onClick={() => setSoAtrasados((v) => !v)} aria-pressed={soAtrasados}>
            <span>Prazos vencidos</span><b>{fmtN(atrasados.length)}</b><small>{soAtrasados ? 'Mostrando só os atrasados' : 'Clique para ver só eles'}</small>
          </button>
        </div>
      )}

      <div className="adm-filtros">
        <div className="adm-chips" role="tablist" aria-label="Status">
          <button role="tab" aria-selected={filtro === 'abertos'} className={filtro === 'abertos' ? 'on' : ''} onClick={() => setFiltro('abertos')}>Em aberto <small>{todos.filter((p) => doCanal(p) && EM_ABERTO.includes(p.status)).length}</small></button>
          {STATUS.map((s) => <button role="tab" key={s.id} aria-selected={filtro === s.id} className={filtro === s.id ? 'on' : ''} onClick={() => setFiltro(s.id)}>{s.nome} <small>{conta(s.id)}</small></button>)}
          <button role="tab" aria-selected={filtro === 'todos'} className={filtro === 'todos' ? 'on' : ''} onClick={() => setFiltro('todos')}>Todos do período</button>
        </div>
        <div className="adm-filtros-l adm-filtros-5">
          <input className="adm-input" type="search" placeholder="Buscar cliente, produto, número ou telefone" value={busca} onChange={(e) => setBusca(e.target.value)} aria-label="Buscar pedido" />
          <select className="adm-input" value={origem} onChange={(e) => setOrigem(e.target.value as Origem | '')} aria-label="Origem">
            <option value="">Todas as origens</option>
            {ORIGENS.map((o) => <option key={o.id} value={o.id}>{o.nome}</option>)}
          </select>
          <select className="adm-input" value={produto} onChange={(e) => setProduto(e.target.value)} aria-label="Produto">
            <option value="">Todos os produtos</option>
            {produtosUsados.map((i) => <option key={i.id} value={i.id}>{i.nome}</option>)}
          </select>
          <select className="adm-input" value={ordem} onChange={(e) => setOrdem(e.target.value as Ordem)} aria-label="Ordenar">
            <option value="recentes">Mais recentes</option>
            <option value="valor">Maior valor</option>
            <option value="prazo">Prazo mais próximo</option>
          </select>
          <button className="adm-btn" onClick={csv} disabled={!lista.length}>Exportar planilha</button>
        </div>
      </div>

      {r.erro ? <Erro msg={r.erro} tentar={r.recarregar} /> : !r.dados ? <Carregando /> : (
        <section className="adm-card adm-card-tab">
          {lista.length === 0 ? <p className="adm-vazio">Nenhum pedido com esses filtros.</p> : (
            <>
              <p className="adm-total">{lista.length} {lista.length === 1 ? 'pedido' : 'pedidos'} · {fmtR(soma(lista))}</p>
              <table className="adm-tab adm-tab-pedidos">
                <thead><tr><th>Cliente</th><th>Nº</th><th>Itens</th><th>Origem</th><th>Status</th><th className="dir">Valor</th></tr></thead>
                <tbody>
                  {lista.slice(0, 300).map((p) => (
                    <tr key={p.id} onClick={() => abrir(p.id)} tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && abrir(p.id)}>
                      <td className="adm-td-cli"><Avatar nome={p.cliente_nome} /><span><b>{p.cliente_nome}</b><small>{p.empresa ?? p.cliente_cidade}</small></span></td>
                      <td className="adm-td-n">#{p.numero}<small>{quando(p.criado_em)}</small></td>
                      <td className="adm-td-itens">{p.itens.map((i) => `${i.quantidade}× ${i.nome}`).join(', ')}</td>
                      <td><OrigemTag origem={p.origem} site={p.veio_do_site} /></td>
                      <td><div className="adm-td-st"><Selo status={p.status} /><Prazo p={p} /></div></td>
                      <td className="dir"><b>{fmtR(p.valor_total)}</b></td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {lista.length > 300 && <p className="adm-nota">Mostrando 300. Use a busca, os filtros ou a planilha para ver o resto.</p>}
            </>
          )}
        </section>
      )}

      {sel && <DetalhePedido p={sel} fechar={() => abrir(null)} mudou={r.recarregar} />}
      {novo && <NovoForm fechar={() => setNovo(false)} criado={(p) => { setNovo(false); r.recarregar(); abrir(p.id) }} />}
    </>
  )
}

export function DetalhePedido({ p, fechar, mudou }: { p: Pedido; fechar: () => void; mudou: () => void }) {
  const [salvando, setSalvando] = useState(false)
  const mudar = async (s: Status) => { setSalvando(true); try { await fonte.mudarStatus(p.id, s); await mudou() } finally { setSalvando(false) } }
  const prox = STATUS[STATUS.findIndex((s) => s.id === p.status) + 1]
  const tel = soDigitos(p.cliente_telefone)
  const demo = fonte.modo === 'demo'
  return (
    <Gaveta fechar={fechar} titulo={<div className="adm-gaveta-tit"><Avatar nome={p.cliente_nome} /><div><h2>{p.cliente_nome} <span>#{p.numero}</span></h2><span className="adm-gaveta-m"><Selo status={p.status} /><OrigemTag origem={p.origem} site={p.veio_do_site} /><Prazo p={p} /></span></div></div>}
      rodape={<>
        <label className="adm-campo adm-campo-linha"><span>Status</span>
          <select className="adm-input" value={p.status} disabled={salvando} onChange={(e) => mudar(e.target.value as Status)}>
            {STATUS.map((s) => <option key={s.id} value={s.id}>{s.nome}</option>)}
          </select>
        </label>
        {prox && p.status !== 'cancelado' && prox.id !== 'cancelado' && <button className="adm-btn adm-btn-escuro" disabled={salvando} onClick={() => mudar(prox.id)}>Marcar como {prox.nome.toLowerCase()}</button>}
      </>}>
      <dl className="adm-dados">
        <div><dt>Telefone</dt><dd>{p.cliente_telefone ? (demo ? p.cliente_telefone : <a href={`https://wa.me/55${tel.replace(/^55/, '')}`} target="_blank" rel="noreferrer">{p.cliente_telefone} · abrir WhatsApp</a>) : '–'}</dd></div>
        <div><dt>Cidade</dt><dd>{p.cliente_cidade || '–'}</dd></div>
        {p.empresa && <div><dt>Empresa</dt><dd>{p.empresa}</dd></div>}
        <div><dt>Entrega</dt><dd>{p.forma_entrega === 'envio' ? 'Envio' : p.forma_entrega === 'retirada' ? 'Retirada na loja' : '–'}</dd></div>
        {p.prazo && <div><dt>Prazo</dt><dd>{new Date(`${p.prazo}T12:00:00`).toLocaleDateString('pt-BR')}</dd></div>}
        <div><dt>Criado</dt><dd>{new Date(p.criado_em).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}</dd></div>
        <div><dt>Registro</dt><dd>{ehManual(p) ? 'Manual (atendente ou balcão)' : 'Automático (agente de IA)'}</dd></div>
      </dl>

      <h3 className="adm-sub">Itens</h3>
      <table className="adm-tab adm-tab-itens">
        <thead><tr><th>Produto</th><th className="dir">Qtd.</th><th className="dir">Unit.</th><th className="dir">Total</th></tr></thead>
        <tbody>{p.itens.map((i, k) => <tr key={k}><td>{i.nome}{i.personalizacao && <small>Gravação: {i.personalizacao}</small>}</td><td className="dir">{i.quantidade}</td><td className="dir">{fmtR(i.valor_unitario)}</td><td className="dir">{fmtR(i.quantidade * i.valor_unitario)}</td></tr>)}</tbody>
        <tfoot><tr><td colSpan={3}>Total</td><td className="dir">{fmtR(p.valor_total)}</td></tr></tfoot>
      </table>

      {p.observacao && <><h3 className="adm-sub">Observação</h3><p className="adm-texto">{p.observacao}</p></>}
      {p.resumo_agente && <><h3 className="adm-sub">Resumo do agente de IA</h3><p className="adm-texto adm-texto-ia">{p.resumo_agente}</p></>}

      {!!p.historico?.length && <>
        <h3 className="adm-sub">Histórico</h3>
        <ol className="adm-hist">{[...p.historico].reverse().map((h, k) => <li key={k}><b>{statusNome(h.status)}</b><span>{quando(h.criado_em)}{h.autor ? ` · ${h.autor}` : ''}</span></li>)}</ol>
      </>}
      {p.origem === 'agente_ia' && <p className="adm-nota">{CONVERSA.pedido_criado}: o agente montou este pedido na conversa do WhatsApp.</p>}
    </Gaveta>
  )
}

const ITEM_VAZIO: ItemPedido = { produto_id: '', nome: '', quantidade: 1, valor_unitario: 0, personalizacao: '' }

function NovoForm({ fechar, criado }: { fechar: () => void; criado: (p: Pedido) => void }) {
  const [f, setF] = useState({ cliente_nome: '', cliente_telefone: '', cliente_cidade: 'Araguaína-TO', empresa: '', origem: 'atendente' as Origem, veio_do_site: false, status: 'novo' as Status, forma_entrega: 'retirada' as 'retirada' | 'envio', prazo: '', observacao: '' })
  const [itens, setItens] = useState<ItemPedido[]>([{ ...ITEM_VAZIO }])
  const [produtos, setProdutos] = useState<Produto[]>([])
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)
  useEffect(() => { fonte.produtos().then(setProdutos).catch(() => {}) }, [])
  const set = (k: keyof typeof f, v: string | boolean) => setF((x) => ({ ...x, [k]: v }))
  const setItem = (k: number, campo: keyof ItemPedido, v: string | number) => setItens((l) => l.map((it, i) => {
    if (i !== k) return it
    if (campo === 'produto_id') {
      const p = produtos.find((x) => x.id === v)
      return { ...it, produto_id: String(v), nome: p?.nome ?? ITENS.find((x) => x.id === v)?.nome ?? it.nome, valor_unitario: p?.preco || it.valor_unitario }
    }
    return { ...it, [campo]: v }
  }))
  const enviar = async (e: FormEvent) => {
    e.preventDefault(); setErro('')
    const ok = itens.filter((i) => i.nome.trim() && i.quantidade > 0)
    if (!f.cliente_nome.trim()) return setErro('Informe o nome do cliente.')
    if (!ok.length) return setErro('Adicione pelo menos um item com nome e quantidade.')
    setSalvando(true)
    try {
      const n: NovoPedido = { ...f, cliente_nome: f.cliente_nome.trim(), empresa: f.empresa || undefined, prazo: f.prazo || undefined, observacao: f.observacao || undefined, itens: ok.map((i) => ({ ...i, produto_id: i.produto_id || undefined, personalizacao: i.personalizacao || undefined })) }
      criado(await fonte.criarPedido(n))
    } catch (x) { setErro(String((x as Error).message)) } finally { setSalvando(false) }
  }
  const lista = produtos.length ? produtos.filter((p) => p.ativo) : ITENS.map((i) => ({ id: i.id, nome: i.nome, preco: 0, estoque: null as number | null }))
  return (
    <Gaveta fechar={fechar} titulo={<div><h2>Novo pedido</h2><p className="adm-gaveta-s">Registro manual: pedido feito no WhatsApp com o atendente ou no balcão.</p></div>}
      rodape={<><span className="adm-total-form">Total {fmtR(totalItens(itens))}</span><button form="novo-pedido" className="adm-btn adm-btn-escuro" disabled={salvando}>{salvando ? 'Salvando…' : 'Salvar pedido'}</button></>}>
      <form id="novo-pedido" className="adm-form" onSubmit={enviar}>
        <div className="adm-form-2">
          <label className="adm-campo"><span>Cliente *</span><input className="adm-input" value={f.cliente_nome} onChange={(e) => set('cliente_nome', e.target.value)} autoFocus /></label>
          <label className="adm-campo"><span>Telefone</span><input className="adm-input" inputMode="tel" value={f.cliente_telefone} onChange={(e) => set('cliente_telefone', e.target.value)} placeholder="(63) 9…" /></label>
          <label className="adm-campo"><span>Cidade</span><input className="adm-input" value={f.cliente_cidade} onChange={(e) => set('cliente_cidade', e.target.value)} /></label>
          <label className="adm-campo"><span>Empresa</span><input className="adm-input" value={f.empresa} onChange={(e) => set('empresa', e.target.value)} placeholder="Opcional" /></label>
          <label className="adm-campo"><span>Onde foi feito</span>
            <select className="adm-input" value={f.origem} onChange={(e) => set('origem', e.target.value)}>{ORIGENS.filter((o) => o.id !== 'agente_ia').map((o) => <option key={o.id} value={o.id}>{o.nome}</option>)}</select></label>
          <label className="adm-campo"><span>Status</span>
            <select className="adm-input" value={f.status} onChange={(e) => set('status', e.target.value)}>{STATUS.map((s) => <option key={s.id} value={s.id}>{s.nome}</option>)}</select></label>
          <label className="adm-campo"><span>Entrega</span>
            <select className="adm-input" value={f.forma_entrega} onChange={(e) => set('forma_entrega', e.target.value)}><option value="retirada">Retirada na loja</option><option value="envio">Envio</option></select></label>
          <label className="adm-campo"><span>Prazo</span><input className="adm-input" type="date" value={f.prazo} onChange={(e) => set('prazo', e.target.value)} /></label>
        </div>
        <label className="adm-check"><input type="checkbox" checked={f.veio_do_site} onChange={(e) => set('veio_do_site', e.target.checked)} /> O cliente chegou pelo site</label>

        <h3 className="adm-sub">Itens</h3>
        {itens.map((it, k) => (
          <fieldset key={k} className="adm-item">
            <label className="adm-campo adm-campo-largo"><span>Produto</span>
              <select className="adm-input" value={it.produto_id} onChange={(e) => setItem(k, 'produto_id', e.target.value)}>
                <option value="">Outro (escrever abaixo)</option>
                {lista.map((p) => <option key={p.id} value={p.id}>{p.nome}{p.preco ? ` · ${fmtR(p.preco)}` : ''}{p.estoque === 0 ? ' · sem estoque' : ''}</option>)}
              </select></label>
            {!it.produto_id && <label className="adm-campo adm-campo-largo"><span>Descrição</span><input className="adm-input" value={it.nome} onChange={(e) => setItem(k, 'nome', e.target.value)} /></label>}
            <label className="adm-campo"><span>Quantidade</span><input className="adm-input" type="number" min={1} value={it.quantidade} onChange={(e) => setItem(k, 'quantidade', Number(e.target.value))} /></label>
            <label className="adm-campo"><span>Valor unitário (R$)</span><input className="adm-input" type="number" min={0} step="0.01" value={it.valor_unitario || ''} onChange={(e) => setItem(k, 'valor_unitario', Number(e.target.value))} /></label>
            <label className="adm-campo adm-campo-largo"><span>Gravação</span><input className="adm-input" value={it.personalizacao} onChange={(e) => setItem(k, 'personalizacao', e.target.value)} placeholder="Ex.: logo da empresa na tampa" /></label>
            {itens.length > 1 && <button type="button" className="adm-link adm-link-perigo" onClick={() => setItens((l) => l.filter((_, i) => i !== k))}>Remover item</button>}
          </fieldset>
        ))}
        <button type="button" className="adm-btn" onClick={() => setItens((l) => [...l, { ...ITEM_VAZIO }])}>+ Adicionar item</button>
        <label className="adm-campo"><span>Observação</span><textarea className="adm-input" rows={3} value={f.observacao} onChange={(e) => set('observacao', e.target.value)} /></label>
        {erro && <p className="adm-form-erro" role="alert">{erro}</p>}
      </form>
    </Gaveta>
  )
}
