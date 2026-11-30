import { ReactNode, useEffect } from 'react'

/** Conteúdo de uma página: título da aba e volta ao topo. A troca é feita pela gravação (Gravacao.tsx). */
export default function Page({ title, children }: { title: string; children: ReactNode }) {
  useEffect(() => {
    window.scrollTo(0, 0)
    document.title = title
  }, [title])
  return <main>{children}</main>
}
