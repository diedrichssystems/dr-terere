import { FormEvent, useState } from 'react'
import { Link } from 'react-router-dom'
import Page from '../components/Page'
import Clientes from '../components/Clientes'
import { CTA, SecHead, WaBtn } from '../components/Bits'
import { IconArrow, IconWa } from '../components/Icons'
import { ProdCard } from '../components/Produto'
import { porCat } from '../data/catalogo'
import { wa } from '../data/site'
import { Img, Reveal, Scan } from '../lib/motion'
import { evento } from '../lib/rastrear'

const OCASIOES = [
  { img: 'e-kit-nome', t: 'Kits de boas-vindas', d: 'Caixa com caneta, caderneta, chaveiro e garrafa para quem chega na equipe.' },
  { img: 'e-canetas-mesa', t: 'Eventos e feiras', d: 'Canetas, chaveiros e copos em quantidade, todos com a mesma gravação.' },
  { img: 'e-copo-nome', t: 'Presentes e datas especiais', d: 'Peças com o nome de cada pessoa para clientes, professores, médicos e fim de ano.' },
]
const TRABALHOS = [
  { img: 'e-caderneta', t: 'Caderneta', c: 'Irmãos AgroTech' },
  { img: 'e-dalcotone', t: 'Cadernetas e canetas', c: 'Dal Cotone' },
  { img: 'e-limacell', t: 'Cadernetas', c: 'Limacell' },
  { img: 'e-pulverizer', t: 'Canetas', c: 'Pulverizer' },
  { img: 'e-valtra', t: 'Cadernetas', c: 'Valtra' },
  { img: 'e-garrafa-nome', t: 'Garrafa, copo e bomba com nome' },
]

export default function Empresas() {
  const [f, setF] = useState({ empresa: '', produto: '', qtd: '', prazo: '' })
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value })
  const enviar = (e: FormEvent) => {
    e.preventDefault()
    const msg = [`Olá, DR Tereré! Quero um orçamento de brindes para empresa.`, f.empresa && `Empresa: ${f.empresa}`, f.produto && `Produto: ${f.produto}`, f.qtd && `Quantidade: ${f.qtd}`, f.prazo && `Para quando: ${f.prazo}`].filter(Boolean).join('\n')
    evento('formulario', undefined, { form: 'empresas' }); evento('whatsapp', undefined, { via: 'formulario-empresas' })
    window.open(wa(msg), '_blank', 'noopener')
  }
  const destaques = ['kits', 'canetas', 'garrafas', 'cadernetas'].map((c) => porCat(c)[0])

  return (
    <Page title="Brindes corporativos · DR Tereré">
      <section className="ph">
        <div className="wrap">
          <div className="ph-box">
            <Reveal>
              <h1 className="h1">Brindes corporativos com a sua marca</h1>
              <p className="lead">Kits, garrafas, copos, canetas, cadernetas e facas gravados a laser na nossa loja, do lote pequeno ao atacado, com envio para todo o Brasil.</p>
              <div className="btns">
                <a className="btn btn-light" href="#orcamento">Pedir orçamento <IconArrow /></a>
                <Link className="btn btn-ghost" to="/catalogo?cat=kits">Ver kits prontos</Link>
              </div>
            </Reveal>
            <Scan delay={0.6}><Img name="e-rotativo" alt="Garrafa térmica sendo gravada a laser no eixo rotativo" eager sizes="(max-width: 900px) 100vw, 40vw" /></Scan>
          </div>
        </div>
      </section>

      <section className="sec sec-tight">
        <div className="wrap">
          <SecHead title="Para cada ocasião" />
          <div className="cards3">
            {OCASIOES.map((o, i) => (
              <Reveal key={o.t} delay={i * 0.08} className="card">
                <Img name={o.img} alt={o.t} ratio="4 / 3" sizes="(max-width: 900px) 100vw, 33vw" />
                <div className="card-b"><h3 className="h3">{o.t}</h3><p>{o.d}</p></div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="sec deep">
        <div className="wrap">
          <SecHead light title="Empresas que já levam a nossa gravação" text="Construtoras, agronegócio, indústrias, lojas e profissionais liberais." />
          <Clientes />
        </div>
      </section>

      <section className="sec">
        <div className="wrap">
          <SecHead title="Trabalhos entregues" text="Alguns pedidos que saíram da nossa loja." />
          <div className="works">
            {TRABALHOS.map((w, i) => (
              <Reveal key={w.img} delay={(i % 4) * 0.06}>
                <figure className="work">
                  <Img name={w.img} alt={w.c ? `${w.t} para ${w.c}` : w.t} ratio="4 / 5" sizes="(max-width: 600px) 50vw, 33vw" />
                  <figcaption>{w.c && <strong>{w.c}</strong>}{w.t}</figcaption>
                </figure>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="sec sec-tight">
        <div className="wrap">
          <SecHead title="Comece por estes" link={{ to: '/catalogo', label: 'Catálogo completo' }} />
          <div className="grid-prod">{destaques.map((it, i) => <Reveal key={it.id} delay={i * 0.06}><ProdCard item={it} /></Reveal>)}</div>
        </div>
      </section>

      <section className="sec" id="orcamento">
        <div className="wrap split">
          <div>
            <SecHead title="Peça o orçamento da sua empresa" text="Preencha o que já sabe. A conversa abre no WhatsApp com tudo escrito, e você manda a logo por lá." />
            <WaBtn msg="Olá, DR Tereré! Quero um orçamento de brindes para a minha empresa." variant="btn-outline">Prefiro conversar direto</WaBtn>
          </div>
          <Reveal>
            <form className="form" onSubmit={enviar}>
              <label>Empresa<input value={f.empresa} onChange={set('empresa')} autoComplete="organization" required /></label>
              <label>O que você procura<input value={f.produto} onChange={set('produto')} placeholder="Ex.: kit com garrafa e caderneta" /></label>
              <label>Quantidade<input value={f.qtd} onChange={set('qtd')} inputMode="numeric" placeholder="Ex.: 50 unidades" /></label>
              <label>Para quando<input value={f.prazo} onChange={set('prazo')} placeholder="Ex.: até 15 de dezembro" /></label>
              <button className="btn btn-green" type="submit"><IconWa />Abrir no WhatsApp</button>
            </form>
          </Reveal>
        </div>
      </section>

      <CTA title="Sua marca no dia a dia do seu cliente" msg="Olá, DR Tereré! Quero um orçamento de brindes personalizados para a minha empresa." />
    </Page>
  )
}
