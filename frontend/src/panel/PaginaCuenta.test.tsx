import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { cambiarContrasena, cambiarMail, obtenerCuenta } from '../api/panel'
import PaginaCuenta from './PaginaCuenta'
import { ContextoSesion } from './sesion'

vi.mock('../api/panel', () => ({ cambiarContrasena: vi.fn(), cambiarMail: vi.fn(), obtenerCuenta: vi.fn() }))

const sesionPerdida = vi.fn()
const recargarUsuario = vi.fn()

beforeEach(() => {
  sesionPerdida.mockReset()
  recargarUsuario.mockReset()
  vi.mocked(cambiarMail).mockReset().mockResolvedValue({ estado: 'ok', datos: null })
  vi.mocked(cambiarContrasena).mockReset().mockResolvedValue({ estado: 'ok', datos: null })
  vi.mocked(obtenerCuenta).mockReset()
    .mockResolvedValue({ estado: 'ok', datos: { email: 'ana@demo.com', puedeCambiarContrasena: true } })
})

function abrir() {
  render(
    <ContextoSesion.Provider value={{ usuario: { email: 'ana@demo.com', rol: 'profesional', profesionalId: 'ana' }, sesionPerdida, recargarUsuario }}>
      <PaginaCuenta />
    </ContextoSesion.Provider>,
  )
}

async function completarYEnviar(actual: string, nueva: string, repetida: string) {
  fireEvent.change(await screen.findByLabelText('Contraseña actual'), { target: { value: actual } })
  fireEvent.change(screen.getByLabelText('Contraseña nueva'), { target: { value: nueva } })
  fireEvent.change(screen.getByLabelText('Repetí la contraseña nueva'), { target: { value: repetida } })
  fireEvent.click(screen.getByRole('button', { name: 'Cambiar contraseña' }))
}

describe('Mi cuenta', () => {
  it('HU-52 CA1 y CA5: cambia la contraseña, avisa que cerró las otras sesiones y vacía los campos', async () => {
    abrir()
    await completarYEnviar('clave-vieja', 'clave-nueva', 'clave-nueva')

    expect(await screen.findByRole('status')).toHaveTextContent('Cerramos tu sesión en los demás dispositivos.')
    expect(cambiarContrasena).toHaveBeenCalledWith('clave-vieja', 'clave-nueva')
    expect(screen.getByLabelText('Contraseña actual')).toHaveValue('')
    expect(screen.getByLabelText('Contraseña nueva')).toHaveValue('')
    expect(screen.getByLabelText('Repetí la contraseña nueva')).toHaveValue('')
  })

  it('HU-52 CA4: vacía, corta o mal repetida se avisa junto al campo, sin ir a la API', async () => {
    abrir()
    await completarYEnviar('', '1234567', '1234567')
    expect(screen.getByText('Ingresá tu contraseña actual.')).toBeInTheDocument()
    expect(screen.getByText('La contraseña tiene que tener al menos 8 caracteres.')).toBeInTheDocument()

    await completarYEnviar('clave-vieja', 'clave-nueva', 'clave-nuevo')
    expect(screen.getByText('Las dos contraseñas no coinciden.')).toBeInTheDocument()
    expect(cambiarContrasena).not.toHaveBeenCalled()
  })

  it('HU-52 CA2: si la actual está mal, el error va en su campo', async () => {
    vi.mocked(cambiarContrasena).mockResolvedValue({
      estado: 'validacion', mensaje: 'x', errores: { actual: 'La contraseña actual no es correcta.' },
    })
    abrir()
    await completarYEnviar('mal', 'clave-nueva', 'clave-nueva')

    expect(await screen.findByText('La contraseña actual no es correcta.')).toBeInTheDocument()
    expect(screen.getByLabelText('Contraseña actual')).toHaveAttribute('aria-invalid', 'true')
    expect(sesionPerdida).not.toHaveBeenCalled()
  })

  it('HU-52 CA3: con demasiados intentos muestra el aviso de la API', async () => {
    vi.mocked(cambiarContrasena).mockResolvedValue({ estado: 'error', mensaje: 'Demasiados intentos. Probá de nuevo en 15 minutos.' })
    abrir()
    await completarYEnviar('mal', 'clave-nueva', 'clave-nueva')

    expect(await screen.findByRole('alert')).toHaveTextContent('Demasiados intentos.')
  })

  async function cambiarElMail(email: string, actual: string) {
    fireEvent.click(await screen.findByRole('button', { name: 'Cambiar mail' }))
    completarMail(email, actual)
  }

  function completarMail(email: string, actual: string) {
    fireEvent.change(screen.getByLabelText('Mail nuevo'), { target: { value: email } })
    fireEvent.change(screen.getByLabelText('Tu contraseña'), { target: { value: actual } })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar mail' }))
  }

  it('HU-55 CA1: cambia el mail, lo muestra y actualiza el encabezado', async () => {
    abrir()
    await cambiarElMail(' Ana.Nueva@demo.com ', 'clave-de-ana')

    expect(await screen.findByRole('status')).toHaveTextContent('Listo, desde ahora entrás al panel con ana.nueva@demo.com.')
    expect(cambiarMail).toHaveBeenCalledWith('clave-de-ana', 'ana.nueva@demo.com')
    expect(screen.getByText('ana.nueva@demo.com')).toBeInTheDocument()
    expect(recargarUsuario).toHaveBeenCalled()
    expect(screen.queryByRole('form', { name: 'Cambiar mail' })).not.toBeInTheDocument()
  })

  it('HU-55 CA2 y CA3: lo vacío se avisa sin ir a la API, y el error de la API va en su campo', async () => {
    abrir()
    await cambiarElMail(' ', '')
    expect(screen.getByLabelText('Mail nuevo')).toHaveAccessibleDescription('Ingresá el mail nuevo.')
    expect(screen.getByLabelText('Tu contraseña')).toHaveAccessibleDescription('Ingresá tu contraseña.')
    expect(cambiarMail).not.toHaveBeenCalled()

    vi.mocked(cambiarMail).mockResolvedValue({
      estado: 'validacion', mensaje: 'x', errores: { email: 'Ese mail ya tiene un usuario en este local.' },
    })
    completarMail('bruno@demo.com', 'clave-de-ana')
    expect(await screen.findByText('Ese mail ya tiene un usuario en este local.')).toBeInTheDocument()
    expect(recargarUsuario).not.toHaveBeenCalled()
  })

  it('HU-55: "Cancelar" cierra el formulario sin cambiar nada', async () => {
    abrir()
    fireEvent.click(await screen.findByRole('button', { name: 'Cambiar mail' }))
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }))

    expect(screen.queryByRole('form', { name: 'Cambiar mail' })).not.toBeInTheDocument()
    expect(cambiarMail).not.toHaveBeenCalled()
  })

  it('HU-52 CA6 y HU-55 CA7: en la demo avisa que no se puede y no muestra el formulario', async () => {
    vi.mocked(obtenerCuenta).mockResolvedValue({ estado: 'ok', datos: { email: 'admin@demo.com', puedeCambiarContrasena: false } })
    abrir()

    expect(await screen.findByText(/En la demo no se puede cambiar la contraseña/)).toBeInTheDocument()
    expect(screen.queryByRole('form')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Cambiar mail' })).not.toBeInTheDocument()
  })

  it('HU-16 CA7: si la sesión se cerró en otro lado, lleva al login', async () => {
    vi.mocked(cambiarContrasena).mockResolvedValue({ estado: 'sin-sesion' })
    abrir()
    await completarYEnviar('clave-vieja', 'clave-nueva', 'clave-nueva')

    await vi.waitFor(() => expect(sesionPerdida).toHaveBeenCalled())
  })
})
