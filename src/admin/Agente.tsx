import { Link } from 'react-router-dom'
import { Avatar, Carregando, Erro, Numero, Periodo, Topo, quando, useCarregar, usePeriodo } from './comum'
import { fonte } from './fonte'
import { Linha, Partes, Quadro, dataLonga, fmtN, fmtR } from './graficos'
import { CONVERSA, type Conversa, type StatusConversa } from './tipos'

const CLASSE: Record<StatusConversa, string> = { pedido_criado: 's-ia', transferida: 's-outros', encerrada: 's-cinza', em_andamento: 's-claro' }

export default function Agente() {
  const { dias } = usePeriodo()
  const r = useCarregar(() => Promise.all([fonte.conversas(dias), fonte.pedidos()]), [dias])
  if (r.erro) return <><Topo titulo="Agente de IA"><Periodo /></Topo><Erro msg={r.erro} tentar={r.recarregar} /></>
  if (!r.dados) return <><Topo titulo="Agente de IA"><Periodo /></Topo><Carregando /></>
  const [conversas, pedidos] = r.dados

  if (!conversas.length) return (
    <>
      <Topo titulo="Agente de IA" sub="Atendimento automático no WhatsApp"><Periodo /></Topo>
      <section className="adm-card adm-espera">
        <h2>O agente ainda não está ligado</h2>
        <p>Quando o agente de IA começar a atender no WhatsApp, cada conversa e cada pedido que ele montar aparecem aqui sozinhos: quantas pessoas ele atendeu, quantas viraram pedido, quantas ele passou para um atendente e o resumo de cada conversa.</p>
        <p>Os pedidos do agente também entram na lista de <Link className="adm-link" to="/admin/pedidos">Pedidos</Link>, com a origem "Agente IA".</p>
      </section>
    </>
  )

  const conta = (s: StatusConversa) => conversas.filter((c) => c.status === s).length
  const viraram = conta('pedido_criado')
  const pedIA = pedidos.filter((p) => p.origem === 'agente_ia' && conversas.some((c) => c.id === p.conversa_id))
  const fat = pedIA.filter((p) => p.status !== 'cancelado').reduce((s, p) => s + p.valor_total, 0)
  const tempos = conversas.map((c) => c.tempo_resposta_seg).filter((t): t is number => t != null)
  const tempo = tempos.length ? Math.round(tempos.reduce((a, b) => a + b, 0) / tempos.length) : 0
  const porDia = new Map<string, number>()
  const hoje = new Date(); hoje.setHours(0, 0, 0, 0)
  for (let k = dias - 1; k >= 0; k--) { const d = new Date(hoje); d.setDate(d.getDate() - k); porDia.set(d.toLocaleDateString('sv-SE'), 0) }
  for (const c of conversas) { const d = new Date(c.iniciada_em).toLocaleDateString('sv-SE'); if (porDia.has(d)) porDia.set(d, porDia.get(d)! + 1) }
  const serie = [...porDia].map(([x, y]) => ({ x, y }))
  const pct = (a: number) => `${Math.round((a / conversas.length) * 100)}%`
  const pedidoDa = (c: Conversa) => pedidos.find((p) => p.conversa_id === c.id)

  return (
    <div className="adm-pagina" key={dias}>
      <Topo titulo="Agente de IA" sub="Atendimento automático no WhatsApp"><Periodo /></Topo>
      <div className="adm-nums">
        <Numero rotulo="Conversas atendidas" atual={conversas.length} />
        <Numero rotulo="Viraram pedido" atual={viraram} valor={`${fmtN(viraram)} · ${pct(viraram)}`} destaque />
        <Numero rotulo="Vendido pelo agente" atual={fat} formato={fmtR} nota={`${pedIA.length} pedidos`} />
        <Numero rotulo="Passadas para atendente" atual={conta('transferida')} valor={`${fmtN(conta('transferida'))} · ${pct(conta('transferida'))}`} />
        <Numero rotulo="Tempo médio de resposta" atual={tempo} valor={`${tempo} s`} />
      </div>

      <div className="adm-grade-2">
        <Quadro titulo="Conversas por dia"
          tabela={() => <table className="adm-tab"><thead><tr><th>Dia</th><th>Conversas</th></tr></thead><tbody>{serie.map((d) => <tr key={d.x}><td>{dataLonga(d.x)}</td><td>{d.y}</td></tr>)}</tbody></table>}>
          <Linha dados={serie} nome="conversas" />
        </Quadro>
        <Quadro titulo="Como as conversas terminam">
          <Partes partes={(['pedido_criado', 'transferida', 'encerrada', 'em_andamento'] as StatusConversa[]).map((s) => ({ nome: CONVERSA[s], n: conta(s), classe: CLASSE[s] }))} />
        </Quadro>
      </div>

      <section className="adm-card adm-card-tab">
        <header className="adm-card-h"><div><h2>Conversas recentes</h2></div></header>
        <table className="adm-tab adm-tab-conversas">
          <thead><tr><th>Cliente</th><th>Início</th><th>Resultado</th><th>Resumo</th></tr></thead>
          <tbody>
            {conversas.slice(0, 40).map((c) => {
              const p = pedidoDa(c)
              return (
                <tr key={c.id}>
                  <td className="adm-td-cli"><Avatar nome={c.nome ?? '?'} /><span><b>{c.nome ?? 'Sem nome'}</b><small>{c.telefone}{c.veio_do_site ? ' · via site' : ''}</small></span></td>
                  <td>{quando(c.iniciada_em)}<small>{c.mensagens} mensagens</small></td>
                  <td><span className="adm-origem"><i className={CLASSE[c.status]} />{CONVERSA[c.status]}</span></td>
                  <td className="adm-td-itens">{p ? <Link className="adm-link" to={`/admin/pedidos?id=${p.id}`}>Pedido #{p.numero} · {fmtR(p.valor_total)}</Link> : c.resumo ?? '–'}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </section>
    </div>
  )
}
