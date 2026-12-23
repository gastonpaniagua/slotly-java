import type { HoraDemandada } from '../../api/tipos'
import { nivelDeDemanda } from './calculos'

const DIAS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']

// En qué día y hora empiezan más turnos: cuanto más oscuro, más pedido. Cada celda dice también su número.
function MapaDeDemanda({ demanda }: { demanda: HoraDemandada[] }) {
  const maximo = Math.max(...demanda.map((d) => d.turnos), 1)
  const primera = Math.min(...demanda.map((d) => d.hora))
  const ultima = Math.max(...demanda.map((d) => d.hora))
  const horas = demanda.length === 0 ? [] : Array.from({ length: ultima - primera + 1 }, (_, i) => primera + i)
  const turnosDe = (dia: number, hora: number) => demanda.find((d) => d.diaSemana === dia && d.hora === hora)?.turnos ?? 0

  return (
    <section className="dash-bloque" aria-labelledby="dash-demanda">
      <h2 id="dash-demanda" className="dash-bloque__titulo">Días y horarios más pedidos</h2>
      {horas.length === 0 ? <p className="dash-vacio">No hubo turnos en este período.</p> : (
        <div className="dash-tabla__marco">
          <table className="dash-mapa">
            <thead>
              <tr>
                <th scope="col"><span className="solo-lectores">Hora</span></th>
                {DIAS.map((dia) => <th key={dia} scope="col">{dia}</th>)}
              </tr>
            </thead>
            <tbody>
              {horas.map((hora) => (
                <tr key={hora}>
                  <th scope="row">{hora} h</th>
                  {DIAS.map((dia, i) => {
                    const turnos = turnosDe(i + 1, hora)
                    return <td key={dia} data-nivel={nivelDeDemanda(turnos, maximo)}>{turnos === 0 ? '' : turnos}</td>
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}

export default MapaDeDemanda
