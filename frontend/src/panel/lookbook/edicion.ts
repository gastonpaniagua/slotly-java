import type { FotoAdmin } from '../../api/tipos'

// Una foto mientras se edita el trabajo: ya subida (url) o preparada en el navegador y todavía sin subir (archivo).
// La vista previa es la URL de la API o, si no se subió, la foto achicada como data: (la CSP no deja blob:).
export type FotoEnEdicion = {
  clave: string
  url: string | null
  archivo: File | null
  vista: string
  papel: FotoAdmin['papel']
  encuadreX: number
  encuadreY: number
  textoAlternativo: string
}

export function fotoGuardada(foto: FotoAdmin): FotoEnEdicion {
  return {
    clave: foto.url,
    url: foto.url,
    archivo: null,
    vista: foto.url,
    papel: foto.papel,
    encuadreX: foto.encuadreX,
    encuadreY: foto.encuadreY,
    textoAlternativo: foto.textoAlternativo ?? '',
  }
}

// El orden nuevo: el trabajo de "desde" pasa al lugar "hasta" y el resto se corre.
export function moverEnLaLista<T>(lista: T[], desde: number, hasta: number): T[] {
  const copia = [...lista]
  const [movido] = copia.splice(desde, 1)
  copia.splice(hasta, 0, movido)
  return copia
}
