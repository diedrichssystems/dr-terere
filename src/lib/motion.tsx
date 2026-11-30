import { animate, motion, useInView, useReducedMotion } from 'framer-motion'
import { CSSProperties, ReactNode, useEffect, useRef, useState } from 'react'
import IMGS from '../data/imgs.json'
import { A } from './base'

const M = IMGS as unknown as Record<string, [number, number, number]>
export const EASE = [0.76, 0, 0.24, 1] as const
export const OUT = [0.22, 1, 0.36, 1] as const

export function srcset(name: string) {
  const m = M[name]
  return m ? `${A(`/img/${name}-sm.webp`)} ${m[2]}w, ${A(`/img/${name}.webp`)} ${m[0]}w` : undefined
}
export const imgUrl = (name: string) => A(`/img/${name}.webp`)
export const ratioOf = (name: string) => {
  const m = M[name]
  return m ? `${m[0]} / ${m[1]}` : '4 / 5'
}

/** Aparece com um fade leve, uma única vez. */
export function Reveal({ children, delay = 0, className, style }: { children: ReactNode; delay?: number; className?: string; style?: CSSProperties }) {
  return (
    <motion.div className={className} style={style}
      initial={{ opacity: 0, y: 14 }} whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '0px 0px -8% 0px' }}
      transition={{ duration: 0.8, ease: [0.25, 0.1, 0.25, 1], delay }}>
      {children}
    </motion.div>
  )
}

/** Foto com enquadramento controlado: sem `ratio`, respeita a proporção original. */
export function Img({ name, alt, ratio, pos = '50% 50%', sizes = '(max-width: 900px) 100vw, 50vw', className, eager }: {
  name: string; alt: string; ratio?: string; pos?: string; sizes?: string; className?: string; eager?: boolean
}) {
  return (
    <div className={`img ${className ?? ''}`} style={{ aspectRatio: ratio ?? ratioOf(name) }}>
      <img src={imgUrl(name)} srcSet={srcset(name)} sizes={sizes} alt={alt}
        loading={eager ? 'eager' : 'lazy'} decoding="async" style={{ objectPosition: pos }} />
    </div>
  )
}

/**
 * Revelação "gravação a laser": a imagem aparece de cima para baixo,
 * com uma linha de luz âmbar na borda que avança, como o feixe da máquina.
 */
export function Scan({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { once: true, margin: '0px 0px -12% 0px' })
  const reduce = useReducedMotion()
  const dur = 1.35
  if (reduce) return <div className={className}>{children}</div>
  return (
    <div ref={ref} className={`scan ${className ?? ''}`}>
      <motion.div className="scan-body"
        initial={{ clipPath: 'inset(0 0 100% 0)' }}
        animate={inView ? { clipPath: 'inset(0 0 0% 0)' } : {}}
        transition={{ duration: dur, ease: [0.65, 0, 0.35, 1], delay }}>
        {children}
      </motion.div>
      <motion.span className="scan-line" aria-hidden
        initial={{ top: '0%', opacity: 0 }}
        animate={inView ? { top: ['0%', '100%'], opacity: [0, 1, 1, 0] } : {}}
        transition={{ duration: dur, ease: [0.65, 0, 0.35, 1], delay, opacity: { duration: dur, times: [0, 0.06, 0.88, 1], delay } }} />
    </div>
  )
}

/** Número que conta ao aparecer (ex.: 10.000). */
export function Count({ to, prefix = '', suffix = '', decimals = 0 }: { to: number; prefix?: string; suffix?: string; decimals?: number }) {
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true })
  const reduce = useReducedMotion()
  const fmt = (v: number) => prefix + v.toLocaleString('pt-BR', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) + suffix
  const [txt, setTxt] = useState(fmt(reduce ? to : 0))
  useEffect(() => {
    if (!inView || reduce) return
    const c = animate(0, to, { duration: 1.6, ease: [0.22, 1, 0.36, 1], onUpdate: (v) => setTxt(fmt(v)) })
    return () => c.stop()
  }, [inView]) // eslint-disable-line
  return <span ref={ref}>{txt}</span>
}

/** Vídeo mudo em loop que só baixa e toca quando aparece na tela. */
export function LoopVideo({ src, poster, label, className }: { src: string; poster: string; label: string; className?: string }) {
  const ref = useRef<HTMLVideoElement>(null)
  const reduce = useReducedMotion()
  useEffect(() => {
    const v = ref.current
    if (!v || reduce) return
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { if (!v.src) v.src = src; v.play().catch(() => {}) } else v.pause()
    }, { threshold: 0.15 })
    io.observe(v)
    return () => io.disconnect()
  }, [src, reduce])
  return (
    <video ref={ref} className={className} poster={poster} muted loop playsInline preload="none" aria-label={label} />
  )
}

export function Arrow({ className = 'arrow' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 12" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden>
      <path d="M0 6h22M17 1l5 5-5 5" />
    </svg>
  )
}
