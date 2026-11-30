// Formas dos dados do painel. Espelham as tabelas de supabase/schema.sql.

export type Status = 'novo' | 'orcamento' | 'aprovado' | 'producao' | 'pronto' | 'entregue' | 'cancelado'
export type Origem = 'agente_ia' | 'atendente' | 'loja'
export type StatusConversa = 'em_andamento' | 'pedido_criado' | 'transferida' | 'encerrada'

export const STATUS: { id: Status; nome: string }[] = [
  { id: 'novo', nome: 'Novo' },
  { id: 'orcamento', nome: 'Orçamento enviado' },
  { id: 'aprovado', nome: 'Aprovado' },
  { id: 'producao', nome: 'Em produção' },
  { id: 'pronto', nome: 'Pronto ou enviado' },
  { id: 'entregue', nome: 'Entregue' },
  { id: 'cancelado', nome: 'Cancelado' },
]
export const statusNome = (s: Status) => STATUS.find((x) => x.id === s)?.nome ?? s
/** Pedidos que ainda pedem ação da loja. */
export const EM_ABERTO: Status[] = ['novo', 'orcamento', 'aprovado', 'producao', 'pronto']

export const ORIGENS: { id: Origem; nome: string }[] = [
  { id: 'agente_ia', nome: 'Agente IA' },
  { id: 'atendente', nome: 'Atendente' },
  { id: 'loja', nome: 'Balcão da loja' },
]
export const origemNome = (o: Origem) => ORIGENS.find((x) => x.id === o)?.nome ?? o

export const CONVERSA: Record<StatusConversa, string> = {
  em_andamento: 'Em andamento',
  pedido_criado: 'Virou pedido',
  transferida: 'Passou para atendente',
  encerrada: 'Encerrada sem pedido',
}

export type ItemPedido = { produto_id?: string; nome: string; quantidade: number; valor_unitario: number; personalizacao?: string }
export type Historico = { status: Status; criado_em: string; autor?: string }

export type Pedido = {
  id: string
  numero: number
  criado_em: string
  atualizado_em: string
  origem: Origem
  veio_do_site: boolean
  status: Status
  cliente_nome: string
  cliente_telefone?: string
  cliente_cidade?: string
  empresa?: string
  itens: ItemPedido[]
  valor_total: number
  forma_entrega?: 'retirada' | 'envio'
  prazo?: string
  observacao?: string
  resumo_agente?: string
  conversa_id?: string
  historico?: Historico[]
}

export type NovoPedido = Omit<Pedido, 'id' | 'numero' | 'criado_em' | 'atualizado_em' | 'historico' | 'valor_total'>

export type Conversa = {
  id: string
  telefone: string
  nome?: string
  iniciada_em: string
  ultima_mensagem_em: string
  mensagens: number
  status: StatusConversa
  resumo?: string
  veio_do_site: boolean
  tempo_resposta_seg?: number
}

export type Dia = { dia: string; visitas: number; paginas: number; whatsapp: number; pedidos_ia: number; pedidos_outros: number; faturamento: number }
export type Resumo = {
  dias: Dia[]
  anterior: { visitas: number; paginas: number; whatsapp: number; pedidos: number; faturamento: number }
  origens: { nome: string; n: number }[]
  paginas: { pagina: string; n: number }[]
  produtos: { id: string; vistos: number; whatsapp: number }[]
  dispositivos: { nome: string; n: number }[]
}

export type Usuario = { email: string; nome?: string }

/** Produto do catálogo com o que a loja controla no painel: preço, estoque e se está à venda.
 *  estoque null = sob encomenda (personalizados) ou não controlado. */
export type Produto = {
  id: string; nome: string; categoria: string; preco: number; estoque: number | null; ativo: boolean; personalizavel: boolean
  /** dados do sistema de nota fiscal (vêm da planilha importada) */
  codigo?: string; ean?: string; ncm?: string; unidade?: string; custo?: number; estoque_minimo?: number | null
}

/** Abaixo do mínimo: usa o estoque mínimo do produto; sem mínimo, considera 5 unidades. */
export const MINIMO_PADRAO = 5
export const minimoDe = (p: Produto) => p.estoque_minimo ?? MINIMO_PADRAO
export const abaixoDoMinimo = (p: Produto) => p.estoque !== null && p.estoque > 0 && p.estoque <= minimoDe(p)
/** Quanto comprar para voltar a ter o dobro do mínimo. */
export const sugestaoCompra = (p: Produto) => (p.estoque === null ? 0 : Math.max(0, minimoDe(p) * 2 - p.estoque))

/** Pedido criado pelo agente de IA ou registrado à mão (atendente e balcão). */
export const ehManual = (p: { origem: Origem }) => p.origem !== 'agente_ia'

/** Situação do prazo de um pedido em aberto. */
export function prazoInfo(p: { prazo?: string; status: Status }) {
  if (!p.prazo || !EM_ABERTO.includes(p.status)) return null
  const hoje = new Date(); hoje.setHours(0, 0, 0, 0)
  const d = Math.round((new Date(`${p.prazo}T00:00:00`).getTime() - hoje.getTime()) / 86400000)
  const data = new Date(`${p.prazo}T12:00:00`).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })
  if (d < 0) return { classe: 'atrasado', texto: `Atrasado ${-d} ${d === -1 ? 'dia' : 'dias'}`, data, dias: d }
  if (d === 0) return { classe: 'hoje', texto: 'Entrega hoje', data, dias: d }
  if (d <= 3) return { classe: 'perto', texto: `Em ${d} ${d === 1 ? 'dia' : 'dias'}`, data, dias: d }
  return { classe: '', texto: `Prazo ${data}`, data, dias: d }
}

/** O painel só conversa com uma Fonte: a de demonstração ou a do Supabase. */
export interface Fonte {
  modo: 'demo' | 'supabase'
  sessao(): Promise<Usuario | null>
  entrar(email: string, senha: string): Promise<Usuario>
  sair(): Promise<void>
  resumo(dias: number): Promise<Resumo>
  pedidos(): Promise<Pedido[]>
  pedido(id: string): Promise<Pedido | null>
  mudarStatus(id: string, status: Status): Promise<void>
  criarPedido(p: NovoPedido): Promise<Pedido>
  conversas(dias: number): Promise<Conversa[]>
  produtos(): Promise<Produto[]>
  salvarProduto(p: Produto): Promise<void>
  salvarProdutos(l: Produto[]): Promise<void>
}

export const totalItens = (itens: ItemPedido[]) => itens.reduce((s, i) => s + i.quantidade * i.valor_unitario, 0)
