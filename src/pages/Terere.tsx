import { Link } from 'react-router-dom'
import Page from '../components/Page'
import { CTA, SecHead, WaBtn } from '../components/Bits'
import { IconArrow } from '../components/Icons'
import { ProdCard } from '../components/Produto'
import { catNome, porCat } from '../data/catalogo'
import { Img, Reveal, Scan } from '../lib/motion'

const LINHAS = ['termicas', 'capas', 'bombas', 'copos-terere', 'pecas']

export default function Terere() {
  return (
    <Page title="Tereré: ervas, garrafas, copos e bombas · DR Tereré">
      <section className="ph">
        <div className="wrap">
          <div className="ph-box">
            <Reveal>
              <h1 className="h1">Tudo para o seu tereré</h1>
              <p className="lead">Ervas selecionadas, garrafas térmicas, capas de couro, copos, guampas e bombas de inox. Para a roda de casa, para o trabalho e para revender.</p>
              <div className="btns">
                <a className="btn btn-light" href="#ervas">Ver as ervas <IconArrow /></a>
                <WaBtn variant="btn-ghost" msg="Olá, DR Tereré! Quero saber dos produtos para tereré.">Falar com a loja</WaBtn>
              </div>
            </Reveal>
            <Scan delay={0.6}><Img name="t-hero" alt="Água gelada caindo da garrafa térmica sobre a erva no copo" eager sizes="(max-width: 900px) 100vw, 40vw" /></Scan>
          </div>
        </div>
      </section>

      <section className="sec sec-tight" id="ervas">
        <div className="wrap">
          <SecHead title="Ervas para tereré" text="Marcas como Trot's, Made in Mud, Constância e Black, nos sabores mais pedidos. Os sabores mudam conforme a reposição: pergunte o que chegou." link={{ to: '/catalogo?cat=ervas', label: 'Ver no catálogo' }} />
          <div className="grid-prod">{porCat('ervas').map((it, i) => <Reveal key={it.id} delay={(i % 4) * 0.05}><ProdCard item={it} /></Reveal>)}</div>
        </div>
      </section>

      <section className="sec deep">
        <div className="wrap split" style={{ position: 'relative' }}>
          <div className="pair-img">
            <Img name="t-saco" alt="Erva-mate solta dentro do pacote" ratio="4 / 5" sizes="(max-width: 900px) 50vw, 22vw" />
            <Img name="t-por-do-sol" alt="Garrafa com capa de couro e copo DR Tereré ao pôr do sol" ratio="4 / 5" sizes="(max-width: 900px) 50vw, 22vw" />
          </div>
          <div>
            <SecHead light title="Com o seu nome, a sua marca ou a sua fazenda" text="Garrafa, capa, copo e bomba saem da loja gravados a laser: um presente que ninguém confunde na roda. Para revenda e empresas, atendemos no atacado." />
            <div className="btns">
              <WaBtn variant="btn-light" msg="Olá, DR Tereré! Quero um kit de tereré personalizado.">Montar meu kit</WaBtn>
              <WaBtn variant="btn-ghost" msg="Olá, DR Tereré! Quero saber das condições de atacado.">Atacado e revenda</WaBtn>
            </div>
          </div>
        </div>
      </section>

      {LINHAS.map((c) => (
        <section key={c} className="sec sec-line">
          <div className="wrap">
            <SecHead title={catNome(c)} link={{ to: `/catalogo?cat=${c}`, label: 'Ver todos' }} />
            <div className="grid-prod">{porCat(c).slice(0, 4).map((it, i) => <Reveal key={it.id} delay={i * 0.05}><ProdCard item={it} /></Reveal>)}</div>
          </div>
        </section>
      ))}

      <section className="sec">
        <div className="wrap visit">
          <Scan><Img name="t-loja-ervas" alt="Erva-mate a granel sendo pesada no balcão da loja DR Tereré" ratio="5 / 4" sizes="(max-width: 900px) 100vw, 52vw" pos="50% 48%" /></Scan>
          <Reveal className="visit-card">
            <h2 className="h2">Escolha a sua erva na loja</h2>
            <p className="sub">As prateleiras ficam cheias de ervas, garrafas e bombas. Passe para conhecer e sair com a roda completa.</p>
            <div className="btns"><Link className="btn btn-green" to="/loja">Endereço e horário <IconArrow /></Link></div>
          </Reveal>
        </div>
      </section>

      <CTA title="Sua garrafa, seu copo, sua erva" text="Chame no WhatsApp, diga o que procura e retire na loja ou receba em casa." msg="Olá, DR Tereré! Quero comprar produtos para tereré." />
    </Page>
  )
}
