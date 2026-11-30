import { Link } from 'react-router-dom'
import { ITENS } from '../data/catalogo'
import { Avatar, Carregando, Erro, Numero, ORIGEM_VISITA, OrigemTag, Periodo, Selo, Topo, pct, quando, useCarregar, usePeriodo } from './comum'
import { fonte } from './fonte'
import { Barras, Colunas, Legenda, Linha, Quadro, Serie, dataLonga, fmtN, fmtR } from './graficos'
import { EM_ABERTO, type Dia } from './tipos'

export const SERIES_PEDIDOS: Serie[] = [
  { nome: 'Agente IA', classe: 's-ia' },
  { nome: 'Atendente e balcão', classe: 's-outros' },
]

/** Em 90 dias as colunas viram semanas, para não ficarem finas demais. */
export function porPeriodo(dias: Dia[]) {
  if (dias.length <= 31) return { dados: dias.map((d) => ({ x: d.dia, v: [d.pedidos_ia, d.pedidos_outros] })), semana: false }
  const out: { x: string; v: number[] }[] = []
  dias.forEach((d, k) => {
    if (k % 7 === 0) out.push({ x: d.dia, v: [0, 0] })
    const s = out[out.length - 1]; s.v[0] += d.pedidos_ia; s.v[1] += d.pedidos_outros
  })
  return { dados: out, semana: true }
}

export default function Visao() {
  const { dias } = usePeriodo()
  const r = useCarregar(() => Promise.all([fonte.resumo(dias), fonte.pedidos()]), [dias])
  if (r.erro) return <><Topo titulo="Visão geral"><Periodo /></Topo><Erro msg={r.erro} tentar={r.recarregar} /></>
  if (!r.dados) return <><Topo titulo="Visão geral"><Periodo /></Topo><Carregando /></>
  const [res, pedidos] = r.dados
  const soma = (k: keyof Dia) => res.dias.reduce((s, d) => s + (d[k] as number), 0)
  const visitas = soma('visitas'), whats = soma('whatsapp'), fat = soma('faturamento')
  const ia = soma('pedidos_ia')
  const nPedidos = ia + soma('pedidos_outros')
  const desde = res.dias[0]?.dia ?? ''
  const doPeriodo = pedidos.filter((p) => p.criado_em.slice(0, 10) >= desde)
  const validos = doPeriodo.filter((p) => p.status !== 'cancelado')
  const ticket = validos.length ? fat / validos.length : 0
  const doSite = doPeriodo.filter((p) => p.veio_do_site).length
  const abertos = pedidos.filter((p) => EM_ABERTO.includes(p.status))
  const novos = abertos.filter((p) => p.status === 'novo')
  const col = porPeriodo(res.dias)
  const nomeProd = (id: string) => ITENS.find((i) => i.id === id)?.nome ?? id

  return (
    <div className="adm-pagina" key={dias}>
      <Topo titulo="Visão geral" sub={`Últimos ${dias} dias, até hoje`}><Periodo /></Topo>

      <div className="adm-nums">
        <Numero rotulo="Faturamento" atual={fat} anterior={res.anterior.faturamento} formato={fmtR} destaque nota={`${fmtN(validos.length)} pedidos não cancelados`} />
        <Numero rotulo="Pedidos" atual={nPedidos} anterior={res.anterior.pedidos} nota={`${pct(ia, nPedidos)} pelo agente de IA`} />
        <Numero rotulo="Ticket médio" atual={ticket} formato={fmtR} nota="por pedido não cancelado" />
        <Numero rotulo="Visitas no site" atual={visitas} anterior={res.anterior.visitas} />
        <Numero rotulo="Cliques no WhatsApp" atual={whats} anterior={res.anterior.whatsapp} nota={`${pct(whats, visitas)} das visitas`} />
      </div>

      <div className="adm-grade-2">
        <Quadro titulo="Pedidos" sub={col.semana ? 'Por semana' : 'Por dia'} acao={<Legenda series={SERIES_PEDIDOS} />}
          tabela={() => <table className="adm-tab"><thead><tr><th>{col.semana ? 'Semana de' : 'Dia'}</th><th>Agente IA</th><th>Atendente e balcão</th></tr></thead>
            <tbody>{col.dados.map((d) => <tr key={d.x}><td>{dataLonga(d.x)}</td><td>{d.v[0]}</td><td>{d.v[1]}</td></tr>)}</tbody></table>}>
          <Colunas dados={col.dados} series={SERIES_PEDIDOS} rotuloDica={(x) => (col.semana ? `Semana de ${dataLonga(x)}` : dataLonga(x))} />
        </Quadro>
        <Quadro titulo="Visitas no site" sub="Pessoas diferentes por dia"
          tabela={() => <table className="adm-tab"><thead><tr><th>Dia</th><th>Visitas</th><th>Páginas vistas</th><th>WhatsApp</th></tr></thead>
            <tbody>{res.dias.map((d) => <tr key={d.dia}><td>{dataLonga(d.dia)}</td><td>{d.visitas}</td><td>{d.paginas}</td><td>{d.whatsapp}</td></tr>)}</tbody></table>}>
          <Linha dados={res.dias.map((d) => ({ x: d.dia, y: d.visitas }))} nome="visitas" />
        </Quadro>
      </div>

      <div className="adm-grade-2 adm-grade-larga">
        <Quadro titulo="Para resolver" sub={`${abertos.length} pedidos em aberto · ${novos.length} novos`} acao={<Link className="adm-link" to="/admin/pedidos">Ver todos</Link>}>
          {abertos.length === 0 ? <p className="adm-vazio">Nenhum pedido em aberto.</p> : (
            <ul className="adm-lista">
              {abertos.slice(0, 6).map((p) => (
                <li key={p.id}>
                  <Link to={`/admin/pedidos?id=${p.id}`}>
                    <Avatar nome={p.cliente_nome} />
                    <span className="adm-lista-c"><b>{p.cliente_nome}</b><small>{p.itens.map((i) => `${i.quantidade}× ${i.nome}`).join(', ')}</small></span>
                    <span className="adm-lista-m"><OrigemTag origem={p.origem} /><small>#{p.numero} · {quando(p.criado_em)}</small></span>
                    <span className="adm-lista-s"><b>{fmtR(p.valor_total)}</b><Selo status={p.status} /></span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Quadro>
        <Quadro titulo="Do site ao pedido" sub="Quantos visitantes chamam no WhatsApp e fecham">
          <ol className="adm-funil">
            <li><span>Visitas</span><b>{fmtN(visitas)}</b></li>
            <li><span>Chamaram no WhatsApp</span><b>{fmtN(whats)}</b><em>{pct(whats, visitas)}</em></li>
            <li><span>Viraram pedido</span><b>{fmtN(doSite)}</b><em>{pct(doSite, whats)}</em></li>
          </ol>
          <p className="adm-nota">Pedidos marcados como "via site", pelo agente ou na hora de cadastrar.</p>
        </Quadro>
      </div>

      <div className="adm-grade-2">
        <Quadro titulo="Produtos mais procurados" sub="Aberturas do produto no catálogo">
          <Barras itens={res.produtos.slice(0, 7).map((p) => ({ nome: nomeProd(p.id), n: p.vistos, extra: `${fmtN(p.whatsapp)} chamaram no WhatsApp` }))} />
        </Quadro>
        <Quadro titulo="De onde vêm as visitas">
          <Barras itens={res.origens.map((o) => ({ nome: ORIGEM_VISITA[o.nome] ?? o.nome, n: o.n }))} />
        </Quadro>
      </div>
    </div>
  )
}
