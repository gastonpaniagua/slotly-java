import type { DiaPublico } from '../api/tipos'
import { agruparHorarios } from './agrupacion'

type Props = {
  horarios: DiaPublico[]
}

// Horario de atención de la semana (HU-02 CA1), con los días iguales agrupados.
function Horarios({ horarios }: Props) {
  return (
    <section id="horarios" aria-labelledby="titulo-horarios">
      <h2 id="titulo-horarios" className="visita__titulo">Horarios de atención</h2>
      <dl className="horarios">
        {agruparHorarios(horarios).map((grupo) => (
          <div key={grupo.dias} className="horarios__grupo">
            <dt className="horarios__dias">{grupo.dias}</dt>
            <dd className={`horarios__horas${grupo.cerrado ? ' horarios__horas--cerrado' : ''}`}>{grupo.horario}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

export default Horarios
