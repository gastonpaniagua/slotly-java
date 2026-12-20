// Las fotos de los trabajos se preparan en el navegador antes de subirlas (HU-45 CA2 y CA3, D13).
//
// - El tipo se mira en los primeros bytes, no en el nombre: un .jpg que no es imagen se rechaza (la API lo vuelve a
//   mirar igual).
// - La foto se dibuja de nuevo en un canvas: lo que se sube son solo los píxeles, sin los datos ocultos de la cámara
//   (EXIF: ubicación, modelo, fecha). La orientación de la cámara se aplica antes, así la foto no queda acostada.
// - El lado mayor queda en 1600 px y se guarda en WebP bajando la calidad hasta pesar unos 300 KB. Si el navegador
//   no sabe guardar WebP (algunos Safari), se usa JPG.

export const LADO_MAYOR = 1600
export const PESO_IDEAL = 300 * 1024
export const PESO_MAXIMO = 500 * 1024
const CALIDADES = [0.85, 0.78, 0.7, 0.6, 0.5, 0.4]

export type FotoPreparada = { archivo: File; vistaPrevia: string; ancho: number; alto: number }
export type ResultadoFoto = { estado: 'ok'; foto: FotoPreparada } | { estado: 'error'; mensaje: string }

type Tipo = 'jpeg' | 'png' | 'webp' | 'heic'

// Lo que dicen los primeros bytes del archivo.
export function tipoPorContenido(bytes: Uint8Array): Tipo | null {
  const empieza = (desde: number, ...valores: number[]) => valores.every((v, i) => bytes[desde + i] === v)
  if (empieza(0, 0xff, 0xd8, 0xff)) {
    return 'jpeg'
  }
  if (empieza(0, 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) {
    return 'png'
  }
  if (empieza(0, 0x52, 0x49, 0x46, 0x46) && empieza(8, 0x57, 0x45, 0x42, 0x50)) {
    return 'webp'
  }
  // "ftyp" + heic/heix/mif1: las fotos del iPhone cuando el navegador no las convierte solo.
  const marca = String.fromCharCode(...bytes.slice(8, 12))
  if (empieza(4, 0x66, 0x74, 0x79, 0x70) && ['heic', 'heix', 'mif1', 'msf1'].includes(marca)) {
    return 'heic'
  }
  return null
}

// El tamaño final: el lado mayor en 1600 px como mucho, sin agrandar las chicas.
export function medidasFinales(ancho: number, alto: number): { ancho: number; alto: number } {
  const escala = Math.min(1, LADO_MAYOR / Math.max(ancho, alto))
  return { ancho: Math.round(ancho * escala), alto: Math.round(alto * escala) }
}

function aBlob(canvas: HTMLCanvasElement, tipo: string, calidad: number): Promise<Blob | null> {
  return new Promise((resolver) => canvas.toBlob(resolver, tipo, calidad))
}

function aDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolver, rechazar) => {
    const lector = new FileReader()
    lector.onload = () => resolver(lector.result as string)
    lector.onerror = () => rechazar(lector.error)
    lector.readAsDataURL(blob)
  })
}

export async function prepararFoto(archivo: File): Promise<ResultadoFoto> {
  const tipo = tipoPorContenido(new Uint8Array(await archivo.slice(0, 16).arrayBuffer()))
  if (tipo === 'heic') {
    return { estado: 'error', mensaje: 'Esa foto está en HEIC (iPhone). Elegila desde la galería en JPG o mandala de nuevo.' }
  }
  if (tipo === null) {
    return { estado: 'error', mensaje: `"${archivo.name}" no es una foto JPG, PNG o WebP.` }
  }

  let imagen: ImageBitmap
  try {
    imagen = await createImageBitmap(archivo, { imageOrientation: 'from-image' })
  } catch {
    return { estado: 'error', mensaje: `No pudimos abrir "${archivo.name}". Probá con otra foto.` }
  }
  const { ancho, alto } = medidasFinales(imagen.width, imagen.height)
  const canvas = document.createElement('canvas')
  canvas.width = ancho
  canvas.height = alto
  const contexto = canvas.getContext('2d')
  if (!contexto) {
    imagen.close()
    return { estado: 'error', mensaje: 'Tu navegador no puede preparar fotos. Probá con otro.' }
  }
  contexto.drawImage(imagen, 0, 0, ancho, alto)
  imagen.close()

  let mejor: Blob | null = null
  for (const formato of ['image/webp', 'image/jpeg']) {
    for (const calidad of CALIDADES) {
      const blob = await aBlob(canvas, formato, calidad)
      // Sin soporte para ese formato, toBlob devuelve PNG: se pasa al siguiente.
      if (!blob || blob.type !== formato) {
        break
      }
      mejor = blob
      if (blob.size <= PESO_IDEAL) {
        break
      }
    }
    if (mejor) {
      break
    }
  }
  if (!mejor) {
    return { estado: 'error', mensaje: 'Tu navegador no puede preparar fotos. Probá con otro.' }
  }
  if (mejor.size > PESO_MAXIMO) {
    return { estado: 'error', mensaje: 'La foto sigue pesando más de 500 KB después de achicarla. Probá con otra.' }
  }
  const extension = mejor.type === 'image/webp' ? 'webp' : 'jpg'
  return {
    estado: 'ok',
    foto: {
      archivo: new File([mejor], `foto.${extension}`, { type: mejor.type }),
      vistaPrevia: await aDataUrl(mejor),
      ancho,
      alto,
    },
  }
}
