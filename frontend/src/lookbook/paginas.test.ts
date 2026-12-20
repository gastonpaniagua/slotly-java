import { describe, expect, it } from 'vitest'

import { unTrabajo } from '../test/datos'
import { armarPaginas, composicionDe, esDura, etiquetaDePagina, fotoDePortada } from './paginas'

const foto = (papel: 'principal' | 'extra' | 'antes' | 'despues', url = `/api/publico/imagenes/${papel}`) => (
  { url, papel, encuadreX: 50, encuadreY: 50, textoAlternativo: null }
)

describe('armarPaginas', () => {
  it.each([1, 2, 3, 4, 7])('HU-40 CA4: con %i trabajos, cada hoja tiene las dos caras iguales (dura o blanda)', (cantidad) => {
    const trabajos = Array.from({ length: cantidad }, (_, i) => unTrabajo({ nombre: `Trabajo ${i + 1}` }))

    const paginas = armarPaginas(trabajos)

    // La portada sale sola a la derecha: las hojas son las páginas (0, 1), (2, 3)…, y la última cierra la revista.
    expect(paginas.length % 2).toBe(0)
    for (let i = 0; i < paginas.length; i += 2) {
      expect(esDura(paginas[i])).toBe(esDura(paginas[i + 1]))
    }
    expect(paginas[0].tipo).toBe('portada')
    expect(paginas.at(-1)?.tipo).toBe('contraportada')
    expect(paginas.filter((p) => p.tipo === 'trabajo').map((p) => p.tipo === 'trabajo' && p.trabajo.nombre))
      .toEqual(trabajos.map((t) => t.nombre))
  })

  it('HU-40 CA4: los trabajos son blandos; con un número impar se suma una página de relleno, numerada', () => {
    const paginas = armarPaginas([unTrabajo(), unTrabajo(), unTrabajo()])

    expect(paginas.map((p) => p.tipo))
      .toEqual(['portada', 'guarda', 'trabajo', 'trabajo', 'trabajo', 'relleno', 'guarda', 'contraportada'])
    expect(paginas.filter((p) => !esDura(p)).map((p) => p.tipo)).toEqual(['trabajo', 'trabajo', 'trabajo', 'relleno'])
    expect(paginas[5]).toEqual({ tipo: 'relleno', folio: 4 })
  })
})

describe('composicionDe', () => {
  it('HU-41 CA3: en automática, antes y después gana; si no, según la cantidad de fotos y si hay descripción', () => {
    expect(composicionDe(unTrabajo({ fotos: [foto('principal'), foto('antes'), foto('despues')] }))).toBe('antes_despues')
    expect(composicionDe(unTrabajo({ fotos: [foto('principal'), foto('extra', '/a'), foto('extra', '/b')] })))
      .toBe('detalles')
    expect(composicionDe(unTrabajo({ fotos: [foto('principal')], descripcion: 'Con textura' }))).toBe('superior')
    expect(composicionDe(unTrabajo({ fotos: [foto('principal')], descripcion: null }))).toBe('completa')
  })

  it('HU-41 CA3: la que eligió el admin se respeta, salvo que le falten fotos (queda la foto completa)', () => {
    const conAntesYDespues = [foto('principal'), foto('antes'), foto('despues')]
    expect(composicionDe(unTrabajo({ composicion: 'superior', fotos: conAntesYDespues }))).toBe('superior')
    expect(composicionDe(unTrabajo({ composicion: 'completa', descripcion: 'Algo' }))).toBe('completa')
    expect(composicionDe(unTrabajo({ composicion: 'detalles', fotos: [foto('principal')] }))).toBe('completa')
    expect(composicionDe(unTrabajo({ composicion: 'antes_despues', fotos: [foto('principal'), foto('antes')] })))
      .toBe('completa')
  })
})

describe('fotoDePortada', () => {
  it('es la elegida; si no hay, la principal del primer destacado; si no hay destacados, la del primero', () => {
    const primero = unTrabajo({ fotos: [foto('principal', '/primero')] })
    const destacado = unTrabajo({ destacado: true, fotos: [foto('principal', '/destacado')] })

    expect(fotoDePortada('/elegida', [primero, destacado])).toMatchObject({ url: '/elegida', encuadreX: 50, encuadreY: 50 })
    expect(fotoDePortada(null, [primero, destacado])?.url).toBe('/destacado')
    expect(fotoDePortada(null, [primero])?.url).toBe('/primero')
    expect(fotoDePortada(null, [])).toBeNull()
  })

  it('HU-45 CA4: la foto de un trabajo va con su encuadre', () => {
    const conEncuadre = unTrabajo({ fotos: [{ ...foto('principal', '/p'), encuadreX: 15, encuadreY: 20 }] })
    expect(fotoDePortada(null, [conEncuadre])).toMatchObject({ encuadreX: 15, encuadreY: 20 })
  })
})

describe('etiquetaDePagina', () => {
  it('HU-40 CA5: dice la página actual y el total, con portada y contraportada por su nombre', () => {
    expect(etiquetaDePagina(0, 8, true)).toBe('Portada')
    expect(etiquetaDePagina(1, 8, true)).toBe('Páginas 2 y 3 de 8')
    expect(etiquetaDePagina(3, 8, false)).toBe('Página 4 de 8')
    expect(etiquetaDePagina(7, 8, true)).toBe('Contraportada')
  })
})
