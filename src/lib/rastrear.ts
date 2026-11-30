// Registro leve de visitas e cliques para o painel /admin (tabelas drt_visitas e drt_eventos).
// Só liga quando o .env tem as chaves do Supabase; sem elas, nada é enviado.
// Privacidade: a "sessão" é um código aleatório que vive só na aba (sessionStorage).
// Não há cookie, nome, IP nem identificador que persista entre visitas. Respeita o "Do Not Track".
const URL_SB = import.meta.env.VITE_SUPABASE_URL as string | undefined
const ANON = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined
const ativo = !!(URL_SB && ANON) && typeof navigator !== 'undefined' && navigator.doNotTrack !== '1'

function guardado(chave: string, criar: () => string) {
  try { let v = sessionStorage.getItem(chave); if (!v) { v = criar(); sessionStorage.setItem(chave, v) } return v } catch { return criar() }
}
const sessao = () => guardado('drt-s', () => (crypto.randomUUID?.() ?? `${Date.now()}${Math.random()}`).replace(/-/g, '').slice(0, 24))

/** Origem da visita, decidida na primeira página da aba (utm_source ou o site de onde veio). */
const origem = () => guardado('drt-o', () => {
  const utm = new URLSearchParams(location.search).get('utm_source')?.toLowerCase() ?? ''
  let ref = ''
  try { ref = document.referrer ? new URL(document.referrer).hostname : '' } catch { /* */ }
  if (ref === location.hostname) ref = ''
  const t = `${utm} ${ref}`
  const o = /instagram|ig\b/.test(t) ? 'instagram' : /google/.test(t) ? 'google' : /whatsapp|wa\.me/.test(t) ? 'whatsapp'
    : /facebook|fb\b/.test(t) ? 'facebook' : t.trim() ? 'outros' : 'direto'
  return `${o}|${ref.slice(0, 120)}`
})

const dispositivo = () => {
  const toque = matchMedia('(pointer: coarse)').matches
  return toque ? (Math.min(screen.width, screen.height) >= 700 ? 'tablet' : 'celular') : 'computador'
}

function enviar(tabela: string, corpo: object) {
  if (!ativo) return
  fetch(`${URL_SB}/rest/v1/${tabela}`, {
    method: 'POST', keepalive: true,
    headers: { apikey: ANON!, Authorization: `Bearer ${ANON}`, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
    body: JSON.stringify(corpo),
  }).catch(() => { /* nunca atrapalha o site */ })
}

let ultima = ''
export function paginaVista(caminho: string) {
  if (!ativo || caminho.startsWith('/admin') || caminho === ultima) return
  ultima = caminho
  const [o, ref] = origem().split('|')
  enviar('drt_visitas', { sessao: sessao(), pagina: caminho.slice(0, 200), origem: o, referencia: ref || null, dispositivo: dispositivo() })
}

export function evento(tipo: 'produto_visto' | 'whatsapp' | 'formulario', produto_id?: string, dados: Record<string, string> = {}) {
  if (!ativo || location.pathname.includes('/admin')) return
  enviar('drt_eventos', { sessao: sessao(), tipo, pagina: location.pathname.slice(0, 200), produto_id: produto_id ?? null, dados })
}

/** Qualquer link para o WhatsApp no site conta como clique (com o produto, se o link tiver data-produto). */
export function ouvirWhatsapp() {
  if (!ativo) return () => {}
  const clique = (e: MouseEvent) => {
    const a = (e.target as Element | null)?.closest?.('a[href*="wa.me"]') as HTMLAnchorElement | null
    if (a) evento('whatsapp', a.dataset.produto)
  }
  document.addEventListener('click', clique, true)
  return () => document.removeEventListener('click', clique, true)
}
