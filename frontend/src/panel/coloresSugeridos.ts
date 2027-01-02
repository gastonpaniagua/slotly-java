// Los colores que se ofrecen al elegir el del local o el del panel. Son solo atajos: se puede elegir cualquier otro.
export const COLORES_SUGERIDOS = [
  { nombre: 'Verde', valor: '#2e7d32' },
  { nombre: 'Petróleo', valor: '#0f6e75' },
  { nombre: 'Azul', valor: '#1f4fa3' },
  { nombre: 'Violeta', valor: '#6a3fa0' },
  { nombre: 'Bordó', valor: '#8c2239' },
  { nombre: 'Ladrillo', valor: '#b4441f' },
  { nombre: 'Amarillo', valor: '#f5c542' },
  { nombre: 'Grafito', valor: '#1f2937' },
]

export const esUnColor = (valor: string) => /^#[0-9a-fA-F]{6}$/.test(valor)
