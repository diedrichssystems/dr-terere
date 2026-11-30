// Clientes: montados a partir dos pedidos (agente de IA e manuais), agrupados pelo telefone.
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Avatar, Carregando, Erro, Gaveta, Numero, Periodo, Selo, Topo, baixarCsv, quando, semAcento, soDigitos, useCarregar, usePeriodo } from './comum'
import { fonte } from './fonte'
import { fmtN, fmtR } from './graficos'
import { ehManual, type Pedido } from './tipos'

type Cliente = {
  chave: string; nome: string; telefone?: string; cidade?: string; empresa?: string
  pedidos: Pedido[]; total: number; primeiro: string; ultimo: string; ia: number; manual: number; site: boolean
}
type Segmento = 'todos' | 'recorrentes' | 'novos' | 'sumidos' | 'empresas'
type Ordem = 'total' | 'pedidos' | 'recente'

function agrupar(pedidos: Pedido[]): Cliente[] {
  const m = new Map<string, Cliente>()
  for (const p of pedidos) {
    const chave = soDigitos(p.cliente_telefone) || semAcento(p.cliente_nome)
    let c = m.get(chave)
    if (!c) { c = { chave, nome: p.cliente_nome, telefone: p.cliente_telefone, cidade: p.cliente_cidade, empresa: p.empresa, pedidos: [], total: 0, primeiro: p.criado_em, ultimo: p.criado_em, ia: 0, manual: 0, site: false }; m.set(chave, c) }
    c.pedidos.push(p)
    if (p.status !== 'cancelado') c.total += p.valor_total
    if (p.criado_em < c.primeiro) c.primeiro = p.criado_em
    if (p.criado_em > c.ultimo) { c.ultimo = p.criado_em; c.nome = p.cliente_nome; c.cidade = p.cliente_cidade ?? c.cidade }
    c.empresa = c.empresa ?? p.empresa
    c.site ||= p.veio_do_site
    if (ehManual(p)) c.manual++; else c.ia++
  }
  for (const c of m.values()) c.pedidos.sort((a, b) => b.criado_em.localeCompare(a.criado_em))
  return [...m.values()]
}

export default function Clientes() {
  const { dias } = usePeriodo()
  const r = useCarregar(() => fonte.pedidos(), [])
  const [busca, setBusca] = useState('')
  const [seg, setSeg] = useState<Segmento>('todos')
  const [canal, setCanal] = useState<'' | 'ia' | 'manual'>('')
  const [ordem, setOrdem] = useState<Ordem>('total')
  const [aberto, setAberto] = useState<string | null>(null)

  const clientes = useMemo(() => agrupar(r.dados ?? []), [r.dados])
  const desde = useMemo(() => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (dias - 1)); return d.toISOString() }, [dias])
  const sumiu = useMemo(() => { const d = new Date(); d.setDate(d.getDate() - 60); return d.toISOString() }, [])

  const lista = useMemo(() => {
    const q = semAcento(busca.trim())
    const l = clientes.filter((c) =>
      (seg === 'todos' || (seg === 'recorrentes' && c.pedidos.length > 1) || (seg === 'novos' && c.primeiro >= desde) || (seg === 'sumidos' && c.ultimo < sumiu) || (seg === 'empresas' && !!c.empresa)) &&
      (!canal || (canal === 'ia' ? c.ia > 0 : c.manual > 0)) &&
      (!q || semAcento(`${c.nome} ${c.empresa ?? ''} ${c.cidade ?? ''}`).includes(q) || (soDigitos(q) && soDigitos(c.telefone).includes(soDigitos(q)))))
    l.sort((a, b) => ordem === 'total' ? b.total - a.total : ordem === 'pedidos' ? b.pedidos.length - a.pedidos.length : b.ultimo.localeCompare(a.ultimo))
    return l
  }, [clientes, busca, seg, canal, ordem, desde, sumiu])

  if (r.erro) return <><Topo titulo="Clientes"><Periodo /></Topo><Erro msg={r.erro} tentar={r.recarregar} /></>
  if (!r.dados) return <><Topo titulo="Clientes"><Periodo /></Topo><Carregando /></>

  const ativos = clientes.filter((c) => c.ultimo >= desde)
  const novos = clientes.filter((c) => c.primeiro >= desde)
  const recorrentes = clientes.filter((c) => c.pedidos.length > 1)
  const sel = clientes.find((c) => c.chave === aberto) ?? null
  const csv = () => baixarCsv('clientes-dr-terere', [
    ['Cliente', 'Telefone', 'Cidade', 'Empresa', 'Pedidos', 'Total', 'Primeiro pedido', 'Último pedido', 'Pelo agente', 'Manuais'],
    ...lista.map((c) => [c.nome, c.telefone, c.cidade, c.empresa, c.pedidos.length, c.total.toFixed(2).replace('.', ','), new Date(c.primeiro).toLocaleDateString('pt-BR'), new Date(c.ultimo).toLocaleDateString('pt-BR'), c.ia, c.manual]),
  ])
  const SEGS: [Segmento, string, number][] = [
    ['todos', 'Todos', clientes.length], ['recorrentes', 'Compram de novo', recorrentes.length], ['novos', `Novos em ${dias} dias`, novos.length],
    ['sumidos', 'Sem comprar há 60 dias', clientes.filter((c) => c.ultimo < sumiu).length], ['empresas', 'Empresas', clientes.filter((c) => c.empresa).length],
  ]

  return (
    <div className="adm-pagina" key={dias}>
      <Topo titulo="Clientes" sub="Quem já comprou, pelo agente de IA ou registrado à mão"><Periodo /></Topo>
      <div className="adm-nums">
        <Numero rotulo="Clientes" atual={clientes.length} nota={`${fmtN(ativos.length)} compraram nos últimos ${dias} dias`} destaque />
        <Numero rotulo="Novos no período" atual={novos.length} />
        <Numero rotulo="Compram de novo" atual={recorrentes.length} valor={`${clientes.length ? Math.round((recorrentes.length / clientes.length) * 100) : 0}%`} nota={`${fmtN(recorrentes.length)} clientes com 2 pedidos ou mais`} />
        <Numero rotulo="Valor médio por cliente" atual={clientes.length ? clientes.reduce((s, c) => s + c.total, 0) / clientes.length : 0} formato={fmtR} />
      </div>

      <div className="adm-filtros">
        <div className="adm-chips" role="tablist" aria-label="Segmento">
          {SEGS.map(([id, nome, n]) => <button key={id} role="tab" aria-selected={seg === id} className={seg === id ? 'on' : ''} onClick={() => setSeg(id)}>{nome} <small>{n}</small></button>)}
        </div>
        <div className="adm-filtros-l adm-filtros-4">
          <input className="adm-input" type="search" placeholder="Buscar nome, empresa, cidade ou telefone" value={busca} onChange={(e) => setBusca(e.target.value)} aria-label="Buscar cliente" />
          <select className="adm-input" value={canal} onChange={(e) => setCanal(e.target.value as '' | 'ia' | 'manual')} aria-label="Como compra">
            <option value="">Agente e manuais</option><option value="ia">Compraram pelo agente</option><option value="manual">Compraram à mão</option>
          </select>
          <select className="adm-input" value={ordem} onChange={(e) => setOrdem(e.target.value as Ordem)} aria-label="Ordenar">
            <option value="total">Quem mais gastou</option><option value="pedidos">Mais pedidos</option><option value="recente">Compra mais recente</option>
          </select>
          <button className="adm-btn" onClick={csv} disabled={!lista.length}>Exportar planilha</button>
        </div>
      </div>

      <section className="adm-card adm-card-tab">
        {lista.length === 0 ? <p className="adm-vazio">Nenhum cliente com esses filtros.</p> : (
          <>
            <p className="adm-total">{fmtN(lista.length)} clientes · {fmtR(lista.reduce((s, c) => s + c.total, 0))} em compras</p>
            <table className="adm-tab adm-tab-clientes">
              <thead><tr><th>Cliente</th><th>Cidade</th><th className="dir">Pedidos</th><th className="dir">Total</th><th>Última compra</th><th>Como compra</th></tr></thead>
              <tbody>
                {lista.slice(0, 300).map((c) => (
                  <tr key={c.chave} onClick={() => setAberto(c.chave)} tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && setAberto(c.chave)}>
                    <td className="adm-td-cli"><Avatar nome={c.nome} /><span><b>{c.nome}</b><small>{c.empresa ?? c.telefone}</small></span></td>
                    <td>{c.cidade ?? '–'}</td>
                    <td className="dir">{c.pedidos.length}</td>
                    <td className="dir"><b>{fmtR(c.total)}</b></td>
                    <td>{quando(c.ultimo)}</td>
                    <td><span className="adm-canais-mini">{c.ia > 0 && <span className="ia"><i />Agente {c.ia}</span>}{c.manual > 0 && <span className="manual"><i />Manual {c.manual}</span>}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
      </section>

      {sel && (
        <Gaveta fechar={() => setAberto(null)} titulo={<div className="adm-gaveta-tit"><Avatar nome={sel.nome} /><div><h2>{sel.nome}</h2><p className="adm-gaveta-s">{[sel.empresa, sel.cidade].filter(Boolean).join(' · ') || 'Cliente'}</p></div></div>}>
          <div className="adm-mini-nums">
            <div><span>Pedidos</span><b>{sel.pedidos.length}</b></div>
            <div><span>Total</span><b>{fmtR(sel.total)}</b></div>
            <div><span>Ticket</span><b>{fmtR(sel.total / Math.max(1, sel.pedidos.filter((p) => p.status !== 'cancelado').length))}</b></div>
          </div>
          <dl className="adm-dados">
            <div><dt>Telefone</dt><dd>{sel.telefone ? (fonte.modo === 'demo' ? sel.telefone : <a href={`https://wa.me/55${soDigitos(sel.telefone).replace(/^55/, '')}`} target="_blank" rel="noreferrer">{sel.telefone} · abrir WhatsApp</a>) : '–'}</dd></div>
            <div><dt>Cliente desde</dt><dd>{new Date(sel.primeiro).toLocaleDateString('pt-BR')}</dd></div>
            <div><dt>Como compra</dt><dd>{sel.ia && sel.manual ? 'Agente de IA e manual' : sel.ia ? 'Pelo agente de IA' : 'Registrado à mão'}</dd></div>
            <div><dt>Chegou pelo site</dt><dd>{sel.site ? 'Sim' : 'Não'}</dd></div>
          </dl>
          <h3 className="adm-sub">Pedidos</h3>
          <ul className="adm-lista adm-lista-compacta">
            {sel.pedidos.map((p) => (
              <li key={p.id}>
                <Link to={`/admin/pedidos?id=${p.id}`}>
                  <span className="adm-lista-c"><b>#{p.numero} · {quando(p.criado_em)}</b><small>{p.itens.map((i) => `${i.quantidade}× ${i.nome}`).join(', ')}</small></span>
                  <span className="adm-lista-s"><b>{fmtR(p.valor_total)}</b><Selo status={p.status} /></span>
                </Link>
              </li>
            ))}
          </ul>
        </Gaveta>
      )}
    </div>
  )
}
