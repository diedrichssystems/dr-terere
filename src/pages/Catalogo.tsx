import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import Page from '../components/Page'
import { CTA } from '../components/Bits'
import { IconSearch } from '../components/Icons'
import { ProdCard } from '../components/Produto'
import { CATS, GRUPOS, ITENS, catNome } from '../data/catalogo'
import { Reveal } from '../lib/motion'

const semAcento = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

export default function Catalogo() {
  const [params, setParams] = useSearchParams()
  const cat = params.get('cat') ?? ''
  const [busca, setBusca] = useState('')
  const escolher = (c: string) => {
    setParams(c ? { cat: c } : {}, { replace: true })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const filtrados = useMemo(() => {
    const q = semAcento(busca.trim())
    return ITENS.filter((i) => (!cat || i.cat === cat) && (!q || semAcento(`${i.nome} ${i.desc} ${catNome(i.cat)}`).includes(q)))
  }, [cat, busca])

  const grupos = cat || busca
    ? [{ id: cat || 'busca', nome: cat ? catNome(cat) : 'Resultados da busca', itens: filtrados }]
    : CATS.map((c) => ({ id: c.id, nome: c.nome, itens: filtrados.filter((i) => i.cat === c.id) })).filter((g) => g.itens.length)

  return (
    <Page title="Catálogo · DR Tereré">
      <section className="cat-top">
        <div className="wrap">
          <Reveal>
            <h1 className="h1">Catálogo</h1>
            <p className="lead">{ITENS.length} produtos entre personalizados a laser e tudo para o tereré. Toque num produto para ver os detalhes e pedir pelo WhatsApp.</p>
          </Reveal>
        </div>
      </section>

      <div className="cat-bar">
        <div className="wrap cat-bar-in">
          <div className="chips" role="tablist" aria-label="Categorias">
            <button className={`chip ${!cat ? 'on' : ''}`} onClick={() => escolher('')} role="tab" aria-selected={!cat}>Todos <small>{ITENS.length}</small></button>
            {GRUPOS.flatMap((g) => g.cats).map((c) => (
              <button key={c} className={`chip ${cat === c ? 'on' : ''}`} onClick={() => escolher(c)} role="tab" aria-selected={cat === c}>
                {catNome(c)} <small>{CATS.find((x) => x.id === c)?.total}</small>
              </button>
            ))}
          </div>
          <label className="search">
            <IconSearch />
            <input type="search" placeholder="Buscar produto" value={busca} onChange={(e) => setBusca(e.target.value)} aria-label="Buscar produto" />
          </label>
        </div>
      </div>

      <section className="sec sec-tight">
        <div className="wrap">
          {grupos.length === 0 && <p className="empty">Nada encontrado para “{busca}”. Tente outra palavra ou chame no WhatsApp.</p>}
          {grupos.map((g) => (
            <div key={g.id} className="cat-group" id={g.id}>
              <div className="cat-group-h"><h2>{g.nome}</h2><span>{g.itens.length} {g.itens.length === 1 ? 'produto' : 'produtos'}</span></div>
              <div className="grid-prod">
                {g.itens.map((it, i) => <Reveal key={it.id} delay={(i % 4) * 0.05}><ProdCard item={it} /></Reveal>)}
              </div>
            </div>
          ))}
        </div>
      </section>

      <CTA title="Não achou o que procura?" text="A loja tem muito mais do que cabe aqui. Diga o que você precisa e a gente responde com fotos e valores." />
    </Page>
  )
}
