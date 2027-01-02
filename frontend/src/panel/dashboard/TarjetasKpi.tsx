import type { Dashboard } from '../../api/tipos'
import { formatearPorcentaje, formatearPrecio } from '../../formato'
import { diferenciaEnPuntos, variacion } from './calculos'

type Tarjeta = {
  nombre: string
  valor: string
  detalle: string
  // Contra los mismos días del período anterior.
  cambio?: string | null
}

// Las mismas tarjetas del resumen del plan Base, con más números.
function TarjetasKpi({ datos }: { datos: Dashboard }) {
  const { totales, clientes, comparacion } = datos
  const actual = comparacion?.actual
  const anterior = comparacion?.anterior
  // Con turnos sin marcar, lo completado está incompleto y el cambio engaña: se ve solo en los estimados, que los suman.
  const todoMarcado = actual?.sinMarcar === 0 && anterior?.sinMarcar === 0

  const tarjetas: Tarjeta[] = [
    {
      nombre: 'Ingresos completados',
      valor: formatearPrecio(totales.ingresosCompletados),
      detalle: totales.sinMarcar === 0 ? 'Turnos marcados como "vino"'
        : totales.sinMarcar === 1 ? 'Falta marcar 1 turno' : `Faltan marcar ${totales.sinMarcar} turnos`,
      cambio: todoMarcado && actual && anterior ? variacion(actual.ingresosCompletados, anterior.ingresosCompletados) : null,
    },
    {
      nombre: 'Ingresos estimados',
      valor: formatearPrecio(totales.ingresosEstimados),
      detalle: 'Completados más confirmados',
      cambio: actual && anterior && variacion(actual.ingresosEstimados, anterior.ingresosEstimados),
    },
    {
      nombre: 'Turnos',
      valor: String(totales.turnos),
      detalle: `${totales.completados} completados`,
      cambio: actual && anterior && variacion(actual.turnos, anterior.turnos),
    },
    {
      nombre: 'Ticket promedio',
      valor: totales.ticketPromedio === null ? '—' : formatearPrecio(totales.ticketPromedio),
      detalle: 'Por turno completado',
      cambio: actual && anterior && variacion(actual.ticketPromedio, anterior.ticketPromedio),
    },
    {
      nombre: 'Ausentismo',
      valor: formatearPorcentaje(totales.ausentismo),
      detalle: totales.ausentes === 1 ? '1 no vino' : `${totales.ausentes} no vinieron`,
      cambio: actual && anterior && diferenciaEnPuntos(actual.ausentismo, anterior.ausentismo),
    },
    {
      nombre: 'Perdido por ausencias',
      valor: formatearPrecio(totales.perdidoPorAusencias),
      detalle: 'Lo que valían esos turnos',
    },
    {
      nombre: 'Cancelaciones',
      valor: formatearPorcentaje(totales.cancelacion),
      detalle: `${totales.cancelados} ${totales.cancelados === 1 ? 'turno' : 'turnos'}, sin los reprogramados`,
    },
    {
      nombre: 'Clientes nuevos',
      valor: String(clientes.nuevos),
      detalle: `${clientes.recurrentes} ya venían`,
    },
  ]

  return (
    <dl className="resumen-semana dash-tarjetas">
      {tarjetas.map(({ nombre, valor, detalle, cambio }) => (
        <div key={nombre} className="resumen-semana__dato">
          <dt>{nombre}</dt>
          <dd>{valor}</dd>
          <dd className="dash-tarjetas__detalle">
            {cambio && <strong>{cambio} · </strong>}{detalle}
          </dd>
        </div>
      ))}
    </dl>
  )
}

export default TarjetasKpi
