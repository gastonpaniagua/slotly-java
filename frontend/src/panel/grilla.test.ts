import { describe, expect, it } from 'vitest'

import type { FranjaDeAgenda } from '../api/tipos'
import { unTurno } from '../test/datos'
import { alturaDe, armarGrilla, hayQueLlamar, horaEnLaAltura, horasLibres, lugarDe, situacionDe, sumarMinutos, type Grilla } from './grilla'

const DIA = '2026-11-17'
const franja = (profesionalId: string, desde: string, hasta: string): FranjaDeAgenda => ({ profesionalId, fecha: DIA, desde, hasta })
const PARTIDO = [franja('ana', '10:00', '13:00'), franja('ana', '16:00', '20:00')]

function grillaDe(franjas: FranjaDeAgenda[], turnos = [] as ReturnType<typeof unTurno>[], quienes = ['ana']): Grilla {
  const grilla = armarGrilla(DIA, quienes, franjas, turnos)
  expect(grilla).not.toBeNull()
  return grilla as Grilla
}

const tramosDe = (grilla: Grilla) => grilla.tramos.map((t) => [t.desde / 60, t.hasta / 60, t.esPausa])

describe('armarGrilla (HU-59 CA1)', () => {
  it('va de la primera a la última hora de trabajo y achica la pausa de todos', () => {
    const grilla = grillaDe(PARTIDO)

    expect(tramosDe(grilla)).toEqual([[10, 13, false], [13, 16, true], [16, 20, false]])
    // Sin la línea de las 13, 14 y 15: la pausa es una banda.
    expect(grilla.horas.map((h) => h / 60)).toEqual([10, 11, 12, 16, 17, 18, 19, 20])
    expect(grilla.alto).toBe(3 * 96 + 44 + 4 * 96)
  })

  it('si otro trabaja en la pausa, no la achica', () => {
    expect(tramosDe(grillaDe([...PARTIDO, franja('bruno', '10:00', '20:00')], [], ['ana', 'bruno']))).toEqual([[10, 20, false]])
  })

  it('un turno fuera del horario agranda la grilla, y uno en la pausa la corta', () => {
    const tarde = unTurno({ inicio: `${DIA}T20:30`, fin: `${DIA}T21:15` })
    const enLaPausa = unTurno({ inicio: `${DIA}T14:00`, fin: `${DIA}T14:30` })

    expect(tramosDe(grillaDe(PARTIDO, [tarde, enLaPausa]))).toEqual(
      [[10, 13, false], [13, 14, true], [14, 14.5, false], [14.5, 16, true], [16, 22, false]])
  })

  it('un bloqueo fuera del horario se ve; uno de varios días no estira el día a la noche', () => {
    const suelto = unTurno({ tipo: 'bloqueo', inicio: `${DIA}T08:30`, fin: `${DIA}T09:00` })
    const vacaciones = unTurno({ tipo: 'bloqueo', inicio: '2026-11-15T00:00', fin: '2026-11-19T00:00' })
    const hastaTemprano = unTurno({ tipo: 'bloqueo', inicio: '2026-11-16T15:00', fin: `${DIA}T09:00` })

    expect(grillaDe(PARTIDO, [suelto]).tramos[0].desde).toBe(8 * 60)
    expect(grillaDe(PARTIDO, [vacaciones, hastaTemprano]).tramos[0].desde).toBe(10 * 60)
  })

  it('sin horario ni turnos no hay grilla', () => {
    expect(armarGrilla(DIA, ['ana'], [], [])).toBeNull()
    expect(armarGrilla(DIA, ['ana'], [franja('bruno', '10:00', '13:00')], [])).toBeNull()
  })
})

describe('lugares en la grilla', () => {
  const grilla = grillaDe(PARTIDO)

  it('cada turno va a la altura de su hora, antes y después de la pausa', () => {
    expect(lugarDe(grilla, '11:00', '11:30')).toEqual({ top: 96, height: 46 })
    expect(lugarDe(grilla, '16:00', '17:00')).toEqual({ top: 332, height: 94 })
  })

  it('un turno muy corto igual se puede leer, y lo que queda afuera va al borde', () => {
    expect(lugarDe(grilla, '11:00', '11:05').height).toBe(22)
    expect(alturaDe(grilla, 0)).toBe(0)
    expect(alturaDe(grilla, 24 * 60)).toBe(grilla.alto)
  })

  it('al tocar un hueco da la hora, al cuarto de hora de antes', () => {
    expect(horaEnLaAltura(grilla, 0)).toBe('10:00')
    expect(horaEnLaAltura(grilla, 96 + 30)).toBe('11:15')
    expect(horaEnLaAltura(grilla, 332 + 50)).toBe('16:30')
    expect(horaEnLaAltura(grilla, grilla.alto)).toBe('20:00')
  })

  it('marca las horas en que ese profesional no trabaja', () => {
    const deLosDos = grillaDe([...PARTIDO, franja('bruno', '09:00', '14:00')], [], ['ana', 'bruno'])

    expect(horasLibres(deLosDos, PARTIDO)).toEqual([{ desde: '09:00', hasta: '10:00' }, { desde: '13:00', hasta: '14:00' }])
    expect(horasLibres(deLosDos, [])).toEqual([{ desde: '09:00', hasta: '14:00' }, { desde: '16:00', hasta: '20:00' }])
    expect(horasLibres(grilla, PARTIDO)).toEqual([])
  })
})

describe('situacionDe', () => {
  const turno = unTurno({ inicio: `${DIA}T10:00`, fin: `${DIA}T10:30` })

  it('depende de la hora y de si ya se marcó', () => {
    expect(situacionDe(turno, `${DIA}T09:59`)).toBe('por-venir')
    expect(situacionDe(turno, `${DIA}T10:00`)).toBe('ahora')
    expect(situacionDe(turno, `${DIA}T10:30`)).toBe('sin-marcar')
    expect(situacionDe({ ...turno, estado: 'completado' }, `${DIA}T10:30`)).toBe('vino')
    expect(situacionDe({ ...turno, estado: 'ausente' }, `${DIA}T10:30`)).toBe('no-vino')
    expect(situacionDe({ ...turno, tipo: 'bloqueo' }, `${DIA}T10:30`)).toBe('bloqueo')
  })

  it('HU-39 CA2: hay que llamar si un mensaje no llegó y el turno no terminó', () => {
    const conFallo = { ...turno, mensajes: [{ tipo: 'recordatorio', estado: 'fallido' }] }

    expect(hayQueLlamar(conFallo, `${DIA}T09:00`)).toBe(true)
    expect(hayQueLlamar(conFallo, `${DIA}T11:00`)).toBe(false)
    expect(hayQueLlamar(turno, `${DIA}T09:00`)).toBe(false)
  })
})

it('sumarMinutos pasa de día sin importar la zona del navegador', () => {
  expect(sumarMinutos('2026-11-17T23:50', 20)).toBe('2026-11-18T00:10')
})
