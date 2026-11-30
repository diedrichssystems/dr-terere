import { Link } from 'react-router-dom'
import Page from '../components/Page'
import { SITE, wa } from '../data/site'

const ATUALIZADA = '27 de novembro de 2026'

/** Política de privacidade (LGPD, Lei 13.709/2018), escrita a partir do que o site realmente faz. */
export default function Privacidade() {
  return (
    <Page title="Política de privacidade · DR Tereré">
      <section className="cat-top">
        <div className="wrap">
          <h1 className="h1">Política de privacidade</h1>
          <p className="lead">Como a DR Tereré trata as informações de quem visita este site. Atualizada em {ATUALIZADA}.</p>
        </div>
      </section>

      <section className="sec sec-tight">
        <div className="wrap legal">
          <h2>1. Quem somos</h2>
          <p>Este site pertence à DR Tereré, loja de personalização a laser e de produtos para tereré, na {SITE.rua}, {SITE.bairro}, {SITE.cidade.replace(' · ', '-')}, CEP {SITE.cep}. Para qualquer assunto sobre seus dados, fale com a gente pelo WhatsApp <a href={wa('Olá, DR Tereré! Tenho uma dúvida sobre os meus dados pessoais.')} target="_blank" rel="noreferrer">{SITE.whatsappExibicao}</a>.</p>

          <h2>2. O que o site coleta</h2>
          <p>O site não tem cadastro, login, carrinho nem pagamento, e não usa ferramentas de estatística ou de anúncios. Não guardamos, em servidor próprio, nada do que você digita aqui.</p>
          <ul>
            <li><strong>Formulários e botões de orçamento.</strong> O que você escreve (nome, assunto e mensagem) é usado apenas para montar o texto que abre no seu WhatsApp. A mensagem só chega até nós se você decidir enviá-la.</li>
            <li><strong>Conversas pelo WhatsApp.</strong> Quando você nos chama, recebemos seu nome, número e o que você enviar. Usamos essas informações para responder, fazer o orçamento, produzir e entregar o pedido.</li>
            <li><strong>Memória da abertura.</strong> O navegador guarda uma marca simples, apagada quando você fecha a aba, para não repetir a animação de abertura a cada página. Ela não identifica você.</li>
          </ul>

          <h2>3. Serviços de terceiros</h2>
          <p>Algumas partes do site carregam conteúdo de outras empresas, que podem registrar dados técnicos da sua visita (como endereço IP e navegador) conforme as próprias políticas:</p>
          <ul>
            <li><strong>Google Maps</strong>, no mapa da página A loja.</li>
            <li><strong>Google Fonts</strong>, que entrega a fonte do site.</li>
            <li><strong>WhatsApp</strong> e <strong>Instagram</strong> (Meta), quando você toca nos links para eles.</li>
          </ul>

          <h2>4. Para que usamos e por quanto tempo</h2>
          <p>Os dados que você nos envia servem para atender o seu pedido, fazer orçamentos, combinar a entrega e cumprir obrigações legais, como a emissão de nota fiscal. Guardamos as conversas e os dados do pedido pelo tempo necessário para isso e pelos prazos exigidos em lei. Não vendemos nem cedemos seus dados para ninguém.</p>

          <h2>5. Seus direitos</h2>
          <p>Pela Lei Geral de Proteção de Dados, você pode pedir a qualquer momento para saber quais dados temos sobre você, corrigi-los, apagá-los ou deixar de receber mensagens nossas. Basta chamar no WhatsApp; respondemos o quanto antes.</p>

          <h2>6. Mudanças nesta política</h2>
          <p>Se o site passar a coletar outras informações, esta página será atualizada e a data no topo vai mudar.</p>

          <p className="legal-volta"><Link to="/" className="more">Voltar para o início</Link></p>
        </div>
      </section>
    </Page>
  )
}
