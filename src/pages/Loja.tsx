import { FormEvent, useState } from 'react'
import Page from '../components/Page'
import Avaliacoes from '../components/Avaliacoes'
import { SecHead } from '../components/Bits'
import { IconInsta, IconPin, IconStore, IconWa } from '../components/Icons'
import { SITE, wa } from '../data/site'
import { Img, Reveal, Scan } from '../lib/motion'
import { evento } from '../lib/rastrear'

export default function Loja() {
  const [f, setF] = useState({ nome: '', assunto: 'Produtos personalizados', msg: '' })
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value })
  const enviar = (e: FormEvent) => {
    e.preventDefault()
    evento('formulario', undefined, { form: 'loja', assunto: f.assunto }); evento('whatsapp', undefined, { via: 'formulario-loja' })
    window.open(wa([`Olá, DR Tereré! Meu nome é ${f.nome.trim()}.`, `Assunto: ${f.assunto}.`, f.msg.trim()].filter(Boolean).join('\n')), '_blank', 'noopener')
  }
  return (
    <Page title="A loja · DR Tereré · Araguaína-TO">
      <section className="cat-top">
        <div className="wrap">
          <Reveal>
            <h1 className="h1">A loja</h1>
            <p className="lead">Erva, garrafas, copos, bombas e a máquina de gravação a laser no mesmo endereço, no Setor Central de Araguaína.</p>
          </Reveal>
        </div>
      </section>

      <section className="sec" style={{ paddingTop: 36 }}>
        <div className="wrap visit">
          <Scan><Img name="l-interior" alt="Interior da loja DR Tereré com prateleiras de garrafas térmicas, sofá e a máquina de gravação a laser" ratio="5 / 4" sizes="(max-width: 900px) 100vw, 52vw" pos="50% 62%" eager /></Scan>
          <Reveal className="visit-card">
            <h2 className="h2">Endereço e contato</h2>
            <div className="info">
              <div><IconPin /><span><strong>{SITE.rua}</strong>{SITE.bairro} · {SITE.cidade} · CEP {SITE.cep}</span></div>
              <div><IconStore /><span><strong>Horário</strong>{SITE.horario}</span></div>
              <div><IconWa size={20} /><span><strong>WhatsApp</strong>{SITE.whatsappExibicao}</span></div>
              <div><IconInsta size={20} /><span><strong>Instagram</strong>{SITE.instagramUser}</span></div>
            </div>
            <div className="btns">
              <a className="btn btn-green" href={SITE.mapa} target="_blank" rel="noreferrer"><IconPin />Como chegar</a>
              <a className="btn btn-outline" href={wa()} target="_blank" rel="noreferrer"><IconWa />WhatsApp</a>
            </div>
          </Reveal>
        </div>
        <div className="wrap"><div className="map"><iframe title="Mapa da loja DR Tereré" src={SITE.mapaEmbed} loading="lazy" referrerPolicy="no-referrer-when-downgrade" /></div></div>
      </section>

      <section className="sec sec-tight">
        <div className="wrap split">
          <div>
            <SecHead title="Mande sua mensagem" text="Preencha e a conversa abre no WhatsApp com tudo escrito. É só enviar." />
            <div className="pair-img pair-light">
              <Img name="l-hero" alt="Prateleiras da loja DR Tereré" ratio="4 / 5" sizes="(max-width: 900px) 50vw, 22vw" />
              <Img name="l-tapete" alt="Tapete de boas-vindas DR Tereré na entrada da loja" ratio="4 / 5" sizes="(max-width: 900px) 50vw, 22vw" />
            </div>
          </div>
          <Reveal>
            <form className="form" onSubmit={enviar}>
              <label>Seu nome<input value={f.nome} onChange={set('nome')} autoComplete="name" required /></label>
              <label>Assunto
                <select value={f.assunto} onChange={set('assunto')}>
                  <option>Produtos personalizados</option>
                  <option>Brindes para empresa</option>
                  <option>Produtos para tereré</option>
                  <option>Atacado e revenda</option>
                  <option>Outro assunto</option>
                </select>
              </label>
              <label>Mensagem<textarea rows={5} value={f.msg} onChange={set('msg')} placeholder="Conte o que você precisa" /></label>
              <button className="btn btn-green" type="submit"><IconWa />Abrir no WhatsApp</button>
            </form>
          </Reveal>
        </div>
      </section>

      <Avaliacoes />
    </Page>
  )
}
