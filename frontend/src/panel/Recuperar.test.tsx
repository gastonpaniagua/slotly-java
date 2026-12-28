import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { obtenerUsuario, pedirRecuperacion, restablecerContrasena, sePuedeRecuperar } from '../api/panel'
import { unLocal } from '../test/datos'
import PaginaIngresar from './PaginaIngresar'
import PaginaRecuperar from './PaginaRecuperar'
import PaginaRestablecer from './PaginaRestablecer'

vi.mock('../api/panel', () => ({
  ingresar: vi.fn(), obtenerUsuario: vi.fn(), pedirRecuperacion: vi.fn(), restablecerContrasena: vi.fn(), sePuedeRecuperar: vi.fn(),
}))

beforeEach(() => {
  vi.mocked(obtenerUsuario).mockReset().mockResolvedValue({ estado: 'sin-sesion' })
  vi.mocked(sePuedeRecuperar).mockReset().mockResolvedValue(true)
  vi.mocked(pedirRecuperacion).mockReset().mockResolvedValue({ estado: 'ok', datos: null })
  vi.mocked(restablecerContrasena).mockReset().mockResolvedValue({ estado: 'ok', datos: null })
})

function abrir(ruta: string) {
  const local = unLocal()
  render(
    <MemoryRouter initialEntries={[ruta]}>
      <Routes>
        <Route path="/ingresar" element={<PaginaIngresar local={local} />} />
        <Route path="/recuperar" element={<PaginaRecuperar local={local} />} />
        <Route path="/restablecer" element={<PaginaRestablecer local={local} />} />
      </Routes>
    </MemoryRouter>,
  )
}

describe('Olvidé mi contraseña', () => {
  it('HU-54 CA1: desde el ingreso se llega a pedir el link', async () => {
    abrir('/ingresar')

    fireEvent.click(await screen.findByRole('link', { name: 'Olvidé mi contraseña' }))

    expect(screen.getByRole('heading', { name: 'Recuperar contraseña' })).toBeInTheDocument()
  })

  it('HU-54 CA8: donde no se puede (la demo o sin mail configurado), no se ofrece', async () => {
    vi.mocked(sePuedeRecuperar).mockResolvedValue(false)
    abrir('/ingresar')

    await vi.waitFor(() => expect(sePuedeRecuperar).toHaveBeenCalled())
    expect(screen.queryByRole('link', { name: 'Olvidé mi contraseña' })).not.toBeInTheDocument()
  })

  it('HU-54 CA2: al pedirlo, el aviso no dice si el mail tiene cuenta', async () => {
    abrir('/recuperar')
    fireEvent.change(screen.getByLabelText('Mail'), { target: { value: ' ana@demo.com ' } })
    fireEvent.click(screen.getByRole('button', { name: 'Mandarme el link' }))

    expect(await screen.findByRole('status')).toHaveTextContent('Si ese mail tiene una cuenta, en unos minutos te llega un link.')
    expect(pedirRecuperacion).toHaveBeenCalledWith('ana@demo.com')
    expect(screen.queryByLabelText('Mail')).not.toBeInTheDocument()
  })

  it('HU-54: sin mail, mal escrito o con demasiados intentos, lo dice', async () => {
    abrir('/recuperar')
    fireEvent.click(screen.getByRole('button', { name: 'Mandarme el link' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Ingresá tu mail.')
    expect(pedirRecuperacion).not.toHaveBeenCalled()

    vi.mocked(pedirRecuperacion).mockResolvedValueOnce({ estado: 'validacion', mensaje: 'x', errores: { email: 'Revisá el mail.' } })
    fireEvent.change(screen.getByLabelText('Mail'), { target: { value: 'ana' } })
    fireEvent.click(screen.getByRole('button', { name: 'Mandarme el link' }))
    expect(await screen.findByText('Revisá el mail.')).toBeInTheDocument()

    vi.mocked(pedirRecuperacion).mockResolvedValueOnce({ estado: 'error', mensaje: 'Demasiados intentos, esperá un minuto.' })
    fireEvent.click(screen.getByRole('button', { name: 'Mandarme el link' }))
    expect(await screen.findByText('Demasiados intentos, esperá un minuto.')).toBeInTheDocument()
  })
})

describe('Elegir la contraseña nueva', () => {
  function completar(nueva: string, repetida: string) {
    fireEvent.change(screen.getByLabelText('Contraseña nueva'), { target: { value: nueva } })
    fireEvent.change(screen.getByLabelText('Repetí la contraseña nueva'), { target: { value: repetida } })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }))
  }

  it('HU-54 CA1: con el link del mail guarda la nueva y ofrece ingresar', async () => {
    abrir('/restablecer#t=abc-123_X')
    completar('clave-nueva-1', 'clave-nueva-1')

    expect(await screen.findByRole('status')).toHaveTextContent('Listo, ya podés ingresar con tu contraseña nueva.')
    expect(restablecerContrasena).toHaveBeenCalledWith('abc-123_X', 'clave-nueva-1')
    expect(screen.getByRole('link', { name: 'Ingresar' })).toHaveAttribute('href', '/ingresar')
  })

  it('HU-54 CA5: corta o mal repetida se avisa junto al campo, sin ir a la API', () => {
    abrir('/restablecer#t=abc')
    completar('1234567', '1234567')
    expect(screen.getByLabelText('Contraseña nueva')).toHaveAccessibleDescription('La contraseña tiene que tener al menos 8 caracteres.')

    completar('clave-nueva-1', 'clave-nueva-2')
    expect(screen.getByLabelText('Repetí la contraseña nueva')).toHaveAccessibleDescription('Las dos contraseñas no coinciden.')
    expect(restablecerContrasena).not.toHaveBeenCalled()
  })

  it('HU-54 CA3: si el link venció o ya se usó, ofrece pedir otro', async () => {
    vi.mocked(restablecerContrasena).mockResolvedValue({ estado: 'error', codigo: 'LINK_INVALIDO', mensaje: 'x' })
    abrir('/restablecer#t=abc')
    completar('clave-nueva-1', 'clave-nueva-1')

    expect(await screen.findByRole('alert')).toHaveTextContent('Este link venció o ya se usó.')
    expect(screen.getByRole('link', { name: 'Pedir otro link' })).toHaveAttribute('href', '/recuperar')
  })

  it('HU-54 CA3: un link incompleto lo dice sin pedir la contraseña', () => {
    abrir('/restablecer')

    expect(screen.getByRole('alert')).toHaveTextContent('Este link venció o ya se usó.')
    expect(screen.queryByLabelText('Contraseña nueva')).not.toBeInTheDocument()
  })

  it('HU-54: si no hay conexión, avisa y no se pierde lo escrito', async () => {
    vi.mocked(restablecerContrasena).mockResolvedValue({ estado: 'error' })
    abrir('/restablecer#t=abc')
    completar('clave-nueva-1', 'clave-nueva-1')

    expect(await screen.findByRole('alert')).toHaveTextContent('No pudimos conectarnos.')
    expect(screen.getByLabelText('Contraseña nueva')).toHaveValue('clave-nueva-1')
  })
})
