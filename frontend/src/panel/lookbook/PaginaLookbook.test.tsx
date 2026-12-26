import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { listarProfesionales, listarServicios, subirImagen, verLocal } from '../../api/admin'
import {
  agregarCategoriasDeEjemplo, borrarCategoria, borrarTrabajo, crearCategoria, crearTrabajo, duplicarTrabajo, editarTrabajo,
  guardarRevista, listarCategorias, listarTrabajos, ordenarTrabajos, verRevista,
} from '../../api/lookbook'
import type {
  CategoriaAdmin, ConfiguracionDelLocal, ProfesionalAdmin, RevistaAdmin, ServicioAdmin, TrabajoAdmin, UsuarioPanel,
} from '../../api/tipos'
import type { DatosDeLaRevista } from '../../lookbook/PaginaDeLaRevista'
import { ContextoSesion } from '../sesion'
import SoloAdmin from '../SoloAdmin'
import { prepararFoto } from './fotos'
import PaginaLookbook from './PaginaLookbook'

vi.mock('../../api/admin', () => ({
  listarServicios: vi.fn(), listarProfesionales: vi.fn(), verLocal: vi.fn(), subirImagen: vi.fn(),
}))
vi.mock('../../api/lookbook', async (original) => ({
  // pedidoDe es el de verdad: arma lo que se manda al publicar u ocultar.
  pedidoDe: (await original<typeof import('../../api/lookbook')>()).pedidoDe,
  verRevista: vi.fn(), guardarRevista: vi.fn(), listarCategorias: vi.fn(), crearCategoria: vi.fn(),
  renombrarCategoria: vi.fn(), borrarCategoria: vi.fn(), agregarCategoriasDeEjemplo: vi.fn(), listarTrabajos: vi.fn(),
  crearTrabajo: vi.fn(), editarTrabajo: vi.fn(), borrarTrabajo: vi.fn(), duplicarTrabajo: vi.fn(), ordenarTrabajos: vi.fn(),
}))
vi.mock('./fotos', () => ({ prepararFoto: vi.fn() }))
// La revista de verdad usa page-flip (tiene sus tests): acá alcanza con ver qué datos recibe la vista previa.
vi.mock('../../lookbook/Revista', () => ({
  default: ({ datos }: { datos: DatosDeLaRevista }) => (
    <div data-testid="vista-previa">
      {datos.revista.nombre} · {datos.revista.estilo} · {datos.revista.trabajos.map((t) => t.nombre).join(', ')}
      {datos.revista.portadaUrl && ` · portada ${datos.revista.portadaUrl.slice(0, 10)}`}
    </div>
  ),
}))

const ADMIN: UsuarioPanel = { email: 'duenio@demo.com', rol: 'admin', profesionalId: null }

const REVISTA: RevistaAdmin = {
  activo: true, nombre: 'THE LOOKBOOK', titulo: 'Encontrá tu próximo estilo.', subtitulo: null, edicion: 'Otoño 2026',
  lema: null, portadaUrl: null, estilo: 'urban_dark', colorPrincipal: null, colorFondo: null, colorTexto: null,
  textoContraportada: 'Tu próximo estilo empieza acá.',
  limites: { maxTrabajos: 30, maxFotosPorTrabajo: 4, maxCategorias: 12, estilos: ['urban_dark', 'minimal_light', 'classic_barber'] },
}
const DEGRADES: CategoriaAdmin = { id: 'degrades', nombre: 'Degradés', trabajos: 1 }

function unTrabajoAdmin(datos: Partial<TrabajoAdmin>): TrabajoAdmin {
  return {
    id: 'fade', nombre: 'Mid fade', descripcion: null, categoriaId: null, profesionalId: null, servicioId: null,
    composicion: 'automatica', orden: 1, publicado: true, destacado: false, demo: false,
    fotos: [{ url: '/api/publico/imagenes/f1', papel: 'principal', encuadreX: 50, encuadreY: 50, textoAlternativo: null }],
    ...datos,
  }
}
const FADE = unTrabajoAdmin({ categoriaId: 'degrades', servicioId: 'corte', profesionalId: 'ana' })
const BARBA = unTrabajoAdmin({ id: 'barba', nombre: 'Barba perfilada', orden: 2, publicado: false, fotos: [] })

const CORTE: ServicioAdmin = {
  id: 'corte', nombre: 'Corte', descripcion: null, duracionMin: 30, precio: 8000, limpiezaMin: null, orden: 1, activo: true,
}
const ANA: ProfesionalAdmin = {
  id: 'ana', nombre: 'Ana', fotoUrl: null, activo: true, servicioIds: ['corte'], usuarioEmail: null, puedeCambiarContrasena: false, turnosFuturos: 0,
}
const LOCAL: ConfiguracionDelLocal = {
  nombre: 'Barbería Demo', descripcion: null, logoUrl: null, colorAcento: null, fondoPortada: 'color', fondoFotoUrl: null, whatsapp: null, instagram: 'barberia.demo',
  tiktok: null, facebook: null, direccion: null, ciudad: null, alias: null, titularCuenta: null, cbu: null, linkResena: null,
  intervaloMin: 15, limpiezaMin: 0, anticipacionMin: 60, topeDias: 30, cancelarHastaHoras: 3, maxTurnosFuturos: 2,
}

let sesionPerdida = vi.fn()

beforeEach(() => {
  vi.mocked(verRevista).mockReset().mockResolvedValue({ estado: 'ok', datos: REVISTA })
  vi.mocked(listarCategorias).mockReset().mockResolvedValue({ estado: 'ok', datos: [DEGRADES] })
  vi.mocked(listarTrabajos).mockReset().mockResolvedValue({ estado: 'ok', datos: [FADE, BARBA] })
  vi.mocked(listarServicios).mockReset().mockResolvedValue({ estado: 'ok', datos: [CORTE] })
  vi.mocked(listarProfesionales).mockReset().mockResolvedValue({ estado: 'ok', datos: [ANA] })
  vi.mocked(verLocal).mockReset().mockResolvedValue({ estado: 'ok', datos: LOCAL })
  for (const funcion of [guardarRevista, crearCategoria, borrarCategoria, agregarCategoriasDeEjemplo, crearTrabajo,
    editarTrabajo, borrarTrabajo, duplicarTrabajo, ordenarTrabajos, subirImagen, prepararFoto]) {
    vi.mocked(funcion).mockReset()
  }
  sesionPerdida = vi.fn()
})

function abrir() {
  render(
    <ContextoSesion.Provider value={{ usuario: ADMIN, sesionPerdida }}>
      <MemoryRouter>
        <SoloAdmin><PaginaLookbook /></SoloAdmin>
      </MemoryRouter>
    </ContextoSesion.Provider>,
  )
}

async function trabajos() {
  return within(await screen.findByRole('list', { name: 'Trabajos' })).getAllByRole('listitem')
}

describe('Lookbook en el panel: trabajos', () => {
  it('HU-44: lista todos los trabajos en su orden, con su foto, la categoría, el estado y el límite del plan', async () => {
    abrir()

    const [fade, barba] = await trabajos()
    expect(fade).toHaveTextContent('Mid fade')
    expect(fade).toHaveTextContent('Degradés · 1 foto')
    expect(within(fade).getByText('Publicado')).toBeInTheDocument()
    expect(barba).toHaveTextContent('0 fotos')
    expect(within(barba).getByText('Oculto')).toBeInTheDocument()
    expect(within(barba).getByRole('button', { name: 'Publicar Barba perfilada' })).toBeInTheDocument()
    expect(screen.getByText(/2 de 30 trabajos/)).toBeInTheDocument()
  })

  it('HU-44 CA4: publicar u ocultar guarda el trabajo entero con ese dato cambiado', async () => {
    vi.mocked(editarTrabajo).mockResolvedValue({ estado: 'ok', datos: { ...FADE, publicado: false } })
    abrir()

    fireEvent.click(within((await trabajos())[0]).getByRole('button', { name: 'Ocultar Mid fade' }))

    await vi.waitFor(() => expect(within(screen.getAllByRole('listitem')[0]).getByText('Oculto')).toBeInTheDocument())
    expect(editarTrabajo).toHaveBeenCalledWith('fade', {
      nombre: 'Mid fade', descripcion: null, categoriaId: 'degrades', profesionalId: 'ana', servicioId: 'corte',
      composicion: 'automatica', publicado: false, destacado: false, fotos: FADE.fotos,
    })
  })

  it('HU-44 CA4: si la API no deja publicar (sin foto principal), se ve su mensaje', async () => {
    vi.mocked(editarTrabajo).mockResolvedValue({
      estado: 'validacion', mensaje: 'Revisá los datos.', errores: { fotos: 'Para publicarlo, subí al menos la foto principal.' },
    })
    abrir()

    fireEvent.click(within((await trabajos())[1]).getByRole('button', { name: 'Publicar Barba perfilada' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Para publicarlo, subí al menos la foto principal.')
  })

  it('HU-44 CA3: las flechas cambian el orden y lo guardan; si la API falla, vuelve como estaba', async () => {
    vi.mocked(ordenarTrabajos).mockResolvedValueOnce({ estado: 'ok', datos: [BARBA, FADE] })
    abrir()

    fireEvent.click(within((await trabajos())[0]).getByRole('button', { name: 'Bajar Mid fade' }))

    await vi.waitFor(() => expect(ordenarTrabajos).toHaveBeenCalledWith(['barba', 'fade']))
    expect((await trabajos())[0]).toHaveTextContent('Barba perfilada')

    vi.mocked(ordenarTrabajos).mockResolvedValueOnce({ estado: 'error', mensaje: 'No pudimos guardar el orden.' })
    fireEvent.click(screen.getByRole('button', { name: 'Bajar Barba perfilada' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('No pudimos guardar el orden.')
    expect((await trabajos())[0]).toHaveTextContent('Barba perfilada')
  })

  it('HU-44 CA3: arrastrar un trabajo sobre otro lo pone en su lugar', async () => {
    vi.mocked(ordenarTrabajos).mockResolvedValue({ estado: 'ok', datos: [BARBA, FADE] })
    abrir()
    const [fade, barba] = await trabajos()

    // Los tres eventos seguidos, sin que React dibuje en el medio (como pueden llegar en el navegador).
    act(() => {
      barba.dispatchEvent(Object.assign(new Event('dragstart', { bubbles: true }), {
        dataTransfer: { effectAllowed: '', setData: vi.fn() },
      }))
      fade.dispatchEvent(new Event('dragover', { bubbles: true, cancelable: true }))
      fade.dispatchEvent(new Event('drop', { bubbles: true, cancelable: true }))
    })

    await vi.waitFor(() => expect(ordenarTrabajos).toHaveBeenCalledWith(['barba', 'fade']))
  })

  it('HU-44 CA5: borrar pide confirmación y después vuelve a contar los trabajos de cada categoría', async () => {
    vi.mocked(borrarTrabajo).mockResolvedValue({ estado: 'ok', datos: null })
    abrir()

    fireEvent.click(within((await trabajos())[0]).getByRole('button', { name: 'Borrar Mid fade' }))
    expect(borrarTrabajo).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Sí, borrar' }))

    await vi.waitFor(() => expect(screen.getAllByRole('listitem')).toHaveLength(1))
    expect(borrarTrabajo).toHaveBeenCalledWith('fade')
    expect(listarCategorias).toHaveBeenCalledTimes(2)
  })

  it('HU-44 CA6: duplicar suma la copia al final', async () => {
    vi.mocked(duplicarTrabajo).mockResolvedValue({
      estado: 'ok', datos: { ...FADE, id: 'copia', nombre: 'Mid fade (copia)', publicado: false, orden: 3 },
    })
    abrir()

    fireEvent.click(within((await trabajos())[0]).getByRole('button', { name: 'Duplicar Mid fade' }))

    await vi.waitFor(async () => expect(await trabajos()).toHaveLength(3))
    expect((await trabajos())[2]).toHaveTextContent('Mid fade (copia)')
  })

  it('HU-44: con el máximo de trabajos del plan, no deja cargar ni duplicar', async () => {
    vi.mocked(verRevista).mockResolvedValue({ estado: 'ok', datos: { ...REVISTA, limites: { ...REVISTA.limites, maxTrabajos: 2 } } })
    abrir()

    expect(await screen.findByRole('button', { name: 'Nuevo trabajo' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Duplicar Mid fade' })).toBeDisabled()
    expect(screen.getByText(/Llegaste al máximo de trabajos/)).toBeInTheDocument()
  })

  it('sin sesión, manda al login', async () => {
    vi.mocked(listarTrabajos).mockResolvedValue({ estado: 'sin-sesion' })
    abrir()

    await vi.waitFor(() => expect(sesionPerdida).toHaveBeenCalled())
  })
})

describe('Lookbook en el panel: un trabajo con sus fotos', () => {
  function elegirFotos(...nombres: string[]) {
    const archivos = nombres.map((nombre) => new File(['x'], nombre, { type: 'image/jpeg' }))
    fireEvent.change(screen.getByLabelText('Agregar fotos'), { target: { files: archivos } })
  }

  function prepararSinProblemas() {
    vi.mocked(prepararFoto).mockImplementation(async (archivo) => ({
      estado: 'ok',
      foto: {
        archivo: new File(['webp'], 'foto.webp', { type: 'image/webp' }),
        vistaPrevia: `data:image/webp;base64,${archivo.name}`,
        ancho: 1200,
        alto: 1600,
      },
    }))
  }

  it('HU-45 CA1, CA3 y CA5: muestra el aviso, prepara las fotos, las sube al guardar y guarda el trabajo con sus URLs', async () => {
    prepararSinProblemas()
    vi.mocked(subirImagen)
      .mockResolvedValueOnce({ estado: 'ok', datos: { id: 'i1', url: '/api/publico/imagenes/i1' } })
      .mockResolvedValueOnce({ estado: 'ok', datos: { id: 'i2', url: '/api/publico/imagenes/i2' } })
    vi.mocked(crearTrabajo).mockImplementation(async (pedido) => ({
      estado: 'ok', datos: unTrabajoAdmin({ id: 'nuevo', ...pedido, orden: 3 } as Partial<TrabajoAdmin>),
    }))
    abrir()
    fireEvent.click(await screen.findByRole('button', { name: 'Nuevo trabajo' }))

    expect(screen.getByText('Subí solo fotos que tus clientes te autorizaron a publicar.')).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Nombre'), { target: { value: 'Taper fade' } })
    fireEvent.change(screen.getByLabelText('Categoría'), { target: { value: 'degrades' } })
    fireEvent.change(screen.getByLabelText('Servicio para reservarlo'), { target: { value: 'corte' } })
    elegirFotos('uno.jpg', 'dos.jpg')

    // Vista previa antes de guardar: la primera es la principal, la segunda una extra.
    expect(await screen.findByRole('img', { name: 'Foto 2' })).toHaveAttribute('src', 'data:image/webp;base64,dos.jpg')
    expect(screen.getByLabelText('Foto 1')).toHaveValue('principal')
    expect(screen.getByLabelText('Foto 2')).toHaveValue('extra')
    expect(subirImagen).not.toHaveBeenCalled()
    fireEvent.change(screen.getByLabelText('Foto 2'), { target: { value: 'principal' } })
    expect(screen.getByLabelText('Foto 1')).toHaveValue('extra')
    fireEvent.change(screen.getAllByLabelText('Qué se ve')[1], { target: { value: '  Degradé bajo  ' } })

    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }))

    await vi.waitFor(async () => expect(await trabajos()).toHaveLength(3))
    expect(subirImagen).toHaveBeenCalledTimes(2)
    expect(crearTrabajo).toHaveBeenCalledWith({
      nombre: 'Taper fade', descripcion: null, categoriaId: 'degrades', profesionalId: null, servicioId: 'corte',
      composicion: 'automatica', publicado: true, destacado: false,
      fotos: [
        { url: '/api/publico/imagenes/i1', papel: 'extra', encuadreX: 50, encuadreY: 50, textoAlternativo: null },
        { url: '/api/publico/imagenes/i2', papel: 'principal', encuadreX: 50, encuadreY: 50, textoAlternativo: 'Degradé bajo' },
      ],
    })
    expect(listarCategorias).toHaveBeenCalledTimes(2)
  })

  it('HU-45 CA2: una foto que no se puede preparar no entra, y se dice por qué', async () => {
    vi.mocked(prepararFoto).mockResolvedValue({ estado: 'error', mensaje: '"notas.pdf" no es una foto JPG, PNG o WebP.' })
    abrir()
    fireEvent.click(await screen.findByRole('button', { name: 'Nuevo trabajo' }))

    elegirFotos('notas.pdf')

    expect(await screen.findByRole('alert')).toHaveTextContent('"notas.pdf" no es una foto JPG, PNG o WebP.')
    expect(screen.queryByRole('img', { name: 'Foto 1' })).not.toBeInTheDocument()
  })

  it('HU-45: entran hasta 4 fotos; con más, se avisa y se usan las primeras', async () => {
    prepararSinProblemas()
    abrir()
    fireEvent.click(await screen.findByRole('button', { name: 'Nuevo trabajo' }))

    elegirFotos('1.jpg', '2.jpg', '3.jpg', '4.jpg', '5.jpg')

    expect(await screen.findByText('Entran 4 fotos por trabajo: se usan las primeras 4.')).toBeInTheDocument()
    expect(screen.getAllByRole('img', { name: /^Foto \d$/ })).toHaveLength(4)
    expect(screen.queryByLabelText('Agregar fotos')).not.toBeInTheDocument()
  })

  it('HU-45 CA4: el encuadre se mueve con las flechas y se guarda con la foto', async () => {
    vi.mocked(editarTrabajo).mockImplementation(async (id, pedido) => ({ estado: 'ok', datos: unTrabajoAdmin({ id, ...pedido } as Partial<TrabajoAdmin>) }))
    abrir()
    fireEvent.click(within((await trabajos())[0]).getByRole('button', { name: 'Editar Mid fade' }))

    fireEvent.click(screen.getByRole('button', { name: 'Encuadre' }))
    const encuadre = screen.getByRole('slider', { name: 'Encuadre de la foto 1' })
    fireEvent.keyDown(encuadre, { key: 'ArrowRight' })
    fireEvent.keyDown(encuadre, { key: 'ArrowUp' })
    expect(encuadre).toHaveAttribute('aria-valuetext', '55 % desde la izquierda, 45 % desde arriba')
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }))

    await vi.waitFor(() => expect(editarTrabajo).toHaveBeenCalled())
    expect(vi.mocked(editarTrabajo).mock.calls[0][1].fotos[0]).toMatchObject({ encuadreX: 55, encuadreY: 45 })
    expect(subirImagen).not.toHaveBeenCalled()
  })

  it('HU-45: los errores de la API se ven en su campo', async () => {
    vi.mocked(editarTrabajo).mockResolvedValue({
      estado: 'validacion', mensaje: 'Revisá los datos.',
      errores: { nombre: 'Poné un nombre.', composicion: 'Para el antes y después, marcá una foto de antes y una de después.' },
    })
    abrir()
    fireEvent.click(within((await trabajos())[0]).getByRole('button', { name: 'Editar Mid fade' }))

    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }))

    expect(await screen.findByText('Poné un nombre.')).toBeInTheDocument()
    expect(screen.getByText(/marcá una foto de antes y una de después/)).toBeInTheDocument()
    expect(screen.getByLabelText('Nombre')).toHaveAttribute('aria-invalid', 'true')
  })

  it('HU-45: si una foto no sube, no se guarda el trabajo, y al reintentar no se suben de nuevo las que ya subieron', async () => {
    prepararSinProblemas()
    vi.mocked(subirImagen)
      .mockResolvedValueOnce({ estado: 'ok', datos: { id: 'i1', url: '/api/publico/imagenes/i1' } })
      .mockResolvedValueOnce({ estado: 'error', mensaje: 'falló' })
      .mockResolvedValueOnce({ estado: 'ok', datos: { id: 'i2', url: '/api/publico/imagenes/i2' } })
    vi.mocked(crearTrabajo).mockImplementation(async (pedido) => ({ estado: 'ok', datos: unTrabajoAdmin({ id: 'n', ...pedido } as Partial<TrabajoAdmin>) }))
    abrir()
    fireEvent.click(await screen.findByRole('button', { name: 'Nuevo trabajo' }))
    fireEvent.change(screen.getByLabelText('Nombre'), { target: { value: 'Taper' } })
    elegirFotos('uno.jpg', 'dos.jpg')
    await screen.findByRole('img', { name: 'Foto 2' })

    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }))
    expect(await screen.findByText('No pudimos subir una foto. Probá de nuevo.')).toBeInTheDocument()
    expect(crearTrabajo).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }))
    await vi.waitFor(() => expect(crearTrabajo).toHaveBeenCalled())
    expect(subirImagen).toHaveBeenCalledTimes(3)
    expect(vi.mocked(crearTrabajo).mock.calls[0][0].fotos.map((f) => f.url))
      .toEqual(['/api/publico/imagenes/i1', '/api/publico/imagenes/i2'])
  })
})

describe('Lookbook en el panel: categorías', () => {
  async function abrirCategorias() {
    abrir()
    fireEvent.click(await screen.findByRole('tab', { name: 'Categorías' }))
  }

  it('HU-44 CA2: agrega una categoría y muestra el error de la API en el campo', async () => {
    vi.mocked(crearCategoria)
      .mockResolvedValueOnce({ estado: 'validacion', mensaje: 'Revisá', errores: { nombre: 'Ya hay una categoría con ese nombre.' } })
      .mockResolvedValueOnce({ estado: 'ok', datos: { id: 'barba', nombre: 'Barba', trabajos: 0 } })
    await abrirCategorias()

    fireEvent.change(screen.getByLabelText('Nueva categoría'), { target: { value: 'Degradés' } })
    fireEvent.click(screen.getByRole('button', { name: 'Agregar' }))
    expect(await screen.findByText('Ya hay una categoría con ese nombre.')).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('Nueva categoría'), { target: { value: 'Barba' } })
    fireEvent.click(screen.getByRole('button', { name: 'Agregar' }))
    await vi.waitFor(() => expect(within(screen.getByRole('list', { name: 'Categorías' })).getAllByRole('listitem')).toHaveLength(2))
    expect(screen.getByLabelText('Nueva categoría')).toHaveValue('')
  })

  it('HU-44 CA2: borrar una categoría avisa que sus trabajos quedan sin categoría', async () => {
    vi.mocked(borrarCategoria).mockResolvedValue({ estado: 'ok', datos: null })
    await abrirCategorias()

    fireEvent.click(screen.getByRole('button', { name: 'Borrar Degradés' }))
    expect(screen.getByText('¿Borrar "Degradés"? Su trabajo queda sin categoría.')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Sí, borrar' }))

    expect(await screen.findByText('Todavía no hay categorías.')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('tab', { name: 'Trabajos' }))
    expect((await trabajos())[0]).toHaveTextContent('1 foto')
    expect((await trabajos())[0]).not.toHaveTextContent('Degradés')
  })

  it('HU-44 CA2: "Agregar las de ejemplo" trae la lista completa', async () => {
    vi.mocked(agregarCategoriasDeEjemplo).mockResolvedValue({
      estado: 'ok', datos: [DEGRADES, { id: 'b', nombre: 'Barba', trabajos: 0 }, { id: 'c', nombre: 'Color', trabajos: 0 }],
    })
    await abrirCategorias()

    fireEvent.click(screen.getByRole('button', { name: 'Agregar las de ejemplo' }))

    await vi.waitFor(() => expect(screen.getByText('3 de 12 categorías.', { exact: false })).toBeInTheDocument())
  })
})

describe('Lookbook en el panel: revista y estilo', () => {
  async function abrirRevista() {
    abrir()
    fireEvent.click(await screen.findByRole('tab', { name: 'Revista y estilo' }))
  }

  it('HU-46 CA3: la vista previa muestra lo que se está editando, sin guardar, con los trabajos publicados', async () => {
    await abrirRevista()

    expect(screen.getByTestId('vista-previa')).toHaveTextContent('THE LOOKBOOK · urban_dark · Mid fade')
    fireEvent.change(screen.getByLabelText('Nombre de la revista'), { target: { value: 'ESTILOS' } })
    fireEvent.click(screen.getByRole('radio', { name: /Classic Barber/ }))

    expect(screen.getByTestId('vista-previa')).toHaveTextContent('ESTILOS · classic_barber · Mid fade')
    expect(guardarRevista).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Celular' }))
    expect(screen.getByRole('button', { name: 'Celular' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByTestId('vista-previa')).toBeInTheDocument()
  })

  it('HU-46 CA1: guarda la configuración, con los vacíos como null y los colores en minúscula', async () => {
    vi.mocked(guardarRevista).mockImplementation(async (pedido) => ({ estado: 'ok', datos: { ...REVISTA, ...pedido } as RevistaAdmin }))
    await abrirRevista()

    fireEvent.change(screen.getByLabelText('Edición'), { target: { value: '  ' } })
    fireEvent.change(screen.getByLabelText('Color principal'), { target: { value: '#AA2233' } })
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }))

    expect(await screen.findByText('Guardado. Recargá tu web para ver la revista.')).toBeInTheDocument()
    expect(guardarRevista).toHaveBeenCalledWith({
      activo: true, nombre: 'THE LOOKBOOK', titulo: 'Encontrá tu próximo estilo.', subtitulo: null, edicion: null, lema: null,
      portadaUrl: null, estilo: 'urban_dark', colorPrincipal: '#aa2233', colorFondo: null, colorTexto: null,
      textoContraportada: 'Tu próximo estilo empieza acá.',
    })
  })

  it('HU-46 CA2: avisa mientras se eligen colores que no se leen', async () => {
    await abrirRevista()

    expect(screen.queryByText(/se parecen mucho/)).not.toBeInTheDocument()
    // Texto gris oscuro sobre el negro de Urban Dark.
    fireEvent.change(screen.getByLabelText('Color del texto'), { target: { value: '#333333' } })

    expect(screen.getByText(/El texto y el fondo de las páginas se parecen mucho/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Usar el del estilo' }))
    expect(screen.queryByText(/se parecen mucho/)).not.toBeInTheDocument()
  })

  it('HU-46: solo ofrece los estilos del plan', async () => {
    vi.mocked(verRevista).mockResolvedValue({
      estado: 'ok', datos: { ...REVISTA, limites: { ...REVISTA.limites, estilos: ['urban_dark'] } },
    })
    await abrirRevista()

    expect(screen.getAllByRole('radio')).toHaveLength(1)
  })

  it('HU-46: la portada nueva se ve en la vista previa y se sube recién al guardar', async () => {
    vi.mocked(prepararFoto).mockResolvedValue({
      estado: 'ok',
      foto: { archivo: new File(['w'], 'foto.webp', { type: 'image/webp' }), vistaPrevia: 'data:image/webp;base64,AAA', ancho: 1, alto: 1 },
    })
    vi.mocked(subirImagen).mockResolvedValue({ estado: 'ok', datos: { id: 'p', url: '/api/publico/imagenes/p' } })
    vi.mocked(guardarRevista).mockImplementation(async (pedido) => ({ estado: 'ok', datos: { ...REVISTA, ...pedido } as RevistaAdmin }))
    await abrirRevista()

    fireEvent.change(screen.getByLabelText('Elegir una foto'), { target: { files: [new File(['x'], 'p.jpg')] } })

    expect(await screen.findByRole('img', { name: 'Portada elegida' })).toHaveAttribute('src', 'data:image/webp;base64,AAA')
    expect(screen.getByTestId('vista-previa')).toHaveTextContent('portada data:image')
    expect(subirImagen).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'Guardar' }))

    await vi.waitFor(() => expect(guardarRevista).toHaveBeenCalled())
    expect(vi.mocked(guardarRevista).mock.calls[0][0].portadaUrl).toBe('/api/publico/imagenes/p')
  })

  it('HU-46: sin trabajos publicados, la vista previa lo explica', async () => {
    vi.mocked(listarTrabajos).mockResolvedValue({ estado: 'ok', datos: [BARBA] })
    await abrirRevista()

    expect(screen.getByText('Publicá un trabajo con foto principal para ver la revista.')).toBeInTheDocument()
    expect(screen.getByText(/hasta entonces, no aparece/)).toBeInTheDocument()
  })
})
