import { describe, expect, it } from 'vitest'

import type { DiaPublico } from '../api/tipos'
import { agruparHorarios, hayHorarios } from './agrupacion'

const PARTIDO = ['10:00-13:00', '16:00-20:00']

// Arma la semana con las franjas de los días que abren (0 domingo … 6 sábado).
function semana(dias: Record<number, string[]>): DiaPublico[] {
  return [0, 1, 2, 3, 4, 5, 6].map((diaSemana) => ({
    diaSemana,
    franjas: (dias[diaSemana] ?? []).map((f) => ({ desde: f.split('-')[0], hasta: f.split('-')[1] })),
  }))
}

const enTexto = (horarios: DiaPublico[]) => agruparHorarios(horarios).map((g) => `${g.dias}: ${g.horario}`)

describe('agruparHorarios', () => {
  it('junta los días seguidos con el mismo horario y deja aparte el cerrado', () => {
    expect(enTexto(semana({ 1: PARTIDO, 2: PARTIDO, 3: PARTIDO, 4: PARTIDO, 5: PARTIDO, 6: PARTIDO })))
      .toEqual(['Lunes a sábado: 10 a 13 y 16 a 20 h', 'Domingo: Cerrado'])
  })

  it('un horario distinto corta el grupo, y los días cerrados van juntos al final', () => {
    expect(enTexto(semana({ 2: ['09:30-18:00'], 3: ['09:30-18:00'], 5: ['09:30-18:00'], 6: ['09:00-14:00'] })))
      .toEqual([
        'Martes y miércoles: 9:30 a 18 h', 'Viernes: 9:30 a 18 h', 'Sábado: 9 a 14 h',
        'Lunes, jueves y domingo: Cerrado',
      ])
  })

  it('tres o más días cerrados seguidos también se acortan', () => {
    expect(enTexto(semana({ 4: PARTIDO, 5: PARTIDO, 6: PARTIDO })))
      .toEqual(['Jueves a sábado: 10 a 13 y 16 a 20 h', 'Lunes a miércoles y domingo: Cerrado'])
  })

  it('si abre toda la semana, no hay cerrados', () => {
    const todos = Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map((d) => [d, ['08:00-10:00', '11:00-12:00', '15:15-20:00']]))
    expect(enTexto(semana(todos))).toEqual(['Lunes a domingo: 8 a 10, 11 a 12 y 15:15 a 20 h'])
  })

  it('sin ningún día con franjas no hay horarios para mostrar', () => {
    expect(hayHorarios(semana({}))).toBe(false)
    expect(hayHorarios([])).toBe(false)
    expect(hayHorarios(semana({ 1: PARTIDO }))).toBe(true)
  })
})
