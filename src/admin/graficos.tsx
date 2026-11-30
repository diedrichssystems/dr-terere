// Gráficos do painel em SVG puro (sem biblioteca): linhas finas que se desenham ao abrir,
// colunas que crescem da base, anéis no estilo do app Atividade e minigráficos nos números.
import { ReactNode, useEffect, useLayoutEffect, useRef, useState } from 'react'

export const fmtN = (n: number) => Math.round(n).toLocaleString('pt-BR')
export const fmtR = (n: number) => n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: n >= 1000 ? 0 : 2 })
export const fmtCurto = (n: number) => (n >= 1000 ? `${(n / 1000).toLocaleString('pt-BR', { maximumFractionDigits: n >= 10000 ? 0 : 1 })} mil` : fmtN(n))
const dataCurta = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}`
export const dataLonga = (d: string) => { const t = new Date(`${d.slice(0, 10)}T12:00:00`).toLocaleDateString('pt-BR', { weekday: 'short', day: 'numeric', month: 'short' }).replace(/\./g, ''); return t[0].toUpperCase() + t.slice(1) }

const calmo = () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches

/** Número que sobe até o valor (0,9 s, desacelerando). */
export function useConta(alvo: number, ms = 900) {
  const [v, setV] = useState(calmo() ? alvo : 0)
  const de = useRef(0)
  useEffect(() => {
    if (calmo()) { setV(alvo); return }
    const ini = performance.now(), a = de.current
    let id = 0
    const passo = (t: number) => {
      const k = Math.min(1, (t - ini) / ms), e = 1 - Math.pow(1 - k, 4)
      const x = a + (alvo - a) * e
      setV(x); de.current = x
      if (k < 1) id = requestAnimationFrame(passo)
    }
    id = requestAnimationFrame(passo)
    return () => cancelAnimationFrame(id)
  }, [alvo, ms])
  return v
}

function useLargura<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  const [w, setW] = useState(600)
  useLayoutEffect(() => {
    const el = ref.current!
    setW(Math.max(240, Math.round(el.getBoundingClientRect().width)))
    const ro = new ResizeObserver(([e]) => setW(Math.max(240, Math.round(e.contentRect.width))))
    ro.observe(el); return () => ro.disconnect()
  }, [])
  return [ref, w] as const
}

/** Teto "redondo" para o eixo (0, 25, 50, 75, 100...). */
function teto(max: number) {
  if (max <= 4) return 4
  const p = 10 ** Math.floor(Math.log10(max)), m = max / p
  const passo = m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10
  return passo * p
}

function Dica({ x, w, children }: { x: number; w: number; children: ReactNode }) {
  const esq = x > w * 0.6
  return <div className="adm-dica" style={esq ? { right: w - x + 14 } : { left: x + 14 }}>{children}</div>
}

const M = { t: 14, r: 8, b: 30, l: 48 }

/** Uma série ao longo dos dias: linha de 2 px com véu suave. */
export function Linha({ dados, nome, formato = fmtN, eixo = fmtCurto, altura = 240, escuro }: {
  dados: { x: string; y: number }[]; nome: string; formato?: (n: number) => string; eixo?: (n: number) => string; altura?: number; escuro?: boolean
}) {
  const [ref, W] = useLargura<HTMLDivElement>()
  const [i, setI] = useState<number | null>(null)
  const max = teto(Math.max(1, ...dados.map((d) => d.y)))
  const iw = W - M.l - M.r, ih = altura - M.t - M.b
  const X = (k: number) => M.l + (dados.length < 2 ? iw / 2 : (k / (dados.length - 1)) * iw)
  const Y = (v: number) => M.t + ih - (v / max) * ih
  const linha = dados.map((d, k) => `${k ? 'L' : 'M'}${X(k).toFixed(1)},${Y(d.y).toFixed(1)}`).join('')
  const area = `${linha}L${X(dados.length - 1)},${M.t + ih}L${X(0)},${M.t + ih}Z`
  const passoX = Math.max(1, Math.ceil(dados.length / Math.max(3, Math.floor(iw / 84))))
  const mover = (e: React.PointerEvent) => {
    const r = (e.currentTarget as SVGElement).getBoundingClientRect()
    const k = Math.round(((e.clientX - r.left - M.l) / iw) * (dados.length - 1))
    setI(Math.max(0, Math.min(dados.length - 1, k)))
  }
  const ult = dados.length - 1
  const gid = `g-${nome.replace(/\W/g, '')}-${escuro ? 'e' : 'c'}`
  return (
    <div className={`adm-graf ${escuro ? 'adm-graf-escuro' : ''}`} ref={ref}>
      <svg width={W} height={altura} onPointerMove={mover} onPointerDown={mover} onPointerLeave={() => setI(null)} role="img" aria-label={`${nome} por dia`}>
        <defs>
          <linearGradient id={gid} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" className="adm-area-a" />
            <stop offset="1" className="adm-area-b" />
          </linearGradient>
        </defs>
        {[0, 0.5, 1].map((f) => (
          <g key={f}>
            <line x1={M.l} x2={W - M.r} y1={Y(max * f)} y2={Y(max * f)} className="adm-gl" />
            <text x={M.l - 10} y={Y(max * f) + 4} className="adm-eixo" textAnchor="end">{eixo(max * f)}</text>
          </g>
        ))}
        {dados.map((d, k) => (k % passoX === 0 || k === ult) && (k === ult || ult - k >= passoX * 0.6) && (
          <text key={d.x} x={X(k)} y={altura - 8} className="adm-eixo" textAnchor={k === 0 ? 'start' : k === ult ? 'end' : 'middle'}>{dataCurta(d.x)}</text>
        ))}
        <path d={area} fill={`url(#${gid})`} className="adm-area" />
        <path d={linha} className="adm-linha" pathLength={1} />
        {i !== null && <line x1={X(i)} x2={X(i)} y1={M.t} y2={M.t + ih} className="adm-mira" />}
        {i !== null && <circle cx={X(i)} cy={Y(dados[i].y)} r={5.5} className="adm-ponto" />}
        {i === null && ult >= 0 && <circle cx={X(ult)} cy={Y(dados[ult].y)} r={5} className="adm-ponto adm-ponto-fim" />}
      </svg>
      {i !== null && <Dica x={X(i)} w={W}><span>{dataLonga(dados[i].x)}</span><b>{formato(dados[i].y)}</b><small>{nome}</small></Dica>}
    </div>
  )
}

/** Minigráfico de tendência para os números (sem eixo; o número ao lado diz o valor). */
export function Spark({ valores, altura = 40 }: { valores: number[]; altura?: number }) {
  const [ref, W] = useLargura<HTMLDivElement>()
  const max = Math.max(1, ...valores), n = valores.length
  const X = (k: number) => 2 + (n < 2 ? 0 : (k / (n - 1)) * (W - 8))
  const Y = (v: number) => 3 + (altura - 6) * (1 - v / max)
  const d = valores.map((v, k) => `${k ? 'L' : 'M'}${X(k).toFixed(1)},${Y(v).toFixed(1)}`).join('')
  return (
    <div className="adm-spark" ref={ref} aria-hidden>
      <svg width={W} height={altura}>
        <path d={d} className="adm-spark-l" pathLength={1} />
        {n > 0 && <circle cx={X(n - 1)} cy={Y(valores[n - 1])} r={3.5} className="adm-spark-p" />}
      </svg>
    </div>
  )
}

export type Serie = { nome: string; classe: string }

/** Colunas empilhadas por período (duas séries no máximo, com legenda). */
export function Colunas({ dados, series, altura = 260, rotuloX = dataCurta, rotuloDica = dataLonga }: {
  dados: { x: string; v: number[] }[]; series: Serie[]; altura?: number; rotuloX?: (x: string) => string; rotuloDica?: (x: string) => string
}) {
  const [ref, W] = useLargura<HTMLDivElement>()
  const [i, setI] = useState<number | null>(null)
  const max = teto(Math.max(1, ...dados.map((d) => d.v.reduce((a, b) => a + b, 0))))
  const iw = W - M.l - M.r, ih = altura - M.t - M.b
  const banda = iw / Math.max(1, dados.length)
  const larg = Math.max(3, Math.min(22, banda * 0.62))
  const Y = (v: number) => (v / max) * ih
  const base = M.t + ih
  const passoX = Math.max(1, Math.ceil(dados.length / Math.max(3, Math.floor(iw / 70))))
  return (
    <div className="adm-graf" ref={ref}>
      <svg width={W} height={altura} onPointerLeave={() => setI(null)} role="img" aria-label={`Colunas: ${series.map((s) => s.nome).join(' e ')}`}>
        {[0, 0.5, 1].map((f) => (
          <g key={f}>
            <line x1={M.l} x2={W - M.r} y1={base - Y(max * f)} y2={base - Y(max * f)} className="adm-gl" />
            <text x={M.l - 10} y={base - Y(max * f) + 4} className="adm-eixo" textAnchor="end">{fmtCurto(max * f)}</text>
          </g>
        ))}
        {dados.map((d, k) => {
          const cx = M.l + banda * k + banda / 2
          let y = base
          const ultimo = d.v.reduce((u, v, s) => (v > 0 ? s : u), -1)
          return (
            <g key={d.x} onPointerEnter={() => setI(k)} onPointerDown={() => setI(k)} className={i !== null && i !== k ? 'adm-apagado' : ''}>
              <rect x={M.l + banda * k} y={M.t} width={banda} height={ih} fill="transparent" />
              <g className="adm-cresce" style={{ animationDelay: `${Math.min(k * 14, 500)}ms` }}>
                {d.v.map((v, s) => {
                  if (!v) return null
                  const h = Y(v), topo = y - h
                  const gap = s < ultimo ? 2 : 0 // 2 px de respiro entre os segmentos
                  y = topo
                  return s === ultimo
                    ? <path key={s} className={series[s].classe} d={colunaArredondada(cx - larg / 2, topo, larg, h, Math.min(5, larg / 2, h))} />
                    : <rect key={s} className={series[s].classe} x={cx - larg / 2} y={topo + gap} width={larg} height={Math.max(0, h - gap)} />
                })}
              </g>
              {(k % passoX === 0) && <text x={cx} y={altura - 8} className="adm-eixo" textAnchor="middle">{rotuloX(d.x)}</text>}
            </g>
          )
        })}
      </svg>
      {i !== null && (
        <Dica x={M.l + banda * i + banda / 2} w={W}>
          <span>{rotuloDica(dados[i].x)}</span>
          {series.map((s, k) => <em key={s.nome}><i className={s.classe} />{s.nome}<b>{fmtN(dados[i].v[k])}</b></em>)}
        </Dica>
      )}
    </div>
  )
}

function colunaArredondada(x: number, y: number, w: number, h: number, r: number) {
  if (h <= 0) return ''
  r = Math.max(0, Math.min(r, h))
  return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`
}

export function Legenda({ series }: { series: Serie[] }) {
  return <div className="adm-legenda">{series.map((s) => <span key={s.nome}><i className={s.classe} />{s.nome}</span>)}</div>
}

/** Anéis concêntricos no estilo do app Atividade: cada anel é uma parte de 100%. */
export function Aneis({ aneis, tamanho = 180, centro }: { aneis: { nome: string; valor: number; classe: string; rotulo?: string }[]; tamanho?: number; centro?: ReactNode }) {
  const esp = tamanho * 0.085, gap = esp * 0.32
  return (
    <div className="adm-aneis">
      <div className="adm-aneis-g" style={{ width: tamanho, height: tamanho }}>
        <svg width={tamanho} height={tamanho} viewBox={`0 0 ${tamanho} ${tamanho}`} role="img" aria-label={aneis.map((a) => `${a.nome}: ${Math.round(a.valor * 100)}%`).join(', ')}>
          {aneis.map((a, k) => {
            const r = tamanho / 2 - esp / 2 - k * (esp + gap)
            const c = 2 * Math.PI * r
            return (
              <g key={a.nome} className={a.classe} transform={`rotate(-90 ${tamanho / 2} ${tamanho / 2})`}>
                <circle cx={tamanho / 2} cy={tamanho / 2} r={r} className="adm-anel-trilho" strokeWidth={esp} fill="none" />
                <circle cx={tamanho / 2} cy={tamanho / 2} r={r} className="adm-anel" strokeWidth={esp} fill="none" strokeLinecap="round"
                  strokeDasharray={c} strokeDashoffset={c * (1 - Math.max(0.005, Math.min(1, a.valor)))} style={{ ['--c' as string]: c, animationDelay: `${k * 120}ms` }} />
              </g>
            )
          })}
        </svg>
        {centro && <div className="adm-aneis-centro">{centro}</div>}
      </div>
      <ul className="adm-aneis-leg">
        {aneis.map((a) => <li key={a.nome}><i className={a.classe} /><span>{a.nome}</span><b>{a.rotulo ?? `${Math.round(a.valor * 100)}%`}</b></li>)}
      </ul>
    </div>
  )
}

/** Ranking em barras horizontais finas, com o valor na ponta. */
export function Barras({ itens, formato = fmtN, vazio = 'Sem dados no período.' }: { itens: { nome: ReactNode; n: number; extra?: ReactNode }[]; formato?: (n: number) => string; vazio?: string }) {
  const max = Math.max(1, ...itens.map((i) => i.n))
  if (!itens.length) return <p className="adm-vazio">{vazio}</p>
  return (
    <ul className="adm-barras">
      {itens.map((it, k) => (
        <li key={k}>
          <div className="adm-barras-t"><span>{it.nome}</span><b>{formato(it.n)}</b></div>
          <div className="adm-barras-trilho"><i style={{ width: `${(it.n / max) * 100}%`, animationDelay: `${k * 60}ms` }} /></div>
          {it.extra && <small>{it.extra}</small>}
        </li>
      ))}
    </ul>
  )
}

/** Um todo dividido em partes (barra fina segmentada + legenda com %). */
export function Partes({ partes }: { partes: { nome: string; n: number; classe: string }[] }) {
  const total = partes.reduce((s, p) => s + p.n, 0) || 1
  return (
    <div className="adm-partes">
      <div className="adm-partes-barra">{partes.map((p) => p.n > 0 && <i key={p.nome} className={p.classe} style={{ flexGrow: p.n }} title={`${p.nome}: ${Math.round((p.n / total) * 100)}%`} />)}</div>
      <ul>{partes.map((p) => <li key={p.nome}><i className={p.classe} /><span>{p.nome}</span><b>{Math.round((p.n / total) * 100)}%</b><small>{fmtN(p.n)}</small></li>)}</ul>
    </div>
  )
}

/** Cartão de gráfico com o botão de trocar para tabela. */
export function Quadro({ titulo, sub, acao, tabela, children, className = '' }: { titulo: string; sub?: ReactNode; acao?: ReactNode; tabela?: () => ReactNode; children: ReactNode; className?: string }) {
  const [verTabela, setVerTabela] = useState(false)
  return (
    <section className={`adm-card ${className}`}>
      <header className="adm-card-h">
        <div><h2>{titulo}</h2>{sub && <p>{sub}</p>}</div>
        <div className="adm-card-acoes">
          {acao}
          {tabela && <button className="adm-link" onClick={() => setVerTabela((v) => !v)}>{verTabela ? 'Ver gráfico' : 'Ver tabela'}</button>}
        </div>
      </header>
      {verTabela && tabela ? <div className="adm-tabela-rola">{tabela()}</div> : children}
    </section>
  )
}
