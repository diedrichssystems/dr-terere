import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import Page from '../components/Page'
import Clientes from '../components/Clientes'
import Avaliacoes from '../components/Avaliacoes'
import { CTA, SecHead, WaBtn } from '../components/Bits'
import { IconArrow, IconInsta, IconLaser, IconPin, IconStar, IconStore, IconTruck } from '../components/Icons'
import { ProdCard } from '../components/Produto'
import { CATS, ITENS, foto, porCat } from '../data/catalogo'
import { SITE } from '../data/site'
import { Img, Reveal, Scan, imgUrl } from '../lib/motion'
import { useEffect, useRef } from 'react'
import { A } from '../lib/base'

const OUT = [0.22, 1, 0.36, 1] as const
const MAIS_PEDIDOS = ['kit-churrasco', 'termica-cowboy', 'caneta-estojo', 'squeeze-inox', 'erva-trots-trio', 'capa-colorado', 'guampas-chifre', 'kit-caixa']
const MATERIAIS = ['Inox', 'Couro', 'Madeira e bambu', 'Metal', 'Acrílico', 'Plástico rígido']
export default function Home() {
  const capas = CATS.map((c) => ({ ...c, item: porCat(c.id).find((i) => i.destaque) ?? porCat(c.id)[0] })).filter((c) => c.item)
  return (
    <Page title="DR Tereré · Personalização a laser, brindes corporativos e tereré em Araguaína-TO">
      {/* topo: filmagem real do laser em tela cheia */}
      <section className="topo">
        <VideoTopo />
        <div className="topo-sombra" aria-hidden />
        <div className="wrap topo-in">
          <motion.h1 className="h1 topo-h1" initial={{ opacity: 0, y: 26 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, ease: OUT, delay: 0.2 }}>
            Sua marca gravada a laser. <span className="hl">Seu tereré completo.</span>
          </motion.h1>
          <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, ease: OUT, delay: 0.38 }}>
            <p className="lead">Brindes personalizados para empresas e presentes, e tudo para a roda de tereré. Loja em Araguaína com envio para todo o Brasil.</p>
            <div className="btns">
              <Link className="btn btn-light" to="/catalogo">Ver o catálogo <IconArrow /></Link>
              <WaBtn variant="btn-ghost">Pedir orçamento</WaBtn>
            </div>
            <div className="trust">
              <span><span className="stars">{[0, 1, 2, 3, 4].map((i) => <IconStar key={i} size={14} />)}</span><b>5,0</b> no Google</span>
              <span><b>+10 mil</b> clientes atendidos</span>
              <span><b>Envio</b> para todo o Brasil</span>
            </div>
          </motion.div>
        </div>
        <span className="topo-tag"><i />Filmado na nossa máquina de gravação</span>
      </section>

      {/* categorias */}
      <section className="sec">
        <div className="wrap">
          <SecHead title="Explore o mostruário" text="Do brinde da empresa à garrafa da sua roda de tereré. Toque numa categoria para ver os produtos." link={{ to: '/catalogo', label: 'Catálogo completo' }} />
          <div className="cats">
            {capas.slice(0, 12).map((c, i) => (
              <Reveal key={c.id} delay={(i % 6) * 0.05}>
                <Link className="cat" to={`/catalogo?cat=${c.id}`}>
                  <img src={foto(c.item!.id, true)} alt="" loading="lazy" decoding="async" />
                  <span className="cat-t"><strong>{c.nome}</strong><span>{c.total} {c.total === 1 ? 'produto' : 'produtos'}</span></span>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* mais pedidos */}
      <section className="sec sec-tight">
        <div className="wrap">
          <SecHead title="Os mais pedidos" text="Toque no produto para ver os detalhes e pedir pelo WhatsApp." />
          <div className="grid-prod">
            {MAIS_PEDIDOS.map((id, i) => { const it = ITENS.find((x) => x.id === id)!; return <Reveal key={id} delay={(i % 4) * 0.06}><ProdCard item={it} /></Reveal> })}
          </div>
        </div>
      </section>

      {/* gravação */}
      <section className="sec">
        <div className="wrap laser">
          <div className="laser-media">
            <Scan><Img name="h-laser" alt="Laser gravando um desenho em garrafa térmica de inox" ratio="4 / 5" sizes="(max-width: 900px) 100vw, 46vw" /></Scan>
            <Reveal delay={0.3} className="float img"><img src={imgUrl('h-laser-2')} alt="Bomba de tereré na mesa da máquina de gravação" loading="lazy" /></Reveal>
          </div>
          <div>
            <SecHead title={<>Gravação a laser que <span className="hl">não sai com o uso</span></>} text="A marca é gravada direto no material, sem adesivo e sem tinta. Fica nítida, permanente e com acabamento de fábrica, da peça única ao pedido de mil unidades." />
            <ul className="materials">{MATERIAIS.map((m) => <li key={m}>{m}</li>)}</ul>
            <div className="feats">
              <Reveal className="feat"><IconLaser /><strong>Máquina própria</strong><span>Gravamos na loja, com controle de cada peça.</span></Reveal>
              <Reveal className="feat" delay={0.06}><IconStore /><strong>Loja física</strong><span>Venha ver os produtos e tirar dúvidas.</span></Reveal>
              <Reveal className="feat" delay={0.12}><IconTruck /><strong>Envio nacional</strong><span>Mandamos para qualquer cidade do Brasil.</span></Reveal>
              <Reveal className="feat" delay={0.18}><IconStar size={22} /><strong>Nota 5,0</strong><span>Avaliação máxima dos clientes no Google.</span></Reveal>
            </div>
          </div>
        </div>
      </section>

      {/* tereré */}
      <section className="sec deep">
        <div className="wrap split" style={{ position: 'relative' }}>
          <div>
            <SecHead light title={<>A roda de tereré começa aqui</>} text="Ervas selecionadas, garrafas térmicas de 2,5 a 4 litros, capas de couro, copos, guampas e bombas de inox. No varejo e no atacado." />
            <div className="btns">
              <Link className="btn btn-light" to="/terere">Produtos para tereré <IconArrow /></Link>
            </div>
          </div>
          <div className="terere-grid">
            <Img name="r-campo" alt="Erva Trot's Pura Folha, copo e bomba numa mesa ao ar livre" sizes="(max-width: 900px) 100vw, 26vw" />
            <Img name="r-agua" alt="Água gelada caindo sobre a erva no copo" sizes="(max-width: 900px) 50vw, 13vw" />
            <Img name="r-copo" alt="Copo de tereré DR Tereré no campo" sizes="(max-width: 900px) 50vw, 13vw" />
            <Img name="r-carro" alt="Tereré na estrada, dentro do carro" sizes="(max-width: 900px) 50vw, 13vw" />
            <Img name="r-piscina" alt="Copo e bomba na beira da piscina" sizes="(max-width: 900px) 50vw, 13vw" />
          </div>
        </div>
      </section>

      {/* empresas */}
      <section className="sec">
        <div className="wrap split">
          <div className="mosaic">
            <Img name="e-agrotech" alt="Garrafa, copo e caderneta da Irmãos AgroTech" sizes="(max-width: 600px) 50vw, 16vw" />
            <Img name="e-massariol" alt="Garrafa laranja e caderneta da Massariol" sizes="(max-width: 600px) 50vw, 16vw" />
            <Img name="e-eduardo" alt="Cadernetas da Eduardo Projetos" sizes="(max-width: 600px) 50vw, 16vw" />
          </div>
          <div>
            <SecHead title="Brindes que a sua empresa tem orgulho de entregar" text="Kits de boas-vindas, presentes para clientes, eventos e datas comemorativas, com a identidade da sua marca em cada peça." />
            <Clientes claro max={8} />
            <div className="btns">
              <Link className="btn btn-green" to="/empresas">Soluções para empresas <IconArrow /></Link>
            </div>
          </div>
        </div>
      </section>

      <Avaliacoes />

      {/* Instagram */}
      <section className="sec sec-tight">
        <div className="wrap">
          <SecHead title="Do nosso Instagram" text={<>Novidades, bastidores da gravação e a roda de tereré em {SITE.instagramUser}.</>} />
          <div className="insta">
            {['i-1', 'i-2', 'i-3', 'i-4', 'i-5', 'i-6'].map((n, i) => (
              <Reveal key={n} delay={i * 0.05}>
                <a href={SITE.instagram} target="_blank" rel="noreferrer" aria-label="Abrir o Instagram da DR Tereré"><img src={imgUrl(n)} alt="" loading="lazy" decoding="async" /></a>
              </Reveal>
            ))}
          </div>
          <div className="btns" style={{ justifyContent: 'center' }}>
            <a className="btn btn-outline" href={SITE.instagram} target="_blank" rel="noreferrer"><IconInsta />Seguir {SITE.instagramUser}</a>
          </div>
        </div>
      </section>

      {/* loja */}
      <section className="sec">
        <div className="wrap visit">
          <Scan><Img name="l-fachada" alt="Fachada da loja DR Tereré na Rua Rui Barbosa, com a placa verde e a vitrine" ratio="5 / 4" sizes="(max-width: 900px) 100vw, 52vw" pos="50% 62%" /></Scan>
          <Reveal className="visit-card">
            <h2 className="h2">Venha conhecer a loja</h2>
            <p className="sub">Prateleiras de erva, garrafas, bombas e a máquina de gravação no mesmo endereço.</p>
            <div className="info">
              <div><IconPin /><span><strong>{SITE.rua}</strong>{SITE.bairro} · {SITE.cidade}</span></div>
              <div><IconStore /><span><strong>Horário</strong>{SITE.horario}</span></div>
            </div>
            <div className="btns">
              <a className="btn btn-green" href={SITE.mapa} target="_blank" rel="noreferrer"><IconPin />Como chegar</a>
              <Link className="btn btn-outline" to="/loja">Mais sobre a loja</Link>
            </div>
          </Reveal>
        </div>
      </section>

      <CTA />
    </Page>
  )
}

/** Vídeo do topo: três clipes lado a lado no computador (nítido em tela larga) e um vertical no celular. */
function VideoTopo() {
  const ref = useRef<HTMLVideoElement>(null)
  useEffect(() => {
    const v = ref.current!
    const celular = matchMedia('(max-aspect-ratio: 1/1)').matches
    v.poster = A(celular ? '/img/laser-poster.webp' : '/img/topo-desk.webp')
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    v.src = A(celular ? '/video/laser.mp4' : '/video/topo-desk.mp4')
    v.play().catch(() => {})
  }, [])
  return <video ref={ref} className="topo-video" muted loop playsInline preload="none" aria-label="Laser gravando logos em faca, copo térmico, bomba e garrafa na loja DR Tereré" />
}
