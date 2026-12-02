import type { Lang } from '../settings/settings'
import { de, type MessageKey } from './de'
import { en } from './en'

export const messages: Record<Lang, Record<MessageKey, string>> = { de, en }

/** Gibt es diesen Schlüssel? (für Fehlercodes, die nicht alle übersetzt sind) */
export const hasMessage = (key: string): key is MessageKey => key in de

export type Translate = (key: MessageKey, vars?: Record<string, string | number>) => string

export function translator(lang: Lang): Translate {
  const dict = messages[lang]
  return (key, vars) => {
    let text = dict[key] ?? de[key] ?? key
    if (vars) for (const [k, v] of Object.entries(vars)) text = text.replaceAll(`{${k}}`, String(v))
    return text
  }
}
