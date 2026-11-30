import { A } from '../lib/base'
/** Logo redonda oficial (vetorizada do perfil): disco verde com "DR Tereré", copo e bomba. */
export default function Logo({ size = 52 }: { size?: number }) {
  return <img className="logo" src={A('/logo/logo.svg')} alt="DR Tereré" width={size} height={size} />
}

/** Só os traços brancos da logo, para fundos escuros e para a cortina. */
export function LogoTracos({ size = 56 }: { size?: number }) {
  return <img className="logo-tracos" src={A('/logo/logo-tracos.svg')} alt="" aria-hidden width={size} height={size} />
}
