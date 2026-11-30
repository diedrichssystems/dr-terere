/** Endereço de um arquivo de public/ respeitando o subcaminho da hospedagem (ex.: GitHub Pages em /dr-terere/). */
export const A = (p: string) => import.meta.env.BASE_URL.replace(/\/$/, '') + p
