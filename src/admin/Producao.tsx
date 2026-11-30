// Quadro de produção: cada pedido em aberto é um cartão na coluna da sua etapa.
// No computador dá para arrastar o cartão para outra coluna; em qualquer tela o botão "Avançar" leva à próxima etapa.
import { DragEvent, useMemo, useState } from 'react'
import { Carregando, Erro, Numero, Prazo, Topo, semAcento, useCarregar } from './comum'
import { fonte } from './fonte'
import { fmtN, fmtR } from './graficos'
import { DetalhePedido } from './Pedidos'
import { EM_ABERTO, STATUS, ehManual, prazoInfo, type Pedido, type Status } from './tipos'

const PROXIMO: Partial<Record<Status, Status>> = { novo: 'orcamento', orcamento: 'aprovado', aprovado: 'producao', producao: 'pronto', pronto: 'entregue' }
const ROTULO_PROX: Partial<Record<Status, string>> = { novo: 'Orçamento enviado', orcamento: 'Aprovado', aprovado: 'Produzir', producao: 'Pronto', pronto: 'Entregue' }

export default function Producao() {
  const r = useCarregar(() => fonte.pedidos(), [])
  const [canal, setCanal] = useState<'todos' | 'ia' | 'manual'>('todos')
  const [busca, setBusca] = useState('')
  const [aberto, setAberto] = useState<string | null>(null)
  const [arrastando, setArrastando] = useState<string | null>(null)
  const [alvo, setAlvo] = useState<Status | null>(null)
  const [movendo, setMovendo] = useState<string | null>(null)
  const [expandidas, setExpandidas] = useState<Status[]>([])

  const abertos = useMemo(() => {
    const q = semAcento(busca.trim())
    return (r.dados ?? []).filter((p) => EM_ABERTO.includes(p.status) &&
      (canal === 'todos' || (canal === 'ia' ? !ehManual(p) : ehManual(p))) &&
      (!q || semAcento(`${p.numero} ${p.cliente_nome} ${p.empresa ?? ''} ${p.itens.map((i) => i.nome).join(' ')}`).includes(q)))
      .sort((a, b) => (a.prazo ?? '9999').localeCompare(b.prazo ?? '9999') || a.criado_em.localeCompare(b.criado_em))
  }, [r.dados, canal, busca])

  if (r.erro) return <><Topo titulo="Produção" /><Erro msg={r.erro} tentar={r.recarregar} /></>
  if (!r.dados) return <><Topo titulo="Produção" /><Carregando /></>

  const mover = async (id: string, s: Status) => { setMovendo(id); try { await fonte.mudarStatus(id, s); await r.recarregar() } finally { setMovendo(null) } }
  const soltar = (s: Status) => (e: DragEvent) => { e.preventDefault(); const id = e.dataTransfer.getData('text/plain'); setAlvo(null); setArrastando(null); const p = abertos.find((x) => x.id === id); if (p && p.status !== s) mover(id, s) }
  const todosAbertos = r.dados.filter((p) => EM_ABERTO.includes(p.status))
  const atrasados = todosAbertos.filter((p) => (prazoInfo(p)?.dias ?? 0) < 0)
  const semana = todosAbertos.filter((p) => { const d = prazoInfo(p)?.dias; return d !== undefined && d >= 0 && d <= 7 })
  const sel = r.dados.find((p) => p.id === aberto) ?? null

  return (
    <div className="adm-pagina">
      <Topo titulo="Produção" sub="Pedidos em aberto por etapa. Arraste o cartão ou use “Avançar” para mudar a etapa." />
      <div className="adm-nums">
        <Numero rotulo="Em aberto" atual={todosAbertos.length} nota={fmtR(todosAbertos.reduce((s, p) => s + p.valor_total, 0))} destaque />
        <Numero rotulo="Na gravação agora" atual={todosAbertos.filter((p) => p.status === 'producao').length} nota="pedidos em produção" />
        <Numero rotulo="Entregas nos próximos 7 dias" atual={semana.length} />
        <Numero rotulo="Prazos vencidos" atual={atrasados.length} nota={atrasados.length ? 'resolva primeiro' : 'tudo em dia'} />
      </div>

      <div className="adm-filtros-l adm-filtros-quadro">
        <input className="adm-input" type="search" placeholder="Buscar cliente, produto ou número" value={busca} onChange={(e) => setBusca(e.target.value)} aria-label="Buscar no quadro" />
        <div className="adm-seg adm-seg-simples" role="group" aria-label="Tipo de pedido">
          {([['todos', 'Todos'], ['ia', 'Agente de IA'], ['manual', 'Manuais']] as const).map(([v, n]) => <button key={v} className={canal === v ? 'on' : ''} aria-pressed={canal === v} onClick={() => setCanal(v)}><span>{n}</span></button>)}
        </div>
      </div>

      <div className="adm-quadro">
        {STATUS.filter((s) => EM_ABERTO.includes(s.id)).map((col) => {
          const cards = abertos.filter((p) => p.status === col.id)
          return (
            <section key={col.id} className={`adm-coluna ${alvo === col.id ? 'alvo' : ''}`}
              onDragOver={(e) => { e.preventDefault(); setAlvo(col.id) }} onDragLeave={() => setAlvo((a) => (a === col.id ? null : a))} onDrop={soltar(col.id)}>
              <header><span className={`adm-coluna-pt st-${col.id}`}><i /></span><h2>{col.nome}</h2><b>{fmtN(cards.length)}</b></header>
              <p className="adm-coluna-soma">{fmtR(cards.reduce((s, p) => s + p.valor_total, 0))}</p>
              <div className="adm-coluna-cards">
                {cards.length === 0 && <p className="adm-coluna-vazia">Nenhum pedido</p>}
                {cards.slice(0, expandidas.includes(col.id) ? cards.length : 8).map((p) => <Cartao key={p.id} p={p} movendo={movendo === p.id} arrastando={arrastando === p.id}
                  abrir={() => setAberto(p.id)} avancar={() => PROXIMO[p.status] && mover(p.id, PROXIMO[p.status]!)}
                  inicio={(e) => { e.dataTransfer.setData('text/plain', p.id); e.dataTransfer.effectAllowed = 'move'; setArrastando(p.id) }} fim={() => { setArrastando(null); setAlvo(null) }} />)}
                {cards.length > 8 && <button className="adm-coluna-mais" onClick={() => setExpandidas((l) => (l.includes(col.id) ? l.filter((x) => x !== col.id) : [...l, col.id]))}>{expandidas.includes(col.id) ? 'Mostrar menos' : `Mostrar mais ${cards.length - 8}`}</button>}
              </div>
            </section>
          )
        })}
      </div>

      {sel && <DetalhePedido p={sel} fechar={() => setAberto(null)} mudou={r.recarregar} />}
    </div>
  )
}

function Cartao({ p, abrir, avancar, inicio, fim, movendo, arrastando }: { p: Pedido; abrir: () => void; avancar: () => void; inicio: (e: DragEvent) => void; fim: () => void; movendo: boolean; arrastando: boolean }) {
  const gravacao = p.itens.some((i) => i.personalizacao)
  return (
    <article className={`adm-cartao ${arrastando ? 'arrastando' : ''} ${movendo ? 'movendo' : ''}`} draggable onDragStart={inicio} onDragEnd={fim}>
      <button className="adm-cartao-abre" onClick={abrir} aria-label={`Abrir pedido ${p.numero} de ${p.cliente_nome}`}>
        <span className="adm-cartao-t"><b>{p.cliente_nome}</b><small>#{p.numero}</small></span>
        {p.empresa && <span className="adm-cartao-emp">{p.empresa}</span>}
        <span className="adm-cartao-itens">{p.itens.map((i) => `${i.quantidade}× ${i.nome}`).join(', ')}</span>
        <span className="adm-cartao-tags">
          <span className={`adm-cartao-or ${ehManual(p) ? 'manual' : 'ia'}`}><i />{ehManual(p) ? 'Manual' : 'Agente IA'}</span>
          {gravacao && <span className="adm-cartao-grav">Gravação</span>}
          <Prazo p={p} />
        </span>
      </button>
      <footer>
        <b>{fmtR(p.valor_total)}</b>
        {PROXIMO[p.status] && <button className="adm-cartao-av" onClick={avancar} disabled={movendo}>{ROTULO_PROX[p.status]} →</button>}
      </footer>
    </article>
  )
}
