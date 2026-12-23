import { act, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { unLocal, unServicio } from '../test/datos'
import { renderConRouter } from '../test/router'
import Home from './Home'

// jsdom no tiene IntersectionObserver: uno falso guarda qué mira cada barra y el test dice dónde quedó cada cosa.
// Que el CSS muestre una barra u otra según el ancho se prueba en el navegador.
type Falso = { avisar: (entradas: unknown[]) => void; margen: string; elemento?: Element }
const observadores: Falso[] = []

beforeEach(() => {
  observadores.length = 0
  vi.stubGlobal('IntersectionObserver', class {
    yo: Falso
    constructor(avisar: Falso['avisar'], opciones: { rootMargin: string }) {
      this.yo = { avisar, margen: opciones.rootMargin }
      observadores.push(this.yo)
    }
    observe(elemento: Element) { this.yo.elemento = elemento }
    disconnect() {}
  })
})
afterEach(() => vi.unstubAllGlobals())

function mover(elemento: Element, isIntersecting: boolean, bottom: number) {
  act(() => observadores.filter((o) => o.elemento === elemento)
    .forEach((o) => o.avisar([{ isIntersecting, boundingClientRect: { bottom } }])))
}

const abajo = () => document.querySelector('.barra-reserva')

describe('Barras de la home', () => {
  it('"Reservar turno" aparece en las barras recién cuando el botón grande sale por arriba, y se va al volver', () => {
    renderConRouter(<Home local={unLocal({ servicios: [unServicio()] })} />)
    const arriba = screen.getByRole('navigation', { name: 'Secciones' })
    const grande = document.querySelector('.encabezado .btn-primary')!
    const contacto = screen.getByRole('region', { name: 'Contacto' })
    mover(contacto, false, 3000)

    // Todavía más abajo de una pantalla baja: no salió.
    mover(grande, false, 900)
    expect(within(arriba).queryByRole('link', { name: 'Reservar turno' })).not.toBeInTheDocument()
    expect(abajo()).not.toBeInTheDocument()

    mover(grande, false, -10)
    expect(within(arriba).getByRole('link', { name: 'Reservar turno' })).toHaveAttribute('href', '/reservar/servicios')
    expect(abajo()).toBeInTheDocument()

    mover(grande, true, 400)
    expect(within(arriba).queryByRole('link', { name: 'Reservar turno' })).not.toBeInTheDocument()
    expect(abajo()).not.toBeInTheDocument()
  })

  it('la barra de abajo se oculta al llegar a Contacto', () => {
    renderConRouter(<Home local={unLocal({ servicios: [unServicio()] })} />)
    mover(document.querySelector('.encabezado .btn-primary')!, false, -10)
    const contacto = screen.getByRole('region', { name: 'Contacto' })
    mover(contacto, false, 3000)
    expect(abajo()).toBeInTheDocument()

    mover(contacto, true, 900)
    expect(abajo()).not.toBeInTheDocument()
  })

  it('solo enlaza las secciones que el local tiene', () => {
    const enlaces = () => within(screen.getByRole('navigation', { name: 'Secciones' })).getAllByRole('link')
      .map((a) => a.getAttribute('href'))
    const { unmount } = renderConRouter(<Home local={unLocal()} />)
    expect(enlaces()).toEqual(['#inicio', '#servicios'])
    unmount()

    renderConRouter(<Home local={unLocal({
      servicios: [unServicio()], horarios: [{ diaSemana: 1, franjas: [{ desde: '10:00', hasta: '13:00' }] }],
    })} />)
    expect(enlaces()).toEqual(['#inicio', '#servicios', '#horarios', '#contacto'])
    for (const ancla of enlaces()) {
      expect(document.querySelector(ancla!)).toBeInTheDocument()
    }
  })
})
