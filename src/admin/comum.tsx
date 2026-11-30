import { motion } from 'framer-motion'
import { createContext, DependencyList, ReactNode, useCallback, useContext, useEffect, useState } from 'react'
import type { Origem, Status } from './tipos'
import { origemNome, prazoInfo, statusNome } from './tipos'
import { fmtN } from './graficos'

/** Período escolhido no topo (7, 30 ou 90 dias), igual em todas as páginas do painel. */
export const PeriodoCtx = createContext<{ dias: number; setDias: (n: number) => void }>({ dias: 30, setDias: () => {} })
export const usePeriodo = () => useContext(PeriodoCtx)

export function Periodo() {
  const { dias, setDias } = usePeriodo()
  return (
    <div className="adm-seg" role="group" aria-label="Período">
      {[7, 30, 90].map((n) => (
        <button key={n} className={dias === n ? 'on' : ''} aria-pressed={dias === n} onClick={() => setDias(n)}>
          {dias === n && <motion.span layoutId="adm-seg-pilula" className="adm-seg-pilula" transition={{ type: 'spring', stiffness: 520, damping: 42 }} />}
          <span>{n} dias</span>
        </button>
      ))}
    </div>
  )
}

/** Carrega dados da fonte; recarrega ao voltar para a aba. */
export function useCarregar<T>(fn: () => Promise<T>, deps: DependencyList) {
  const [dados, setDados] = useState<T | null>(null)
  const [erro, setErro] = useState<string | null>(null)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const carregar = useCallback(() => fn().then((d) => { setDados(d); setErro(null) }).catch((e) => setErro(String(e.message || e))), deps)
  useEffect(() => {
    carregar()
    const foco = () => document.visibilityState === 'visible' && carregar()
    document.addEventListener('visibilitychange', foco)
    return () => document.removeEventListener('visibilitychange', foco)
  }, [carregar])
  return { dados, erro, recarregar: carregar }
}

export function Topo({ titulo, sub, children }: { titulo: string; sub?: string; children?: ReactNode }) {
  return (
    <header className="adm-topo">
      <div><h1>{titulo}</h1>{sub && <p>{sub}</p>}</div>
      {children && <div className="adm-topo-acoes">{children}</div>}
    </header>
  )
}

/** Número de destaque com a variação contra o período anterior. */
export function Numero({ rotulo, valor, atual, anterior, formato = fmtN, destaque, nota }: {
  rotulo: string; valor?: string; atual: number; anterior?: number; formato?: (n: number) => string; destaque?: boolean; nota?: string
}) {
  let delta: ReactNode = null
  if (anterior !== undefined) {
    if (anterior === 0) delta = <span className="adm-delta">sem base anterior</span>
    else {
      const p = Math.round(((atual - anterior) / anterior) * 100)
      delta = <span className={`adm-delta ${p > 0 ? 'sobe' : p < 0 ? 'desce' : ''}`}><b>{p > 0 ? '↑' : p < 0 ? '↓' : '='} {Math.abs(p)}%</b> <small>vs. período anterior</small></span>
    }
  }
  return (
    <div className={`adm-num ${destaque ? 'adm-num-destaque' : ''}`}>
      <span className="adm-num-r">{rotulo}</span>
      <strong>{valor ?? formato(atual)}</strong>
      {delta}
      {nota && <small className="adm-num-nota">{nota}</small>}
    </div>
  )
}

export function Selo({ status }: { status: Status }) {
  return <span className={`adm-selo st-${status}`}><i />{statusNome(status)}</span>
}

export function OrigemTag({ origem, site }: { origem: Origem; site?: boolean }) {
  return (
    <span className="adm-origem">
      <i className={`s-${origem === 'agente_ia' ? 'ia' : 'outros'}`} />{origemNome(origem)}
      {site && <em title="O cliente chegou pelo site">via site</em>}
    </span>
  )
}

/** Iniciais do cliente num círculo (tom fixo por nome). */
export function Avatar({ nome }: { nome: string }) {
  const ini = nome.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]).join('').toUpperCase()
  const tom = [...nome].reduce((s, c) => s + c.charCodeAt(0), 0) % 4
  return <span className={`adm-avatar t${tom}`} aria-hidden>{ini}</span>
}

export function Carregando() {
  return <div className="adm-carregando" aria-live="polite"><span />Carregando…</div>
}

export function Erro({ msg, tentar }: { msg: string; tentar: () => void }) {
  return <div className="adm-erro" role="alert"><p>Não foi possível carregar: {msg}</p><button className="adm-btn" onClick={tentar}>Tentar de novo</button></div>
}

export const PAGINA_NOME: Record<string, string> = {
  '/': 'Início', '/catalogo': 'Catálogo', '/terere': 'Tereré', '/empresas': 'Para empresas', '/loja': 'A loja', '/privacidade': 'Privacidade',
}
export const ORIGEM_VISITA: Record<string, string> = {
  instagram: 'Instagram', google: 'Google', direto: 'Direto ou link salvo', whatsapp: 'WhatsApp', facebook: 'Facebook', outros: 'Outros sites',
}
export const DISPOSITIVO: Record<string, string> = { celular: 'Celular', computador: 'Computador', tablet: 'Tablet' }

export const pct = (a: number, b: number, casas = 1) => (b ? `${((a / b) * 100).toLocaleString('pt-BR', { maximumFractionDigits: casas })}%` : '–')

export const quando = (iso: string) => {
  const d = new Date(iso), hoje = new Date()
  const ontem = new Date(); ontem.setDate(hoje.getDate() - 1)
  const h = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
  if (d.toDateString() === hoje.toDateString()) return `Hoje, ${h}`
  if (d.toDateString() === ontem.toDateString()) return `Ontem, ${h}`
  return `${d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }).replace('.', '')}, ${h}`
}

/** Painel lateral (detalhe de pedido, cliente ou produto). Fecha com Esc ou clicando fora. */
export function Gaveta({ titulo, fechar, children, rodape }: { titulo: ReactNode; fechar: () => void; children: ReactNode; rodape?: ReactNode }) {
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && fechar()
    window.addEventListener('keydown', esc); document.documentElement.classList.add('lock')
    return () => { window.removeEventListener('keydown', esc); document.documentElement.classList.remove('lock') }
  }, [fechar])
  return (
    <div className="adm-gaveta-fundo" onClick={fechar}>
      <aside className="adm-gaveta" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <header className="adm-gaveta-h">{titulo}<button className="adm-x" onClick={fechar} aria-label="Fechar">×</button></header>
        <div className="adm-gaveta-c">{children}</div>
        {rodape && <footer className="adm-gaveta-r">{rodape}</footer>}
      </aside>
    </div>
  )
}

/** Prazo de entrega em destaque (atrasado, hoje, perto). */
export function Prazo({ p }: { p: { prazo?: string; status: Status } }) {
  const i = prazoInfo(p)
  return i ? <span className={`adm-prazo ${i.classe}`}>{i.texto}</span> : null
}

export const semAcento = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
export const soDigitos = (t?: string) => (t ?? '').replace(/\D/g, '')

export { baixarCsv, baixarXlsx } from './planilha'
