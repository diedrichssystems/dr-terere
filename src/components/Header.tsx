import { AnimatePresence, motion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import Logo from './Logo'
import { IconWa } from './Icons'
import { SITE, wa } from '../data/site'

export const NAV = [
  { to: '/catalogo', label: 'Catálogo' },
  { to: '/empresas', label: 'Para empresas' },
  { to: '/terere', label: 'Tereré' },
  { to: '/loja', label: 'A loja' },
]

export default function Header() {
  const [open, setOpen] = useState(false)
  const [solid, setSolid] = useState(false)
  const loc = useLocation()

  useEffect(() => {
    const f = () => setSolid(window.scrollY > 8)
    f(); window.addEventListener('scroll', f, { passive: true })
    return () => window.removeEventListener('scroll', f)
  }, [])
  useEffect(() => { setOpen(false) }, [loc.pathname])
  useEffect(() => { document.documentElement.classList.toggle('lock', open) }, [open])

  return (
    <header className={`hd ${solid || open ? 'solid' : ''} ${loc.pathname === '/' && !solid && !open ? 'over' : ''}`}>
      <div className="wrap hd-in">
        <Link to="/" className="hd-brand" aria-label="DR Tereré, página inicial">
          <Logo size={44} />
          <span className="hd-word">DR Tereré</span>
        </Link>
        <nav className="hd-nav" aria-label="Principal">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} className={({ isActive }) => (isActive ? 'on' : '')}>{n.label}</NavLink>
          ))}
        </nav>
        <div className="hd-act">
          <a href={wa()} target="_blank" rel="noreferrer" className="btn btn-green btn-sm hd-cta"><IconWa />Pedir orçamento</a>
          <button className={`burger ${open ? 'x' : ''}`} onClick={() => setOpen(!open)} aria-label={open ? 'Fechar menu' : 'Abrir menu'} aria-expanded={open}>
            <i /><i />
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.nav className="sheet" aria-label="Menu"
            initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}>
            <div className="wrap sheet-in">
              <NavLink to="/" end>Início</NavLink>
              {NAV.map((n) => <NavLink key={n.to} to={n.to}>{n.label}</NavLink>)}
              <a href={wa()} target="_blank" rel="noreferrer" className="btn btn-green"><IconWa />Pedir orçamento</a>
              <p className="sheet-info">{SITE.rua} · {SITE.cidade}<br />{SITE.horario}</p>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  )
}
