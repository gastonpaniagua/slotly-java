import { useEffect, useState } from 'react'
import { Link } from 'react-router'

import { descargarCsv, parametrosDe, verDashboard, type Filtro } from '../../api/dashboard'
import type { Dashboard } from '../../api/tipos'
import { textoDelRango } from '../../fechas'
import { useSesion } from '../sesion'
import FiltroPeriodo from './FiltroPeriodo'
import GraficoPorDia from './GraficoPorDia'
import MapaDeDemanda from './MapaDeDemanda'
import RankingServicios from './RankingServicios'
import TablaProfesionales from './TablaProfesionales'
import TarjetasKpi from './TarjetasKpi'
import './dashboard.css'

// El Resumen del plan Pro. Todo lo que hay abajo del filtro sale de un solo pedido, así los números siempre coinciden.
function DashboardPro() {
  const { sesionPerdida } = useSesion()
  const [filtro, setFiltro] = useState<Filtro>({ periodo: 'mes' })
  const [intento, setIntento] = useState(0)
  const [datos, setDatos] = useState<Dashboard | null>(null)
  // El último pedido que terminó, bien o mal: si no es el actual, se está cargando.
  const [terminado, setTerminado] = useState<{ pedido: string; error: boolean } | null>(null)
  const [descarga, setDescarga] = useState<'quieta' | 'bajando' | 'error'>('quieta')

  const pedido = `${parametrosDe(filtro)}#${intento}`
  const cargando = terminado?.pedido !== pedido
  const error = !cargando && terminado.error

  useEffect(() => {
    let vigente = true
    verDashboard(filtro).then((resultado) => {
      if (!vigente) {
        return
      }
      if (resultado.estado === 'sin-sesion') {
        sesionPerdida()
        return
      }
      if (resultado.estado === 'ok') {
        setDatos(resultado.datos)
      }
      setTerminado({ pedido, error: resultado.estado !== 'ok' })
    })
    return () => {
      vigente = false
    }
  }, [filtro, pedido, sesionPerdida])

  async function exportar() {
    setDescarga('bajando')
    const resultado = await descargarCsv(filtro)
    if (resultado === 'sin-sesion') {
      sesionPerdida()
    } else {
      setDescarga(resultado === 'ok' ? 'quieta' : 'error')
    }
  }

  const volverAPedir = () => setIntento((n) => n + 1)

  return (
    <section>
      <div className="admin__barra">
        <h1 className="panel__titulo">Resumen</h1>
        <button type="button" className="btn btn-secondary" onClick={exportar}
          disabled={datos === null || cargando || error || descarga === 'bajando'}>
          {descarga === 'bajando' ? 'Exportando…' : 'Exportar CSV'}
        </button>
      </div>
      {descarga === 'error' && <p className="dash-error" role="alert">No pudimos exportar el resumen. Probá de nuevo.</p>}

      <FiltroPeriodo filtro={filtro} desde={datos?.desde ?? ''} hasta={datos?.hasta ?? ''} alCambiar={setFiltro} />

      {error && (
        <div className="reserva__error" role="alert">
          <p>No pudimos cargar el resumen.</p>
          <button type="button" className="btn btn-secondary" onClick={volverAPedir}>Probar de nuevo</button>
        </div>
      )}
      {datos === null && !error && <p className="panel__texto" role="status">Cargando resumen…</p>}

      {/* Mientras llega otro período queda el anterior, atenuado: la página no salta. */}
      {datos !== null && !error && (
        <div className="dash-contenido" aria-busy={cargando}>
          <p className="panel__texto">
            Del {textoDelRango(datos.desde, datos.hasta)}.
            {datos.comparacion && ` Los cambios son contra los mismos días de antes: ${textoDelRango(datos.comparacion.desde, datos.comparacion.hasta)}.`}
          </p>
          {datos.totales.sinMarcar > 0 && (
            <p className="dash-aviso">
              {datos.totales.sinMarcar === 1 ? 'Hay 1 turno terminado sin marcar' : `Hay ${datos.totales.sinMarcar} turnos terminados sin marcar`}.
              {' '}Hasta que indiques si vinieron, no suman a los ingresos completados. <Link className="link" to="/agenda">Ir a la agenda</Link>
            </p>
          )}
          <TarjetasKpi datos={datos} />
          {/* Con un solo día, el gráfico por día sería una sola barra. */}
          {datos.grafico.length > 1 && <GraficoPorDia puntos={datos.grafico} agrupacion={datos.agrupacion} />}
          <TablaProfesionales profesionales={datos.profesionales} alGuardar={volverAPedir} />
          <div className="dash-columnas">
            <RankingServicios servicios={datos.servicios} />
            <MapaDeDemanda demanda={datos.demanda} />
          </div>
        </div>
      )}
    </section>
  )
}

export default DashboardPro
