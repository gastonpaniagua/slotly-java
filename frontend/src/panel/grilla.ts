import type { FranjaDeAgenda, TurnoDeAgenda } from '../api/tipos'
import { algunMensajeFallo, itemsDelDia, TODO_EL_DIA } from './agenda'

// Las cuentas de la grilla del día (HU-59): a qué altura va cada hora. Las horas son del local y vienen así de la API.

// Cuánto mide un minuto. Un turno de media hora queda de 48 px: se lee en dos renglones y se toca bien.
const PX_POR_MINUTO = 1.6
// Un hueco largo en el que no trabaja nadie (la siesta) se achica a una banda: si no, habría que bajar por una hoja vacía.
const PAUSA_LARGA = 45
const ALTO_DE_LA_PAUSA = 44
// Lo más bajo que se dibuja un turno, por corto que sea.
const ALTO_MINIMO = 22

type Tramo = { desde: number; hasta: number; arriba: number; alto: number; esPausa: boolean }
export type Grilla = { tramos: Tramo[]; alto: number; horas: number[] }

// "16:30" → 990
export function aMinutos(hora: string): number {
  return Number(hora.slice(0, 2)) * 60 + Number(hora.slice(3, 5))
}

// 990 → "16:30"
export function aHora(minutos: number): string {
  return `${String(Math.floor(minutos / 60)).padStart(2, '0')}:${String(minutos % 60).padStart(2, '0')}`
}

// "2026-11-17T23:50" + 20 → "2026-11-18T00:10". En UTC, como fechas.ts: la zona del navegador no corre la hora.
export function sumarMinutos(fechaHora: string, minutos: number): string {
  return new Date(Date.parse(`${fechaHora}:00Z`) + minutos * 60_000).toISOString().slice(0, 16)
}

// Las horas que hay que mostrar: las de trabajo de esos profesionales y las de los turnos cargados afuera de ellas.
// null: nadie trabaja ni tiene turnos.
export function armarGrilla(
  fecha: string,
  profesionales: string[],
  franjas: FranjaDeAgenda[],
  turnos: TurnoDeAgenda[],
): Grilla | null {
  const items = profesionales.flatMap((id) => itemsDelDia(fecha, id, [], turnos))
  const ocupadas = [
    ...franjas.filter((f) => f.fecha === fecha && profesionales.includes(f.profesionalId)),
    ...items.filter((i) => i.tipo === 'turno'),
  ].map((i) => [aMinutos(i.desde), aMinutos(i.hasta)])
  if (ocupadas.length === 0) {
    return null
  }
  // Un bloqueo fuera del horario también se tiene que ver, para poder quitarlo. Los que siguen de un día a otro no:
  // mostrarían la noche entera.
  for (const item of items) {
    const [desde, hasta] = [aMinutos(item.desde), aMinutos(item.hasta)]
    if (item.tipo === 'bloqueo' && item.desde !== TODO_EL_DIA.desde && item.hasta !== TODO_EL_DIA.hasta
      && ocupadas.every(([d, h]) => hasta <= d || desde >= h)) {
      ocupadas.push([desde, hasta])
    }
  }
  ocupadas.sort((a, b) => a[0] - b[0])

  const inicio = Math.floor(ocupadas[0][0] / 60) * 60
  const fin = Math.ceil(Math.max(...ocupadas.map(([, hasta]) => hasta)) / 60) * 60
  const tramos: Tramo[] = []
  let alto = 0
  const sumar = (desde: number, hasta: number, esPausa: boolean) => {
    if (hasta > desde) {
      const mide = esPausa ? ALTO_DE_LA_PAUSA : (hasta - desde) * PX_POR_MINUTO
      tramos.push({ desde, hasta, arriba: alto, alto: mide, esPausa })
      alto += mide
    }
  }
  let desde = inicio
  let cubierto = inicio
  for (const [d, h] of ocupadas) {
    if (d - cubierto >= PAUSA_LARGA && cubierto > inicio) {
      sumar(desde, cubierto, false)
      sumar(cubierto, d, true)
      desde = d
    }
    cubierto = Math.max(cubierto, h)
  }
  sumar(desde, fin, false)

  // Una línea por hora. Ni adentro de una pausa achicada ni donde empieza: quedarían dos pegadas.
  const horas: number[] = []
  for (let hora = inicio; hora <= fin; hora += 60) {
    if (!tramos.some((t) => t.esPausa && hora >= t.desde && hora < t.hasta)) {
      horas.push(hora)
    }
  }
  return { tramos, alto, horas }
}

// A qué altura va esa hora. Lo que cae afuera de la grilla queda en el borde.
export function alturaDe(grilla: Grilla, minutos: number): number {
  for (const tramo of grilla.tramos) {
    if (minutos <= tramo.hasta) {
      return tramo.arriba + Math.max(0, (minutos - tramo.desde) / (tramo.hasta - tramo.desde)) * tramo.alto
    }
  }
  return grilla.alto
}

export function lugarDe(grilla: Grilla, desde: string, hasta: string): { top: number; height: number } {
  const top = alturaDe(grilla, aMinutos(desde))
  // 2 px menos: el aire entre un turno y el que sigue.
  return { top, height: Math.max(alturaDe(grilla, aMinutos(hasta)) - top - 2, ALTO_MINIMO) }
}

// La hora que se tocó, al cuarto de hora de antes: "16:30".
export function horaEnLaAltura(grilla: Grilla, altura: number): string {
  const tramo = grilla.tramos.find((t) => altura < t.arriba + t.alto) ?? grilla.tramos[grilla.tramos.length - 1]
  const minutos = tramo.desde + ((altura - tramo.arriba) / tramo.alto) * (tramo.hasta - tramo.desde)
  return aHora(Math.min(Math.max(0, Math.floor(minutos / 15) * 15), 23 * 60 + 45))
}

// Las horas en que ese profesional no trabaja, para sombrearlas. Las pausas achicadas no: ya tienen su banda.
export function horasLibres(grilla: Grilla, franjas: FranjaDeAgenda[]): { desde: string; hasta: string }[] {
  const libres: { desde: string; hasta: string }[] = []
  for (const tramo of grilla.tramos.filter((t) => !t.esPausa)) {
    let desde = tramo.desde
    for (const franja of franjas) {
      const [d, h] = [aMinutos(franja.desde), aMinutos(franja.hasta)]
      if (h <= desde || d >= tramo.hasta) {
        continue
      }
      if (d > desde) {
        libres.push({ desde: aHora(desde), hasta: aHora(d) })
      }
      desde = h
    }
    if (desde < tramo.hasta) {
      libres.push({ desde: aHora(desde), hasta: aHora(tramo.hasta) })
    }
  }
  return libres
}

// En qué anda un turno a esta hora: de eso dependen su color y lo que dice.
export type Situacion = 'bloqueo' | 'vino' | 'no-vino' | 'ahora' | 'sin-marcar' | 'por-venir'

export function situacionDe(turno: TurnoDeAgenda, ahora: string): Situacion {
  if (turno.tipo === 'bloqueo') {
    return 'bloqueo'
  }
  if (turno.estado !== 'confirmado') {
    return turno.estado === 'ausente' ? 'no-vino' : 'vino'
  }
  return turno.fin <= ahora ? 'sin-marcar' : turno.inicio <= ahora ? 'ahora' : 'por-venir'
}

export const TEXTO_DE_LA_SITUACION: Record<Situacion, string> = {
  bloqueo: '', vino: 'Vino', 'no-vino': 'No vino', ahora: 'Ahora', 'sin-marcar': 'Sin marcar', 'por-venir': '',
}

// HU-39 CA2: un mensaje no le llegó y todavía se está a tiempo de llamarlo.
export function hayQueLlamar(turno: TurnoDeAgenda, ahora: string): boolean {
  return algunMensajeFallo(turno.mensajes) && ['por-venir', 'ahora'].includes(situacionDe(turno, ahora))
}

export function cuantosTurnos(cantidad: number): string {
  return cantidad === 0 ? 'Sin turnos' : cantidad === 1 ? '1 turno' : `${cantidad} turnos`
}
