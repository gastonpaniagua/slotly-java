import { useEffect, useState, useSyncExternalStore } from 'react'

import { sumarMinutos } from './grilla'

const EN_CELULAR = '(max-width: 767px)'

// En los tests (jsdom) no existe matchMedia: cuenta como compu.
function escuchar(avisar: () => void) {
  const consulta = window.matchMedia?.(EN_CELULAR)
  consulta?.addEventListener('change', avisar)
  return () => consulta?.removeEventListener('change', avisar)
}

// HU-59 CA5: en el celular la agenda muestra un profesional por vez.
export const useCelular = () => useSyncExternalStore(escuchar, () => window.matchMedia?.(EN_CELULAR)?.matches ?? false)

// La hora del local mientras la agenda está abierta: la que mandó la API más lo que pasó desde que llegó. Del reloj del
// navegador se usa solo cuánto avanzó, así no importa si está mal puesto o en otra zona.
export function useHoraDelLocal(horaDeLaApi: string | null, recibidaEn: number): string | null {
  const [avance, setAvance] = useState({ recibidaEn, minutos: 0 })
  useEffect(() => {
    const reloj = setInterval(
      () => setAvance({ recibidaEn, minutos: Math.floor((Date.now() - recibidaEn) / 60_000) }), 20_000)
    return () => clearInterval(reloj)
  }, [recibidaEn])
  return horaDeLaApi === null ? null : sumarMinutos(horaDeLaApi, avance.recibidaEn === recibidaEn ? avance.minutos : 0)
}
