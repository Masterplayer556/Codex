// URL-Encoding (Prozent-Kodierung).
export type UrlVariant = 'component' | 'full'

export function urlEncode(text: string, variant: UrlVariant = 'component'): string {
  return variant === 'full' ? encodeURI(text) : encodeURIComponent(text)
}

/** Dekodiert; «+» wird als Leerzeichen gelesen (Formular-Kodierung). Wirft bei ungültigen %-Folgen. */
export function urlDecode(text: string, plusAsSpace = true): string {
  return decodeURIComponent(plusAsSpace ? text.replace(/\+/g, ' ') : text)
}
