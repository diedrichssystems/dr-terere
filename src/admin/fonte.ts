import { demo } from './demo'
import { supabase, supabaseConfigurado } from './supabase'

/** Com as chaves do Supabase no .env o painel usa os dados reais; sem elas, a demonstração. */
export const fonte = supabaseConfigurado ? supabase : demo
