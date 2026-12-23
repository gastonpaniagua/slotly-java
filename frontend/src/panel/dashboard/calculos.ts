// Cuentas de dibujo del dashboard. Las del negocio las hace la API.

// Las marcas del eje, de 0 al primer número redondo que cubre el máximo: 4 → 0, 1, 2, 3, 4 · 87000 → 0, 50000, 100000.
export function marcasDelEje(maximo: number): number[] {
  const bruto = Math.max(maximo, 1) / 4
  const potencia = 10 ** Math.floor(Math.log10(bruto))
  const paso = Math.max(1, [1, 2, 5, 10].map((m) => m * potencia).find((p) => p >= bruto) ?? 10 * potencia)
  const cantidad = Math.max(1, Math.ceil(maximo / paso))
  return Array.from({ length: cantidad + 1 }, (_, i) => i * paso)
}

// Cuánto cambió, para leer al lado de un número: "+12 %", "−5 %", "Igual". null si antes no había nada que comparar.
export function variacion(actual: number | null, anterior: number | null): string | null {
  if (actual === null || anterior === null || anterior === 0) {
    return null
  }
  return conSigno(Math.round(((actual - anterior) / anterior) * 100), '%')
}

// Entre dos porcentajes la diferencia va en puntos: de 10 % a 15 % son 5 puntos, no "50 % más".
export function diferenciaEnPuntos(actual: number | null, anterior: number | null): string | null {
  return actual === null || anterior === null ? null : conSigno(Math.round((actual - anterior) * 10) / 10, 'puntos')
}

function conSigno(numero: number, unidad: string): string {
  if (numero === 0) {
    return 'Igual'
  }
  return `${numero > 0 ? '+' : '−'}${Math.abs(numero).toLocaleString('es-AR')} ${unidad}`
}

// Del 0 (nada) al 5 (la hora con más turnos), para el tono de cada celda del mapa de demanda.
export function nivelDeDemanda(turnos: number, maximo: number): number {
  return turnos === 0 ? 0 : Math.max(1, Math.ceil((turnos / maximo) * 5))
}
