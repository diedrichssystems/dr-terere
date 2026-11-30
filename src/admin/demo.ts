// Fonte de DEMONSTRAÇÃO: números e pedidos inventados, sempre os mesmos (semente fixa),
// para mostrar o painel funcionando antes do Supabase existir. O painel avisa no topo
// que está em modo demonstração. Alterações (status, pedido novo) ficam só na memória.
import { ITENS } from '../data/catalogo'
import { PERSONALIZAVEIS } from '../data/catalogo'
import type { Conversa, Dia, Fonte, Historico, NovoPedido, Origem, Pedido, Produto, Resumo, Status, StatusConversa } from './tipos'
import { totalItens } from './tipos'

const HISTORIA = 120 // dias gerados

function semente(s: number) {
  return () => {
    s |= 0; s = (s + 0x6d2b79f5) | 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const r = semente(20261129)
const entre = (a: number, b: number) => a + r() * (b - a)
const inteiro = (a: number, b: number) => Math.floor(entre(a, b + 1))
const um = <T,>(l: T[]) => l[Math.floor(r() * l.length)]
const peso = <T,>(l: [T, number][]) => { let x = r() * l.reduce((s, [, p]) => s + p, 0); for (const [v, p] of l) { if ((x -= p) <= 0) return v } return l[0][0] }

const NOMES = ['Ana', 'Bruno', 'Carla', 'Diego', 'Eduarda', 'Felipe', 'Gabriela', 'Henrique', 'Isabela', 'João', 'Larissa', 'Marcos', 'Natália', 'Otávio', 'Paula', 'Rafael', 'Sabrina', 'Thiago', 'Vanessa', 'Wesley', 'Juliana', 'Lucas', 'Mariana', 'Pedro', 'Renata', 'Samuel', 'Tatiane', 'Vitor']
const SOBRENOMES = ['Almeida', 'Barbosa', 'Cardoso', 'Dias', 'Ferreira', 'Gomes', 'Lima', 'Martins', 'Nogueira', 'Oliveira', 'Pereira', 'Ribeiro', 'Santos', 'Silva', 'Souza', 'Teixeira', 'Vieira', 'Moura', 'Rocha', 'Castro']
const EMPRESAS = ['Agropecuária Boa Vista', 'Construtora Serra Azul', 'Clínica Vida Plena', 'Transportadora Rota Norte', 'Escritório Contábil Prisma', 'Fazenda Santa Luzia', 'Revenda Campo Forte', 'Academia Movimento', 'Imobiliária Horizonte', 'Auto Peças Tocantins']
const CIDADES: [string, number][] = [['Araguaína-TO', 60], ['Palmas-TO', 12], ['Imperatriz-MA', 6], ['Gurupi-TO', 5], ['Colinas do Tocantins-TO', 6], ['Goiânia-GO', 4], ['Brasília-DF', 3], ['Marabá-PA', 4]]

const PRECO: Record<string, [number, number]> = {
  canetas: [9, 24], facas: [69, 189], garrafas: [49, 129], copos: [59, 119], cadernetas: [29, 79], kits: [149, 389],
  chaveiros: [8, 19], couro: [49, 99], adesivos: [2, 6], isqueiros: [29, 59], termicas: [149, 329], ervas: [26, 42],
  bombas: [35, 89], 'copos-terere': [39, 89], capas: [69, 149], pecas: [15, 39],
}
const CORP = ['canetas', 'facas', 'garrafas', 'copos', 'cadernetas', 'kits', 'chaveiros', 'couro', 'adesivos', 'isqueiros']
const PERSONALIZACAO = ['Logo da empresa', 'Nome do cliente', 'Logo e nome do evento', 'Brasão da fazenda', 'Frase e data', 'Iniciais']

const telefone = (n: number) => `(63) 90000-${String(1000 + (n % 9000)).padStart(4, '0')}` // números fictícios
const nome = () => `${um(NOMES)} ${um(SOBRENOMES)}`
// carteira de clientes fictícios: uns compram sempre, a maioria compra uma ou duas vezes
type Cli = { nome: string; telefone: string; cidade: string; empresa?: string }
const CARTEIRA: Cli[] = Array.from({ length: 230 }, (_, i) => ({ nome: nome(), telefone: telefone(1000 + i * 37), cidade: peso(CIDADES), empresa: i % 4 === 0 ? EMPRESAS[i % EMPRESAS.length] : undefined }))
const cliente = () => CARTEIRA[Math.floor(Math.pow(r(), 1.9) * CARTEIRA.length)] // os primeiros voltam mais
const iso = (d: Date) => d.toISOString()
const diaIso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

/** Hoje, nada pode cair depois de agora: puxa para alguns minutos atrás. */
const passado = (x: Date, folgaMin: number) => (x.getTime() > Date.now() - 60000 ? new Date(Date.now() - inteiro(2, folgaMin) * 60000) : x)

const SEQ: Status[] = ['novo', 'orcamento', 'aprovado', 'producao', 'pronto', 'entregue']
function statusPelaIdade(dias: number): Status {
  if (dias > 14) return peso([['entregue', 92], ['cancelado', 8]])
  if (dias > 7) return peso([['entregue', 45], ['pronto', 25], ['producao', 20], ['cancelado', 10]])
  if (dias > 2) return peso([['producao', 35], ['aprovado', 25], ['orcamento', 25], ['pronto', 10], ['cancelado', 5]])
  return peso([['novo', 55], ['orcamento', 35], ['aprovado', 10]])
}

type Base = { dias: Dia[]; pedidos: Pedido[]; conversas: Conversa[] }
let BASE: Base | null = null

function gerar(): Base {
  const hoje = new Date(); hoje.setHours(0, 0, 0, 0)
  const dias: Dia[] = [], pedidos: Pedido[] = [], conversas: Conversa[] = []
  let numero = 1040
  for (let k = HISTORIA - 1; k >= 0; k--) {
    const d = new Date(hoje); d.setDate(d.getDate() - k)
    const sem = [0.55, 1, 1.06, 1, 1.05, 0.95, 0.78][d.getDay()]
    const visitas = Math.round((62 + (HISTORIA - k) * 0.28) * sem * entre(0.8, 1.2))
    const paginas = Math.round(visitas * entre(2.6, 3.5))
    const whatsapp = Math.round(visitas * entre(0.06, 0.1))
    const dia: Dia = { dia: diaIso(d), visitas, paginas, whatsapp, pedidos_ia: 0, pedidos_outros: 0, faturamento: 0 }

    // conversas do agente: parte vira pedido
    const nConv = Math.round(entre(3, 9) * sem)
    for (let c = 0; c < nConv; c++) {
      const ini = passado(new Date(d.getTime() + inteiro(8 * 60, 20 * 60) * 60000), 120)
      const fim = passado(new Date(ini.getTime() + inteiro(4, 90) * 60000), 5)
      const status: StatusConversa = k === 0 && r() < 0.5 ? 'em_andamento' : peso([['pedido_criado', 38], ['transferida', 22], ['encerrada', 40]])
      const cli = cliente(); const quem = cli.nome
      conversas.push({
        id: `c-${k}-${c}`, telefone: cli.telefone, nome: quem, iniciada_em: iso(ini), ultima_mensagem_em: iso(fim),
        mensagens: inteiro(4, 36), status, veio_do_site: r() < 0.36, tempo_resposta_seg: inteiro(3, 22),
        resumo: status === 'transferida' ? 'Pediu desconto para atacado acima de 200 peças; passou para a atendente.'
          : status === 'encerrada' ? 'Perguntou preço e prazo; não fechou.' : status === 'em_andamento' ? 'Montando o pedido.' : undefined,
      })
    }
    const convPedido = conversas.filter((c) => c.status === 'pedido_criado' && c.iniciada_em.startsWith(dia.dia))

    // pedidos: os do agente saem das conversas; os outros vêm do atendente e do balcão
    const outros = Math.round(entre(0.5, 3.2) * sem)
    const fontes: [Origem, Conversa | undefined][] = [...convPedido.map((c) => ['agente_ia', c] as [Origem, Conversa]), ...Array.from({ length: outros }, () => [peso<Origem>([['atendente', 65], ['loja', 35]]), undefined] as [Origem, undefined])]
    for (const [origem, conv] of fontes) {
      const corp = r() < 0.28
      const nItens = corp ? peso([[1, 6], [2, 3]]) : peso([[1, 6], [2, 3], [3, 1]])
      const itens = Array.from({ length: nItens }, () => {
        const cands = ITENS.filter((i) => (corp ? CORP.includes(i.cat) : !CORP.includes(i.cat)))
        const it = um(cands); const [a, b] = PRECO[it.cat] ?? [30, 120]
        return {
          produto_id: it.id, nome: it.nome, quantidade: corp ? (it.cat === 'kits' || it.cat === 'facas' ? peso([[5, 3], [10, 3], [15, 1]]) : peso([[10, 4], [15, 3], [20, 3], [30, 1], [50, 1]])) : inteiro(1, 2),
          valor_unitario: Math.round(entre(a, b)) - 0.1, personalizacao: corp || r() < 0.3 ? um(PERSONALIZACAO) : undefined,
        }
      })
      const quando = conv ? new Date(conv.ultima_mensagem_em) : passado(new Date(d.getTime() + inteiro(9 * 60, 18 * 60) * 60000), 30)
      const status = statusPelaIdade(k)
      const quemCompra = conv ? CARTEIRA.find((x) => x.telefone === conv.telefone)! : cliente()
      const historico: Historico[] = []
      const passos = status === 'cancelado' ? ['novo', 'orcamento', 'cancelado'] as Status[] : SEQ.slice(0, SEQ.indexOf(status) + 1)
      // etapas espalhadas entre a criação do pedido e agora (nunca no futuro)
      const janela = Math.max(0, Math.min(Date.now() - 600000, quando.getTime() + k * 86400000 * 0.8) - quando.getTime())
      passos.forEach((s, i) => historico.push({ status: s, criado_em: iso(new Date(quando.getTime() + (passos.length > 1 ? (i / (passos.length - 1)) * janela * entre(0.85, 1) : 0))), autor: i === 0 && origem === 'agente_ia' ? 'Agente IA' : 'Loja' }))
      historico.sort((a, b) => a.criado_em.localeCompare(b.criado_em))
      const p: Pedido = {
        id: `p-${numero}`, numero: numero++, criado_em: iso(quando), atualizado_em: historico[historico.length - 1].criado_em,
        origem, veio_do_site: conv ? conv.veio_do_site : r() < 0.25, status,
        cliente_nome: quemCompra.nome, cliente_telefone: quemCompra.telefone,
        cliente_cidade: quemCompra.cidade, empresa: corp ? quemCompra.empresa ?? um(EMPRESAS) : undefined, itens, valor_total: 0,
        forma_entrega: r() < 0.62 ? 'retirada' : 'envio',
        prazo: corp || itens.some((i) => i.personalizacao) ? diaIso(new Date(quando.getTime() + (corp ? inteiro(5, 14) : inteiro(2, 6)) * 86400000)) : undefined,
        observacao: corp && r() < 0.5 ? 'Arte da logo enviada pelo cliente em PDF.' : undefined,
        resumo_agente: origem === 'agente_ia' ? `Cliente pediu ${itens.map((i) => `${i.quantidade}x ${i.nome}`).join(' e ')}${itens.some((i) => i.personalizacao) ? ' com gravação' : ''}. Confirmou o resumo e a forma de entrega.` : undefined,
        conversa_id: conv?.id, historico,
      }
      p.valor_total = Math.round(totalItens(itens) * 100) / 100
      pedidos.push(p)
      if (origem === 'agente_ia') dia.pedidos_ia++; else dia.pedidos_outros++
      if (status !== 'cancelado') dia.faturamento += p.valor_total
    }
    dia.faturamento = Math.round(dia.faturamento * 100) / 100
    dias.push(dia)
  }
  pedidos.sort((a, b) => b.criado_em.localeCompare(a.criado_em))
  conversas.sort((a, b) => b.iniciada_em.localeCompare(a.iniciada_em))
  return { dias, pedidos, conversas }
}
const base = () => (BASE ??= gerar())

function resumo(n: number): Resumo {
  const { dias, pedidos } = base()
  const atual = dias.slice(-n), ant = dias.slice(-2 * n, -n)
  const soma = (l: Dia[], k: keyof Dia) => l.reduce((s, d) => s + (d[k] as number), 0)
  const visitas = soma(atual, 'visitas')
  const g = semente(n * 31) // proporções estáveis por período
  const parte = (l: [string, number][]) => l.map(([nome, p]) => ({ nome, n: Math.round(visitas * p * (0.92 + g() * 0.16)) })).sort((a, b) => b.n - a.n)
  const desde = atual[0].dia
  const vistos = new Map<string, { vistos: number; whatsapp: number }>()
  for (const p of pedidos) if (p.criado_em.slice(0, 10) >= desde) for (const i of p.itens) {
    const v = vistos.get(i.produto_id!) ?? { vistos: 0, whatsapp: 0 }
    v.vistos += 9 + Math.round(g() * 8); v.whatsapp += 1 + Math.round(g() * 2); vistos.set(i.produto_id!, v)
  }
  const pags = soma(atual, 'paginas')
  return {
    dias: atual,
    anterior: {
      visitas: soma(ant, 'visitas'), paginas: soma(ant, 'paginas'), whatsapp: soma(ant, 'whatsapp'),
      pedidos: soma(ant, 'pedidos_ia') + soma(ant, 'pedidos_outros'), faturamento: soma(ant, 'faturamento'),
    },
    origens: parte([['instagram', 0.43], ['google', 0.27], ['direto', 0.17], ['whatsapp', 0.09], ['facebook', 0.025], ['outros', 0.015]]),
    paginas: [['/', 0.31], ['/catalogo', 0.29], ['/terere', 0.14], ['/empresas', 0.12], ['/loja', 0.1], ['/privacidade', 0.01]]
      .map(([pagina, p]) => ({ pagina: pagina as string, n: Math.round(pags * (p as number) * (0.9 + g() * 0.2)) })).sort((a, b) => b.n - a.n),
    produtos: [...vistos].map(([id, v]) => ({ id, ...v })).sort((a, b) => b.vistos - a.vistos).slice(0, 10),
    dispositivos: parte([['celular', 0.74], ['computador', 0.23], ['tablet', 0.03]]),
  }
}

// produtos: preço de vitrine dentro da faixa da categoria; estoque só nos itens de prateleira
let PRODUTOS: Produto[] | null = null
const produtosDemo = (): Produto[] => (PRODUTOS ??= ((): Produto[] => {
  const g = semente(777)
  return ITENS.map((i) => {
    const [a, b] = PRECO[i.cat] ?? [30, 120]
    const pers = PERSONALIZAVEIS.includes(i.cat) && !['bombas', 'copos-terere', 'capas', 'termicas'].includes(i.cat)
    const estoque = pers ? null : Math.floor(g() * 38) - (g() < 0.12 ? 40 : 0)
    const preco = Math.round(a + g() * (b - a)) - 0.1
    return {
      id: i.id, nome: i.nome, categoria: i.cat, preco, estoque: estoque === null ? null : Math.max(0, estoque), ativo: g() > 0.04, personalizavel: PERSONALIZAVEIS.includes(i.cat),
      codigo: String(1000 + ITENS.indexOf(i)), unidade: 'UN', custo: Math.round(preco * (0.45 + g() * 0.15) * 100) / 100, estoque_minimo: estoque === null ? null : [3, 5, 6, 8, 10][Math.floor(g() * 5)],
    }
  })
})())

const espera = <T,>(v: T) => new Promise<T>((ok) => setTimeout(() => ok(v), 160))
let logado = (() => { try { return sessionStorage.getItem('drt-admin-demo') === '1' } catch { return false } })()

export const demo: Fonte = {
  modo: 'demo',
  // demonstração: o painel abre direto, sem tela de entrar
  sessao: () => espera({ email: 'demonstracao', nome: 'Demonstração' }),
  async entrar() { logado = true; try { sessionStorage.setItem('drt-admin-demo', '1') } catch { /* */ } return { email: 'demonstracao', nome: 'Demonstração' } },
  async sair() { logado = false; try { sessionStorage.removeItem('drt-admin-demo') } catch { /* */ } },
  resumo: (n) => espera(resumo(n)),
  pedidos: () => espera([...base().pedidos]),
  pedido: (id) => espera(base().pedidos.find((p) => p.id === id) ?? null),
  async mudarStatus(id, status) {
    const p = base().pedidos.find((x) => x.id === id); if (!p) return
    p.status = status; p.atualizado_em = new Date().toISOString()
    p.historico = [...(p.historico ?? []), { status, criado_em: p.atualizado_em, autor: 'Você' }]
  },
  async criarPedido(n: NovoPedido) {
    const b = base(); const agora = new Date().toISOString()
    const numero = Math.max(...b.pedidos.map((p) => p.numero)) + 1
    const p: Pedido = { ...n, id: `p-${numero}`, numero, criado_em: agora, atualizado_em: agora, valor_total: Math.round(totalItens(n.itens) * 100) / 100, historico: [{ status: n.status, criado_em: agora, autor: 'Você' }] }
    b.pedidos.unshift(p)
    return p
  },
  produtos: () => espera(produtosDemo().map((p) => ({ ...p }))),
  async salvarProduto(p) { const l = produtosDemo(); const k = l.findIndex((x) => x.id === p.id); if (k >= 0) l[k] = { ...p }; else l.push({ ...p }) },
  async salvarProdutos(novos) { for (const p of novos) await demo.salvarProduto(p) },
  conversas: (n) => {
    const desde = new Date(); desde.setHours(0, 0, 0, 0); desde.setDate(desde.getDate() - (n - 1))
    return espera(base().conversas.filter((c) => new Date(c.iniciada_em) >= desde))
  },
}
