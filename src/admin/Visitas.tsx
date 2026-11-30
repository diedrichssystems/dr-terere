import { ITENS } from '../data/catalogo'
import { Carregando, DISPOSITIVO, Erro, Numero, ORIGEM_VISITA, PAGINA_NOME, Periodo, Topo, useCarregar, usePeriodo } from './comum'
import { fonte } from './fonte'
import { Barras, Linha, Partes, Quadro, dataLonga, fmtN } from './graficos'

const CLASSE_DISP: Record<string, string> = { celular: 's-ia', computador: 's-outros', tablet: 's-cinza' }

export default function Visitas() {
  const { dias } = usePeriodo()
  const r = useCarregar(() => fonte.resumo(dias), [dias])
  if (r.erro) return <><Topo titulo="Visitas no site"><Periodo /></Topo><Erro msg={r.erro} tentar={r.recarregar} /></>
  if (!r.dados) return <><Topo titulo="Visitas no site"><Periodo /></Topo><Carregando /></>
  const res = r.dados
  const visitas = res.dias.reduce((s, d) => s + d.visitas, 0)
  const paginas = res.dias.reduce((s, d) => s + d.paginas, 0)
  const whats = res.dias.reduce((s, d) => s + d.whatsapp, 0)
  const cel = res.dispositivos.find((d) => d.nome === 'celular')?.n ?? 0
  const totDisp = res.dispositivos.reduce((s, d) => s + d.n, 0)
  const nomeProd = (id: string) => ITENS.find((i) => i.id === id)?.nome ?? id
  const media = visitas ? (paginas / visitas).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) : '0'
  const melhor = res.dias.reduce((m, d) => (d.visitas > m.visitas ? d : m), res.dias[0])

  return (
    <div className="adm-pagina" key={dias}>
      <Topo titulo="Visitas no site" sub={`Últimos ${dias} dias`}><Periodo /></Topo>
      <div className="adm-nums">
        <Numero rotulo="Visitas" atual={visitas} anterior={res.anterior.visitas} destaque />
        <Numero rotulo="Páginas vistas" atual={paginas} anterior={res.anterior.paginas} nota={`${media} páginas por visita`} />
        <Numero rotulo="Cliques no WhatsApp" atual={whats} anterior={res.anterior.whatsapp} />
        <Numero rotulo="Pelo celular" atual={cel} valor={totDisp ? `${Math.round((cel / totDisp) * 100)}%` : '–'} nota="das visitas" />
      </div>

      <Quadro titulo="Visitas por dia" sub={melhor ? `Melhor dia: ${dataLonga(melhor.dia)}, com ${fmtN(melhor.visitas)} visitas` : undefined}
        tabela={() => <table className="adm-tab"><thead><tr><th>Dia</th><th>Visitas</th><th>Páginas vistas</th><th>WhatsApp</th></tr></thead>
          <tbody>{res.dias.map((d) => <tr key={d.dia}><td>{dataLonga(d.dia)}</td><td>{d.visitas}</td><td>{d.paginas}</td><td>{d.whatsapp}</td></tr>)}</tbody></table>}>
        <Linha dados={res.dias.map((d) => ({ x: d.dia, y: d.visitas }))} nome="visitas" altura={260} />
      </Quadro>

      <div className="adm-grade-3">
        <Quadro titulo="De onde vêm">
          <Barras itens={res.origens.map((o) => ({ nome: ORIGEM_VISITA[o.nome] ?? o.nome, n: o.n }))} />
        </Quadro>
        <Quadro titulo="Páginas mais vistas">
          <Barras itens={res.paginas.map((p) => ({ nome: PAGINA_NOME[p.pagina] ?? p.pagina, n: p.n }))} />
        </Quadro>
        <Quadro titulo="Aparelho">
          <Partes partes={res.dispositivos.map((d) => ({ nome: DISPOSITIVO[d.nome] ?? d.nome, n: d.n, classe: CLASSE_DISP[d.nome] ?? 's-cinza' }))} />
        </Quadro>
      </div>

      <Quadro titulo="Produtos mais vistos no catálogo" sub="Quantas vezes o produto foi aberto e quantas pessoas chamaram no WhatsApp a partir dele">
        <table className="adm-tab">
          <thead><tr><th>Produto</th><th className="dir">Aberturas</th><th className="dir">WhatsApp</th><th className="dir">Conversão</th></tr></thead>
          <tbody>{res.produtos.map((p) => <tr key={p.id}><td>{nomeProd(p.id)}</td><td className="dir">{fmtN(p.vistos)}</td><td className="dir">{fmtN(p.whatsapp)}</td><td className="dir">{p.vistos ? `${Math.round((p.whatsapp / p.vistos) * 100)}%` : '–'}</td></tr>)}</tbody>
        </table>
        {!res.produtos.length && <p className="adm-vazio">Sem dados no período.</p>}
      </Quadro>
      <p className="adm-nota">Uma visita é uma aba aberta no site. Não guardamos nome, IP nem cookie de quem visita.</p>
    </div>
  )
}
