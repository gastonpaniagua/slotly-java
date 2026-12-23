import { describe, expect, it } from 'vitest'

import { diferenciaEnPuntos, marcasDelEje, nivelDeDemanda, variacion } from './calculos'

describe('cálculos del dashboard', () => {
  it.each([
    [0, [0, 1]],
    [3, [0, 1, 2, 3]],
    [7, [0, 2, 4, 6, 8]],
    [87000, [0, 50000, 100000]],
  ])('el eje para un máximo de %i usa números redondos y lo cubre', (maximo, marcas) => {
    expect(marcasDelEje(maximo)).toEqual(marcas)
  })

  it('la variación lleva signo, y no existe si antes no había nada', () => {
    expect(variacion(112, 100)).toBe('+12 %')
    expect(variacion(95, 100)).toBe('−5 %')
    expect(variacion(100, 100)).toBe('Igual')
    expect(variacion(100, 0)).toBeNull()
    expect(variacion(null, 100)).toBeNull()
  })

  it('entre porcentajes, la diferencia va en puntos', () => {
    expect(diferenciaEnPuntos(15, 10)).toBe('+5 puntos')
    expect(diferenciaEnPuntos(6.7, 8)).toBe('−1,3 puntos')
  })

  it('la hora con más turnos es la más oscura y una con pocos igual se distingue de una vacía', () => {
    expect(nivelDeDemanda(0, 40)).toBe(0)
    expect(nivelDeDemanda(1, 40)).toBe(1)
    expect(nivelDeDemanda(40, 40)).toBe(5)
  })
})
