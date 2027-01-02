import { fireEvent, render, screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { MemoryRouter } from 'react-router'
import { guardarApariencia, subirImagen, verApariencia } from '../api/admin'
import type { Apariencia, UsuarioPanel } from '../api/tipos'
import { prepararFoto } from './lookbook/fotos'
import PaginaApariencia from './PaginaApariencia'
import { ContextoSesion } from './sesion'

vi.mock('../api/admin', () => ({ verApariencia: vi.fn(), guardarApariencia: vi.fn(), subirImagen: vi.fn() }))
vi.mock('./lookbook/fotos', () => ({ prepararFoto: vi.fn() }))

const ADMIN: UsuarioPanel = { email: 'duenio@demo.com', rol: 'admin', profesionalId: null }
const APARIENCIA: Apariencia = {
  colorAcento: '#2e7d32', colorPanel: null, modoPanel: 'claro', logoUrl: null, fondoPortada: 'color', fondoFotoUrl: null,
}
const aparienciaGuardada = vi.fn()

beforeEach(() => {
  vi.mocked(verApariencia).mockReset().mockResolvedValue({ estado: 'ok', datos: APARIENCIA })
  vi.mocked(guardarApariencia).mockReset().mockImplementation(async (apariencia) => ({ estado: 'ok', datos: apariencia }))
  vi.mocked(subirImagen).mockReset()
  vi.mocked(prepararFoto).mockReset()
  aparienciaGuardada.mockReset()
})

function abrir() {
  render(
    <ContextoSesion.Provider value={{ usuario: ADMIN, sesionPerdida: vi.fn(), aparienciaGuardada }}>
      <MemoryRouter><PaginaApariencia local={{ nombre: 'Barbería Demo', descripcion: null }} /></MemoryRouter>
    </ContextoSesion.Provider>,
  )
}

const guardar = () => fireEvent.click(screen.getByRole('button', { name: 'Guardar' }))
const colorDe = (selector: string) => document.querySelector<HTMLElement>(selector)?.style.getPropertyValue('--accent')

describe('Apariencia', () => {
  it('HU-56 CA1 y CA3: al elegir un color, las dos vistas previas cambian antes de guardar', async () => {
    abrir()
    const sugeridos = await screen.findByRole('group', { name: 'Colores sugeridos para el local' })
    expect(within(sugeridos).getByRole('button', { name: 'Verde' })).toHaveAttribute('aria-pressed', 'true')

    fireEvent.click(within(sugeridos).getByRole('button', { name: 'Azul' }))

    expect(colorDe('.vista-web__home')).toBe('#1f4fa3')
    expect(colorDe('.vista-panel')).toBe('#1f4fa3')
    expect(guardarApariencia).not.toHaveBeenCalled()

    guardar()
    expect(await screen.findByText('Guardado. Tu web y el panel ya se ven así.')).toBeInTheDocument()
    const guardada = { ...APARIENCIA, colorAcento: '#1f4fa3' }
    expect(guardarApariencia).toHaveBeenCalledWith(guardada)
    expect(aparienciaGuardada).toHaveBeenCalledWith(guardada)
  })

  it('HU-56 CA2: otro color para el panel no cambia la web, y se puede volver al mismo', async () => {
    abrir()
    fireEvent.click(await screen.findByRole('radio', { name: 'Otro color' }))
    fireEvent.click(within(screen.getByRole('group', { name: 'Colores sugeridos para el panel' })).getByRole('button', { name: 'Bordó' }))
    expect(colorDe('.vista-web__home')).toBe('#2e7d32')
    expect(colorDe('.vista-panel')).toBe('#8c2239')
    guardar()
    await vi.waitFor(() => expect(guardarApariencia).toHaveBeenLastCalledWith({ ...APARIENCIA, colorPanel: '#8c2239' }))
    await screen.findByText(/^Guardado/)

    fireEvent.click(screen.getByRole('radio', { name: 'El mismo del local' }))
    expect(colorDe('.vista-panel')).toBe('#2e7d32')
    guardar()
    await vi.waitFor(() => expect(guardarApariencia).toHaveBeenLastCalledWith(APARIENCIA))
  })

  it('HU-58 CA1: el modo del panel se ve en la vista previa y se guarda', async () => {
    abrir()

    fireEvent.click(await screen.findByRole('radio', { name: 'Oscuro' }))
    expect(screen.getByRole('img', { name: 'Vista previa del panel, en modo oscuro' })).toBeInTheDocument()

    guardar()
    await vi.waitFor(() => expect(guardarApariencia).toHaveBeenCalledWith({ ...APARIENCIA, modoPanel: 'oscuro' }))
  })

  it('con un color a medio escribir no guarda y lo marca en su campo', async () => {
    abrir()
    fireEvent.change(await screen.findByLabelText('Código del color del local'), { target: { value: '#2e' } })
    guardar()

    expect(screen.getByText('El color tiene que ser como #2e7d32.')).toBeInTheDocument()
    expect(screen.getByLabelText('Código del color del local')).toHaveAttribute('aria-invalid', 'true')
    expect(guardarApariencia).not.toHaveBeenCalled()
  })

  it('HU-56 CA4: al elegir un color con poco contraste, avisa antes de guardar', async () => {
    abrir()

    fireEvent.change(await screen.findByLabelText('Código del color del local'), { target: { value: '#ff0000' } })

    expect(screen.getByText('Con este color, el texto de los botones va a costar leerse. Probá uno más oscuro o más claro.'))
      .toBeInTheDocument()
    expect(guardarApariencia).not.toHaveBeenCalled()
  })

  it('HU-56 CA5: el logo se sube al elegirlo y se guarda su URL', async () => {
    vi.mocked(subirImagen).mockResolvedValue({ estado: 'ok', datos: { id: 'logo', url: '/api/publico/imagenes/logo' } })
    abrir()

    fireEvent.change(await screen.findByLabelText('Logo'), { target: { files: [new File(['png'], 'logo.png', { type: 'image/png' })] } })
    expect(await screen.findByAltText('Logo elegido')).toHaveAttribute('src', '/api/publico/imagenes/logo')
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }))

    await vi.waitFor(() => expect(guardarApariencia).toHaveBeenCalledWith(expect.objectContaining({ logoUrl: '/api/publico/imagenes/logo' })))
  })

  function fotoLista(ancho: number, alto: number) {
    vi.mocked(prepararFoto).mockResolvedValue({
      estado: 'ok', foto: { archivo: new File(['x'], 'foto.webp', { type: 'image/webp' }), vistaPrevia: 'data:image/webp;base64,eA==', ancho, alto },
    })
  }
  const elegirFoto = () => fireEvent.change(screen.getByLabelText('Foto para la portada'), {
    target: { files: [new File(['x'], 'local.jpg', { type: 'image/jpeg' })] },
  })
  const fotoDeLaVista = () => document.querySelector('.encabezado__fondo img')?.getAttribute('src')

  it('Fondo de portada: color liso por defecto; la foto se ve antes de guardar y se sube recién al guardar', async () => {
    fotoLista(1600, 900)
    vi.mocked(subirImagen).mockResolvedValue({ estado: 'ok', datos: { id: 'f', url: '/api/publico/imagenes/f' } })
    abrir()
    expect(await screen.findByRole('radio', { name: 'Color liso' })).toBeChecked()
    expect(screen.queryByLabelText('Foto para la portada')).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('radio', { name: 'Foto del local' }))
    elegirFoto()
    await vi.waitFor(() => expect(fotoDeLaVista()).toBe('data:image/webp;base64,eA=='))
    expect(subirImagen).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }))
    await vi.waitFor(() => expect(guardarApariencia).toHaveBeenCalledWith(
      expect.objectContaining({ fondoPortada: 'foto', fondoFotoUrl: '/api/publico/imagenes/f' })))
  })

  it('Fondo de portada: elegir foto sin subir ninguna no guarda y lo avisa', async () => {
    abrir()
    fireEvent.click(await screen.findByRole('radio', { name: 'Foto del local' }))
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }))

    expect(screen.getByText('Subí una foto del local o elegí color liso.')).toBeInTheDocument()
    expect(guardarApariencia).not.toHaveBeenCalled()
  })

  it.each([[900, 1600, /no es horizontal/], [1000, 600, /1000 px de ancho/]])(
    'Fondo de portada: con una foto de %i x %i avisa, pero deja usarla', async (ancho, alto, mensaje) => {
      fotoLista(ancho, alto)
      abrir()
      fireEvent.click(await screen.findByRole('radio', { name: 'Foto del local' }))
      elegirFoto()
      expect(await screen.findByText(mensaje)).toBeInTheDocument()
      expect(fotoDeLaVista()).toBeTruthy()
    })

  it('Fondo de portada: al volver a color liso conserva la foto guardada', async () => {
    vi.mocked(verApariencia).mockResolvedValue({
      estado: 'ok', datos: { ...APARIENCIA, fondoPortada: 'foto', fondoFotoUrl: '/api/publico/imagenes/f' },
    })
    abrir()
    fireEvent.click(await screen.findByRole('radio', { name: 'Color liso' }))
    expect(fotoDeLaVista()).toBeUndefined()

    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }))
    await vi.waitFor(() => expect(guardarApariencia).toHaveBeenCalledWith(
      expect.objectContaining({ fondoPortada: 'color', fondoFotoUrl: '/api/publico/imagenes/f' })))
  })
})
