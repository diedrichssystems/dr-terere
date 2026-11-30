import { AnimatePresence, motion } from 'framer-motion'
import { createContext, ReactNode, useCallback, useContext, useEffect, useState } from 'react'
import { IconArrow, IconClose, IconWa } from './Icons'
import { ITENS, Item, PERSONALIZAVEIS, catNome, foto } from '../data/catalogo'
import { wa } from '../data/site'
import { evento } from '../lib/rastrear'

const Ctx = createContext<(id: string) => void>(() => {})
export const useAbrirProduto = () => useContext(Ctx)

/** Cartão de produto do mostruário. */
export function ProdCard({ item, eager }: { item: Item; eager?: boolean }) {
  const abrir = useAbrirProduto()
  const pers = PERSONALIZAVEIS.includes(item.cat)
  return (
    <button className="prod" onClick={() => abrir(item.id)} aria-label={`${item.nome}: ver detalhes`}>
      <div className="prod-img">
        <img src={foto(item.id, true)} srcSet={`${foto(item.id, true)} 380w, ${foto(item.id)} 760w`} sizes="(max-width: 760px) 50vw, 25vw"
          alt={item.nome} loading={eager ? 'eager' : 'lazy'} decoding="async" />
        {pers && <span className="prod-badge">Personalizável</span>}
      </div>
      <div className="prod-b">
        <span className="prod-cat">{catNome(item.cat)}</span>
        <span className="prod-n">{item.nome}</span>
        <span className="prod-d">{item.desc}</span>
        <span className="prod-go">Ver detalhes <IconArrow size={14} /></span>
      </div>
    </button>
  )
}

/** Janela com o produto em destaque e o pedido pelo WhatsApp com o nome dele. */
export function ProdutoProvider({ children }: { children: ReactNode }) {
  const [id, setId] = useState<string | null>(null)
  const abrir = useCallback((i: string) => { setId(i); evento('produto_visto', i) }, [])
  const item = ITENS.find((i) => i.id === id)
  useEffect(() => {
    document.documentElement.classList.toggle('lock', !!item)
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setId(null)
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [item])
  const pers = item ? PERSONALIZAVEIS.includes(item.cat) : false
  return (
    <Ctx.Provider value={abrir}>
      {children}
      <AnimatePresence>
        {item && (
          <motion.div className="modal-bg" onClick={() => setId(null)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
            <motion.div className="modal" role="dialog" aria-modal="true" aria-label={item.nome} onClick={(e) => e.stopPropagation()}
              initial={{ y: 30, scale: 0.97, opacity: 0 }} animate={{ y: 0, scale: 1, opacity: 1 }} exit={{ y: 20, opacity: 0 }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}>
              <button className="modal-x" onClick={() => setId(null)} aria-label="Fechar"><IconClose /></button>
              <div className="modal-img"><img src={foto(item.id)} alt={item.nome} /></div>
              <div className="modal-b">
                <span className="prod-cat">{catNome(item.cat)}</span>
                <h2 className="h2">{item.nome}</h2>
                <p>{item.desc}</p>
                <ul className="modal-list">
                  {pers && <li>Gravação a laser com a sua logo, nome ou frase</li>}
                  <li>Retire na loja em Araguaína ou receba em casa</li>
                  <li>Do pedido de uma peça ao atacado</li>
                </ul>
                <div className="btns">
                  <a className="btn btn-green" data-produto={item.id} href={wa(`Olá, DR Tereré! Vi no catálogo do site: ${item.nome}. Pode me passar valores e prazo?`)} target="_blank" rel="noreferrer"><IconWa />Pedir pelo WhatsApp</a>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </Ctx.Provider>
  )
}
