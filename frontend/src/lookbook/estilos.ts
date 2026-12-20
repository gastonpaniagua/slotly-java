import type { Lookbook } from '../api/tipos'
import { variablesDeAcento } from '../acento'

export type Estilo = Lookbook['estilo']

// La fuente de títulos de cada estilo (Google Fonts, ya permitido por la CSP). Se pide solo la del estilo que usa la
// revista y recién cuando se muestra: el resto de la home no la necesita.
const FUENTES: Record<Estilo, string> = {
  urban_dark: 'Anton',
  minimal_light: 'Cormorant+Garamond:wght@500;600',
  classic_barber: 'Playfair+Display:wght@600;700',
}

export function cargarFuente(estilo: Estilo): void {
  const id = `fuente-revista-${estilo}`
  if (document.getElementById(id)) {
    return
  }
  const link = document.createElement('link')
  link.id = id
  link.rel = 'stylesheet'
  link.href = `https://fonts.googleapis.com/css2?family=${FUENTES[estilo]}&display=swap`
  document.head.appendChild(link)
}

// Los colores que eligió el local pisan los del estilo. El texto de los botones sale del color principal con la misma
// cuenta de contraste que el acento de la home.
export function variablesDeColor(revista: Pick<Lookbook, 'colorPrincipal' | 'colorFondo' | 'colorTexto'>):
  Record<string, string> {
  const variables: Record<string, string> = {}
  if (revista.colorPrincipal) {
    variables['--rv-principal'] = revista.colorPrincipal
    variables['--rv-sobre-principal'] = variablesDeAcento(revista.colorPrincipal)['--accent-contrast']
  }
  if (revista.colorFondo) {
    variables['--rv-papel'] = revista.colorFondo
  }
  if (revista.colorTexto) {
    variables['--rv-tinta'] = revista.colorTexto
  }
  return variables
}
