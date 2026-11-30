import { motion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { EASE } from '../lib/motion'
import { A } from '../lib/base'

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

/**
 * Abertura (primeiro acesso da sessão): o filme do laser gravando a logo na bolacha de bambu,
 * feito com a claude-animation (abertura-laser/film.mjs). Só começa depois que a página,
 * as fontes e o vídeo estão prontos, para não travar. Se o navegador bloquear o vídeo,
 * mostra a logo gravada e segue.
 */
export default function Preloader({ onDone }: { onDone: () => void }) {
  const v = useRef<HTMLVideoElement>(null)
  const [state, setState] = useState<'wait' | 'play' | 'still' | 'out'>('wait')

  useEffect(() => {
    document.documentElement.classList.add('lock')
    let done = false
    const sair = () => { if (done) return; done = true; document.documentElement.classList.remove('boot'); setTimeout(() => setState('out'), 220) }
    const video = v.current!
    const pronto = new Promise<void>((r) => { if (video.readyState >= 3) r(); else video.addEventListener('canplaythrough', () => r(), { once: true }) })
    const carregou = new Promise<void>((r) => { if (document.readyState === 'complete') r(); else window.addEventListener('load', () => r(), { once: true }) })
    const seguranca = setTimeout(sair, 8000)
    ;(async () => {
      await Promise.race([Promise.all([carregou, document.fonts.ready, pronto]), wait(1800)])
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
      try {
        await video.play()
        setState('play')
        video.addEventListener('ended', sair, { once: true })
      } catch {
        setState('still')
        setTimeout(sair, 1300)
      }
    })()
    return () => { clearTimeout(seguranca); document.documentElement.classList.remove('lock') }
  }, [])

  return (
    <motion.div className="pre" aria-hidden initial={{ y: 0 }} animate={state === 'out' ? { y: '-100%' } : { y: 0 }}
      transition={{ duration: 1.05, ease: EASE }}
      onAnimationComplete={() => { if (state === 'out') { document.documentElement.classList.remove('lock', 'boot'); onDone() } }}>
      <motion.div className="pre-film" animate={state === 'out' ? { scale: 0.92, opacity: 0, y: -30 } : { scale: 1, opacity: 1 }}
        transition={{ duration: 0.7, ease: EASE }}>
        <video ref={v} src={A('/video/abertura.mp4')} muted playsInline preload="auto" />
        {state === 'still' && <motion.img src={A('/img/abertura-final.webp')} alt="" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.6 }} />}
      </motion.div>
    </motion.div>
  )
}
