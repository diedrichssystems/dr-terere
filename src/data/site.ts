// Dados de contato centralizados (Instagram @dr_terere.oficial e ficha do Google, novembro de 2026).
// CONFIRMAR com o cliente antes de publicar:
// - HORARIO: o Google mostra fechamento às 18h30 e abertura às 9h em dia útil; sábado não confirmado.
export const SITE = {
  nome: 'DR Tereré',
  whatsapp: '5563991110116',
  whatsappExibicao: '(63) 99111-0116',
  instagram: 'https://instagram.com/dr_terere.oficial',
  instagramUser: '@dr_terere.oficial',
  rua: 'Rua Rui Barbosa, 593',
  bairro: 'Setor Central',
  cidade: 'Araguaína · TO',
  cep: '77805-030',
  mapa: 'https://www.google.com/maps/search/?api=1&query=DR+Terer%C3%A9+Rua+Rui+Barbosa+593+Aragua%C3%ADna+TO',
  mapaEmbed: 'https://maps.google.com/maps?q=DR%20Terer%C3%A9%2C%20Rua%20Rui%20Barbosa%2C%20593%2C%20Setor%20Central%2C%20Aragua%C3%ADna%20-%20TO&z=16&output=embed',
  horario: 'Segunda a sexta · 9h às 18h30', // TODO: confirmar com o cliente (e sábado)
}

export function wa(mensagem = 'Olá, DR Tereré! Vim pelo site e gostaria de um orçamento.') {
  return `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(mensagem)}`
}
