// Formatos para mostrar: el back manda números y el front decide cómo se leen (HU-01 CA1).

const miles = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 0 })

// 8000 → "$ 8.000"
export function formatearPrecio(pesos: number): string {
  return `$ ${miles.format(pesos)}`
}

const compacto = new Intl.NumberFormat('es-AR', { notation: 'compact', maximumFractionDigits: 1 })
const unDecimal = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 2 })

// 150000 → "150 mil", para los ejes de los gráficos.
export function formatearCompacto(numero: number): string {
  return compacto.format(numero)
}

// 6.7 → "6,7 %"; null (no hay con qué calcularlo) → "—"
export function formatearPorcentaje(numero: number | null): string {
  return numero === null ? '—' : `${unDecimal.format(numero)} %`
}

// 45 → "45 min", 60 → "1 h", 75 → "1 h 15 min"
export function formatearDuracion(minutos: number): string {
  const horas = Math.floor(minutos / 60)
  const resto = minutos % 60
  if (horas === 0) {
    return `${resto} min`
  }
  if (resto === 0) {
    return `${horas} h`
  }
  return `${horas} h ${resto} min`
}

// Link para escribirle al local por WhatsApp. El número viene en formato internacional (+5493534000000);
// wa.me lo quiere solo con dígitos. Con mensaje, el chat se abre con ese texto ya escrito, sin mandarlo.
export function linkDeWhatsApp(numero: string, mensaje?: string): string {
  const link = `https://wa.me/${numero.replace(/\D/g, '')}`
  return mensaje ? `${link}?text=${encodeURIComponent(mensaje)}` : link
}
