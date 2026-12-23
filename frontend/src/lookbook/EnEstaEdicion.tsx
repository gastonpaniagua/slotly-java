import { useState } from 'react'

import type { TrabajoDelLookbook } from '../api/tipos'
import { fotoConPapel, type Pagina } from './paginas'

const MAXIMO = 3
// La guarda con el sumario va siempre después de la portada (paginas.ts).
const PAGINA_DEL_SUMARIO = 1

type Props = {
  paginas: Pagina[]
  // Si el corte de esa página va marcado con el borde blanco.
  marcado: (pagina: number) => boolean
  // Las fotos se piden recién cuando la sección se acerca a la pantalla (HU-47 CA1).
  cargar: boolean
  abrirCorte: (pagina: number) => void
  abrirSumario: (pagina: number) => void
}

// Hasta tres cortes arriba de la revista: cada uno la abre en su página. Si hay más, el enlace lleva al sumario.
function EnEstaEdicion({ paginas, marcado, cargar, abrirCorte, abrirSumario }: Props) {
  const cortes = paginas.flatMap((pagina, indice) => (pagina.tipo === 'trabajo' ? [{ trabajo: pagina.trabajo, indice }] : []))
  if (cortes.length === 0) {
    return null
  }
  return (
    <div className="revista__edicion">
      <h3 className="revista__edicion-titulo">En esta edición</h3>
      <ul className="revista__cortes">
        {cortes.slice(0, MAXIMO).map(({ trabajo, indice }) => (
          <li key={trabajo.id}>
            <button type="button" className="revista__corte" aria-label={`Ver ${trabajo.nombre} en la revista`}
              aria-current={marcado(indice) || undefined} onClick={() => abrirCorte(indice)}>
              <Miniatura trabajo={trabajo} cargar={cargar} />
              <span className="revista__corte-nombre">{trabajo.nombre}</span>
            </button>
          </li>
        ))}
      </ul>
      {cortes.length > MAXIMO && (
        <button type="button" className="revista__ver-todos" onClick={() => abrirSumario(PAGINA_DEL_SUMARIO)}>
          Ver los {cortes.length} cortes
        </button>
      )}
    </div>
  )
}

export default EnEstaEdicion

// Si la foto falta o no carga, queda el fondo: el nombre está siempre debajo.
function Miniatura({ trabajo, cargar }: { trabajo: TrabajoDelLookbook; cargar: boolean }) {
  const [rota, setRota] = useState(false)
  const foto = fotoConPapel(trabajo, 'principal') ?? trabajo.fotos[0]
  return (
    <span className="revista__miniatura">
      {foto && cargar && !rota && (
        <img src={foto.url} alt="" decoding="async" style={{ objectPosition: `${foto.encuadreX}% ${foto.encuadreY}%` }}
          onError={() => setRota(true)} />
      )}
    </span>
  )
}
