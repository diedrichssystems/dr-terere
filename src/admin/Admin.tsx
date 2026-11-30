// Painel /admin da DR Tereré: pedidos (site, agente de IA, atendente e balcão), visitas e agente.
// Carregado à parte (lazy), então não pesa no site público.
import { motion } from 'framer-motion'
import { FormEvent, ReactNode, useEffect, useState } from 'react'
import { Link, Navigate, NavLink, Route, Routes, useLocation } from 'react-router-dom'
import './admin.css'
import './gestao.css'
import { PeriodoCtx } from './comum'
import { fonte } from './fonte'
import type { Usuario } from './tipos'
import Visao from './Visao'
import Pedidos from './Pedidos'
import Agente from './Agente'
import Visitas from './Visitas'
import Producao from './Producao'
import Clientes from './Clientes'
import Produtos from './Produtos'
import { A } from '../lib/base'

const I = ({ d }: { d: string }) => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={d} /></svg>
const MENU: { to: string; nome: string; icone: string }[] = [
  { to: '/admin', nome: 'Visão geral', icone: 'M4 13h6V4H4zM14 20h6v-9h-6zM4 20h6v-3H4zM14 7h6V4h-6z' },
  { to: '/admin/pedidos', nome: 'Pedidos', icone: 'M6 3h12l1 5H5zM5 8v12h14V8M9 12h6' },
  { to: '/admin/producao', nome: 'Produção', icone: 'M4 4h4v16H4zM10 4h4v10h-4zM16 4h4v7h-4z' },
  { to: '/admin/clientes', nome: 'Clientes', icone: 'M16 19v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1M9.5 10.5a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM21 19v-1a4 4 0 0 0-3-3.9M15.5 4.6a3 3 0 0 1 0 5.8' },
  { to: '/admin/produtos', nome: 'Produtos e estoque', icone: 'M21 8l-9-5-9 5 9 5 9-5zM3 8v8l9 5 9-5V8M12 13v8' },
  { to: '/admin/agente', nome: 'Agente de IA', icone: 'M12 3a8 8 0 0 0-6.9 12L4 20l5-1.1A8 8 0 1 0 12 3zM9 11h.01M12 11h.01M15 11h.01' },
  { to: '/admin/visitas', nome: 'Visitas no site', icone: 'M3 12s3.5-6 9-6 9 6 9 6-3.5 6-9 6-9-6-9-6zM12 14.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z' },
]

export default function Admin() {
  const [usuario, setUsuario] = useState<Usuario | null | undefined>(undefined)
  const [dias, setDiasEstado] = useState(() => { try { return Number(localStorage.getItem('drt-admin-dias')) || 30 } catch { return 30 } })
  const setDias = (n: number) => { setDiasEstado(n); try { localStorage.setItem('drt-admin-dias', String(n)) } catch { /* */ } }
  const loc = useLocation()

  useEffect(() => {
    document.title = 'Painel · DR Tereré'
    const m = document.createElement('meta'); m.name = 'robots'; m.content = 'noindex, nofollow'
    document.head.appendChild(m)
    document.documentElement.classList.add('adm-html')
    fonte.sessao().then(setUsuario)
    return () => { m.remove(); document.documentElement.classList.remove('adm-html') }
  }, [])
  useEffect(() => { window.scrollTo(0, 0) }, [loc.pathname])

  if (usuario === undefined) return <div className="adm-boot" />
  if (!usuario) return <Entrar entrou={setUsuario} />

  const sair = async () => { if (fonte.modo === 'demo') { window.location.href = import.meta.env.BASE_URL; return } await fonte.sair(); setUsuario(null) }
  return (
    <PeriodoCtx.Provider value={{ dias, setDias }}>
      <div className="adm">
        <aside className="adm-lado">
          <Link to="/admin" className="adm-marca"><img src={A('/logo/logo.svg')} alt="" width={36} height={36} /><span><b>DR Tereré</b><small>Painel da loja</small></span></Link>
          <nav className="adm-menu" aria-label="Painel">
            {MENU.map((m) => (
              <NavLink key={m.to} to={m.to} end={m.to === '/admin'} className={({ isActive }) => (isActive ? 'on' : '')}>
                {({ isActive }) => <>
                  {isActive && <motion.span layoutId="adm-menu-pilula" className="adm-menu-pilula" transition={{ type: 'spring', stiffness: 480, damping: 40 }} />}
                  <I d={m.icone} /><span>{m.nome}</span>
                </>}
              </NavLink>
            ))}
          </nav>
          <div className="adm-lado-pe">
            <a href="/" target="_blank" rel="noreferrer" className="adm-lado-link">Ver o site ↗</a>
            <div className="adm-user"><span>{usuario.nome ?? usuario.email}</span><button onClick={sair}>{fonte.modo === 'demo' ? 'Ir ao site' : 'Sair'}</button></div>
          </div>
        </aside>
        <main className="adm-main">
          <div className="adm-conteudo">
          {fonte.modo === 'demo' && <Aviso>Modo demonstração: os números e pedidos abaixo são exemplos. Os dados reais aparecem quando o banco for ligado.</Aviso>}
          <Routes>
            <Route path="/admin" element={<Visao />} />
            <Route path="/admin/pedidos" element={<Pedidos />} />
            <Route path="/admin/producao" element={<Producao />} />
            <Route path="/admin/clientes" element={<Clientes />} />
            <Route path="/admin/produtos" element={<Produtos />} />
            <Route path="/admin/agente" element={<Agente />} />
            <Route path="/admin/visitas" element={<Visitas />} />
            <Route path="*" element={<Navigate to="/admin" replace />} />
          </Routes>
          <footer className="adm-rodape">DR Tereré · painel desenvolvido pela <a href="https://diedrichssystems.com" target="_blank" rel="noreferrer">Diedrichs Systems</a></footer>
          </div>
        </main>
      </div>
    </PeriodoCtx.Provider>
  )
}

function Aviso({ children }: { children: ReactNode }) {
  return <div className="adm-aviso" role="note"><i />{children}</div>
}

function Entrar({ entrou }: { entrou: (u: Usuario) => void }) {
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState('')
  const [indo, setIndo] = useState(false)
  const demo = fonte.modo === 'demo'
  const enviar = async (e: FormEvent) => {
    e.preventDefault(); setErro(''); setIndo(true)
    try { entrou(await fonte.entrar(email.trim(), senha)) } catch (x) { setErro(String((x as Error).message)) } finally { setIndo(false) }
  }
  return (
    <div className="adm-entrar">
      <form className="adm-entrar-cx" onSubmit={enviar}>
        <img src={A('/logo/logo.svg')} alt="DR Tereré" width={64} height={64} />
        <h1>Painel da loja</h1>
        <p>Pedidos, visitas do site e o agente de IA do WhatsApp num lugar só.</p>
        {demo ? (
          <>
            <div className="adm-aviso"><i />O banco ainda não foi ligado. Entre para ver o painel com dados de exemplo.</div>
            <button className="adm-btn adm-btn-escuro adm-btn-cheio" disabled={indo}>Entrar na demonstração</button>
          </>
        ) : (
          <>
            <label className="adm-campo"><span>E-mail</span><input className="adm-input" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
            <label className="adm-campo"><span>Senha</span><input className="adm-input" type="password" autoComplete="current-password" value={senha} onChange={(e) => setSenha(e.target.value)} required /></label>
            {erro && <p className="adm-form-erro" role="alert">{erro}</p>}
            <button className="adm-btn adm-btn-escuro adm-btn-cheio" disabled={indo}>{indo ? 'Entrando…' : 'Entrar'}</button>
          </>
        )}
        <a href="/" className="adm-link">Voltar para o site</a>
      </form>
    </div>
  )
}
