import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import Page from '../components/Page'
import { IconArrow } from '../components/Icons'
import { SITE, wa } from '../data/site'

/** Atalhos curtos: /orcamento, /whatsapp, /instagram (funcionam mesmo sem regras no servidor). */
export function Redirect({ to }: { to: 'orcamento' | 'whatsapp' | 'instagram' }) {
  const url = to === 'instagram' ? SITE.instagram : to === 'whatsapp' ? `https://wa.me/${SITE.whatsapp}` : wa()
  useEffect(() => { window.location.replace(url) }, [url])
  return <div className="nf"><div className="wrap"><p className="lead">Redirecionando… <a href={url} className="more">abrir agora</a></p></div></div>
}

export function NotFound() {
  return (
    <Page title="Página não encontrada · DR Tereré">
      <section className="nf">
        <div className="wrap">
          <h1 className="h1">Página não encontrada</h1>
          <p className="lead">O endereço pode ter mudado. Volte para o início ou veja o catálogo.</p>
          <div className="btns">
            <Link to="/" className="btn btn-green">Ir para o início <IconArrow /></Link>
            <Link to="/catalogo" className="btn btn-outline">Ver o catálogo</Link>
          </div>
        </div>
      </section>
    </Page>
  )
}
