import { useEffect, useRef } from 'react'
import { IconStar } from './Icons'
import { AVALIACOES } from '../data/catalogo'
import { SITE } from '../data/site'
import { Reveal } from '../lib/motion'

function Estrelas({ size = 15 }: { size?: number }) {
  return <span className="stars" aria-label="5 estrelas">{[0, 1, 2, 3, 4].map((i) => <IconStar key={i} size={size} />)}</span>
}

function G() {
  return (
    <svg className="g-mark" viewBox="0 0 48 48" aria-label="Google"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" /><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3 0 5.8 1.1 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" /><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" /><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" /></svg>
  )
}

function Cartao({ a }: { a: (typeof AVALIACOES)[number] }) {
  return (
    <article className="review">
      <Estrelas />
      <p>“{a.texto}”</p>
      <div className="review-who">
        <span className="avatar">{a.nome[0]}</span>
        <div><strong>{a.nome}</strong><span>{a.quando}</span></div>
        <G />
      </div>
    </article>
  )
}

/**
 * Avaliações reais do Google em carrossel infinito: a faixa corre sozinha e emenda sem fim
 * (a lista vai duas vezes e a posição dá a volta a cada grupo). Dá para arrastar para frente
 * e para trás com o dedo ou o mouse: a faixa segue o dedo com leveza e, ao soltar, desliza
 * no embalo do gesto até voltar ao ritmo normal.
 */
export default function Avaliacoes() {
  const trilho = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = trilho.current!
    const grupo = el.firstElementChild as HTMLElement
    const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches
    const auto = () => (calmo ? 0 : -grupo.offsetWidth / (AVALIACOES.length * 6)) // ~6 s por cartão
    // pos = onde a faixa está; alvo = onde o dedo quer que ela esteja (a faixa persegue o dedo com leveza)
    let pos = 0, alvo = 0, vel = auto(), arrastando = false, ultX = 0, id = 0, antes = performance.now(), visivel = true
    let amostras: { t: number; x: number }[] = []
    const pinta = () => {
      const w = grupo.offsetWidth
      if (w && (pos > 0 || pos < -w)) { const d = Math.floor(-pos / w) * w; pos += d; alvo += d } // dá a volta sem emenda
      el.style.transform = `translate3d(${pos}px,0,0)`
    }
    const quadro = (t: number) => {
      const dt = Math.min(0.04, (t - antes) / 1000); antes = t
      if (visivel) {
        if (arrastando) {
          pos += (alvo - pos) * (1 - Math.exp(-dt * 20))
        } else {
          vel += (auto() - vel) * (1 - Math.exp(-dt * 1.7)) // embalo vai morrendo até o ritmo normal
          pos += vel * dt; alvo = pos
        }
        pinta()
      }
      id = requestAnimationFrame(quadro)
    }
    const desce = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return
      arrastando = true; ultX = e.clientX; alvo = pos
      amostras = [{ t: e.timeStamp, x: e.clientX }]
      el.setPointerCapture(e.pointerId); el.classList.add('arrastando')
    }
    const move = (e: PointerEvent) => {
      if (!arrastando) return
      alvo += e.clientX - ultX; ultX = e.clientX
      amostras.push({ t: e.timeStamp, x: e.clientX })
      while (amostras.length > 2 && e.timeStamp - amostras[0].t > 100) amostras.shift()
    }
    const solta = (e: PointerEvent) => {
      if (!arrastando) return
      arrastando = false; el.classList.remove('arrastando')
      const ini = amostras[0], fim = amostras[amostras.length - 1]
      const dt = (fim.t - ini.t) / 1000
      // velocidade dos últimos 100 ms do gesto; se o dedo parou antes de soltar, não há embalo
      vel = dt > 0.008 && e.timeStamp - fim.t < 60 ? (fim.x - ini.x) / dt : 0
      vel = Math.max(-3200, Math.min(3200, vel)) + (alvo - pos) * 6 // inclui o que faltava alcançar
      if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId)
    }
    const roda = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return
      e.preventDefault(); vel = Math.max(-3200, Math.min(3200, vel - e.deltaX * 6))
    }
    const io = new IntersectionObserver(([en]) => { visivel = en.isIntersecting; antes = performance.now() })
    io.observe(el)
    el.addEventListener('pointerdown', desce)
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', solta)
    el.addEventListener('pointercancel', solta)
    el.addEventListener('wheel', roda, { passive: false })
    id = requestAnimationFrame(quadro)
    return () => {
      cancelAnimationFrame(id); io.disconnect()
      el.removeEventListener('pointerdown', desce); el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', solta); el.removeEventListener('pointercancel', solta)
      el.removeEventListener('wheel', roda)
    }
  }, [])

  return (
    <section className="sec">
      <div className="wrap">
        <Reveal className="sec-head">
          <div>
            <h2 className="h2">Quem compra, recomenda</h2>
            <p className="sub">Avaliações de clientes no Google.</p>
          </div>
          <a className="rating" href={SITE.mapa} target="_blank" rel="noreferrer">
            <span className="rating-n">5,0</span>
            <span><Estrelas size={18} /><small>27 avaliações no Google</small></span>
          </a>
        </Reveal>
      </div>
      <Reveal className="marquee">
        <div className="marquee-trilho" ref={trilho}>
          <div className="marquee-grupo">{AVALIACOES.map((a, i) => <Cartao key={i} a={a} />)}</div>
          <div className="marquee-grupo" aria-hidden>{AVALIACOES.map((a, i) => <Cartao key={i} a={a} />)}</div>
        </div>
      </Reveal>
    </section>
  )
}
