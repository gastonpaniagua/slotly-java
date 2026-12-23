import type { LocalPublico } from '../api/tipos'
import { linkDeWhatsApp } from '../formato'

export type Red = { nombre: 'WhatsApp' | 'Instagram' | 'TikTok' | 'Facebook'; detalle: string | null; url: string }

// Las redes que el local cargó, y solo esas (HU-32 CA1). Se guarda el usuario sin la @ (doc 03): acá se arma el link.
export function redesDe(local: Pick<LocalPublico, 'whatsapp' | 'instagram' | 'tiktok' | 'facebook'>): Red[] {
  const redes: Red[] = []
  if (local.whatsapp) {
    redes.push({ nombre: 'WhatsApp', detalle: null, url: linkDeWhatsApp(local.whatsapp) })
  }
  if (local.instagram) {
    redes.push({ nombre: 'Instagram', detalle: `@${local.instagram}`, url: `https://www.instagram.com/${local.instagram}` })
  }
  if (local.tiktok) {
    redes.push({ nombre: 'TikTok', detalle: `@${local.tiktok}`, url: `https://www.tiktok.com/@${local.tiktok}` })
  }
  if (local.facebook) {
    redes.push({ nombre: 'Facebook', detalle: local.facebook, url: `https://www.facebook.com/${local.facebook}` })
  }
  return redes
}
