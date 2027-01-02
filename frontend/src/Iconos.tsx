import type { ReactNode } from 'react'

// Íconos de línea de la home y del panel. Son decorativos: el texto de al lado dice lo mismo, así que los lectores los saltean.
export function Icono({ tamano, trazo = 2, children }: { tamano: number; trazo?: number; children: ReactNode }) {
  return (
    <svg aria-hidden="true" width={tamano} height={tamano} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth={trazo} strokeLinecap="round" strokeLinejoin="round">
      {children}
    </svg>
  )
}

export const IconoReloj = () => (
  <Icono tamano={16}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></Icono>
)
export const IconoAnterior = () => <Icono tamano={18} trazo={2.2}><path d="M15 5l-7 7 7 7" /></Icono>
export const IconoSiguiente = () => <Icono tamano={18} trazo={2.2}><path d="M9 5l7 7-7 7" /></Icono>
export const IconoPantallaCompleta = () => (
  <Icono tamano={16} trazo={2.2}><path d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5" /></Icono>
)
export const IconoWhatsApp = () => (
  <Icono tamano={20}><path d="M4 20l1.4-4.2A8.5 8.5 0 1 1 8.5 19z" /></Icono>
)
export const IconoInstagram = () => (
  <Icono tamano={20}><rect x="3.5" y="3.5" width="17" height="17" rx="5" /><circle cx="12" cy="12" r="4" /></Icono>
)
export const IconoTikTok = () => (
  <Icono tamano={20}><path d="M13 4v11.5a3.5 3.5 0 1 1-3.5-3.5M13 4c.4 2.900 2.300 4.700 5.200 5" /></Icono>
)
export const IconoFacebook = () => (
  <Icono tamano={20}><circle cx="12" cy="12" r="9" /><path d="M12 21v-9.500a2.500 2.500 0 0 1 2.500-2.500H16M9.500 13.500H15" /></Icono>
)
