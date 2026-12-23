import { guardarEnElPanel, pedirDelPanel, type ResultadoGuardar, type ResultadoPanel } from './panel'
import type { Dashboard } from './tipos'

// Dashboard Pro: bajo /api/admin y solo para locales con plan Pro (si no, la API responde 403 PLAN_INSUFICIENTE).

// Los predefinidos los resuelve la API con el "hoy" del local; el personalizado manda sus dos días.
export type Filtro =
  | { periodo: 'hoy' | 'semana' | 'mes' | 'mes-pasado' }
  | { periodo: 'personalizado'; desde: string; hasta: string }

export function parametrosDe(filtro: Filtro): string {
  return new URLSearchParams(filtro).toString()
}

export function verDashboard(filtro: Filtro): Promise<ResultadoPanel<Dashboard>> {
  return pedirDelPanel<Dashboard>(`/api/admin/dashboard?${parametrosDe(filtro)}`)
}

// null deja la comisión sin definir.
export function guardarComision(profesionalId: string, porcentaje: number | null): Promise<ResultadoGuardar<null>> {
  return guardarEnElPanel(`/api/admin/profesionales/${profesionalId}/comision`, 'PUT', { porcentaje })
}

// Baja el CSV con fetch y no con un link directo: si la sesión se cerró, el link guardaría el error como archivo.
export async function descargarCsv(filtro: Filtro): Promise<'ok' | 'sin-sesion' | 'error'> {
  try {
    const respuesta = await fetch(`/api/admin/dashboard/csv?${parametrosDe(filtro)}`)
    if (!respuesta.ok) {
      return respuesta.status === 401 ? 'sin-sesion' : 'error'
    }
    const nombre = /filename="([^"]+)"/.exec(respuesta.headers.get('Content-Disposition') ?? '')?.[1] ?? 'resumen.csv'
    const url = URL.createObjectURL(await respuesta.blob())
    const link = document.createElement('a')
    link.href = url
    link.download = nombre
    link.click()
    URL.revokeObjectURL(url)
    return 'ok'
  } catch {
    return 'error'
  }
}
