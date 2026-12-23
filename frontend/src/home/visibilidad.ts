import { useEffect, useState, type RefObject } from 'react'

// Dónde está un elemento respecto de la pantalla, para mostrar u ocultar las barras de la home.
// "tapado" son los píxeles de arriba que cubre la barra flotante: lo que quedó atrás de ella ya no se ve.
export type Lugar = 'arriba' | 'visible' | 'abajo'

export function useLugar(elemento: RefObject<HTMLElement | null>, tapado = 0): Lugar | null {
  const [lugar, setLugar] = useState<Lugar | null>(null)

  useEffect(() => {
    if (!elemento.current || typeof IntersectionObserver === 'undefined') {
      return
    }
    const observador = new IntersectionObserver((entradas) => {
      const { isIntersecting, boundingClientRect } = entradas[entradas.length - 1]
      setLugar(isIntersecting ? 'visible' : boundingClientRect.bottom <= tapado + 1 ? 'arriba' : 'abajo')
    }, { rootMargin: `-${tapado}px 0px 0px 0px` })
    observador.observe(elemento.current)
    return () => observador.disconnect()
  }, [elemento, tapado])

  return lugar
}
