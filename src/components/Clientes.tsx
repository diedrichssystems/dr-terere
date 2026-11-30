import CLIENTES from '../data/clientes.json'
import { A } from '../lib/base'

/**
 * Faixa de logos dos clientes. Cada logo é uma silhueta (máscara) pintada com a cor do texto,
 * assim todas ficam no mesmo tom. O tamanho segue a mesma área visual para nenhuma marca gritar mais que outra.
 * Quem ainda não tem logo aparece com o nome escrito.
 */
const AREA = 4600 // px² por logo
export default function Clientes({ claro = false, max }: { claro?: boolean; max?: number }) {
  const lista = max ? CLIENTES.filter((c) => 'r' in c).slice(0, max) : CLIENTES
  return (
    <ul className={`logos ${claro ? 'logos-claro' : ''}`}>
      {lista.map((c) => {
        if (!('r' in c) || !c.r) return <li key={c.id}><span className="logo-nome">{c.nome}</span></li>
        const h = Math.min(64, Math.sqrt(AREA / c.r)), w = Math.min(claro ? 118 : 158, h * c.r)
        const url = `url(${A(`/clientes/${c.id}.webp`)})`
        return (
          <li key={c.id} title={c.nome}>
            <span className="logo-cli" role="img" aria-label={c.nome}
              style={{ width: w, aspectRatio: String(c.r), WebkitMaskImage: url, maskImage: url }} />
          </li>
        )
      })}
    </ul>
  )
}
