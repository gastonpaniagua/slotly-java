import { screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { obtenerLookbook } from '../api/publico'
import Home from '../home/Home'
import { unaRevista, unLocal, unServicio } from '../test/datos'
import { renderConRouter } from '../test/router'

vi.mock('../api/publico', () => ({ obtenerLookbook: vi.fn() }))

// page-flip no anda en jsdom; acá solo importa dónde y cuándo aparece la sección (la revista, en Revista.test.tsx).
vi.mock('page-flip', () => ({
  PageFlip: class {
    loadFromHTML() {}
    on() { return this }
    getRender() { return {} }
    destroy() {}
  },
}))

beforeEach(() => {
  vi.mocked(obtenerLookbook).mockReset()
})

describe('La revista en la home', () => {
  it('HU-40 CA1: con revista, aparece "Nuestros trabajos" entre el encabezado y los servicios', async () => {
    vi.mocked(obtenerLookbook).mockResolvedValue({ estado: 'ok', datos: unaRevista() })
    renderConRouter(<Home local={unLocal({ tieneLookbook: true, servicios: [unServicio()] })} />)

    // Mientras llega, la sección guarda el lugar; después queda la revista.
    expect(screen.getByRole('region', { name: 'Nuestros trabajos' })).toHaveAttribute('aria-busy', 'true')
    await screen.findByRole('group', { name: /THE LOOKBOOK/ })
    const revista = screen.getByRole('region', { name: 'Nuestros trabajos' })
    const secciones = screen.getAllByRole('heading', { level: 2 }).map((titulo) => titulo.textContent)
    expect(secciones.slice(0, 2)).toEqual(['Nuestros trabajos', 'Servicios'])
    expect(screen.getByRole('heading', { level: 1 }).compareDocumentPosition(revista))
      .toBe(Node.DOCUMENT_POSITION_FOLLOWING)
  })

  it('HU-40 CA8: si la home dice que no hay revista, ni la pide', () => {
    renderConRouter(<Home local={unLocal({ tieneLookbook: false })} />)

    expect(obtenerLookbook).not.toHaveBeenCalled()
    expect(screen.queryByRole('region', { name: 'Nuestros trabajos' })).not.toBeInTheDocument()
  })

  it.each([
    ['la apagaron recién (404) o falla', { estado: 'error' } as const],
    ['llega sin trabajos', { estado: 'ok', datos: unaRevista({ trabajos: [] }) } as const],
  ])('HU-40 CA8: si %s, la sección se va y la home sigue', async (_, resultado) => {
    vi.mocked(obtenerLookbook).mockResolvedValue(resultado)
    renderConRouter(<Home local={unLocal({ tieneLookbook: true })} />)

    await waitFor(() => expect(screen.queryByRole('region', { name: 'Nuestros trabajos' })).not.toBeInTheDocument())
    expect(screen.getByRole('heading', { name: 'Servicios' })).toBeInTheDocument()
  })
})
