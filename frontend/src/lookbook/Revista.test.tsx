import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { StrictMode } from 'react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { Lookbook } from '../api/tipos'
import { unaRevista, unLocal, unTrabajo } from '../test/datos'
import { renderConRouter } from '../test/router'
import { montarLibro } from './libro'
import Revista from './Revista'

// page-flip no anda en jsdom (mide el ancho real de la página): se reemplaza por uno falso que se lleva las páginas
// como el de verdad y anota lo que le pide la revista. Lo que hace page-flip de verdad se prueba en el navegador.
const falso = vi.hoisted(() => ({
  instancias: [] as Array<{
    bloque: HTMLElement
    ajustes: Record<string, unknown>
    eventos: Record<string, (evento: { data: unknown }) => void>
    pedidos: string[]
    pliego: number
    direccion: number
  }>,
  fallarAlCargar: false,
}))

vi.mock('page-flip', () => ({
  PageFlip: class {
    eventos: Record<string, (evento: { data: unknown }) => void> = {}
    pedidos: string[] = []
    pliego = 0
    direccion = 0
    bloque: HTMLElement
    ajustes: Record<string, unknown>
    constructor(bloque: HTMLElement, ajustes: Record<string, unknown>) {
      this.bloque = bloque
      this.ajustes = ajustes
      falso.instancias.push(this)
    }
    loadFromHTML(paginas: HTMLElement[]) {
      if (falso.fallarAlCargar) {
        throw new Error('sin lugar')
      }
      for (const pagina of paginas) {
        pagina.classList.add('stf__item', '--hard')
        pagina.style.cssText = 'display: block'
        this.bloque.appendChild(pagina)
      }
    }
    on(evento: string, manejador: (evento: { data: unknown }) => void) {
      this.eventos[evento] = manejador
      return this
    }
    flipNext() { this.pedidos.push('flipNext') }
    flipPrev() { this.pedidos.push('flipPrev') }
    flip(pagina: number) { this.pedidos.push(`flip ${pagina}`) }
    turnToNextPage() { this.pedidos.push('turnToNextPage') }
    turnToPrevPage() { this.pedidos.push('turnToPrevPage') }
    turnToPage(pagina: number) { this.pedidos.push(`turnToPage ${pagina}`) }
    update() { this.pedidos.push('update') }
    getOrientation() { return 'landscape' }
    getRender() { return { getDirection: () => this.direccion } }
    getSettings() { return this.ajustes }
    getPageCollection() { return { getCurrentSpreadIndex: () => this.pliego } }
    destroy() { this.bloque.remove() }
  },
}))

beforeEach(() => {
  falso.instancias.length = 0
  falso.fallarAlCargar = false
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

function dibujar(revista: Lookbook, puedeReservar = true) {
  const local = unLocal({ nombre: 'Barbería Demo', instagram: 'barberia.demo' })
  return renderConRouter(<Revista datos={{ revista, local, puedeReservar }} />)
}

async function libroArmado() {
  await waitFor(() => expect(falso.instancias).toHaveLength(1))
  return falso.instancias[0]
}

// page-flip avisa que pasó a otra página (en dos páginas, la de la izquierda).
function pasarA(libro: Awaited<ReturnType<typeof libroArmado>>, pagina: number) {
  act(() => libro.eventos.flip({ data: pagina }))
}

const contraportada = (libro: Awaited<ReturnType<typeof libroArmado>>) =>
  libro.bloque.querySelector('.rv-pagina--contraportada') as HTMLElement

const urlsDeFotos = () => Array.from(document.querySelectorAll('.rv-pagina img:not(.rv-marca)'), (img) => img.getAttribute('src'))

describe('Revista', () => {
  it('HU-40 CA1: muestra la sección con la portada: marca, nombre de la revista, edición, lema y "Abrir la revista"', async () => {
    dibujar(unaRevista({ edicion: 'Edición 01', lema: 'Cortes con identidad.' }))
    const libro = await libroArmado()

    const seccion = screen.getByRole('region', { name: 'Nuestros trabajos' })
    expect(seccion).toHaveTextContent('Encontrá tu próximo estilo.')
    const portada = libro.bloque.querySelector('.rv-pagina--portada') as HTMLElement
    expect(portada).toHaveTextContent('Barbería Demo')
    expect(portada).toHaveTextContent('THE LOOKBOOK')
    expect(portada).toHaveTextContent('Edición 01')
    expect(portada).toHaveTextContent('Cortes con identidad.')
    expect(portada).toHaveAttribute('data-density', 'hard')

    fireEvent.click(within(portada).getByRole('button', { name: 'Abrir la revista' }))
    expect(libro.pedidos).toEqual(['flipNext'])
  })

  it('arma page-flip en modo HTML, con tapa, una o dos páginas según el ancho y sin frenar el scroll del celular', async () => {
    dibujar(unaRevista())
    const libro = await libroArmado()

    expect(libro.ajustes).toMatchObject({ showCover: true, usePortrait: true, mobileScrollSupport: true, clickEventForward: true })
    expect(libro.bloque.parentElement).toHaveClass('revista__escenario')
    expect(libro.bloque.querySelectorAll('.rv-pagina')).toHaveLength(6)
  })

  it('HU-41 CA1: cada trabajo muestra nombre, categoría, descripción, fotos, profesional y servicio con precio y duración', async () => {
    const trabajo = unTrabajo({
      nombre: 'Mid fade texturizado',
      categoria: 'Degradés',
      descripcion: 'Con cera mate.',
      profesional: 'Ana',
      servicio: { id: crypto.randomUUID(), nombre: 'Corte de pelo', precio: 14000, duracionMin: 40 },
      destacado: true,
    })
    dibujar(unaRevista({ trabajos: [trabajo] }))
    await libroArmado()

    const pagina = screen.getByRole('article', { name: 'Mid fade texturizado' })
    expect(within(pagina).getByRole('heading', { level: 3, name: 'Mid fade texturizado' })).toBeInTheDocument()
    expect(pagina).toHaveTextContent('Degradés')
    expect(pagina).toHaveTextContent('Destacado')
    expect(pagina).toHaveTextContent('Con cera mate.')
    expect(pagina).toHaveTextContent('Ana')
    expect(pagina).toHaveTextContent('Corte de pelo · $ 14.000 · 40 min')
    expect(pagina).not.toHaveTextContent('Foto ilustrativa')
    expect(pagina.closest('.rv-pagina')).toHaveAttribute('data-density', 'soft')
  })

  it('HU-42: "Quiero este corte" lleva a la reserva con el estilo; sin servicios para reservar, no está', async () => {
    const trabajo = unTrabajo()
    const { unmount } = dibujar(unaRevista({ trabajos: [trabajo] }))
    await libroArmado()

    expect(screen.getByRole('link', { name: 'Quiero este corte' }))
      .toHaveAttribute('href', `/reservar/servicios?estilo=${trabajo.id}`)
    expect(screen.getByRole('link', { name: 'Reservar mi turno' })).toHaveAttribute('href', '/reservar/servicios')
    unmount()

    dibujar(unaRevista({ trabajos: [trabajo] }), false)
    expect(screen.queryByRole('link', { name: 'Quiero este corte' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Reservar mi turno' })).not.toBeInTheDocument()
  })

  it('las fotos de la demo dicen que son ilustrativas', async () => {
    dibujar(unaRevista({ trabajos: [unTrabajo({ demo: true })] }))
    await libroArmado()

    expect(screen.getByRole('article')).toHaveTextContent('Foto ilustrativa')
  })

  it('HU-40 CA4: con un número impar de trabajos aparece la página de relleno', async () => {
    dibujar(unaRevista({ trabajos: [unTrabajo(), unTrabajo(), unTrabajo()] }))
    const libro = await libroArmado()

    expect(libro.bloque.querySelectorAll('.rv-pagina')).toHaveLength(8)
    expect(libro.bloque).toHaveTextContent('Tu próximo estilo puede estar en esta página.')
  })

  it('HU-40 CA5: el contador sigue a page-flip; las flechas, el teclado, el sumario y la contraportada lo mueven', async () => {
    const trabajos = [unTrabajo({ nombre: 'Uno' }), unTrabajo({ nombre: 'Dos' })]
    dibujar(unaRevista({ trabajos }))
    const libro = await libroArmado()
    act(() => libro.eventos.init({ data: null }))

    expect(screen.getByText('Portada')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Página anterior' })).toBeDisabled()
    pasarA(libro, 1)
    expect(screen.getByText('Páginas 2 y 3 de 6')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Página siguiente' }))
    fireEvent.click(screen.getByRole('button', { name: 'Página anterior' }))
    fireEvent.keyDown(screen.getByRole('group', { name: /THE LOOKBOOK/ }), { key: 'ArrowRight' })
    fireEvent.keyDown(screen.getByRole('group', { name: /THE LOOKBOOK/ }), { key: 'End' })
    fireEvent.click(screen.getByRole('button', { name: /^Dos/ }))
    fireEvent.click(within(contraportada(libro)).getByRole('button', { name: 'Volver a la portada' }))
    expect(libro.pedidos).toEqual(['flipNext', 'flipPrev', 'flipNext', 'flip 5', 'flip 3', 'flip 0'])

    pasarA(libro, 5)
    expect(screen.getByText('Contraportada')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Página siguiente' })).toBeDisabled()
  })

  it('"En esta edición" muestra hasta tres cortes y cada uno abre la revista en su página', async () => {
    dibujar(unaRevista({ trabajos: ['Uno', 'Dos', 'Tres'].map((nombre) => unTrabajo({ nombre })) }))
    const libro = await libroArmado()

    expect(screen.getAllByRole('button', { name: /^Ver .* en la revista$/ })).toHaveLength(3)
    expect(screen.queryByRole('button', { name: /^Ver los/ })).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Ver Tres en la revista' }))
    expect(libro.pedidos).toEqual(['flip 4'])
    pasarA(libro, 4)
    expect(screen.getByRole('button', { name: 'Ver Tres en la revista' })).toHaveAttribute('aria-current', 'true')
    expect(screen.getByRole('button', { name: 'Ver Uno en la revista' })).not.toHaveAttribute('aria-current')
  })

  it('marca solo la foto que se tocó; al pasar las páginas, todos los cortes a la vista', async () => {
    dibujar(unaRevista({ trabajos: ['Uno', 'Dos', 'Tres'].map((nombre) => unTrabajo({ nombre })) }))
    const libro = await libroArmado()
    act(() => libro.eventos.init({ data: null }))
    const marcados = () => screen.getAllByRole('button', { name: /^Ver .* en la revista$/ })
      .filter((b) => b.hasAttribute('aria-current')).map((b) => b.textContent)
    expect(marcados()).toEqual([])

    // Dos y Tres están en la misma doble página (3 y 4).
    fireEvent.click(screen.getByRole('button', { name: 'Ver Tres en la revista' }))
    expect(marcados()).toEqual(['Tres'])
    pasarA(libro, 3)
    expect(marcados()).toEqual(['Tres'])

    pasarA(libro, 1)
    expect(marcados()).toEqual(['Uno'])
    pasarA(libro, 3)
    expect(marcados()).toEqual(['Dos', 'Tres'])
    pasarA(libro, 7)
    expect(marcados()).toEqual([])
  })

  it('la tapa y la contraportada van centradas, y se corren apenas empieza a girar la hoja', async () => {
    dibujar(unaRevista({ trabajos: [unTrabajo(), unTrabajo()] }))
    const libro = await libroArmado()
    const postura = () => document.querySelector('.revista__libro')?.getAttribute('data-postura')
    const estado = (data: string) => act(async () => libro.eventos.changeState({ data }))
    expect(postura()).toBe('portada')

    await estado('fold_corner')
    expect(postura()).toBe('portada')
    await estado('user_fold')
    expect(postura()).toBe('abierta')
    // Soltó la hoja sin darla vuelta.
    await estado('read')
    expect(postura()).toBe('portada')

    pasarA(libro, 3)
    libro.pliego = 2
    await estado('flipping')
    expect(postura()).toBe('contraportada')
    await estado('read')
    pasarA(libro, 1)
    libro.pliego = 1
    libro.direccion = 1
    await estado('flipping')
    expect(postura()).toBe('portada')
  })

  it('al tocar una foto con la revista fuera de la pantalla, primero la trae y después gira la hoja', async () => {
    dibujar(unaRevista({ trabajos: [unTrabajo({ nombre: 'Uno' })] }))
    const libro = await libroArmado()
    const marco = document.querySelector('.revista__libro') as HTMLElement
    marco.scrollIntoView = vi.fn()
    vi.spyOn(marco, 'getBoundingClientRect').mockReturnValue({ top: 5000, bottom: 5600 } as DOMRect)

    fireEvent.click(screen.getByRole('button', { name: 'Ver Uno en la revista' }))
    expect(marco.scrollIntoView).toHaveBeenCalledWith({ block: 'nearest', behavior: 'smooth' })
    expect(libro.pedidos).toEqual([])
    fireEvent(document, new Event('scrollend'))
    expect(libro.pedidos).toEqual(['flip 2'])
  })

  it('con más de tres cortes, "Ver los N cortes" lleva el número real y abre el sumario', async () => {
    dibujar(unaRevista({ trabajos: [1, 2, 3, 4, 5].map((n) => unTrabajo({ nombre: `Corte ${n}` })) }))
    const libro = await libroArmado()

    expect(screen.getAllByRole('button', { name: /^Ver .* en la revista$/ })).toHaveLength(3)
    fireEvent.click(screen.getByRole('button', { name: 'Ver los 5 cortes' }))
    expect(libro.pedidos).toEqual(['flip 1'])
  })

  it('HU-47 CA1: al principio solo se pide la foto de la portada; al hojear, la página visible y las siguientes', async () => {
    const trabajos = [1, 2, 3, 4, 5, 6].map((n) => unTrabajo({
      nombre: `Trabajo ${n}`,
      fotos: [{ url: `/foto-${n}`, papel: 'principal', encuadreX: 50, encuadreY: 50, textoAlternativo: null }],
    }))
    dibujar(unaRevista({ trabajos }))
    const libro = await libroArmado()

    // La portada usa la foto del primer trabajo (no hay portada elegida ni destacados).
    expect(urlsDeFotos()).toEqual(['/foto-1'])

    pasarA(libro, 1)
    expect(urlsDeFotos()).toEqual(['/foto-1', '/foto-1', '/foto-2', '/foto-3'])
  })

  it('HU-40 CA7: al entrar o salir de pantalla completa vuelve a medir el libro', async () => {
    let cambioDeAncho = () => {}
    vi.stubGlobal('ResizeObserver', class {
      constructor(manejador: () => void) { cambioDeAncho = manejador }
      observe() {}
      disconnect() {}
    })
    dibujar(unaRevista())
    const libro = await libroArmado()

    cambioDeAncho()
    expect(libro.pedidos).toEqual(['update'])
  })

  it('HU-41 CA4: si una foto no carga, queda el nombre del trabajo en su lugar', async () => {
    dibujar(unaRevista({ trabajos: [unTrabajo({ nombre: 'Crop francés' })] }))
    const libro = await libroArmado()
    pasarA(libro, 1)

    const pagina = screen.getByRole('article', { name: 'Crop francés' })
    fireEvent.error(within(pagina).getByRole('img', { name: 'Crop francés' }))

    expect(within(pagina).queryByRole('img', { name: 'Crop francés' })?.tagName).toBe('DIV')
    expect(pagina.querySelector('.rv-foto__reemplazo')).toHaveTextContent('Crop francés')
  })

  it('HU-47 CA2: con "reducir movimiento", las páginas cambian sin animación', async () => {
    vi.stubGlobal('matchMedia', (consulta: string) => ({ matches: consulta.includes('reduce') }))
    dibujar(unaRevista())
    const libro = await libroArmado()

    fireEvent.click(screen.getByRole('button', { name: 'Página siguiente' }))
    fireEvent.click(within(contraportada(libro)).getByRole('button', { name: 'Volver a la portada' }))
    expect(libro.ajustes).toMatchObject({ flippingTime: 1, drawShadow: false, showPageCorners: false })
    expect(libro.pedidos).toEqual(['turnToNextPage', 'turnToPage 0'])
  })

  it('HU-47 CA2: respeta "reducir movimiento" aunque se prenda con la página abierta', async () => {
    let reducir = false
    let avisar = () => {}
    vi.stubGlobal('matchMedia', () => ({
      get matches() { return reducir },
      addEventListener: (_: string, manejador: () => void) => { avisar = manejador },
      removeEventListener: () => {},
    }))
    dibujar(unaRevista())
    const libro = await libroArmado()

    reducir = true
    avisar()
    fireEvent.click(screen.getByRole('button', { name: 'Página siguiente' }))
    expect(libro.ajustes).toMatchObject({ flippingTime: 1, drawShadow: false })
    expect(libro.pedidos).toEqual(['turnToNextPage'])
  })

  it('HU-47 CA3: si page-flip no se puede armar, los trabajos quedan en una lista y no hay controles', async () => {
    falso.fallarAlCargar = true
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    dibujar(unaRevista({ trabajos: [unTrabajo({ nombre: 'Crop francés' })] }))

    await waitFor(() => expect(document.querySelector('.revista__lista')).toBeInTheDocument())
    expect(screen.getByRole('article', { name: 'Crop francés' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Página siguiente' })).not.toBeInTheDocument()
    expect(document.querySelector('.revista__escenario')?.children).toHaveLength(0)
  })

  it('al desmontarse, devuelve las páginas a React sin lo que les puso page-flip', async () => {
    const { container, unmount } = dibujar(unaRevista())
    const libro = await libroArmado()
    const paginas = Array.from(libro.bloque.querySelectorAll<HTMLElement>('.rv-pagina'))

    act(() => {
      // Lo que hace React al desmontar la revista; tiene que poder sacar sus propios nodos.
      unmount()
    })

    expect(container).toBeEmptyDOMElement()
    expect(paginas.every((pagina) => !pagina.classList.contains('stf__item') && !pagina.hasAttribute('style'))).toBe(true)
  })

  it('con el modo estricto de React (arma, desarma y vuelve a armar), el segundo libro tiene todas las páginas', async () => {
    render(
      <StrictMode>
        <MemoryRouter>
          <Revista datos={{ revista: unaRevista(), local: unLocal(), puedeReservar: true }} />
        </MemoryRouter>
      </StrictMode>,
    )

    await waitFor(() => expect(falso.instancias.length).toBeGreaterThan(0))
    await waitFor(() => expect(falso.instancias.at(-1)?.bloque.isConnected).toBe(true))
    expect(falso.instancias.at(-1)?.bloque.querySelectorAll('.rv-pagina')).toHaveLength(6)
  })

  it('si cambian los trabajos (vista previa del panel), vuelve a armar el libro con las páginas nuevas', async () => {
    const primero = unTrabajo({ nombre: 'Uno' })
    const local = unLocal()
    const { rerender } = dibujar(unaRevista({ trabajos: [primero] }))
    await libroArmado()

    // React saca la página de relleno y pone la del trabajo nuevo: solo puede si page-flip le devolvió sus nodos.
    rerender(
      <MemoryRouter>
        <Revista datos={{ revista: unaRevista({ trabajos: [primero, unTrabajo({ nombre: 'Dos' })] }), local, puedeReservar: true }} />
      </MemoryRouter>,
    )

    await waitFor(() => expect(falso.instancias).toHaveLength(2))
    const nuevo = falso.instancias[1]
    expect(Array.from(nuevo.bloque.querySelectorAll('article'), (a) => a.getAttribute('aria-label'))).toEqual(['Uno', 'Dos'])
    expect(nuevo.bloque).not.toHaveTextContent('Tu próximo estilo puede estar en esta página.')
  })

  it('HU-46: los colores elegidos pisan los del estilo, con el texto de los botones en contraste', () => {
    dibujar(unaRevista({ estilo: 'classic_barber', colorPrincipal: '#f5c542', colorFondo: '#ffffff', colorTexto: '#111111' }))

    const seccion = screen.getByRole('region', { name: 'Nuestros trabajos' })
    expect(seccion).toHaveClass('revista--classic_barber')
    expect(seccion).toHaveStyle({
      '--rv-principal': '#f5c542',
      '--rv-sobre-principal': '#111827',
      '--rv-papel': '#ffffff',
      '--rv-tinta': '#111111',
    })
  })
})

describe('montarLibro', () => {
  it('al destruirlo, las páginas vuelven a su lugar, en orden y sin lo de page-flip, y su bloque se va', () => {
    const contenedor = document.createElement('div')
    const fuente = document.createElement('div')
    fuente.innerHTML = '<div class="rv-pagina" data-density="hard">1</div><div class="rv-pagina">2</div>'
    const paginas = Array.from(fuente.children)

    const libro = montarLibro(contenedor, fuente, { sinAnimacion: false, alPasar: () => {}, alGirar: () => {}, alCambiarOrientacion: () => {} })
    expect(fuente.children).toHaveLength(0)
    libro.destruir()

    expect(Array.from(fuente.children)).toEqual(paginas)
    expect(fuente.innerHTML).toBe('<div class="rv-pagina" data-density="hard">1</div><div class="rv-pagina">2</div>')
    expect(contenedor).toBeEmptyDOMElement()
  })
})
