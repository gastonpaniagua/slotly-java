import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { medidasFinales, PESO_IDEAL, prepararFoto, tipoPorContenido } from './fotos'

const JPEG = [0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0, 0, 0, 0, 0]
const WEBP = [0x52, 0x49, 0x46, 0x46, 1, 2, 3, 4, 0x57, 0x45, 0x42, 0x50, 0, 0, 0, 0]
const HEIC = [0, 0, 0, 0x18, 0x66, 0x74, 0x79, 0x70, 0x68, 0x65, 0x69, 0x63, 0, 0, 0, 0]

describe('Fotos: el tipo por el contenido', () => {
  it('HU-45 CA2: reconoce JPG, PNG, WebP y HEIC por sus primeros bytes, no por el nombre', () => {
    expect(tipoPorContenido(new Uint8Array(JPEG))).toBe('jpeg')
    expect(tipoPorContenido(new Uint8Array(PNG))).toBe('png')
    expect(tipoPorContenido(new Uint8Array(WEBP))).toBe('webp')
    expect(tipoPorContenido(new Uint8Array(HEIC))).toBe('heic')
    expect(tipoPorContenido(new TextEncoder().encode('%PDF-1.7 hola mundo'))).toBeNull()
  })

  it('HU-45 CA3: el lado mayor queda en 1600 px y las chicas no se agrandan', () => {
    expect(medidasFinales(4000, 3000)).toEqual({ ancho: 1600, alto: 1200 })
    expect(medidasFinales(3024, 4032)).toEqual({ ancho: 1200, alto: 1600 })
    expect(medidasFinales(800, 600)).toEqual({ ancho: 800, alto: 600 })
  })
})

describe('Fotos: preparar', () => {
  const dibujar = vi.fn()
  let pesos: Record<string, number[]>

  beforeEach(() => {
    dibujar.mockReset()
    pesos = { 'image/webp': [400_000, 280_000] }
    vi.stubGlobal('createImageBitmap', vi.fn(async () => ({ width: 4000, height: 3000, close: vi.fn() })))
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ drawImage: dibujar } as unknown as CanvasRenderingContext2D)
    // El canvas de mentira: cada formato devuelve los pesos de la lista, en orden; sin pesos, el navegador no lo sabe
    // guardar y devuelve PNG (lo que hace toBlob de verdad).
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation((listo: BlobCallback, tipo?: string) => {
      const peso = pesos[tipo ?? '']?.shift()
      listo(peso === undefined ? new Blob(['png'], { type: 'image/png' }) : new Blob([new Uint8Array(peso)], { type: tipo }))
    })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  const archivo = (bytes: number[], nombre = 'foto.jpg') => new File([new Uint8Array(bytes)], nombre)

  it('HU-45 CA3: la vuelve a dibujar en 1600 px (sin los datos de la cámara) y baja la calidad hasta unos 300 KB', async () => {
    const resultado = await prepararFoto(archivo(JPEG))

    expect(resultado.estado).toBe('ok')
    if (resultado.estado !== 'ok') return
    expect(createImageBitmap).toHaveBeenCalledWith(expect.any(File), { imageOrientation: 'from-image' })
    expect(dibujar).toHaveBeenCalledWith(expect.anything(), 0, 0, 1600, 1200)
    expect(resultado.foto.archivo.type).toBe('image/webp')
    expect(resultado.foto.archivo.size).toBeLessThanOrEqual(PESO_IDEAL)
    expect(resultado.foto.archivo.name).toBe('foto.webp')
    expect(resultado.foto.vistaPrevia).toMatch(/^data:image\/webp;base64,/)
  })

  it('HU-45 CA3: si el navegador no guarda WebP, usa JPG', async () => {
    pesos = { 'image/jpeg': [250_000] }

    const resultado = await prepararFoto(archivo(PNG, 'captura.png'))

    expect(resultado.estado === 'ok' && resultado.foto.archivo.type).toBe('image/jpeg')
  })

  it('HU-45 CA2: rechaza lo que no es foto y avisa con las HEIC del iPhone', async () => {
    expect(await prepararFoto(archivo([0x25, 0x50, 0x44, 0x46, 0, 0, 0, 0], 'notas.jpg')))
      .toEqual({ estado: 'error', mensaje: '"notas.jpg" no es una foto JPG, PNG o WebP.' })
    expect(await prepararFoto(archivo(HEIC, 'IMG_0001.heic')))
      .toMatchObject({ estado: 'error', mensaje: expect.stringContaining('HEIC') })
    expect(createImageBitmap).not.toHaveBeenCalled()
  })

  it('HU-45 CA2: si aun achicada pasa de 500 KB, no la acepta', async () => {
    pesos = { 'image/webp': Array(6).fill(600_000) }

    expect(await prepararFoto(archivo(WEBP))).toMatchObject({ estado: 'error', mensaje: expect.stringContaining('500 KB') })
  })

  it('una foto dañada que el navegador no abre se rechaza con su nombre', async () => {
    vi.mocked(createImageBitmap).mockRejectedValue(new Error('no'))

    expect(await prepararFoto(archivo(JPEG, 'rota.jpg')))
      .toEqual({ estado: 'error', mensaje: 'No pudimos abrir "rota.jpg". Probá con otra foto.' })
  })
})
