// Fonte REAL: fala com o Supabase pela API REST (sem SDK, para o painel ficar leve).
// Só é usada quando VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY existem no .env.
// Tabelas e funções em ../../../supabase/schema.sql.
import { ITENS, PERSONALIZAVEIS } from '../data/catalogo'
import type { Conversa, Fonte, NovoPedido, Pedido, Produto, Resumo, Status, Usuario } from './tipos'
import { totalItens } from './tipos'

const URL_SB = import.meta.env.VITE_SUPABASE_URL as string | undefined
const ANON = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined
export const supabaseConfigurado = !!(URL_SB && ANON)

type Sessao = { access_token: string; refresh_token: string; expires_at: number; email: string }
const CHAVE = 'drt-admin-sessao'
const ler = (): Sessao | null => { try { return JSON.parse(localStorage.getItem(CHAVE) || 'null') } catch { return null } }
const gravar = (s: Sessao | null) => { try { s ? localStorage.setItem(CHAVE, JSON.stringify(s)) : localStorage.removeItem(CHAVE) } catch { /* */ } }

async function auth(tipo: 'password' | 'refresh_token', corpo: object): Promise<Sessao> {
  const r = await fetch(`${URL_SB}/auth/v1/token?grant_type=${tipo}`, { method: 'POST', headers: { apikey: ANON!, 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) })
  const j = await r.json()
  if (!r.ok) throw new Error(j.error_description || j.msg || 'Não foi possível entrar')
  const s = { access_token: j.access_token, refresh_token: j.refresh_token, expires_at: Date.now() + j.expires_in * 1000, email: j.user?.email ?? '' }
  gravar(s); return s
}

async function token() {
  let s = ler()
  if (!s) throw new Error('Sessão encerrada')
  if (Date.now() > s.expires_at - 60000) s = await auth('refresh_token', { refresh_token: s.refresh_token })
  return s.access_token
}

async function api<T>(caminho: string, init: RequestInit = {}): Promise<T> {
  const r = await fetch(`${URL_SB}/rest/v1/${caminho}`, {
    ...init,
    headers: { apikey: ANON!, Authorization: `Bearer ${await token()}`, 'Content-Type': 'application/json', ...(init.headers || {}) },
  })
  if (r.status === 401) { gravar(null); throw new Error('Sessão encerrada') }
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).message || `Erro ${r.status}`)
  return r.status === 204 ? (undefined as T) : r.json()
}

const SEL = 'select=*,historico:drt_pedido_historico(status,criado_em,autor)'
const normal = (p: Pedido): Pedido => ({ ...p, valor_total: Number(p.valor_total), historico: (p.historico ?? []).sort((a, b) => a.criado_em.localeCompare(b.criado_em)) })

export const supabase: Fonte = {
  modo: 'supabase',
  async sessao(): Promise<Usuario | null> {
    const s = ler(); if (!s) return null
    try { await token(); return { email: ler()!.email } } catch { gravar(null); return null }
  },
  async entrar(email, senha) {
    const s = await auth('password', { email, password: senha })
    try { await api('drt_admins?select=user_id&limit=1').then((l) => { if (!(l as unknown[]).length) throw new Error() }) }
    catch { gravar(null); throw new Error('Este usuário não tem acesso ao painel da DR Tereré.') }
    return { email: s.email }
  },
  async sair() {
    const s = ler(); gravar(null)
    if (s) fetch(`${URL_SB}/auth/v1/logout`, { method: 'POST', headers: { apikey: ANON!, Authorization: `Bearer ${s.access_token}` } }).catch(() => {})
  },
  resumo: (dias) => api<Resumo>('rpc/drt_resumo', { method: 'POST', body: JSON.stringify({ dias }) }),
  pedidos: () => api<Pedido[]>(`drt_pedidos?${SEL}&order=criado_em.desc&limit=1000`).then((l) => l.map(normal)),
  pedido: (id) => api<Pedido[]>(`drt_pedidos?${SEL}&id=eq.${encodeURIComponent(id)}`).then((l) => (l[0] ? normal(l[0]) : null)),
  mudarStatus: (id, status: Status) => api<void>(`drt_pedidos?id=eq.${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify({ status }), headers: { Prefer: 'return=minimal' } }),
  async criarPedido(p: NovoPedido) {
    const [novo] = await api<Pedido[]>(`drt_pedidos?${SEL}`, { method: 'POST', body: JSON.stringify({ ...p, valor_total: totalItens(p.itens) }), headers: { Prefer: 'return=representation' } })
    return normal(novo)
  },
  /** Catálogo do site + o que a loja ajustou no painel (tabela drt_produtos). */
  async produtos(): Promise<Produto[]> {
    const salvos = await api<Produto[]>('drt_produtos?select=*')
    const porId = new Map(salvos.map((p) => [p.id, { ...p, preco: Number(p.preco), custo: p.custo == null ? undefined : Number(p.custo) }]))
    const base = ITENS.map((i) => porId.get(i.id) ?? { id: i.id, nome: i.nome, categoria: i.cat, preco: 0, estoque: null, ativo: true, personalizavel: PERSONALIZAVEIS.includes(i.cat) })
    return [...base, ...salvos.filter((p) => !ITENS.some((i) => i.id === p.id))]
  },
  salvarProduto: (p) => api<void>('drt_produtos', { method: 'POST', body: JSON.stringify(p), headers: { Prefer: 'resolution=merge-duplicates,return=minimal' } }),
  async salvarProdutos(l) {
    for (let i = 0; i < l.length; i += 500) // em lotes, para planilhas grandes
      await api<void>('drt_produtos', { method: 'POST', body: JSON.stringify(l.slice(i, i + 500)), headers: { Prefer: 'resolution=merge-duplicates,return=minimal' } })
  },
  conversas(dias): Promise<Conversa[]> {
    const desde = new Date(); desde.setHours(0, 0, 0, 0); desde.setDate(desde.getDate() - (dias - 1))
    return api<Conversa[]>(`drt_conversas?select=*&iniciada_em=gte.${desde.toISOString()}&order=iniciada_em.desc&limit=2000`)
  },
}
