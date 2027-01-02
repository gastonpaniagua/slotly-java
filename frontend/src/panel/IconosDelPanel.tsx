import type { ReactNode } from 'react'

import { Icono } from '../Iconos'

// Los íconos del menú del panel. Como los de la home, son decorativos: al lado va siempre el nombre.
const DelMenu = ({ children }: { children: ReactNode }) => <Icono tamano={20} trazo={1.8}>{children}</Icono>

export const IconoAgenda = () => (
  <DelMenu><rect x="4" y="5" width="16" height="15" rx="2.5" /><path d="M4 10h16M8.5 3v4M15.5 3v4" /></DelMenu>
)
export const IconoResumen = () => <DelMenu><path d="M5 20v-6M12 20V5M19 20v-9" /></DelMenu>
export const IconoClientes = () => (
  <DelMenu><circle cx="12" cy="8" r="4" /><path d="M4 21c1-5 4-7 8-7s7 2 8 7" /></DelMenu>
)
export const IconoServicios = () => (
  <DelMenu><circle cx="6" cy="6" r="2.5" /><circle cx="6" cy="18" r="2.5" /><path d="M8.2 7.5L20 17M8.2 16.5L20 7" /></DelMenu>
)
export const IconoProfesionales = () => (
  <DelMenu>
    <circle cx="9" cy="8" r="3.5" />
    <path d="M2.5 20c.7-4.3 3-6 6.5-6s5.8 1.7 6.5 6M16 4.8a3.5 3.5 0 0 1 0 6.4M18 14.5c2 .8 3.1 2.6 3.5 5.5" />
  </DelMenu>
)
export const IconoLookbook = () => (
  <DelMenu>
    <rect x="3.5" y="5" width="17" height="14" rx="2.5" /><circle cx="9" cy="10" r="1.5" /><path d="M4 17l5-4 3 2 4-4 4.5 4" />
  </DelMenu>
)
export const IconoApariencia = () => (
  <DelMenu><path d="M12 3c4 5 6.5 8 6.5 11.5a6.5 6.5 0 0 1-13 0C5.5 11 8 8 12 3z" /></DelMenu>
)
export const IconoLocal = () => <DelMenu><path d="M4 10l1.5-6h13L20 10M5 10v10h14V10M4 10h16M10 20v-5h4v5" /></DelMenu>
export const IconoMas = () => <DelMenu><path d="M4 7h16M4 12h16M4 17h16" /></DelMenu>
export const IconoLuna = () => <DelMenu><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" /></DelMenu>
export const IconoSol = () => (
  <DelMenu>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" />
  </DelMenu>
)
export const IconoSalir = () => <DelMenu><path d="M14 4H6v16h8M10 12h10M16 8l4 4-4 4" /></DelMenu>
export const IconoAvisos = () => <DelMenu><path d="M6 16v-5a6 6 0 0 1 12 0v5l2 2H4zM10 21h4" /></DelMenu>

// Los de la agenda, más chicos: van adentro de botones y turnos.
const Chico = ({ children }: { children: ReactNode }) => <Icono tamano={16} trazo={2}>{children}</Icono>

export const IconoCerrar = () => <Chico><path d="M6 6l12 12M18 6L6 18" /></Chico>
export const IconoVino = () => <Chico><path d="M5 12.5l4.5 4.5L19 7.5" /></Chico>
export const IconoSumar = () => <Chico><path d="M12 5v14M5 12h14" /></Chico>
export const IconoBloquear = () => (
  <Chico><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></Chico>
)
export const IconoLlamar = () => (
  <Chico><path d="M6 4h3l1.5 4.5-2 1.5a11 11 0 0 0 5.5 5.5l1.5-2L20 15v3a2 2 0 0 1-2.2 2A15.5 15.5 0 0 1 4 6.2 2 2 0 0 1 6 4z" /></Chico>
)
