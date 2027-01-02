// Nombres cortos para los tipos que genera openapi-typescript desde el back (npm run tipos).
// Si el back cambia una respuesta, se regenera esquema.ts y el compilador marca qué adaptar.
import type { components } from './esquema'

type Esquemas = components['schemas']

export type LocalPublico = Esquemas['LocalPublicoResponse']
export type ServicioPublico = Esquemas['ServicioPublicoResponse']
export type DiaPublico = Esquemas['DiaPublicoResponse']
export type FranjaPublica = Esquemas['FranjaPublicaResponse']
export type ProfesionalPublico = Esquemas['ProfesionalPublicoResponse']
export type DiasConLugar = Esquemas['DiasConLugar']
export type DiaConLugar = Esquemas['Dia']
export type HorasLibres = Esquemas['HorasResponse']
export type CrearApartadoPedido = Esquemas['CrearApartadoRequest']
export type ApartadoCreado = Esquemas['Apartado']
export type ConfirmarPedido = Esquemas['ConfirmarRequest']
export type DatosTransferencia = Esquemas['DatosTransferencia']
// La API manda transferencia: null cuando se paga en efectivo, pero swagger no puede marcar como "puede ser null"
// un campo que es otro objeto (ignora la anotación): se corrige acá para que el compilador obligue a contemplarlo.
export type TurnoPublico = Omit<Esquemas['TurnoPublico'], 'transferencia'> & {
  transferencia: DatosTransferencia | null
}

// Panel (Etapa 5)
export type UsuarioPanel = Esquemas['UsuarioActual']
export type CuentaPanel = Esquemas['Cuenta']
export type RecuperacionPanel = Esquemas['Recuperacion']
export type Agenda = Esquemas['Agenda']
export type TurnoDeAgenda = Esquemas['TurnoDeAgenda']
export type MensajeDelTurno = Esquemas['MensajeDelTurno']
export type FranjaDeAgenda = Esquemas['FranjaDeAgenda']
export type ProfesionalDeAgenda = Esquemas['ProfesionalDeAgenda']

// Mis turnos (Etapa 6). Cada turno es un TurnoPublico, con la misma corrección de transferencia que arriba.
export type TurnoDelCliente = Omit<Esquemas['TurnoDelCliente'], 'turno'> & { turno: TurnoPublico }
export type MisTurnos = { proximos: TurnoDelCliente[]; historial: TurnoDelCliente[] }

// Gestión del local (Etapa 7)
export type ServicioAdmin = Esquemas['ServicioAdmin']
export type ServicioPedido = Esquemas['ServicioRequest']
export type ProfesionalAdmin = Esquemas['ProfesionalAdmin']
export type ProfesionalPedido = Esquemas['ProfesionalRequest']
export type TurnoFuturo = Esquemas['TurnoFuturo']
export type ImagenSubida = Esquemas['ImagenSubida']
export type FranjaHorario = Esquemas['Franja']
export type HorarioGuardado = Esquemas['HorarioGuardado']
export type PedidoDeBloqueo = Esquemas['BloqueoRequest']
export type BloqueosCreados = Esquemas['BloqueosCreados']
export type PedidoDeTurnoManual = Esquemas['TurnoManualRequest']
export type TurnoGuardado = Esquemas['TurnoGuardado']
export type ClienteAdmin = Esquemas['ClienteAdmin']
export type ClienteConHistorial = Esquemas['ClienteConHistorial']
export type TurnoDelHistorial = Esquemas['TurnoDelHistorial']
export type ConfiguracionDelLocal = Esquemas['ConfiguracionDelLocal']
// Swagger da el modo como texto: acá, los mismos valores que en LocalPublico.
export type Apariencia = Omit<Esquemas['Apariencia'], 'modoPanel'> & { modoPanel: LocalPublico['modoPanel'] }
export type ResumenDeLaSemana = Esquemas['Resumen']
// Dashboard Pro. comparacion viene en null si el período no empezó (otro objeto que swagger no marca).
export type SinMarcar = Esquemas['SinMarcar']
export type TurnoSinMarcar = Esquemas['TurnoSinMarcar']
export type ComparacionDelDashboard = Esquemas['ComparacionDelDashboard']
export type Dashboard = Omit<Esquemas['Dashboard'], 'comparacion'> & { comparacion: ComparacionDelDashboard | null }
export type PuntoDelGrafico = Esquemas['PuntoDelGrafico']
export type ServicioDelRanking = Esquemas['ServicioDelRanking']
export type RendimientoProfesional = Esquemas['RendimientoProfesional']
export type HoraDemandada = Esquemas['HoraDemandada']
export type BandejaDeAvisos = Esquemas['Bandeja']
export type Aviso = Esquemas['Notificacion']

// Lookbook (Etapa 10). Como con transferencia, swagger no marca como "puede ser null" el servicio (es otro objeto):
// se corrige acá. Un trabajo sin servicio, o con el servicio desactivado, lo trae en null (HU-42 CA2 y CA3).
export type ServicioDelTrabajo = Esquemas['ServicioDelTrabajo']
export type FotoDelTrabajo = Esquemas['Foto']
export type TrabajoDelLookbook = Omit<Esquemas['Trabajo'], 'servicio'> & { servicio: ServicioDelTrabajo | null }
export type Lookbook = Omit<Esquemas['Revista'], 'trabajos'> & { trabajos: TrabajoDelLookbook[] }
// Lookbook en el panel (Etapa 10)
export type RevistaAdmin = Esquemas['RevistaAdmin']
export type RevistaPedido = Esquemas['RevistaRequest']
export type LimitesDelLookbook = Esquemas['Limites']
export type CategoriaAdmin = Esquemas['CategoriaAdmin']
export type TrabajoAdmin = Esquemas['TrabajoAdmin']
export type FotoAdmin = Esquemas['FotoAdmin']
export type TrabajoPedido = Esquemas['TrabajoRequest']
