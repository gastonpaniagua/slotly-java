import type { LocalPublico } from '../api/tipos'

// El logo del local en un círculo; sin logo, la inicial sobre el color del local (HU-03 CA1).
function Logo({ local, className, alt }: { local: Pick<LocalPublico, 'nombre' | 'logoUrl'>; className: string; alt: string }) {
  return local.logoUrl ? (
    <img className={`logo ${className}`} src={local.logoUrl} alt={alt} />
  ) : (
    <div className={`logo logo--inicial ${className}`} aria-hidden="true">{local.nombre.charAt(0).toUpperCase()}</div>
  )
}

export default Logo
