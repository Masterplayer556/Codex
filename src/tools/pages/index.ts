import { lazy, type LazyExoticComponent, type ComponentType } from 'react'

/** Fertige Tool-Seiten (lazy). Alle anderen Tools zeigen bis zu ihrer Etappe einen Platzhalter. */
export const TOOL_PAGES: Record<string, LazyExoticComponent<ComponentType>> = {
  caesar: lazy(() => import('./CaesarPage')),
  vigenere: lazy(() => import('./VigenerePage')),
  pigpen: lazy(() => import('./PigpenPage')),
  morse: lazy(() => import('./MorsePage')),
  numbers: lazy(() => import('./NumbersPage')),
  scientific: lazy(() => import('./ScientificPage')),
  workbench: lazy(() => import('./WorkbenchPage')),
  base64: lazy(() => import('./Base64Page')),
  url: lazy(() => import('./UrlPage')),
  ascii: lazy(() => import('./AsciiPage')),
  roman: lazy(() => import('./RomanPage')),
  units: lazy(() => import('./UnitsPage')),
  a1z26: lazy(() => import('./A1Z26Page')),
  atbash: lazy(() => import('./AtbashPage')),
  railfence: lazy(() => import('./RailFencePage')),
  playfair: lazy(() => import('./PlayfairPage')),
  enigma: lazy(() => import('./EnigmaPage')),
  affine: lazy(() => import('./AffinePage')),
  bacon: lazy(() => import('./BaconPage')),
  polybius: lazy(() => import('./PolybiusPage')),
  columnar: lazy(() => import('./ColumnarPage')),
  braille: lazy(() => import('./BraillePage')),
  nato: lazy(() => import('./NatoPage')),
  hash: lazy(() => import('./HashPage')),
  base32: lazy(() => import('./Base32Page')),
  timestamp: lazy(() => import('./TimestampPage')),
  spectrogram: lazy(() => import('./SpectrogramPage')),
  programmer: lazy(() => import('./ProgrammerPage')),
  graph: lazy(() => import('./GraphPage')),
  advanced: lazy(() => import('./AdvancedPage')),
}

export const isToolReady = (id: string) => id in TOOL_PAGES
