import type {
  CategoriaAdmin, ConfiguracionDelLocal, FotoDelTrabajo, Lookbook, ProfesionalAdmin, RevistaPedido, ServicioAdmin, TrabajoAdmin,
  TrabajoDelLookbook,
} from '../../api/tipos'
import type { DatosDeLaRevista } from '../../lookbook/PaginaDeLaRevista'
import type { Estilo } from '../../lookbook/estilos'

// La vista previa del panel (HU-46 CA3) arma la misma revista que ve el cliente, pero con lo que hay en el panel:
// la configuración todavía sin guardar y los trabajos como están. Sigue las reglas de la API pública
// (LookbookPublico): solo los publicados con foto principal, y el servicio y el profesional solo si están activos.

const ORDEN_DE_FOTOS: FotoDelTrabajo['papel'][] = ['principal', 'antes', 'despues', 'extra']

export function trabajosDeLaRevista(
  trabajos: TrabajoAdmin[], categorias: CategoriaAdmin[], servicios: ServicioAdmin[], profesionales: ProfesionalAdmin[],
): TrabajoDelLookbook[] {
  return trabajos
    .filter((trabajo) => trabajo.publicado && trabajo.fotos.some((foto) => foto.papel === 'principal'))
    .map((trabajo) => {
      const servicio = servicios.find((s) => s.id === trabajo.servicioId && s.activo)
      const profesional = profesionales.find((p) => p.id === trabajo.profesionalId && p.activo)
      return {
        id: trabajo.id,
        nombre: trabajo.nombre,
        descripcion: trabajo.descripcion,
        categoria: categorias.find((c) => c.id === trabajo.categoriaId)?.nombre ?? null,
        composicion: trabajo.composicion,
        destacado: trabajo.destacado,
        demo: trabajo.demo,
        profesional: profesional?.nombre ?? null,
        servicio: servicio
          ? { id: servicio.id, nombre: servicio.nombre, precio: servicio.precio, duracionMin: servicio.duracionMin }
          : null,
        fotos: trabajo.fotos
          .map((foto, orden) => ({ foto, orden }))
          .sort((a, b) => ORDEN_DE_FOTOS.indexOf(a.foto.papel) - ORDEN_DE_FOTOS.indexOf(b.foto.papel) || a.orden - b.orden)
          .map(({ foto }) => ({ ...foto, textoAlternativo: foto.textoAlternativo ?? null })),
      }
    })
}

export function revistaParaVistaPrevia(configuracion: RevistaPedido, trabajos: TrabajoDelLookbook[]): Lookbook {
  return {
    nombre: configuracion.nombre,
    titulo: configuracion.titulo,
    subtitulo: configuracion.subtitulo ?? null,
    edicion: configuracion.edicion ?? null,
    lema: configuracion.lema ?? null,
    portadaUrl: configuracion.portadaUrl ?? null,
    estilo: configuracion.estilo as Estilo,
    colorPrincipal: configuracion.colorPrincipal ?? null,
    colorFondo: configuracion.colorFondo ?? null,
    colorTexto: configuracion.colorTexto ?? null,
    textoContraportada: configuracion.textoContraportada,
    trabajos,
  }
}

export function localParaVistaPrevia(local: ConfiguracionDelLocal, logoUrl: string | null): DatosDeLaRevista['local'] {
  return {
    nombre: local.nombre,
    logoUrl,
    whatsapp: local.whatsapp ?? null,
    instagram: local.instagram ?? null,
    tiktok: local.tiktok ?? null,
    facebook: local.facebook ?? null,
  }
}
