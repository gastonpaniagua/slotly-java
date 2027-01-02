import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { marcarAsistencia } from '../../api/agenda'
import { descargarCsv, guardarComision, verDashboard } from '../../api/dashboard'
import type { Dashboard, UsuarioPanel } from '../../api/tipos'
import { ContextoSesion } from '../sesion'
import DashboardPro from './DashboardPro'
import { filtroDeLaDireccion } from './filtro'

vi.mock('../../api/dashboard', async (original) => ({
  ...(await original<typeof import('../../api/dashboard')>()),
  verDashboard: vi.fn(),
  descargarCsv: vi.fn(),
  guardarComision: vi.fn(),
}))

vi.mock('../../api/agenda', () => ({ marcarAsistencia: vi.fn() }))

const ADMIN: UsuarioPanel = { email: 'duenio@demo.com', rol: 'admin', profesionalId: null }

const TOTALES = {
  ingresosCompletados: 21000, ingresosEstimados: 31000, perdidoPorAusencias: 7000, turnos: 5, completados: 2, ausentes: 1,
  sinMarcar: 1, cancelados: 1, ausentismo: 33.3, cancelacion: 16.7, ticketPromedio: 10500,
}

const DATOS: Dashboard = {
  hoy: '2026-11-17', desde: '2026-11-01', hasta: '2026-11-30',
  totales: TOTALES,
  comparacion: {
    desde: '2026-10-01', hasta: '2026-10-17', hastaAhora: true, actual: TOTALES,
    anterior: { ...TOTALES, ingresosCompletados: 20000, ingresosEstimados: 25000, sinMarcar: 0, ausentismo: 30.3, ticketPromedio: null },
  },
  clientes: { nuevos: 3, recurrentes: 1 },
  agrupacion: 'dia',
  grafico: [
    { dia: '2026-11-03', turnos: 1, ingresosCompletados: 13000, ingresosPendientes: 0 },
    { dia: '2026-11-04', turnos: 4, ingresosCompletados: 8000, ingresosPendientes: 10000 },
  ],
  servicios: [{ id: 's1', nombre: 'Corte', cantidad: 4, facturado: 16000 }],
  profesionales: [
    { id: 'p1', nombre: 'Ana', activo: true, turnos: 2, realizados: 2, ausentes: 0, facturado: 21000, comisionPct: 40, comision: 8400 },
    { id: 'p2', nombre: 'Bruno', activo: true, turnos: 3, realizados: 0, ausentes: 1, facturado: 0, comisionPct: null, comision: null },
  ],
  demanda: [{ diaSemana: 2, hora: 10, turnos: 5 }],
  sinMarcar: {
    total: 1,
    turnos: [{ id: 't1', inicio: '2026-10-28T17:30', clienteNombre: 'Lucía', profesionalNombre: 'Ana', servicios: ['Corte', 'Barba'], total: 13000 }],
  },
}

const sesionPerdida = vi.fn()

beforeEach(() => {
  sesionPerdida.mockReset()
  vi.mocked(verDashboard).mockReset().mockResolvedValue({ estado: 'ok', datos: DATOS })
  vi.mocked(guardarComision).mockReset().mockResolvedValue({ estado: 'ok', datos: null })
  vi.mocked(descargarCsv).mockReset().mockResolvedValue('ok')
})

async function abrir(direccion = '/admin/resumen') {
  render(
    <MemoryRouter initialEntries={[direccion]}>
      <ContextoSesion.Provider value={{ usuario: ADMIN, sesionPerdida }}>
        <DashboardPro />
      </ContextoSesion.Provider>
    </MemoryRouter>,
  )
  await screen.findByText('Rendimiento por profesional')
}

const tarjeta = (nombre: string) => screen.getByText(nombre, { selector: 'dt' }).parentElement

describe('Dashboard Pro', () => {
  it('arranca en este mes, con las tarjetas y su cambio contra el período anterior', async () => {
    await abrir()

    expect(verDashboard).toHaveBeenCalledWith({ periodo: 'mes' })
    expect(tarjeta('Ingresos completados')).toHaveTextContent('$ 21.000Falta marcar 1 turno')
    expect(tarjeta('Ingresos estimados')).toHaveTextContent('$ 31.000+24 %')
    expect(tarjeta('Ausentismo')).toHaveTextContent('33,3 %+3 puntos')
    // Antes no hubo turnos completados: el promedio va sin comparación.
    expect(tarjeta('Ticket promedio')).toHaveTextContent('$ 10.500Por turno completado')
    expect(screen.getByText(/1 al 17 de octubre, hasta esta misma hora/)).toBeInTheDocument()
  })

  it('con todo marcado, los ingresos completados también muestran su cambio', async () => {
    const totales = { ...TOTALES, sinMarcar: 0 }
    const comparacion = { ...DATOS.comparacion!, actual: totales }
    vi.mocked(verDashboard).mockResolvedValue({ estado: 'ok', datos: { ...DATOS, totales, comparacion } })
    await abrir()

    expect(tarjeta('Ingresos completados')).toHaveTextContent('$ 21.000+5 %')
  })

  it('el período sale de la dirección; uno que no sirve es este mes', async () => {
    await abrir('/admin/resumen?periodo=personalizado&desde=2026-10-01&hasta=2026-10-15')
    expect(verDashboard).toHaveBeenCalledWith({ periodo: 'personalizado', desde: '2026-10-01', hasta: '2026-10-15' })
    expect(filtroDeLaDireccion(new URLSearchParams('periodo=personalizado&desde=2026-10-15&hasta=2026-10-01'))).toEqual({ periodo: 'mes' })
    expect(filtroDeLaDireccion(new URLSearchParams('periodo=siglo'))).toEqual({ periodo: 'mes' })
  })

  it('un turno sin marcar se marca en la lista, se vuelven a pedir los números y se puede corregir', async () => {
    vi.mocked(marcarAsistencia).mockReset().mockResolvedValue({ estado: 'ok', datos: { id: 't1' } })
    await abrir()
    expect(screen.getByText('Turnos sin marcar (1)')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'mié 28/10, 17:30' })).toHaveAttribute('href', '/agenda?dia=2026-10-28')

    vi.mocked(verDashboard).mockResolvedValue({ estado: 'ok', datos: { ...DATOS, sinMarcar: { total: 0, turnos: [] } } })
    fireEvent.click(screen.getByRole('button', { name: /^Vino: Lucía/ }))
    expect(await screen.findByText('Están todos marcados.')).toBeInTheDocument()
    expect(marcarAsistencia).toHaveBeenCalledWith('t1', true)
    expect(verDashboard).toHaveBeenCalledTimes(2)

    await waitFor(() => expect(screen.getByRole('button', { name: 'Corregir: no vino' })).toBeEnabled())
    fireEvent.click(screen.getByRole('button', { name: 'Corregir: no vino' }))
    await waitFor(() => expect(marcarAsistencia).toHaveBeenLastCalledWith('t1', false))
  })

  it('si no se pudo marcar, lo dice y el turno sigue en la lista', async () => {
    vi.mocked(marcarAsistencia).mockReset().mockResolvedValue({ estado: 'error' })
    await abrir()
    fireEvent.click(screen.getByRole('button', { name: /^No vino: Lucía/ }))

    expect(await screen.findByRole('alert')).toHaveTextContent('No pudimos marcarlo')
    expect(screen.getByRole('button', { name: /^No vino: Lucía/ })).toBeInTheDocument()
  })

  it('cambiar de período vuelve a pedir los datos', async () => {
    await abrir()
    fireEvent.click(screen.getByRole('button', { name: 'Mes pasado' }))

    await waitFor(() => expect(verDashboard).toHaveBeenLastCalledWith({ periodo: 'mes-pasado' }))
    expect(screen.getByRole('button', { name: 'Mes pasado' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('el rango personalizado arranca con los días que se ven; uno al revés avisa y no se pide', async () => {
    await abrir()
    fireEvent.click(screen.getByRole('button', { name: 'Personalizado' }))
    expect(screen.getByLabelText('Desde')).toHaveValue('2026-11-01')

    fireEvent.change(screen.getByLabelText('Hasta'), { target: { value: '2026-10-01' } })
    fireEvent.click(screen.getByRole('button', { name: 'Ver' }))
    expect(screen.getByRole('alert')).toHaveTextContent('igual o posterior')
    expect(verDashboard).toHaveBeenCalledTimes(1)

    fireEvent.change(screen.getByLabelText('Hasta'), { target: { value: '2026-11-10' } })
    fireEvent.click(screen.getByRole('button', { name: 'Ver' }))
    await waitFor(() => expect(verDashboard)
      .toHaveBeenLastCalledWith({ periodo: 'personalizado', desde: '2026-11-01', hasta: '2026-11-10' }))
  })

  it('la comisión se edita en la tabla, con coma, y se vuelven a pedir los números', async () => {
    await abrir()
    const fila = screen.getByRole('row', { name: /Bruno/ })
    expect(fila).toHaveTextContent('Sin definir')
    fireEvent.click(within(fila).getByRole('button', { name: 'Cambiar la comisión de Bruno' }))

    fireEvent.change(screen.getByRole('textbox'), { target: { value: '150' } })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }))
    expect(screen.getByRole('alert')).toHaveTextContent('de 0 a 100')
    expect(guardarComision).not.toHaveBeenCalled()

    fireEvent.change(screen.getByRole('textbox'), { target: { value: '42,5' } })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }))
    await waitFor(() => expect(verDashboard).toHaveBeenCalledTimes(2))
    expect(guardarComision).toHaveBeenCalledWith('p2', 42.5)
  })

  it('exporta el período que se está viendo y avisa si falla', async () => {
    vi.mocked(descargarCsv).mockResolvedValueOnce('error')
    await abrir()
    fireEvent.click(screen.getByRole('button', { name: 'Exportar CSV' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('No pudimos exportar')
    expect(descargarCsv).toHaveBeenCalledWith({ periodo: 'mes' })
  })

  it('si falla, ofrece probar de nuevo; sin sesión, lleva al login', async () => {
    await abrir()
    vi.mocked(verDashboard).mockResolvedValueOnce({ estado: 'error' })
    fireEvent.click(screen.getByRole('button', { name: 'Hoy' }))
    fireEvent.click(await screen.findByRole('button', { name: 'Probar de nuevo' }))
    expect(await screen.findByText('Rendimiento por profesional')).toBeInTheDocument()

    vi.mocked(verDashboard).mockResolvedValueOnce({ estado: 'sin-sesion' })
    fireEvent.click(screen.getByRole('button', { name: 'Esta semana' }))
    await waitFor(() => expect(sesionPerdida).toHaveBeenCalled())
  })
})
