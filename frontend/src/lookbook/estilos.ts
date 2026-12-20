import type { Lookbook } from '../api/tipos'
import { avisoDeContraste, relacionDeContraste, variablesDeAcento } from '../acento'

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

// Los colores de fábrica de cada estilo (los mismos de revista.css), para el panel: el aviso de contraste compara
// con estos cuando el local cambia solo uno de los dos.
export const ESTILOS: Record<Estilo, { nombre: string; descripcion: string; papel: string; tinta: string; principal: string }> = {
  urban_dark: {
    nombre: 'Urban Dark', descripcion: 'Negro, letras altas y un acento dorado.',
    papel: '#141416', tinta: '#f4f4f5', principal: '#f5c542',
  },
  minimal_light: {
    nombre: 'Minimal Light', descripcion: 'Claro, aireado, con una tipografía fina.',
    papel: '#fbfaf7', tinta: '#1c1c1c', principal: '#1c1c1c',
  },
  classic_barber: {
    nombre: 'Classic Barber', descripcion: 'Papel crema, azul y el rojo de la barbería clásica.',
    papel: '#f3ead8', tinta: '#2a1d14', principal: '#9b2226',
  },
}

// HU-46 CA2: si con los colores elegidos algo no se lee (contraste AA, 4,5:1), se avisa mientras se eligen.
export function avisosDeColor(revista: Pick<Lookbook, 'estilo' | 'colorPrincipal' | 'colorFondo' | 'colorTexto'>): string[] {
  const avisos: string[] = []
  const color = (valor: string | null) => (valor && /^#[0-9a-fA-F]{6}$/.test(valor) ? valor : null)
  const deFabrica = ESTILOS[revista.estilo]
  const principal = color(revista.colorPrincipal)
  if (principal && avisoDeContraste(principal)) {
    avisos.push('Con el color principal, el texto de los botones va a costar leerse.')
  }
  const fondo = color(revista.colorFondo) ?? deFabrica.papel
  const texto = color(revista.colorTexto) ?? deFabrica.tinta
  if ((color(revista.colorFondo) || color(revista.colorTexto)) && relacionDeContraste(fondo, texto) < 4.5) {
    avisos.push('El texto y el fondo de las páginas se parecen mucho: va a costar leer los trabajos.')
  }
  return avisos
}
