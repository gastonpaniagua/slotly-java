import { useCallback, useState, useSyncExternalStore } from 'react'

import type { LocalPublico } from '../api/tipos'

// Modo claro u oscuro del panel: el que eligió el local, salvo que en este dispositivo se haya cambiado con el botón
// del menú. Ese cambio queda en localStorage, que es por subdominio: cada local tiene el suyo.
const CLAVE = 'slotly.panel.modo'
const DISPOSITIVO_EN_OSCURO = '(prefers-color-scheme: dark)'

type ModoElegido = 'claro' | 'oscuro'

function leerElegido(): ModoElegido | null {
  try {
    const valor = localStorage.getItem(CLAVE)
    return valor === 'claro' || valor === 'oscuro' ? valor : null
  } catch {
    return null
  }
}

function guardarElegido(modo: ModoElegido | null) {
  try {
    if (modo === null) {
      localStorage.removeItem(CLAVE)
    } else {
      localStorage.setItem(CLAVE, modo)
    }
  } catch {
    // Sin almacenamiento disponible: el cambio vale hasta recargar.
  }
}

// En los tests (jsdom) no existe matchMedia: cuenta como dispositivo en claro.
function escucharDispositivo(avisar: () => void) {
  const consulta = window.matchMedia?.(DISPOSITIVO_EN_OSCURO)
  consulta?.addEventListener('change', avisar)
  return () => consulta?.removeEventListener('change', avisar)
}

const leerDispositivo = () => window.matchMedia?.(DISPOSITIVO_EN_OSCURO)?.matches ?? false

export const useDispositivoEnOscuro = () => useSyncExternalStore(escucharDispositivo, leerDispositivo)

export function useModoDelPanel(delLocal: LocalPublico['modoPanel']) {
  const [elegido, setElegido] = useState(leerElegido)
  const enOscuro = useDispositivoEnOscuro()
  const oscuro = elegido ? elegido === 'oscuro' : delLocal === 'auto' ? enOscuro : delLocal === 'oscuro'

  function alternarModo() {
    const nuevo: ModoElegido = oscuro ? 'claro' : 'oscuro'
    guardarElegido(nuevo)
    setElegido(nuevo)
  }

  // Al cambiar el modo del local en Apariencia, este dispositivo lo sigue: si no, parecería que no se guardó.
  const seguirAlLocal = useCallback(() => {
    guardarElegido(null)
    setElegido(null)
  }, [])

  return { oscuro, alternarModo, seguirAlLocal }
}
