import DADOS from './catalogo.json'
import AVAL from './avaliacoes.json'
import { A } from '../lib/base'

export type Item = { id: string; cat: string; nome: string; desc: string; destaque: boolean }
export type Cat = { id: string; nome: string; total: number }

export const CATS = DADOS.cats as Cat[]
export const ITENS = DADOS.itens as Item[]
export const catNome = (id: string) => CATS.find((c) => c.id === id)?.nome ?? ''
export const porCat = (id: string) => ITENS.filter((i) => i.cat === id)
export const foto = (id: string, sm = false) => A(`/catalogo/${id}${sm ? '-sm' : ''}.webp`)

/** Categorias que recebem gravação a laser (o restante é tereré de prateleira). */
export const PERSONALIZAVEIS = ['canetas', 'facas', 'garrafas', 'copos', 'cadernetas', 'kits', 'chaveiros', 'couro', 'adesivos', 'isqueiros', 'termicas', 'bombas', 'copos-terere', 'capas']
export const GRUPOS = [
  { nome: 'Personalizados', cats: ['canetas', 'facas', 'garrafas', 'copos', 'cadernetas', 'kits', 'chaveiros', 'couro', 'adesivos', 'isqueiros', 'termicas'] },
  { nome: 'Tereré', cats: ['ervas', 'bombas', 'copos-terere', 'capas', 'pecas'] },
]

export type Avaliacao = { nome: string; quando: string; texto: string }
export const AVALIACOES = AVAL as Avaliacao[]
