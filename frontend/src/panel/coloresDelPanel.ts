import { aHex, aRgb, BLANCO, contraste, mezclar, NEGRO, variablesDeAcento, type Rgb } from '../acento'

// Los colores del panel (D16), derivados del color del panel o, si no eligió otro, del de la web. Pisan las variables
// de index.css en el marco del panel, así todas sus páginas los usan sin saber qué color es. Con cualquier color, el
// texto llega a contraste WCAG AA (4,5:1): lo controla coloresDelPanel.test.ts.

// Mezcla el color con negro o blanco, de a 2 %, hasta llegar al contraste pedido sobre todos los fondos.
function hasta(color: Rgb, hacia: Rgb, fondos: Rgb[], minimo: number): Rgb {
  let resultado = color
  for (let t = 0.02; t <= 1 && fondos.some((fondo) => contraste(resultado, fondo) < minimo); t += 0.02) {
    resultado = mezclar(color, hacia, t)
  }
  return resultado
}

// Un gris con una pizca del color, para que los fondos y los bordes acompañen sin competir.
const gris = (color: Rgb, base: string, pizca: number) => mezclar(aRgb(base), color, pizca)

function claro(hex: string | null): Record<string, string> {
  const delSitio = variablesDeAcento(hex)
  const color = aRgb(delSitio['--accent'])
  const fondo = gris(color, '#eceeed', 0.045)
  const textoSuave = '#4d5652'
  const tinte = hasta(mezclar(color, BLANCO, 0.77), BLANCO, [aRgb(textoSuave)], 4.5)
  const menu = hasta(color, NEGRO, [BLANCO], 13)
  const sobreElColor = aRgb(delSitio['--accent-contrast'])
  return {
    ...delSitio,
    '--color-bg': aHex(fondo),
    '--color-surface': '#ffffff',
    '--color-surface-muted': aHex(gris(color, '#eff1f0', 0.04)),
    '--color-text': '#171c1a',
    '--color-text-soft': textoSuave,
    '--color-text-muted': '#58615d',
    '--color-danger': '#a8201a',
    '--color-danger-tinte': '#fbdad6',
    '--color-danger-sobre-tinte': '#7f1510',
    '--color-pendiente-tinte': '#fbe1bd',
    '--color-pendiente-sobre-tinte': '#5f3a00',
    '--color-border': aHex(gris(color, '#dde1df', 0.06)),
    '--color-border-strong': '#aeb8b2',
    '--color-border-hover': '#7d8882',
    '--color-divider': aHex(gris(color, '#e6e9e7', 0.05)),
    '--color-skeleton': aHex(gris(color, '#dde1df', 0.06)),
    '--accent-tint': aHex(tinte),
    '--accent-ink': aHex(hasta(color, NEGRO, [BLANCO, fondo, tinte], 4.5)),
    '--focus-ring': aHex(hasta(color, NEGRO, [BLANCO, fondo, tinte], 4.5)),
    // El turno de ahora: el color del local con texto chico encima. El de los botones, más grande, no siempre alcanza.
    '--ahora-fondo': aHex(hasta(color, delSitio['--accent-contrast'] === '#ffffff' ? NEGRO : BLANCO, [sobreElColor], 4.5)),
    '--menu-fondo': aHex(menu),
    '--menu-texto': aHex(mezclar(BLANCO, menu, 0.2)),
    '--menu-realce': aHex(mezclar(menu, BLANCO, 0.12)),
    '--menu-activo': '#ffffff',
    '--menu-activo-texto': aHex(menu),
  }
}

function oscuro(hex: string | null): Record<string, string> {
  const delSitio = variablesDeAcento(hex)
  const color = aRgb(delSitio['--accent'])
  const tarjeta = gris(color, '#1a1e1d', 0.04)
  // Aclarado hasta que se lea sobre las tarjetas: sirve de relleno (con texto oscuro encima) y de texto.
  const acento = hasta(color, BLANCO, [tarjeta], 7.5)
  const textoSuave = '#b0bab5'
  return {
    ...delSitio,
    '--color-bg': aHex(gris(color, '#101312', 0.03)),
    '--color-surface': aHex(tarjeta),
    '--color-surface-muted': aHex(gris(color, '#242a27', 0.05)),
    '--color-text': '#eef1f0',
    '--color-text-soft': textoSuave,
    '--color-text-muted': '#a9b3ae',
    '--color-danger': '#ffb4a9',
    '--color-danger-tinte': '#4a201c',
    '--color-danger-sobre-tinte': '#ffdad5',
    '--color-pendiente-tinte': '#453110',
    '--color-pendiente-sobre-tinte': '#ffe0ae',
    '--color-border': aHex(gris(color, '#313835', 0.05)),
    '--color-border-strong': '#56605b',
    '--color-border-hover': '#7d8882',
    '--color-divider': aHex(gris(color, '#2b312e', 0.05)),
    '--color-skeleton': aHex(gris(color, '#313835', 0.05)),
    '--accent': aHex(acento),
    '--accent-contrast': '#101312',
    '--accent-hover': aHex(mezclar(acento, BLANCO, 0.15)),
    '--accent-ink': aHex(acento),
    '--accent-tint': aHex(hasta(mezclar(color, tarjeta, 0.5), NEGRO, [acento, aRgb(textoSuave)], 4.5)),
    '--accent-edge': aHex(acento),
    '--focus-ring': aHex(acento),
    '--ahora-fondo': aHex(acento),
    '--menu-fondo': '#0a0c0b',
    '--menu-texto': '#b6c0bb',
    '--menu-realce': '#1f2422',
    '--menu-activo': aHex(acento),
    '--menu-activo-texto': '#101312',
  }
}

export function variablesDelPanel(hex: string | null, enOscuro: boolean): Record<string, string> {
  return enOscuro ? oscuro(hex) : claro(hex)
}
