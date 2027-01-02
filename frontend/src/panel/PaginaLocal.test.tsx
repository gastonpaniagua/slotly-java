import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { MemoryRouter } from 'react-router'
import { guardarLocal, verLocal } from '../api/admin'
import type { ConfiguracionDelLocal, UsuarioPanel } from '../api/tipos'
import PaginaLocal from './PaginaLocal'
import { ContextoSesion } from './sesion'

vi.mock('../api/admin', () => ({ verLocal: vi.fn(), guardarLocal: vi.fn() }))

const ADMIN: UsuarioPanel = { email: 'duenio@demo.com', rol: 'admin', profesionalId: null }
const CONFIGURACION: ConfiguracionDelLocal = {
  nombre: 'Barbería Demo', descripcion: null, whatsapp: '+5493534000000',
  instagram: 'barberia.demo', tiktok: null, facebook: null, direccion: 'San Martín 1200', ciudad: 'Villa María',
  alias: null, titularCuenta: null, cbu: null, linkResena: null,
  intervaloMin: 15, limpiezaMin: 0, anticipacionMin: 60, topeDias: 30, cancelarHastaHoras: 3, maxTurnosFuturos: 2,
}

beforeEach(() => {
  vi.mocked(verLocal).mockReset().mockResolvedValue({ estado: 'ok', datos: CONFIGURACION })
  vi.mocked(guardarLocal).mockReset().mockImplementation(async (configuracion) => ({ estado: 'ok', datos: configuracion }))
})

function abrir() {
  render(
    <ContextoSesion.Provider value={{ usuario: ADMIN, sesionPerdida: vi.fn() }}>
      <MemoryRouter><PaginaLocal /></MemoryRouter>
    </ContextoSesion.Provider>,
  )
}

describe('Configuración del local', () => {
  it('HU-32 CA1 y CA2: trae la configuración y guarda los cambios (los vacíos como null, las reglas como números)', async () => {
    abrir()
    fireEvent.change(await screen.findByLabelText('Nombre'), { target: { value: 'Barbería Nueva' } })
    fireEvent.change(screen.getByLabelText('Instagram'), { target: { value: '' } })
    fireEvent.change(screen.getByLabelText('Intervalo (min)'), { target: { value: '30' } })

    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }))

    expect(await screen.findByText(/Guardado\. Las reservas nuevas ya usan estos datos/)).toBeInTheDocument()
    expect(guardarLocal).toHaveBeenCalledWith({ ...CONFIGURACION, nombre: 'Barbería Nueva', instagram: null, intervaloMin: 30 })
  })

  it('HU-32 CA3: los valores fuera de rango se marcan en su campo', async () => {
    vi.mocked(guardarLocal).mockResolvedValue({
      estado: 'validacion', mensaje: 'Revisá los datos marcados.',
      errores: { intervaloMin: 'El intervalo va de 5 a 60 minutos.', cbu: 'El CBU tiene 22 números.' },
    })
    abrir()
    fireEvent.change(await screen.findByLabelText('Intervalo (min)'), { target: { value: '61' } })

    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }))

    expect(await screen.findByText('El intervalo va de 5 a 60 minutos.')).toBeInTheDocument()
    expect(screen.getByText('El CBU tiene 22 números.')).toBeInTheDocument()
    expect(screen.getByLabelText('Intervalo (min)')).toHaveAttribute('aria-invalid', 'true')
  })

  it('HU-56 CA5: el color, el logo y la portada no están acá: hay un link a Apariencia', async () => {
    abrir()

    expect(await screen.findByRole('link', { name: 'Apariencia' })).toHaveAttribute('href', '/admin/apariencia')
    expect(screen.queryByLabelText('Logo')).not.toBeInTheDocument()
    expect(screen.queryByText('Fondo de portada')).not.toBeInTheDocument()
  })
})
