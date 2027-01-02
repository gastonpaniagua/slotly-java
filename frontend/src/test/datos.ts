import type { LocalPublico, Lookbook, ServicioPublico, TrabajoDelLookbook, TurnoDeAgenda } from '../api/tipos'

// Builders para los tests: cada test arma su local y pisa solo lo que le importa (doc 06: sin datos compartidos).

export function unServicio(datos: Partial<ServicioPublico> = {}): ServicioPublico {
  return {
    id: crypto.randomUUID(),
    nombre: 'Corte de pelo',
    descripcion: null,
    duracionMin: 40,
    precio: 14000,
    ...datos,
  }
}

export function unLocal(datos: Partial<LocalPublico> = {}): LocalPublico {
  return {
    nombre: 'Barbería Demo',
    descripcion: null,
    logoUrl: null,
    colorAcento: null,
    fondoFotoUrl: null,
    colorPanel: null,
    modoPanel: 'claro',
    whatsapp: null,
    instagram: null,
    tiktok: null,
    facebook: null,
    direccion: null,
    ciudad: null,
    latitud: null,
    longitud: null,
    servicios: [],
    horarios: [],
    tieneLookbook: false,
    ...datos,
  }
}

// Un turno de la agenda del panel: el martes 17/11 de 10:00 a 10:30, de Ana, confirmado.
export function unTurno(datos: Partial<TurnoDeAgenda> = {}): TurnoDeAgenda {
  return {
    id: crypto.randomUUID(),
    profesionalId: 'ana',
    tipo: 'reserva',
    estado: 'confirmado',
    inicio: '2026-11-17T10:00',
    fin: '2026-11-17T10:30',
    clienteNombre: 'Lucía',
    clienteTelefono: '+5491123456789',
    servicios: ['Corte'],
    formaPago: 'efectivo',
    nota: null,
    motivo: null,
    yaEmpezo: false,
    corregible: false,
    mensajes: [],
    ...datos,
  }
}

// Un trabajo publicado del Lookbook, con su foto principal y sin servicio ni profesional.
export function unTrabajo(datos: Partial<TrabajoDelLookbook> = {}): TrabajoDelLookbook {
  const id = crypto.randomUUID()
  return {
    id,
    nombre: 'Mid fade',
    descripcion: null,
    categoria: null,
    composicion: 'automatica',
    destacado: false,
    demo: false,
    profesional: null,
    servicio: null,
    fotos: [{ url: `/api/publico/imagenes/${id}`, papel: 'principal', encuadreX: 50, encuadreY: 50, textoAlternativo: null }],
    ...datos,
  }
}

// La revista de un local, en el estilo de fábrica y con un trabajo.
export function unaRevista(datos: Partial<Lookbook> = {}): Lookbook {
  return {
    nombre: 'THE LOOKBOOK',
    titulo: 'Encontrá tu próximo estilo.',
    subtitulo: null,
    edicion: null,
    lema: null,
    portadaUrl: null,
    estilo: 'urban_dark',
    colorPrincipal: null,
    colorFondo: null,
    colorTexto: null,
    textoContraportada: 'Tu próximo estilo empieza acá.',
    trabajos: [unTrabajo()],
    ...datos,
  }
}
