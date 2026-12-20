import { guardarEnElPanel, pedirDelPanel, type ResultadoGuardar, type ResultadoPanel } from './panel'
import type { CategoriaAdmin, RevistaAdmin, RevistaPedido, TrabajoAdmin, TrabajoPedido } from './tipos'

// El Lookbook en el panel (Etapa 10): todo bajo /api/admin/lookbook, solo para el admin.

// HU-46: la configuración de la revista con los límites del local. La primera vez, la API la crea apagada.
export function verRevista(): Promise<ResultadoPanel<RevistaAdmin>> {
  return pedirDelPanel<RevistaAdmin>('/api/admin/lookbook')
}

export function guardarRevista(revista: RevistaPedido): Promise<ResultadoGuardar<RevistaAdmin>> {
  return guardarEnElPanel('/api/admin/lookbook', 'PUT', revista)
}

// HU-44 CA2: categorías, con cuántos trabajos tiene cada una.
export function listarCategorias(): Promise<ResultadoPanel<CategoriaAdmin[]>> {
  return pedirDelPanel<CategoriaAdmin[]>('/api/admin/lookbook/categorias')
}

export function crearCategoria(nombre: string): Promise<ResultadoGuardar<CategoriaAdmin>> {
  return guardarEnElPanel('/api/admin/lookbook/categorias', 'POST', { nombre })
}

export function renombrarCategoria(id: string, nombre: string): Promise<ResultadoGuardar<CategoriaAdmin>> {
  return guardarEnElPanel(`/api/admin/lookbook/categorias/${id}`, 'PUT', { nombre })
}

// Sus trabajos quedan sin categoría.
export function borrarCategoria(id: string): Promise<ResultadoGuardar<null>> {
  return guardarEnElPanel(`/api/admin/lookbook/categorias/${id}`, 'DELETE')
}

// Suma las categorías de ejemplo que falten (Degradés, Barba, Color…). Devuelve la lista entera.
export function agregarCategoriasDeEjemplo(): Promise<ResultadoGuardar<CategoriaAdmin[]>> {
  return guardarEnElPanel('/api/admin/lookbook/categorias/ejemplos', 'POST')
}

// HU-44: los trabajos, también los ocultos, en el orden de la revista.
export function listarTrabajos(): Promise<ResultadoPanel<TrabajoAdmin[]>> {
  return pedirDelPanel<TrabajoAdmin[]>('/api/admin/lookbook/trabajos')
}

// El trabajo se guarda entero, con su lista de fotos ya subidas (subirImagen).
export function crearTrabajo(trabajo: TrabajoPedido): Promise<ResultadoGuardar<TrabajoAdmin>> {
  return guardarEnElPanel('/api/admin/lookbook/trabajos', 'POST', trabajo)
}

export function editarTrabajo(id: string, trabajo: TrabajoPedido): Promise<ResultadoGuardar<TrabajoAdmin>> {
  return guardarEnElPanel(`/api/admin/lookbook/trabajos/${id}`, 'PUT', trabajo)
}

export function borrarTrabajo(id: string): Promise<ResultadoGuardar<null>> {
  return guardarEnElPanel(`/api/admin/lookbook/trabajos/${id}`, 'DELETE')
}

// La copia queda oculta y al final, con las mismas fotos.
export function duplicarTrabajo(id: string): Promise<ResultadoGuardar<TrabajoAdmin>> {
  return guardarEnElPanel(`/api/admin/lookbook/trabajos/${id}/duplicar`, 'POST')
}

// El orden nuevo, con todos los trabajos. Devuelve la lista como quedó.
export function ordenarTrabajos(ids: string[]): Promise<ResultadoGuardar<TrabajoAdmin[]>> {
  return guardarEnElPanel('/api/admin/lookbook/trabajos/orden', 'POST', { ids })
}

// Lo que se manda al guardar un trabajo que ya está en la lista (por ejemplo, para publicarlo o destacarlo).
export function pedidoDe(trabajo: TrabajoAdmin): TrabajoPedido {
  return {
    nombre: trabajo.nombre,
    descripcion: trabajo.descripcion,
    categoriaId: trabajo.categoriaId,
    profesionalId: trabajo.profesionalId,
    servicioId: trabajo.servicioId,
    composicion: trabajo.composicion,
    publicado: trabajo.publicado,
    destacado: trabajo.destacado,
    fotos: trabajo.fotos,
  }
}
