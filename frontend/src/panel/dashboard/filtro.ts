import type { Filtro } from '../../api/dashboard'
import { cantidadDeDias } from '../../fechas'

// El mismo tope que la API (Periodo.java).
export const MAXIMO_DE_DIAS = 366

const PREDEFINIDOS = ['hoy', 'semana', 'mes', 'mes-pasado'] as const

// El período que dice la dirección (/admin/resumen?periodo=mes-pasado). Sin período, o con uno que no sirve, este mes.
export function filtroDeLaDireccion(parametros: URLSearchParams): Filtro {
  const periodo = parametros.get('periodo')
  const desde = parametros.get('desde') ?? ''
  const hasta = parametros.get('hasta') ?? ''
  const esFecha = (texto: string) => /^\d{4}-\d{2}-\d{2}$/.test(texto)
  if (periodo === 'personalizado' && esFecha(desde) && esFecha(hasta) && desde <= hasta
    && cantidadDeDias(desde, hasta) <= MAXIMO_DE_DIAS) {
    return { periodo, desde, hasta }
  }
  return { periodo: PREDEFINIDOS.find((p) => p === periodo) ?? 'mes' }
}
