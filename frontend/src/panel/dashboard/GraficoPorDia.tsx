import { useState } from 'react'

import type { PuntoDelGrafico } from '../../api/tipos'
import { fechaCorta, fechaLarga } from '../../fechas'
import { formatearCompacto, formatearPrecio } from '../../formato'
import { marcasDelEje } from './calculos'

type Props = {
  puntos: PuntoDelGrafico[]
  agrupacion: 'dia' | 'semana'
}

// Barras de ingresos (completados y, arriba en gris, los de turnos confirmados, todavía pendientes) o de turnos, por día o por semana.
// Hecho a mano, sin librería. Los mismos números están en la tabla de abajo: no hace falta el mouse para leerlos.
function GraficoPorDia({ puntos, agrupacion }: Props) {
  const [medida, setMedida] = useState<'ingresos' | 'turnos'>('ingresos')
  const [senalado, setSenalado] = useState<string | null>(null)

  const deIngresos = medida === 'ingresos'
  const total = (p: PuntoDelGrafico) => deIngresos ? p.ingresosCompletados + p.ingresosPendientes : p.turnos
  const marcas = marcasDelEje(Math.max(...puntos.map(total)))
  const tope = marcas[marcas.length - 1]
  const alto = (valor: number) => `${(valor / tope) * 100}%`
  // Hasta 7 fechas en el eje, para que no se encimen en el celular.
  const cadaCuantos = Math.ceil(puntos.length / 7)
  const nombreDe = (p: PuntoDelGrafico) => agrupacion === 'semana' ? `Semana del ${fechaCorta(p.dia)}` : fechaLarga(p.dia)
  const punto = puntos.find((p) => p.dia === senalado)
  const titulo = `${deIngresos ? 'Ingresos' : 'Turnos'} por ${agrupacion === 'semana' ? 'semana' : 'día'}`

  return (
    <section className="dash-bloque" aria-labelledby="dash-grafico">
      <div className="dash-bloque__barra">
        <h2 id="dash-grafico" className="dash-bloque__titulo">{titulo}</h2>
        <div className="dash-filtro__opciones" role="group" aria-label="Qué mostrar">
          <button type="button" className="dash-opcion" aria-pressed={deIngresos} onClick={() => setMedida('ingresos')}>Ingresos</button>
          <button type="button" className="dash-opcion" aria-pressed={!deIngresos} onClick={() => setMedida('turnos')}>Turnos</button>
        </div>
      </div>

      {/* Al señalar una barra, la línea de la leyenda muestra sus números. */}
      <p className="dash-leyenda">
        {punto && <strong className="dash-leyenda__dia">{nombreDe(punto)}</strong>}
        {deIngresos ? (
          <>
            <span><i className="dash-clave dash-clave--lleno" />Completados{punto && ` ${formatearPrecio(punto.ingresosCompletados)}`}</span>
            <span><i className="dash-clave dash-clave--pendiente" />Pendientes{punto && ` ${formatearPrecio(punto.ingresosPendientes)}`}</span>
          </>
        ) : <span>{punto ? `${punto.turnos} ${punto.turnos === 1 ? 'turno' : 'turnos'}` : 'Sin contar los cancelados'}</span>}
      </p>

      <div className="dash-grafico" role="img" aria-label={`${titulo}. Los valores están en la tabla de abajo.`}>
        <div className="dash-grafico__area">
          {marcas.map((marca) => (
            <div key={marca} className="dash-grafico__marca" style={{ bottom: alto(marca) }}>
              <span>{formatearCompacto(marca)}</span>
            </div>
          ))}
          <div className="dash-grafico__barras" onPointerLeave={() => setSenalado(null)}>
            {puntos.map((p) => (
              <div key={p.dia} className="dash-grafico__columna" data-senalada={p.dia === senalado || undefined}
                onPointerEnter={() => setSenalado(p.dia)} onPointerDown={() => setSenalado(p.dia)}>
                {deIngresos ? (
                  <>
                    {p.ingresosPendientes > 0 && (
                      <div className="dash-barra dash-barra--pendiente" style={{ height: alto(p.ingresosPendientes) }} />
                    )}
                    {p.ingresosCompletados > 0 && <div className="dash-barra" style={{ height: alto(p.ingresosCompletados) }} />}
                  </>
                ) : p.turnos > 0 && <div className="dash-barra" style={{ height: alto(p.turnos) }} />}
              </div>
            ))}
          </div>
        </div>
        <div className="dash-grafico__fechas">
          {puntos.map((p, i) => <span key={p.dia}>{i % cadaCuantos === 0 && <span>{fechaCorta(p.dia)}</span>}</span>)}
        </div>
      </div>

      <details className="dash-detalle">
        <summary>Ver los datos en una tabla</summary>
        <div className="dash-tabla__marco">
          <table className="dash-tabla">
            <thead>
              <tr>
                <th scope="col">{agrupacion === 'semana' ? 'Semana desde' : 'Día'}</th>
                <th scope="col">Turnos</th>
                <th scope="col">Completados</th>
                <th scope="col">Pendientes</th>
              </tr>
            </thead>
            <tbody>
              {puntos.map((p) => (
                <tr key={p.dia}>
                  <th scope="row">{fechaCorta(p.dia)}</th>
                  <td>{p.turnos}</td>
                  <td>{formatearPrecio(p.ingresosCompletados)}</td>
                  <td>{formatearPrecio(p.ingresosPendientes)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  )
}

export default GraficoPorDia
