import './home.css'

// Esqueleto de la home mientras llegan los datos: misma forma que la página real, así no "salta" al cargar.
function HomeCargando() {
  return (
    <main className="home home--cargando" aria-busy="true">
      <p className="solo-lectores">Cargando…</p>
      <div className="encabezado" aria-hidden="true">
        <div className="tarjeta encabezado__tarjeta">
          <div className="esqueleto esqueleto--circulo encabezado__logo" />
          <div className="esqueleto esqueleto--titulo" />
          <div className="esqueleto esqueleto--linea" />
        </div>
      </div>
      <div className="servicios" aria-hidden="true">
        <div className="tarjeta servicios__tarjeta">
          {[1, 2, 3].map((n) => (
            <div key={n} className="servicio">
              <div className="esqueleto esqueleto--linea-corta" />
            </div>
          ))}
        </div>
      </div>
    </main>
  )
}

export default HomeCargando
