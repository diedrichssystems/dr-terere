import React, { Suspense, lazy } from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter, useLocation } from 'react-router-dom'
import App from './App'

// o painel /admin é carregado à parte: quem visita o site não baixa nada dele
const Admin = lazy(() => import('./admin/Admin'))
function Raiz() {
  const { pathname } = useLocation()
  return pathname === '/admin' || pathname.startsWith('/admin/')
    ? <Suspense fallback={<div style={{ minHeight: '100vh', background: '#F4F1EA' }} />}><Admin /></Suspense>
    : <App />
}
// o CSS entra por <link> no index.html, para a página nunca aparecer sem estilo

if ('scrollRestoration' in history) history.scrollRestoration = 'manual'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '') || '/'}>
      <Raiz />
    </BrowserRouter>
  </React.StrictMode>,
)
