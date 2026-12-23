import type { DiaPublico } from '../api/tipos'

// Junta los días seguidos con el mismo horario: "Lunes a sábado, 10 a 13 y 16 a 20 h". Los cerrados van aparte, al
// final y en un solo renglón. Las horas ya vienen en la hora del local: acá solo se acortan (HU-02 CA2).

// diaSemana viene como en la base: 0 domingo … 6 sábado.
const NOMBRES = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado']

// En Argentina la semana se lee de lunes a domingo.
const ORDEN = [1, 2, 3, 4, 5, 6, 0]

export type GrupoDeHorario = { dias: string; horario: string; cerrado: boolean }

export function hayHorarios(horarios: DiaPublico[]): boolean {
  return horarios.some((dia) => dia.franjas.length > 0)
}

export function agruparHorarios(horarios: DiaPublico[]): GrupoDeHorario[] {
  const porDia = new Map(horarios.map((dia) => [dia.diaSemana, dia.franjas]))
  // Tramos de días seguidos (posiciones en ORDEN) con el mismo horario.
  const tramos: { horario: string; dias: number[] }[] = []
  ORDEN.forEach((dia) => {
    const horario = textoDeFranjas(porDia.get(dia) ?? [])
    const anterior = tramos.at(-1)
    if (anterior?.horario === horario) {
      anterior.dias.push(dia)
    } else {
      tramos.push({ horario, dias: [dia] })
    }
  })

  const grupos = tramos.filter((tramo) => tramo.horario !== '')
    .map((tramo) => ({ dias: textoDeDias([tramo.dias]), horario: tramo.horario, cerrado: false }))
  const cerrados = tramos.filter((tramo) => tramo.horario === '').map((tramo) => tramo.dias)
  if (cerrados.length > 0) {
    grupos.push({ dias: textoDeDias(cerrados), horario: 'Cerrado', cerrado: true })
  }
  return grupos
}

// Desde tres días seguidos, "lunes a miércoles"; menos, cada uno por su nombre: "lunes y martes".
function textoDeDias(tramos: number[][]): string {
  const partes = tramos.flatMap((dias) => (
    dias.length >= 3 ? [`${NOMBRES[dias[0]]} a ${NOMBRES[dias[dias.length - 1]]}`] : dias.map((dia) => NOMBRES[dia])
  ))
  const texto = enumerar(partes)
  return texto.charAt(0).toUpperCase() + texto.slice(1)
}

function textoDeFranjas(franjas: DiaPublico['franjas']): string {
  return franjas.length === 0
    ? ''
    : `${enumerar(franjas.map((franja) => `${hora(franja.desde)} a ${hora(franja.hasta)}`))} h`
}

// "09:00" → "9", "10:30" → "10:30".
function hora(texto: string): string {
  const [horas, minutos] = texto.split(':')
  return minutos === '00' ? String(Number(horas)) : `${Number(horas)}:${minutos}`
}

// ["a", "b", "c"] → "a, b y c"
function enumerar(partes: string[]): string {
  return partes.length < 2 ? partes.join('') : `${partes.slice(0, -1).join(', ')} y ${partes[partes.length - 1]}`
}
