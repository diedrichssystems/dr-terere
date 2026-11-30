import { AnimatePresence } from 'framer-motion'
import { useEffect, useState } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import Preloader from './components/Preloader'
import Header from './components/Header'
import { Camada, FeixeCanvas } from './components/Gravacao'
import { ProdutoProvider } from './components/Produto'
import { Footer, WhatsFloat } from './components/Bits'
import Home from './pages/Home'
import Catalogo from './pages/Catalogo'
import Empresas from './pages/Empresas'
import Terere from './pages/Terere'
import Loja from './pages/Loja'
import Privacidade from './pages/Privacidade'
import { NotFound, Redirect } from './pages/Extras'
import { ouvirWhatsapp, paginaVista } from './lib/rastrear'

export default function App() {
  const loc = useLocation()
  const [intro, setIntro] = useState(() => {
    try {
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return false
      return !sessionStorage.getItem('drt-intro')
    } catch { return true }
  })
  useEffect(() => { paginaVista(loc.pathname) }, [loc.pathname])
  useEffect(() => ouvirWhatsapp(), [])
  const fim = () => { setIntro(false); try { sessionStorage.setItem('drt-intro', '1') } catch { /* sem storage */ } }
  return (
    <ProdutoProvider>
      {intro && <Preloader onDone={fim} />}
      <Header />
      <AnimatePresence initial={false}>
        <Camada key={loc.pathname}>
          <Routes location={loc}>
            <Route path="/" element={<Home />} />
            <Route path="/catalogo" element={<Catalogo />} />
            <Route path="/empresas" element={<Empresas />} />
            <Route path="/terere" element={<Terere />} />
            <Route path="/loja" element={<Loja />} />
            <Route path="/privacidade" element={<Privacidade />} />
            <Route path="/politica-de-privacidade" element={<Navigate to="/privacidade" replace />} />
            <Route path="/contato" element={<Navigate to="/loja" replace />} />
            <Route path="/personalizados" element={<Navigate to="/catalogo" replace />} />
            <Route path="/trabalhos" element={<Navigate to="/empresas" replace />} />
            <Route path="/orcamento" element={<Redirect to="orcamento" />} />
            <Route path="/whatsapp" element={<Redirect to="whatsapp" />} />
            <Route path="/instagram" element={<Redirect to="instagram" />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
          <Footer />
        </Camada>
      </AnimatePresence>
      <FeixeCanvas />
      <WhatsFloat />
    </ProdutoProvider>
  )
}
