import type { FotoDelTrabajo, TrabajoDelLookbook } from '../api/tipos'

// Qué páginas tiene la revista y en qué orden (HU-40, D12).
//
// page-flip dibuja cada hoja según su página y la de al lado: si una tapa dura queda espalda con espalda con una hoja
// blanda, la hoja gira rígida. Por eso:
// - después de la portada va una guarda (el interior de la tapa, dura) y antes de la contraportada, otra;
// - las páginas del medio tienen que ser pares, así cada hoja blanda tiene otra blanda atrás: con un número impar de
//   trabajos se suma una página de relleno.
// Así la portada abre sola a la derecha, las hojas del medio van de a dos y la contraportada cierra sola a la izquierda.

export type Composicion = 'completa' | 'superior' | 'detalles' | 'antes_despues'

export type Pagina =
  | { tipo: 'portada' }
  | { tipo: 'guarda'; lado: 'inicio' | 'fin' }
  | { tipo: 'trabajo'; trabajo: TrabajoDelLookbook; composicion: Composicion; folio: number }
  | { tipo: 'relleno'; folio: number }
  | { tipo: 'contraportada' }

export function armarPaginas(trabajos: TrabajoDelLookbook[]): Pagina[] {
  const interiores: Pagina[] = trabajos.map((trabajo, i) => (
    { tipo: 'trabajo', trabajo, composicion: composicionDe(trabajo), folio: i + 1 }
  ))
  if (interiores.length % 2 === 1) {
    interiores.push({ tipo: 'relleno', folio: interiores.length + 1 })
  }
  return [
    { tipo: 'portada' },
    { tipo: 'guarda', lado: 'inicio' },
    ...interiores,
    { tipo: 'guarda', lado: 'fin' },
    { tipo: 'contraportada' },
  ]
}

// Las páginas de tapa son duras; las del medio, blandas (data-density de page-flip).
export function esDura(pagina: Pagina): boolean {
  return pagina.tipo === 'portada' || pagina.tipo === 'guarda' || pagina.tipo === 'contraportada'
}

export function fotoConPapel(trabajo: TrabajoDelLookbook, papel: FotoDelTrabajo['papel']): FotoDelTrabajo | undefined {
  return trabajo.fotos.find((foto) => foto.papel === papel)
}

// La composición que eligió el local; "automática" se decide por lo que tiene el trabajo. Si la elegida necesita
// fotos que no están (por ejemplo, "detalles" con una sola foto), se usa la foto completa: nunca queda un hueco.
export function composicionDe(trabajo: TrabajoDelLookbook): Composicion {
  const tieneAntesYDespues = !!fotoConPapel(trabajo, 'antes') && !!fotoConPapel(trabajo, 'despues')
  switch (trabajo.composicion) {
    case 'antes_despues':
      return tieneAntesYDespues ? 'antes_despues' : 'completa'
    case 'detalles':
      return trabajo.fotos.length >= 2 ? 'detalles' : 'completa'
    case 'completa':
    case 'superior':
      return trabajo.composicion
    default:
      if (tieneAntesYDespues) {
        return 'antes_despues'
      }
      if (trabajo.fotos.length >= 3) {
        return 'detalles'
      }
      return trabajo.descripcion ? 'superior' : 'completa'
  }
}

// La foto de la portada: la que eligió el local o, si no eligió, la principal del primer destacado (o del primero).
// La foto elegida para la portada va centrada; la de un trabajo, con su encuadre (HU-45 CA4).
export function fotoDePortada(portadaUrl: string | null, trabajos: TrabajoDelLookbook[]): FotoDelTrabajo | null {
  if (portadaUrl) {
    return { url: portadaUrl, papel: 'principal', encuadreX: 50, encuadreY: 50, textoAlternativo: null }
  }
  const elegido = trabajos.find((trabajo) => trabajo.destacado) ?? trabajos[0]
  return elegido ? (fotoConPapel(elegido, 'principal') ?? null) : null
}

// Cómo está la revista a doble página: cerrada se ve una sola tapa, que va centrada (revista.css la corre).
export type Postura = 'portada' | 'abierta' | 'contraportada'

export function posturaDe(indice: number, total: number): Postura {
  return indice <= 0 ? 'portada' : indice >= total - 1 ? 'contraportada' : 'abierta'
}

// Si una página está a la vista. A doble página, page-flip avisa la de la izquierda; las dos tapas van solas.
export function aLaVista(pagina: number, indice: number, total: number, dosPaginas: boolean): boolean {
  return pagina === indice || (dosPaginas && posturaDe(indice, total) === 'abierta' && pagina === indice + 1)
}

// El contador de páginas. En dos páginas, page-flip avisa la de la izquierda.
export function etiquetaDePagina(indice: number, total: number, dosPaginas: boolean): string {
  if (indice <= 0) {
    return 'Portada'
  }
  if (indice >= total - 1) {
    return 'Contraportada'
  }
  if (dosPaginas && indice + 1 < total - 1) {
    return `Páginas ${indice + 1} y ${indice + 2} de ${total}`
  }
  return `Página ${indice + 1} de ${total}`
}

// El mismo contador para el ancho del celular.
export function etiquetaCorta(indice: number, total: number): string {
  return indice <= 0 ? 'Portada' : `${indice + 1} de ${total}`
}
