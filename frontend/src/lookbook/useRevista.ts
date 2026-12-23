import { useEffect, useState } from 'react'

import { obtenerLookbook } from '../api/publico'
import type { Lookbook } from '../api/tipos'

export type EstadoDeLaRevista = Lookbook | 'cargando' | 'nada'

// La revista de la home. Solo se pide si la home dice que hay una para mostrar; si al pedirla ya no está (la apagaron
// recién) o falla, queda en "nada" y no aparecen ni la sección ni su enlace (HU-40 CA8): la home anda sin ella.
export function useRevista(tieneLookbook: boolean): EstadoDeLaRevista {
  const [revista, setRevista] = useState<EstadoDeLaRevista>('cargando')

  useEffect(() => {
    if (!tieneLookbook) {
      return
    }
    let vigente = true
    obtenerLookbook().then((resultado) => {
      if (vigente) {
        setRevista(resultado.estado === 'ok' && resultado.datos.trabajos.length > 0 ? resultado.datos : 'nada')
      }
    })
    return () => {
      vigente = false
    }
  }, [tieneLookbook])

  return tieneLookbook ? revista : 'nada'
}
