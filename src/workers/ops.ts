// Rechenintensive Aufgaben, die im Web Worker laufen (Fallback: direkt im Hauptthread).
import { caesarCrack } from '../ciphers/caesar'
import { vigenereCrack } from '../ciphers/vigenere'

export const ops = { caesarCrack, vigenereCrack }
export type Ops = typeof ops
export type OpName = keyof Ops
