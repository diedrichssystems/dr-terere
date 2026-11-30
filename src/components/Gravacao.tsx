import { usePresence } from 'framer-motion'
import { ReactNode, useLayoutEffect, useRef, useState } from 'react'

/**
 * Troca de página como a gravação a laser: o ponto do laser varre a tela linha a linha,
 * em zigue-zague, e a página nova aparece onde ele já passou, com brasa e faíscas.
 * A página antiga fica congelada embaixo até o fim.
 */
export const DUR = 1.0 // segundos da varredura inteira
const semMovimento = () => matchMedia('(prefers-reduced-motion: reduce)').matches

let primeiraCamada = true
let canvas: HTMLCanvasElement | null = null
let raf = 0

type Faisca = { x: number; y: number; vx: number; vy: number; vida: number; idade: number }

function gravar(el: HTMLElement) {
  cancelAnimationFrame(raf)
  if (!canvas || semMovimento()) return
  const c = canvas, ctx = c.getContext('2d')!
  const W = window.innerWidth, H = window.innerHeight, dpr = Math.min(2, window.devicePixelRatio || 1)
  c.width = W * dpr; c.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  const LINHAS = Math.max(8, Math.min(14, Math.round(H / 68))), RH = H / LINHAS, PASSO = DUR / LINHAS
  const faiscas: Faisca[] = []
  let t0 = 0, antes = 0
  el.style.clipPath = 'polygon(0 0, 0 0, 0 0)'

  const quadro = (agora: number) => {
    if (!t0) { t0 = agora; antes = agora }
    const t = (agora - t0) / 1000, dt = Math.min(0.05, (agora - antes) / 1000); antes = agora
    if (t >= DUR) { el.style.clipPath = ''; ctx.clearRect(0, 0, W, H); return }
    const r = Math.min(LINHAS - 1, Math.floor(t / PASSO)), f = (t - r * PASSO) / PASSO
    const ida = r % 2 === 0, x = ida ? f * (W + 40) - 20 : W + 20 - f * (W + 40), y0 = r * RH, y1 = y0 + RH, yc = y0 + RH / 2
    // recorte da página nova: linhas prontas + trecho da linha atual até o ponto
    el.style.clipPath = ida
      ? `polygon(0 0, ${W}px 0, ${W}px ${y0}px, ${x}px ${y0}px, ${x}px ${y1}px, 0 ${y1}px)`
      : `polygon(0 0, ${W}px 0, ${W}px ${y1}px, ${x}px ${y1}px, ${x}px ${y0}px, 0 ${y0}px)`

    ctx.clearRect(0, 0, W, H)
    ctx.save(); ctx.globalCompositeOperation = 'screen'
    // brasa: leve calor no trecho recém-gravado, fio quente na borda e a aresta de luz onde o ponto corta
    const cauda = Math.min(W * 0.5, 520), xa = ida ? x - cauda : x + cauda, xi = Math.min(xa, x), xw = Math.abs(x - xa)
    const calor = ctx.createLinearGradient(xa, 0, x, 0)
    calor.addColorStop(0, 'rgba(255,140,50,0)'); calor.addColorStop(1, 'rgba(255,150,60,.16)')
    ctx.fillStyle = calor; ctx.fillRect(xi, y0, xw, RH)
    const fio = ctx.createLinearGradient(xa, 0, x, 0)
    fio.addColorStop(0, 'rgba(255,170,80,0)'); fio.addColorStop(1, 'rgba(255,225,170,.95)')
    ctx.shadowColor = 'rgba(255,140,40,.9)'; ctx.shadowBlur = 12
    ctx.fillStyle = fio; ctx.fillRect(xi, y1 - 1, xw, 2)
    ctx.fillStyle = 'rgba(255,235,200,.9)'; ctx.fillRect(x - 1, y0, 2, RH)
    ctx.shadowBlur = 0
    // linha anterior esfriando: só o fio, sumindo
    if (r > 0) { const a = Math.max(0, 0.7 * (1 - f * 1.6)); if (a > 0) { ctx.fillStyle = `rgba(255,170,90,${a})`; ctx.fillRect(0, y0 - 1, W, 1.5) } }
    // ponto do laser
    const brilho = ctx.createRadialGradient(x, yc, 0, x, yc, 70)
    brilho.addColorStop(0, 'rgba(255,250,235,1)'); brilho.addColorStop(0.12, 'rgba(255,200,120,.85)'); brilho.addColorStop(0.4, 'rgba(255,130,40,.28)'); brilho.addColorStop(1, 'rgba(255,100,20,0)')
    ctx.fillStyle = brilho; ctx.fillRect(x - 70, yc - 70, 140, 140)
    ctx.restore()
    ctx.beginPath(); ctx.arc(x, yc, 3.2, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill()
    // faíscas
    for (let i = 0; i < 4; i++) { const a = Math.random() * Math.PI * 2, v = 120 + Math.random() * 380
      faiscas.push({ x, y: yc + (Math.random() - 0.5) * RH * 0.5, vx: Math.cos(a) * v + (ida ? -120 : 120), vy: Math.sin(a) * v, vida: 0.18 + Math.random() * 0.22, idade: 0 }) }
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round'
    for (let i = faiscas.length - 1; i >= 0; i--) {
      const s = faiscas[i]; s.idade += dt; if (s.idade > s.vida) { faiscas.splice(i, 1); continue }
      s.vy += 600 * dt; s.x += s.vx * dt; s.y += s.vy * dt
      const k = 1 - s.idade / s.vida
      ctx.strokeStyle = `rgba(255,${180 + Math.round(60 * k)},${90 + Math.round(80 * k)},${k})`; ctx.lineWidth = 1.6
      ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x - s.vx * 0.018, s.y - s.vy * 0.018); ctx.stroke()
    }
    ctx.restore()
    raf = requestAnimationFrame(quadro)
  }
  raf = requestAnimationFrame(quadro)
}

/** Canvas do feixe, por cima de tudo. */
const pegarCanvas = (el: HTMLCanvasElement | null) => { if (el) canvas = el } // função estável: o React não religa a cada troca
export function FeixeCanvas() {
  return <canvas ref={pegarCanvas} className="feixe-canvas" aria-hidden />
}

/**
 * Camada de uma página. Ao sair, congela na posição em que estava (embaixo);
 * ao entrar (depois da primeira), fica por cima e é revelada pela gravação.
 */
export function Camada({ children }: { children: ReactNode }) {
  const [presente, remover] = usePresence()
  const ref = useRef<HTMLDivElement>(null)
  const [congelada, setCongelada] = useState<number | null>(null)
  const feito = useRef(false) // o modo estrito do React roda o efeito duas vezes em desenvolvimento
  useLayoutEffect(() => {
    if (feito.current) return
    feito.current = true
    if (primeiraCamada) { primeiraCamada = false; return }
    if (ref.current) gravar(ref.current)
  }, [])
  useLayoutEffect(() => {
    if (presente) return
    setCongelada(window.scrollY)
    const t = setTimeout(() => remover?.(), semMovimento() ? 0 : DUR * 1000 + 60)
    return () => clearTimeout(t)
  }, [presente]) // eslint-disable-line
  return (
    <div ref={ref} className="camada" style={congelada !== null ? { position: 'fixed', top: -congelada, left: 0, right: 0, zIndex: 1, pointerEvents: 'none' } : { position: 'relative', zIndex: 2 }}>
      {children}
    </div>
  )
}
