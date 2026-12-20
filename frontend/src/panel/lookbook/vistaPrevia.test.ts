import { describe, expect, it } from 'vitest'

import type { ProfesionalAdmin, ServicioAdmin, TrabajoAdmin } from '../../api/tipos'
import { avisosDeColor } from '../../lookbook/estilos'
import { moverEnLaLista } from './edicion'
import { trabajosDeLaRevista } from './vistaPrevia'

const foto = (url: string, papel: 'principal' | 'antes' | 'despues' | 'extra') =>
  ({ url, papel, encuadreX: 50, encuadreY: 50, textoAlternativo: null })

function unTrabajo(datos: Partial<TrabajoAdmin>): TrabajoAdmin {
  return {
    id: 't', nombre: 'Mid fade', descripcion: null, categoriaId: 'c', profesionalId: 'ana', servicioId: 'corte',
    composicion: 'automatica', orden: 1, publicado: true, destacado: false, demo: false, fotos: [foto('/p', 'principal')], ...datos,
  }
}
const CORTE = { id: 'corte', nombre: 'Corte', precio: 8000, duracionMin: 30, activo: true } as ServicioAdmin
const ANA = { id: 'ana', nombre: 'Ana', activo: true } as ProfesionalAdmin

describe('Vista previa del panel', () => {
  it('HU-46 CA3: como la API pública, solo los publicados con foto principal, con los nombres y las fotos ordenadas', () => {
    const trabajos = trabajosDeLaRevista([
      unTrabajo({ fotos: [foto('/e', 'extra'), foto('/d', 'despues'), foto('/p', 'principal'), foto('/a', 'antes')] }),
      unTrabajo({ id: 'oculto', publicado: false }),
      unTrabajo({ id: 'sin-principal', fotos: [foto('/e', 'extra')] }),
    ], [{ id: 'c', nombre: 'Degradés', trabajos: 1 }], [CORTE], [ANA])

    expect(trabajos).toHaveLength(1)
    expect(trabajos[0]).toMatchObject({
      categoria: 'Degradés', profesional: 'Ana', servicio: { id: 'corte', nombre: 'Corte', precio: 8000, duracionMin: 30 },
    })
    expect(trabajos[0].fotos.map((f) => f.url)).toEqual(['/p', '/a', '/d', '/e'])
  })

  it('HU-46 CA3: un servicio o profesional inactivo no se muestra (tampoco en la web)', () => {
    const [trabajo] = trabajosDeLaRevista([unTrabajo({})], [], [{ ...CORTE, activo: false }], [{ ...ANA, activo: false }])

    expect(trabajo).toMatchObject({ categoria: null, profesional: null, servicio: null })
  })
})

describe('Avisos de color', () => {
  it('HU-46 CA2: sin colores propios no avisa; avisa si el texto no se lee sobre el fondo, comparando con el del estilo', () => {
    const revista = { estilo: 'minimal_light' as const, colorPrincipal: null, colorFondo: null, colorTexto: null }

    expect(avisosDeColor(revista)).toEqual([])
    expect(avisosDeColor({ ...revista, colorTexto: '#dddddd' })).toHaveLength(1)
    expect(avisosDeColor({ ...revista, colorFondo: '#111111' })).toHaveLength(1)
    expect(avisosDeColor({ ...revista, colorFondo: '#111111', colorTexto: '#ffffff' })).toEqual([])
  })

  it('HU-46 CA2: avisa si el color principal no deja leer el texto de los botones', () => {
    expect(avisosDeColor({ estilo: 'urban_dark', colorPrincipal: '#777777', colorFondo: null, colorTexto: null }))
      .toEqual(['Con el color principal, el texto de los botones va a costar leerse.'])
  })
})

describe('Orden de la lista', () => {
  it('HU-44 CA3: mueve un elemento a otro lugar y corre el resto', () => {
    expect(moverEnLaLista(['a', 'b', 'c', 'd'], 0, 2)).toEqual(['b', 'c', 'a', 'd'])
    expect(moverEnLaLista(['a', 'b', 'c', 'd'], 3, 1)).toEqual(['a', 'd', 'b', 'c'])
  })
})
