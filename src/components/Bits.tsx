import { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import Logo from './Logo'
import { NAV } from './Header'
import { IconArrow, IconInsta, IconPin, IconWa } from './Icons'
import { SITE, wa } from '../data/site'
import { Reveal } from '../lib/motion'

/** Título de seção com texto de apoio e um link opcional à direita. */
export function SecHead({ title, text, link, center, light }: { title: ReactNode; text?: ReactNode; link?: { to: string; label: string }; center?: boolean; light?: boolean }) {
  return (
    <Reveal className={`sec-head ${center ? 'center' : ''} ${light ? 'light' : ''}`}>
      <div>
        <h2 className="h2">{title}</h2>
        {text && <p className="sub">{text}</p>}
      </div>
      {link && <Link className="more" to={link.to}>{link.label} <IconArrow /></Link>}
    </Reveal>
  )
}

/** Botão do WhatsApp com mensagem pronta. */
export function WaBtn({ msg, children = 'Pedir orçamento', variant = 'btn-green' }: { msg?: string; children?: ReactNode; variant?: string }) {
  return <a className={`btn ${variant}`} href={wa(msg)} target="_blank" rel="noreferrer"><IconWa />{children}</a>
}

/** Faixa de chamada final, verde. */
export function CTA({ title = 'Vamos fazer o seu pedido?', text = 'Mande pelo WhatsApp o produto, a quantidade e a sua logo. Respondemos com as opções e o orçamento.', msg }: { title?: ReactNode; text?: string; msg?: string }) {
  return (
    <section className="cta-wrap">
      <div className="wrap">
        <div className="cta">
          <Reveal className="cta-in">
            <h2 className="h2">{title}</h2>
            <p>{text}</p>
            <div className="btns">
              <WaBtn msg={msg} variant="btn-light">Chamar no WhatsApp</WaBtn>
              <Link className="btn btn-ghost" to="/catalogo">Ver o catálogo <IconArrow /></Link>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  )
}

export function Footer() {
  return (
    <footer className="ft">
      <div className="wrap">
        <div className="ft-grid">
          <div className="ft-brand">
            <div className="ft-logo"><Logo size={64} /><span>DR Tereré</span></div>
            <p>Personalização a laser, brindes corporativos e tudo para o tereré. Loja física em Araguaína, com envio para todo o Brasil.</p>
            <div className="ft-social">
              <a href={SITE.instagram} target="_blank" rel="noreferrer" aria-label="Instagram"><IconInsta /></a>
              <a href={wa()} target="_blank" rel="noreferrer" aria-label="WhatsApp"><IconWa /></a>
              <a href={SITE.mapa} target="_blank" rel="noreferrer" aria-label="Como chegar"><IconPin /></a>
            </div>
          </div>
          <div>
            <p className="ft-h">Navegação</p>
            <Link to="/">Início</Link>
            {NAV.map((n) => <Link key={n.to} to={n.to}>{n.label}</Link>)}
          </div>
          <div>
            <p className="ft-h">Atendimento</p>
            <a href={wa()} target="_blank" rel="noreferrer">WhatsApp {SITE.whatsappExibicao}</a>
            <a href={SITE.instagram} target="_blank" rel="noreferrer">{SITE.instagramUser}</a>
            <span>{SITE.horario}</span>
          </div>
          <div>
            <p className="ft-h">Loja</p>
            <a href={SITE.mapa} target="_blank" rel="noreferrer">{SITE.rua}<br />{SITE.bairro}<br />{SITE.cidade} · CEP {SITE.cep}</a>
          </div>
        </div>
        <div className="ft-bot">
          <span>© {new Date().getFullYear()} DR Tereré. Todos os direitos reservados. <Link to="/privacidade" className="ft-legal">Política de privacidade</Link></span>
          <a className="ft-ds" href="https://diedrichssystems.com" target="_blank" rel="noreferrer" aria-label="Site desenvolvido pela Diedrichs Systems">
            <span>Desenvolvido por</span>
            <i className="ft-ds-logo" aria-hidden />
            <strong>Diedrichs Systems</strong>
          </a>
        </div>
      </div>
    </footer>
  )
}

export function WhatsFloat() {
  return (
    <a href={wa()} target="_blank" rel="noreferrer" className="wa" aria-label="Falar no WhatsApp"><IconWa size={26} /></a>
  )
}
