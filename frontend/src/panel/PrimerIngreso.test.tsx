import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { guardarApariencia, verApariencia } from '../api/admin'
import { obtenerUsuario } from '../api/panel'
import type { Apariencia, UsuarioPanel } from '../api/tipos'
import SitioDelLocal from '../local/SitioDelLocal'
import { unLocal } from '../test/datos'

vi.mock('../api/panel', async (original) => ({ ...(await original<object>()), obtenerUsuario: vi.fn(), salir: vi.fn() }))
vi.mock('../api/admin', async (original) => ({ ...(await original<object>()), verApariencia: vi.fn(), guardarApariencia: vi.fn() }))
vi.mock('./PaginaAgenda', () => ({ default: () => <h1>Agenda</h1> }))
vi.mock('../api/notificaciones', () => ({
  verAvisos: vi.fn(async () => ({ estado: 'ok', datos: { sinLeer: 0, notificaciones: [] } })),
  marcarAvisosLeidos: vi.fn(),
}))

const ADMIN: UsuarioPanel = { email: 'duenio@demo.com', rol: 'admin', profesionalId: null }
const ANA: UsuarioPanel = { email: 'ana@demo.com', rol: 'profesional', profesionalId: 'ana' }
const SIN_COLOR: Apariencia = {
  colorAcento: null, colorPanel: null, modoPanel: 'claro', logoUrl: '/api/publico/imagenes/logo', fondoPortada: 'color', fondoFotoUrl: null,
}

beforeEach(() => {
  vi.mocked(obtenerUsuario).mockReset().mockResolvedValue({ estado: 'ok', datos: ADMIN })
  vi.mocked(verApariencia).mockReset().mockResolvedValue({ estado: 'ok', datos: SIN_COLOR })
  vi.mocked(guardarApariencia).mockReset().mockImplementation(async (apariencia) => ({ estado: 'ok', datos: apariencia }))
})

const abrir = (colorAcento: string | null, ruta = '/agenda') => render(
  <MemoryRouter initialEntries={[ruta]}><SitioDelLocal local={unLocal({ colorAcento })} /></MemoryRouter>,
)
const empezar = async () => {
  const boton = await screen.findByRole('button', { name: 'Guardar y empezar' })
  await vi.waitFor(() => expect(boton).toBeEnabled())
  fireEvent.click(boton)
}

describe('Primer ingreso', () => {
  it('HU-57 CA1: sin color, el admin lo elige antes de ver la agenda; el resto de la apariencia no cambia', async () => {
    const { container } = abrir(null)
    expect(await screen.findByRole('heading', { name: 'Elegí el color de tu local' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Agenda' })).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Petróleo' }))
    await empezar()

    expect(await screen.findByRole('heading', { name: 'Agenda' })).toBeInTheDocument()
    expect(guardarApariencia).toHaveBeenCalledWith({ ...SIN_COLOR, colorAcento: '#0f6e75' })
    // HU-56 CA1: la web y el panel lo toman sin recargar.
    expect(container.querySelector('.sitio')).toHaveStyle({ '--accent': '#0f6e75' })
    expect(container.querySelector('.panel')).toHaveStyle({ '--accent': '#0f6e75' })
  })

  it('HU-57: puede elegir otro color para el panel', async () => {
    abrir(null)
    fireEvent.click(await screen.findByRole('button', { name: 'Verde' }))
    fireEvent.click(screen.getByRole('checkbox', { name: 'Usar otro color en el panel' }))
    fireEvent.click(screen.getAllByRole('button', { name: 'Azul' })[1])
    await empezar()

    await vi.waitFor(() => expect(guardarApariencia).toHaveBeenCalledWith(
      { ...SIN_COLOR, colorAcento: '#2e7d32', colorPanel: '#1f4fa3' }))
  })

  it('HU-57 CA2: con color, o si es profesional, no aparece', async () => {
    const { unmount } = abrir('#2e7d32')
    expect(await screen.findByRole('heading', { name: 'Agenda' })).toBeInTheDocument()
    unmount()

    vi.mocked(obtenerUsuario).mockResolvedValue({ estado: 'ok', datos: ANA })
    abrir(null)
    expect(await screen.findByRole('heading', { name: 'Agenda' })).toBeInTheDocument()
    expect(verApariencia).not.toHaveBeenCalled()
  })

  it('si falla al cargar o al guardar, lo dice y se puede reintentar', async () => {
    vi.mocked(verApariencia).mockResolvedValueOnce({ estado: 'error' })
    vi.mocked(guardarApariencia).mockResolvedValueOnce({ estado: 'error' })
    abrir(null)
    fireEvent.click(await screen.findByRole('button', { name: 'Probar de nuevo' }))
    await empezar()
    expect(await screen.findByText('No pudimos guardar. Probá de nuevo.')).toBeInTheDocument()

    await empezar()
    expect(await screen.findByRole('heading', { name: 'Agenda' })).toBeInTheDocument()
  })

  it('HU-58: al cambiar el modo del local en Apariencia, este dispositivo deja el que tenía elegido', async () => {
    localStorage.setItem('slotly.panel.modo', 'claro')
    vi.mocked(verApariencia).mockResolvedValue({ estado: 'ok', datos: { ...SIN_COLOR, colorAcento: '#2e7d32' } })
    const { container } = abrir('#2e7d32', '/admin/apariencia')

    fireEvent.click(await screen.findByRole('radio', { name: 'Oscuro' }))
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }))

    await vi.waitFor(() => expect(container.querySelector('.panel')).toHaveClass('panel--oscuro'))
    expect(localStorage.getItem('slotly.panel.modo')).toBeNull()
  })
})
